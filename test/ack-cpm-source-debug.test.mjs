// SPDX-License-Identifier: BSD-3-Clause
// Source debugging for ACK native CP/M programs: line sites read from the
// -NL line stores to hol0 (test/fixtures/ack-cpm-c), source breakpoints and
// line steps through the controller the debug runner uses, on bw-board's
// Z80 target running the 8080 program under its CP/M shim.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {ackHol0Address, i8080Length, lineSitesFromAck8080}
    from '../overlay/scratch-gui/src/lib/ack-8080-line-sites.js';
import {firmwareLineDebugInfo, sourceDigest} from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {createSourceDebugController} from '../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js';
import {z80RomImageText} from '../overlay/scratch-gui/src/lib/bw-debug/z80-source-machine.js';
import {createAckCpmSourceMachine} from '../overlay/scratch-gui/src/lib/bw-debug/ack-cpm-source-machine.js';

const bw = await import('bw-board');
const FIX = new URL('./fixtures/ack-cpm-c/', import.meta.url);
const com = new Uint8Array(readFileSync(new URL('main-nl.com', FIX)));
const plain = new Uint8Array(readFileSync(new URL('main-plain.com', FIX)));
const source = readFileSync(new URL('main.c', FIX), 'utf8');
const TOTAL = 0x05b3;

const info = () => firmwareLineDebugInfo(lineSitesFromAck8080(com).sites, {
    source: {id: 'c-source:ack-cpm', digest: sourceDigest(source)}, imageText: z80RomImageText(com, 0x100),
    authoredFile: 'main.c', architecture: 'z80', producer: 'ack-hol0', imageFormat: 'cpm-com'});

test('8080 instruction lengths', () => {
    assert.equal(i8080Length(0x21), 3);
    assert.equal(i8080Length(0x3e), 2);
    assert.equal(i8080Length(0xdf), 1);
});

test('the -NL line stores give one site per statement and find hol0', () => {
    assert.equal(ackHol0Address(com), 0x05b5);
    assert.deepEqual(lineSitesFromAck8080(com).prologues, [0x2ea, 0x2e2], 'square and main (one local) enter through two helpers');
    assert.equal(ackHol0Address(plain), null, 'a build without line numbers has no hol0 stores');
    assert.deepEqual(lineSitesFromAck8080(plain).sites, []);
    const {sites} = lineSitesFromAck8080(com);
    assert.deepEqual(sites.map(site => [site.line, site.start, site.end]), [
        [3, 0x1c2, 0x1db], [7, 0x1dc, 0x200], [8, 0x200, 0x214], [7, 0x214, 0x226], [10, 0x226, 0x232]]);
    assert.deepEqual(info().lines, [3, 7, 8, 10]);
});

async function boot () {
    const {target} = await bw.createDebugTarget('z80', {cpm: {com}, board: {advanceTo () {}, setPin () {}}});
    const controller = createSourceDebugController({info: info(), target, machine: createAckCpmSourceMachine(target),
        schedule: callback => setImmediate(callback)});
    let held = [];
    const setBreakpoints = lines => { held = lines; return controller.setBreakpoints(lines); };
    const resume = () => {
        // Until the pin includes bw-board#852, leave a breakpoint the target is
        // stopped on with breakpoints lifted.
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
    const total = () => { const b = target.readMem('mem', TOTAL, 2); return b[0] | (b[1] << 8); };
    return {controller, setBreakpoints, resume, step, total};
}

test('ACK CP/M C: a breakpoint in the loop body stops once per pass', async () => {
    const s = await boot();
    assert.equal(s.setBreakpoints([8])[0].status, 'bound');
    const hits = [];
    for (let pass = 0; pass < 3; pass++) {
        s.resume();
        hits.push([s.controller.location()?.line, s.total()]);
    }
    assert.deepEqual(hits, [[8, 0], [8, 1], [8, 5]]);
});

test('ACK CP/M C: step into square, out again, and over the call', async () => {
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

test('ACK CP/M C: the debug runner binds the map with the ACK-aware machine', async () => {
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: 'z80', bootMedia: {slot: 'com', bytes: com, name: 'ACK.COM',
        romDebugInfo: info(), sourceBreakpoints: [8]}});
    try {
        await runner.start({paused: true});
        const state = runner.state().sourceDebug;
        assert.ok(state, 'the runner bound the source map to the CP/M program');
        assert.equal(state.producer, 'ack-hol0');
        assert.deepEqual(state.breakpoints.map(bp => [bp.line, bp.status]), [[8, 'bound']]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

test('ACK CP/M Pascal and Modula-2: sites come from the authored file only', () => {
    const pas = new Uint8Array(readFileSync(new URL('main-pas-nl.com', FIX)));
    const mod = new Uint8Array(readFileSync(new URL('main-mod-nl.com', FIX)));
    assert.deepEqual(lineSitesFromAck8080(pas, {file: 'main.pas'}).sites.map(site => site.line), [4, 5, 6, 7]);
    // The Modula-2 runtime's own modules store lines 25..93 under their files.
    assert.deepEqual(lineSitesFromAck8080(mod, {file: 'main.mod'}).sites.map(site => site.line), [4, 5, 6, 5]);
});
