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
