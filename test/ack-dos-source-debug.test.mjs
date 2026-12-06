// SPDX-License-Identifier: BSD-3-Clause
// Source debugging for ACK native DOS programs: line sites read from the -NL
// line stores to hol0 (test/fixtures/ack-dos-c), relocated to the segment the
// DOS bench loads the .COM in, source breakpoints and line steps through the
// controller the debug runner uses.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {ackHol0Address8086, lineSitesFromAck8086, dosComImageText}
    from '../overlay/scratch-gui/src/lib/ack-8086-line-sites.js';
import {firmwareLineDebugInfo, relocateSourceDebugInfo, sourceDigest}
    from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {createSourceDebugController} from '../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js';
import {createI8086SourceMachine} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-source-machine.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';

const FIX = new URL('./fixtures/ack-dos-c/', import.meta.url);
const com = new Uint8Array(readFileSync(new URL('main-nl.com', FIX)));
const plain = new Uint8Array(readFileSync(new URL('main-plain.com', FIX)));
const source = readFileSync(new URL('main.c', FIX), 'utf8');
const TOTAL = 0x03ee;

const info = () => firmwareLineDebugInfo(lineSitesFromAck8086(com).sites, {
    source: {id: 'c-source:ack-dos', digest: sourceDigest(source)}, imageText: dosComImageText(com),
    authoredFile: 'main.c', architecture: 'i8086', producer: 'ack-hol0', imageFormat: 'dos-com'});

test('the -NL line stores give one site per statement and find hol0', () => {
    assert.equal(ackHol0Address8086(com), 0x03f0);
    assert.equal(ackHol0Address8086(plain), null, 'a build without line numbers has no hol0 stores');
    assert.deepEqual(lineSitesFromAck8086(com).sites.map(site => [site.line, site.start, site.end]), [
        [3, 0x1b4, 0x1cc], [7, 0x1cc, 0x1ea], [8, 0x1ea, 0x1f7], [7, 0x1f7, 0x200], [10, 0x200, 0x20c]]);
    assert.deepEqual(info().lines, [3, 7, 8, 10]);
});

test('relocation moves every site and keeps the image identity', () => {
    const moved = relocateSourceDebugInfo(info(), 0x7000);
    assert.equal(moved.image.digest, info().image.digest);
    assert.deepEqual(moved.lines, [3, 7, 8, 10]);
    assert.equal(moved.locate(0x71ea).line, 8);
    assert.equal(moved.locate(0x1ea), null);
});

async function boot () {
    const bench = await createI8086DosBench({bytes: com, format: 'com', onChar () {}, onExit () {}});
    const target = bench.target;
    const base = (target.regs().cs << 4) & 0xfffff;
    const controller = createSourceDebugController({info: relocateSourceDebugInfo(info(), base), target,
        machine: createI8086SourceMachine(target), schedule: callback => setImmediate(callback)});
    let held = [];
    const setBreakpoints = lines => { held = lines; return controller.setBreakpoints(lines); };
    const resume = () => {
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
    const total = () => { const b = target.readMem('mem', base + TOTAL, 2); return b[0] | (b[1] << 8); };
    return {controller, setBreakpoints, resume, step, total};
}

test('ACK DOS C: a breakpoint in the loop body stops once per pass', async () => {
    const s = await boot();
    assert.equal(s.setBreakpoints([8])[0].status, 'bound');
    const hits = [];
    for (let pass = 0; pass < 3; pass++) {
        s.resume();
        hits.push([s.controller.location()?.line, s.total()]);
    }
    assert.deepEqual(hits, [[8, 0], [8, 1], [8, 5]]);
});

test('ACK DOS C: step into square, out again, and over the call', async () => {
    const s = await boot();
    s.setBreakpoints([8]);
    s.resume();
    s.setBreakpoints([]);
    assert.equal(await s.step('line'), 3, 'step into enters square at its statement');
    const out = await s.step('line-out');
    assert.ok([7, 8].includes(out), `step out lands back in main: ${out}`);
    const over = [];
    for (let k = 0; k < 4; k++) over.push(await s.step('line-over'));
    assert.ok(!over.includes(3), `step over never stops in square: ${over}`);
    assert.ok(over.includes(8), `the loop comes round again: ${over}`);
});

test('ACK DOS C: the debug runner relocates the map to the loaded segment and binds it', async () => {
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: 'i8086', bootMedia: {slot: 'com', bytes: com, name: 'ACK.COM',
        dosVariant: '8086', romDebugInfo: info(), sourceBreakpoints: [8]}});
    try {
        await runner.start({paused: true});
        const state = runner.state().sourceDebug;
        assert.ok(state, 'the runner bound the source map to the DOS program');
        assert.deepEqual(state.breakpoints.map(bp => [bp.line, bp.status]), [[8, 'bound']]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

test('ACK CP/M and DOS: runMachineConfig carries the map from the ACK route config to the runner', async () => {
    const {runMachineConfig} = await import('../overlay/scratch-gui/src/lib/bw-machines/run-machine.js');
    const {ackMachineConfig, ackRouteFor} = await import('../overlay/scratch-gui/src/lib/bw-lang/ack.js');
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const cpmCom = new Uint8Array(readFileSync(new URL('../ack-cpm-c/main-nl.com', FIX)));
    const {lineSitesFromAck8080} = await import('../overlay/scratch-gui/src/lib/ack-8080-line-sites.js');
    const {z80RomImageText} = await import('../overlay/scratch-gui/src/lib/bw-debug/z80-source-machine.js');
    const cases = [
        {platform: 'msdos86', device: 'i8086', bytes: com, romDebugInfo: info()},
        {platform: 'cpm', device: 'z80', bytes: cpmCom, romDebugInfo: firmwareLineDebugInfo(
            lineSitesFromAck8080(cpmCom).sites, {source: {id: 'c-source:ack-cpm', digest: sourceDigest(source)},
                imageText: z80RomImageText(cpmCom, 0x100), authoredFile: 'main.c', architecture: 'z80',
                producer: 'ack-hol0', imageFormat: 'cpm-com'})}
    ];
    for (const {platform, device, bytes, romDebugInfo} of cases) {
        const route = ackRouteFor('c', device, platform);
        assert.ok(route, `the ${platform} route exists`);
        const {activated, detail} = await runMachineConfig(ackMachineConfig(route), {
            fetcher: () => ({bytes}), dispatch () {}, romDebugInfo, sourceBreakpoints: [8]});
        assert.equal(detail.romDebugInfo, romDebugInfo, `${platform}: the detail carries the map`);
        const oldWindow = globalThis.window;
        globalThis.window = new EventTarget();
        const runner = createDebugRunner({targetKind: detail.kind, bootMedia: {...activated.bootMedia,
            romDebugInfo: detail.romDebugInfo, sourceBreakpoints: detail.sourceBreakpoints}});
        try {
            await runner.start({paused: true});
            const state = runner.state().sourceDebug;
            assert.ok(state, `${platform}: the runner bound the map`);
            assert.deepEqual(state.breakpoints.map(bp => [bp.line, bp.status]), [[8, 'bound']]);
        } finally {
            runner.destroy();
            if (oldWindow === undefined) delete globalThis.window;
            else globalThis.window = oldWindow;
        }
    }
});
