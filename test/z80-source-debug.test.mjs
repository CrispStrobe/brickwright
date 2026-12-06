// SPDX-License-Identifier: BSD-3-Clause
// Source debugging for C on the Z80 bench: line sites from SDCC's debug
// records (stc-compiler's z80 target with `lines`, i.e. sdcc --debug; the
// fixture is test/fixtures/z80-c-sdcc, built through build_z80 with
// SDCC 4.5.0, the service bundles 4.0.0 and its CI checks the same rows),
// source breakpoints and line steps through the controller the debug runner
// uses, on bw-board's z80 target with the bench's ROM map.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {lineSitesFromSdccCdb, sdccCdbFunctions} from '../overlay/scratch-gui/src/lib/sdcc-cdb-sites.js';
import {firmwareLineDebugInfo, sourceDigest} from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {createSourceDebugController} from '../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js';
import {createZ80SourceMachine, z80CallLength, z80Returns, z80RomImageText}
    from '../overlay/scratch-gui/src/lib/bw-debug/z80-source-machine.js';
import {spectrumAssemblyMedia} from '../overlay/scratch-gui/src/lib/bw-asm/spectrum-assembly.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const bw = await import('bw-board');
const FIX = new URL('./fixtures/z80-c-sdcc/', import.meta.url);
const rom = new Uint8Array(readFileSync(new URL('main.bin', FIX)));
const cdb = readFileSync(new URL('main.cdb', FIX), 'utf8');
const source = readFileSync(new URL('main.c', FIX), 'utf8');
const TOTAL = 0x8000;
const CALLS = 0x8002;

const info = () => firmwareLineDebugInfo(lineSitesFromSdccCdb(cdb, {file: 'main.c', imageEnd: rom.length}), {
    source: {id: 'c-source:z80', digest: sourceDigest(source)}, imageText: z80RomImageText(rom),
    authoredFile: 'main.c', architecture: 'z80', producer: 'sdcc-cdb', imageFormat: 'z80-rom'});

test('Z80 call and return encodings', () => {
    assert.equal(z80CallLength(0xcd), 3);
    assert.equal(z80CallLength(0xdc), 3);
    assert.equal(z80CallLength(0xff), 1);
    assert.equal(z80CallLength(0xc3), 0, 'JP is not a call');
    assert.ok(z80Returns(0xc9) && z80Returns(0xd8) && z80Returns(0xed, 0x4d) && z80Returns(0xed, 0x45));
    assert.ok(!z80Returns(0xed, 0xb0), 'LDIR is not a return');
});

test('SDCC records give one site per statement, the for header twice', () => {
    const sites = lineSitesFromSdccCdb(cdb, {file: 'main.c', imageEnd: rom.length});
    assert.deepEqual(sites.map(site => site.line), [4, 5, 7, 10, 11, 12, 11, 16]);
    assert.deepEqual(sdccCdbFunctions(cdb).map(fn => fn.name), ['square', 'main']);
    assert.deepEqual(info().lines, [4, 5, 7, 10, 11, 12, 16]);
});

let held = [];

async function boot () {
    const {target} = await bw.createDebugTarget('z80', {rom, board: {advanceTo () {}, setPin () {}}});
    const controller = createSourceDebugController({info: info(), target, machine: createZ80SourceMachine(target),
        schedule: callback => setImmediate(callback)});
    const word = address => { const b = target.readMem('mem', address, 2); return b[0] | (b[1] << 8); };
    const resume = () => {
        // Until bw-board#852 is pinned, the Z80 target re-hits the breakpoint it
        // is stopped on (for a step too): leave it with breakpoints lifted, as
        // Resume will then do itself.
        if (target.state() === 'halted') {
            controller.setBreakpoints([]);
            target.step('insn', 1);
            target.runFor(10);
            controller.setBreakpoints(held);
        }
        target.run();
        for (let n = 0; n < 2000 && target.state() === 'running'; n++) target.runFor(2_000_000);
    };
    const step = async kind => {
        controller.step(kind);
        const until = Date.now() + 10_000;
        while (controller.busy && Date.now() < until) await new Promise(done => setImmediate(done));
        assert.equal(controller.busy, false, `the ${kind} step finished`);
        return controller.location()?.line ?? null;
    };
    return {target, controller, word, resume, step};
}

test('Z80 C: a breakpoint in the loop body stops once per pass', async () => {
    const s = await boot();
    held = [12];
    const bound = s.controller.setBreakpoints(held);
    assert.equal(bound[0].status, 'bound');
    const hits = [];
    for (let pass = 0; pass < 3; pass++) {
        s.resume();
        hits.push([s.controller.location()?.line, s.word(TOTAL), s.word(CALLS)]);
    }
    assert.deepEqual(hits, [[12, 0, 0], [12, 1, 1], [12, 5, 2]]);
});

test('Z80 C: step into square, out again, and over the call', async () => {
    const s = await boot();
    held = [12];
    s.controller.setBreakpoints(held);
    s.resume();
    s.controller.setBreakpoints([]);
    assert.equal(await s.step('line'), 4, 'step into enters square at its first statement');
    assert.equal(await s.step('line'), 5);
    const out = await s.step('line-out');
    assert.ok([11, 12].includes(out), `step out lands back in main: ${out}`);
    const over = [];
    for (let k = 0; k < 4; k++) over.push(await s.step('line-over'));
    assert.ok(!over.some(line => line >= 4 && line <= 7), `step over never stops in square: ${over}`);
    assert.ok(over.includes(12), `the loop comes round again: ${over}`);
});

test('Spectrum 48K C: the bench build runs from the boot ROM page with its source map', async () => {
    // Code's Spectrum route compiles the same SDCC bench image and boots its
    // first 16 KiB as the ROM page, with the ULA's 50 Hz interrupt running.
    const {rom: page} = spectrumAssemblyMedia('zx48', {bytes: rom});
    assert.equal(page.length, 0x4000);
    const sites = lineSitesFromSdccCdb(cdb, {file: 'main.c', imageEnd: page.length});
    assert.deepEqual(sites.map(site => site.line), [4, 5, 7, 10, 11, 12, 11, 16]);
    const pageInfo = firmwareLineDebugInfo(sites, {
        source: {id: 'c-source:z80', digest: sourceDigest(source)}, imageText: z80RomImageText(page),
        authoredFile: 'main.c', architecture: 'z80', producer: 'sdcc-cdb', imageFormat: 'z80-rom'});
    const {createZ80Target} = await import('bw-board/z80-target-factory.js');
    const {target} = await createZ80Target({rom: page, config: {
        clockHz: 3_500_000, ula: true, regions: [{kind: 'rom', start: 0, end: 0x3fff}]}});
    const controller = createSourceDebugController({info: pageInfo, target, machine: createZ80SourceMachine(target),
        schedule: callback => setImmediate(callback)});
    const word = address => { const b = target.readMem('mem', address, 2); return b[0] | (b[1] << 8); };
    held = [12];
    assert.equal(controller.setBreakpoints(held)[0].status, 'bound');
    const hits = [];
    for (let pass = 0; pass < 3; pass++) {
        if (target.state() === 'halted') {
            controller.setBreakpoints([]);
            target.step('insn', 1);
            target.runFor(10);
            controller.setBreakpoints(held);
        }
        target.run();
        for (let n = 0; n < 2000 && target.state() === 'running'; n++) target.runFor(2_000_000);
        hits.push([controller.location()?.line, word(TOTAL), word(CALLS)]);
    }
    assert.deepEqual(hits, [[12, 0, 0], [12, 1, 1], [12, 5, 2]]);
});

test('Spectrum 48K C: the source map reaches the debug runner through the machine launch', async () => {
    const {config, fetcher, rom: page} = spectrumAssemblyMedia('zx48', {bytes: rom});
    const romDebugInfo = firmwareLineDebugInfo(lineSitesFromSdccCdb(cdb, {file: 'main.c', imageEnd: page.length}), {
        source: {id: 'c-source:z80', digest: sourceDigest(source)}, imageText: z80RomImageText(page),
        authoredFile: 'main.c', architecture: 'z80', producer: 'sdcc-cdb', imageFormat: 'z80-rom'});
    const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {},
        romDebugInfo, sourceBreakpoints: [12]});
    assert.equal(detail.romDebugInfo, romDebugInfo);
    assert.deepEqual(detail.sourceBreakpoints, [12]);
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    // The debug panel hands these two detail fields on as boot media.
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: {...activated.bootMedia,
        romDebugInfo: detail.romDebugInfo, sourceBreakpoints: detail.sourceBreakpoints}});
    try {
        await runner.start({paused: true});
        const sourceState = runner.state().sourceDebug;
        assert.ok(sourceState, 'the runner bound the source map to the Spectrum ROM page');
        assert.deepEqual(sourceState.breakpoints.map(bp => [bp.line, bp.status]), [[12, 'bound']]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

test('Spectrum BASIC: SDCC line records name the BASIC file and a PRINT breakpoint stops each pass', {
    skip: (await import('node:child_process')).spawnSync(process.env.SDCC || 'sdcc', ['--version']).status !== 0 &&
        'SDCC unavailable'
}, async t => {
    const [{mkdtemp, readFile, rm, writeFile, chmod}, {tmpdir}, {join}] = await Promise.all([
        import('node:fs/promises'), import('node:os'), import('node:path')]);
    const [{buildCrispBasicSpectrumImage}, {compileSource}, {buildCompactC}] = await Promise.all([
        import('../overlay/scratch-gui/src/lib/crispbasic-compiler.js'),
        import('../packages/crisp-basic/src/compiler/index.mjs'),
        import('../packages/crisp-basic/src/compiler-compact-targets.mjs')]);
    const directory = await mkdtemp(join(tmpdir(), 'bw-spectrum-basic-lines-'));
    t.after(() => rm(directory, {force: true, recursive: true}));
    // The hosted build adds --debug and returns the .cdb line rows; this
    // wrapper does the same around the compact target's own SDCC call.
    const cdbPath = join(directory, 'program.cdb');
    const wrapper = join(directory, 'sdcc-debug');
    await writeFile(wrapper, `#!/bin/sh\n"${process.env.SDCC || 'sdcc'}" --debug "$@" || exit $?\n` +
        `for a in "$@"; do case "$a" in *.ihx) cp "\${a%.ihx}.cdb" "${cdbPath}";; esac; done\n`);
    await chmod(wrapper, 0o755);
    const source = 'FOR I% = 1 TO 5\n    PRINT ;I%\nNEXT I%\nEND\n';
    const sent = [];
    const {rom: page, lines} = await buildCrispBasicSpectrumImage({source, device: 'zx48', lines: true,
        loadCompiler: async () => ({compileSource}), baseURL: 'https://unused.invalid/',
        compile: async (code, target, format, language, options) => {
            sent.push({code, options});
            const sourcePath = join(directory, 'main.c');
            const output = join(directory, 'main.bin');
            await writeFile(sourcePath, code);
            await buildCompactC({sourcePath, target: 'zx-spectrum-rom', output, cc: wrapper});
            const cdb = (await readFile(cdbPath, 'utf8')).split('\n')
                .filter(row => /^(L:C\$|L:X?G\$|F:)/.test(row)).join('\n') + '\n';
            return {toolchain: 'sdcc-z80', origin: 0, base64: (await readFile(output)).toString('base64'),
                lines: {file: 'main.c', format: 'sdcc-cdb', cdb}};
        }});
    assert.deepEqual(sent[0].options, {lines: true});
    // Without lines: no markers, no --debug, and the same ROM bytes.
    const plain = await buildCrispBasicSpectrumImage({source, device: 'zx48',
        loadCompiler: async () => ({compileSource}), baseURL: 'https://unused.invalid/',
        compile: async (code, target, format, language, options) => {
            assert.deepEqual(options, {});
            assert.doesNotMatch(code, /#line/);
            const sourcePath = join(directory, 'plain.c');
            const output = join(directory, 'plain.bin');
            await writeFile(sourcePath, code);
            await buildCompactC({sourcePath, target: 'zx-spectrum-rom', output});
            return {toolchain: 'sdcc-z80', origin: 0, base64: (await readFile(output)).toString('base64')};
        }});
    assert.equal(plain.lines, null);
    assert.deepEqual(plain.rom, page, 'line markers and --debug leave the ROM unchanged');
    assert.match(sent[0].code, /#line 2 "editor\.bas"/);
    assert.equal(lines.file, 'editor.bas');
    const sites = lineSitesFromSdccCdb(lines.cdb, {file: 'editor.bas', imageEnd: page.length});
    assert.deepEqual([...new Set(sites.map(site => site.line))].sort(), [1, 2, 3, 4]);
    const pageInfo = firmwareLineDebugInfo(sites, {
        source: {id: 'basic-source:zx48', digest: sourceDigest(source)}, imageText: z80RomImageText(page),
        authoredFile: 'editor.bas', architecture: 'z80', producer: 'sdcc-cdb', imageFormat: 'z80-rom'});
    const {createZ80Target} = await import('bw-board/z80-target-factory.js');
    const {target} = await createZ80Target({rom: page, config: {
        clockHz: 3_500_000, ula: true, regions: [{kind: 'rom', start: 0, end: 0x3fff}]}});
    const controller = createSourceDebugController({info: pageInfo, target, machine: createZ80SourceMachine(target),
        schedule: callback => setImmediate(callback)});
    held = [2];
    assert.equal(controller.setBreakpoints(held)[0].status, 'bound');
    const stops = [];
    for (let pass = 0; pass < 6; pass++) {
        if (target.state() === 'halted') {
            controller.setBreakpoints([]);
            target.step('insn', 1);
            target.runFor(10);
            controller.setBreakpoints(held);
        }
        target.run();
        for (let n = 0; n < 4000 && target.state() === 'running'; n++) target.runFor(2_000_000);
        stops.push(target.state() === 'halted' ? controller.location()?.line ?? null : target.state());
    }
    t.diagnostic(JSON.stringify(stops));
    assert.deepEqual(stops.slice(0, 5), [2, 2, 2, 2, 2], 'one stop per PRINT pass');
    assert.notEqual(stops[5], 2, 'the loop ends after five passes');
});

test('CP/M C: the program\'s source map binds at 0100h and a breakpoint stops each pass', async () => {
    // test/fixtures/z80-cpm-sdcc: stc-compiler's z80-cpm build with lines.
    const CPM = new URL('./fixtures/z80-cpm-sdcc/', import.meta.url);
    const com = new Uint8Array(readFileSync(new URL('main.com', CPM)));
    const cpmCdb = readFileSync(new URL('main.cdb', CPM), 'utf8');
    const cpmSource = readFileSync(new URL('main.c', CPM), 'utf8');
    const sites = lineSitesFromSdccCdb(cpmCdb, {file: 'main.c', imageStart: 0x100, imageEnd: 0x100 + com.length});
    assert.ok(sites.every(site => site.start >= 0x100 && site.end <= 0x100 + com.length));
    const cpmInfo = firmwareLineDebugInfo(sites, {
        source: {id: 'c-source:cpm', digest: sourceDigest(cpmSource)}, imageText: z80RomImageText(com, 0x100),
        authoredFile: 'main.c', architecture: 'z80', producer: 'sdcc-cdb', imageFormat: 'cpm-com'});
    assert.deepEqual(cpmInfo.lines, [3, 4, 7, 8, 10, 11]);

    // The debug runner binds the map to the program the CP/M shim loads.
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: 'z80', bootMedia: {slot: 'com', bytes: com, name: 'main.com',
        romDebugInfo: cpmInfo, sourceBreakpoints: [8]}});
    try {
        await runner.start({paused: true});
        const state = runner.state().sourceDebug;
        assert.ok(state, 'the runner bound the source map to the CP/M program');
        assert.deepEqual(state.breakpoints.map(bp => [bp.line, bp.status]), [[8, 'bound']]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }

    const {target} = await bw.createDebugTarget('z80', {cpm: {com}, board: {advanceTo () {}, setPin () {}}});
    const controller = createSourceDebugController({info: cpmInfo, target, machine: createZ80SourceMachine(target),
        schedule: callback => setImmediate(callback)});
    const word = address => { const b = target.readMem('mem', address, 2); return b[0] | (b[1] << 8); };
    held = [8];
    controller.setBreakpoints(held);
    const hits = [];
    for (let pass = 0; pass < 3; pass++) {
        if (target.state() === 'halted') {
            controller.setBreakpoints([]);
            target.step('insn', 1);
            target.runFor(10);
            controller.setBreakpoints(held);
        }
        target.run();
        for (let n = 0; n < 2000 && target.state() === 'running'; n++) target.runFor(2_000_000);
        hits.push([controller.location()?.line, word(0x16d)]);
    }
    assert.deepEqual(hits, [[8, 0], [8, 1], [8, 5]]);
});
