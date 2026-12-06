// SPDX-License-Identifier: BSD-3-Clause
// Source debugging for cc65 C on the Eater 6502: line sites from cc65's debug
// file (test/fixtures/eater6502-c-cc65, the service's eater6502 build with
// -g and --dbgfile), source breakpoints and line steps through the controller
// the debug runner uses, on bw-board's eater6502 target.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {lineSitesFromCc65Dbg} from '../overlay/scratch-gui/src/lib/cc65-dbg-sites.js';
import {firmwareLineDebugInfo, sourceDigest} from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {createSourceDebugController} from '../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js';
import {createM6502SourceMachine, m6502RomImageText}
    from '../overlay/scratch-gui/src/lib/bw-debug/m6502-source-machine.js';

const bw = await import('bw-board');
const FIX = new URL('./fixtures/eater6502-c-cc65/', import.meta.url);
const rom = new Uint8Array(readFileSync(new URL('main.rom', FIX)));
const dbg = readFileSync(new URL('main.dbg', FIX), 'utf8');
const source = readFileSync(new URL('main.c', FIX), 'utf8');
const TOTAL = 0x0225;
const sites = () => lineSitesFromCc65Dbg(dbg, {file: 'main.c', imageStart: 0x8000, imageEnd: 0x10000});
const info = () => firmwareLineDebugInfo(sites(), {
    source: {id: 'c-source:eater6502', digest: sourceDigest(source)}, imageText: m6502RomImageText(rom),
    authoredFile: 'main.c', architecture: '6502', producer: 'cc65-dbg', imageFormat: 'm6502-rom'});

test('cc65 debug records give one site per statement, the for header around its body', () => {
    assert.deepEqual(sites().map(site => [site.line, site.start, site.end]), [
        [2, 0x803e, 0x8041], [3, 0x8041, 0x804f], [4, 0x804f, 0x8052],
        [7, 0x8052, 0x805f], [8, 0x805f, 0x806b], [7, 0x806b, 0x8072]]);
    assert.deepEqual(info().lines, [2, 3, 4, 7, 8]);
});

let held = [];

async function boot () {
    const {target} = await bw.createDebugTarget('eater6502', {rom});
    const controller = createSourceDebugController({info: info(), target, machine: createM6502SourceMachine(target),
        schedule: callback => setImmediate(callback)});
    const resume = () => {
        // As the Z80 target before bw-board#852: leave the breakpoint the
        // target is stopped on with breakpoints lifted.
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
    const total = () => target.readMem('mem', TOTAL, 1)[0];
    return {target, controller, resume, step, total};
}

test('Eater 6502 C: a breakpoint in the loop body stops once per pass', async () => {
    const s = await boot();
    held = [8];
    assert.equal(s.controller.setBreakpoints(held)[0].status, 'bound');
    const hits = [];
    for (let pass = 0; pass < 3; pass++) {
        s.resume();
        hits.push([s.controller.location()?.line, s.total()]);
    }
    assert.deepEqual(hits, [[8, 0], [8, 1], [8, 5]]);
});

test('Eater 6502 C: step into square, out again, and over the call', async () => {
    const s = await boot();
    held = [8];
    s.controller.setBreakpoints(held);
    s.resume();
    s.controller.setBreakpoints([]);
    const into = await s.step('line');
    assert.ok([2, 3].includes(into), `step into enters square: ${into}`);
    const out = await s.step('line-out');
    assert.ok([7, 8].includes(out), `step out lands back in main: ${out}`);
    const over = [];
    for (let k = 0; k < 4; k++) over.push(await s.step('line-over'));
    assert.ok(!over.some(line => line >= 2 && line <= 4), `step over never stops in square: ${over}`);
    assert.ok(over.includes(8), `the loop comes round again: ${over}`);
});

test('Eater 6502 C: the debug runner binds the source map to the booted ROM', async () => {
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    // What the panel's ROM hand-off passes for a Code C build.
    const runner = createDebugRunner({targetKind: 'eater6502', bootMedia: {slot: 'rom', bytes: rom,
        name: 'assembled image', romDebugInfo: info(), sourceBreakpoints: [8]}});
    try {
        await runner.start({paused: true});
        const state = runner.state().sourceDebug;
        assert.ok(state, 'the runner bound the source map to the Eater ROM');
        assert.deepEqual(state.breakpoints.map(bp => [bp.line, bp.status]), [[8, 'bound']]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});

test('Eater 6502 C on a wired 65C02 circuit: the runner binds the map and stops in the loop', async () => {
    const [{createRequire}, {BoardImpl}, {inferNetlist, checkWiring}, {getDevice}, {registerAllDevices},
        {extract6502Machine}, {createDebugRunner}] = await Promise.all([
        import('node:module'), import('bw-board/board.js'), import('bw-board/infer-netlist.js'),
        import('bw-board/devices.js'), import('bw-board/register-all.js'), import('bw-board/m6502-extract.js'),
        import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js')]);
    const cui = new URL('file://' + createRequire(import.meta.url).resolve('bw-circuit-ui'));
    const [{Circuit}, {setEngine}, {flatWire}] = await Promise.all([import(new URL('./model/circuit.js', cui)),
        import(new URL('./engine.js', cui)), import(new URL('./model/wire-endpoints.js', cui))]);
    registerAllDevices();
    setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});
    const examples = new URL('../overlay/scratch-gui/examples/', import.meta.url);
    const json = path => JSON.parse(readFileSync(new URL(path, examples)));
    // The example Eater bench (ROM at $8000, RAM from $0000), as the Designer holds it.
    const files = json('index.json').find(item => item.id === 'eater6502-vdp-hello').files;
    const circuit = Circuit.fromJSON(json(files.circuit));
    const extracted = extract6502Machine({parts: circuit.parts, wires: circuit.wires.map(flatWire)});
    assert.equal(extracted.ok, true, extracted.reasons?.join(', '));
    const board = circuit.board;
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({vm: {runtime: {circuitBoard: board}}, targetKind: 'eater6502',
        machineConfig: {clockHz: 1_000_000, regions: extracted.regions, chips: extracted.chips},
        bootMedia: {slot: 'rom', bytes: rom, name: 'assembled image', wired6502Board: board,
            romDebugInfo: info(), sourceBreakpoints: [8]}});
    try {
        await runner.start({paused: true});
        const state = runner.state().sourceDebug;
        assert.ok(state, 'the runner bound the source map on the wired board');
        assert.deepEqual(state.breakpoints.map(bp => [bp.line, bp.status]), [[8, 'bound']]);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
});
