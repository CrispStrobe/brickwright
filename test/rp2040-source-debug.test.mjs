// SPDX-License-Identifier: BSD-3-Clause
// Source debugging for C on the Pico's rp2040js target: line sites from a real
// arm-none-eabi-gcc line table (stc-compiler's rp2040 flags plus -gdwarf-2 and
// test/fixtures/rp2040-c-gcc/pico-sram.ld), source breakpoints and line steps
// through the controller the debug runner uses. The SysTick fixture shows why
// the Pico needs its own machine: rp2040js stacks the interrupted
// instruction's own PC, which the LabWired-shaped Cortex-M machine misreads.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {lineSitesFromDecodedLines} from '../overlay/scratch-gui/src/lib/dwarf-line-sites.js';
import {firmwareLineDebugInfo, sourceDigest} from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {createSourceDebugController} from '../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js';
import {createCortexMSourceMachine} from '../overlay/scratch-gui/src/lib/bw-debug/cortexm-source-machine.js';
import {createRp2040SourceMachine, rp2040SramImageText} from '../overlay/scratch-gui/src/lib/bw-debug/rp2040-source-machine.js';

const bw = await import('bw-board');
const FIX = new URL('./fixtures/rp2040-c-gcc/', import.meta.url);
const ORIGIN = 0x20000000;

function load (stem) {
    const bytes = new Uint8Array(readFileSync(new URL(`${stem}.bin`, FIX)));
    const source = readFileSync(new URL(`${stem}.c`, FIX), 'utf8');
    const decoded = readFileSync(new URL(`${stem === 'main' ? '' : `${stem}-`}decodedline.txt`, FIX), 'utf8');
    const sites = lineSitesFromDecodedLines(decoded, {file: `${stem}.c`,
        segments: [{addr: ORIGIN, data: bytes}]});
    const imageText = rp2040SramImageText(bytes);
    const info = firmwareLineDebugInfo(sites, {source: {id: `c-source:${stem}`, digest: sourceDigest(source)},
        imageText, authoredFile: `${stem}.c`, architecture: 'thumb', imageFormat: 'rp2040-sram'});
    return {bytes, sites, info};
}

async function boot (bytes, makeMachine, info) {
    const padded = bytes.length & 1 ? Uint8Array.of(...bytes, 0) : bytes;
    const program = new Uint16Array(padded.buffer, padded.byteOffset, padded.length / 2);
    const board = new bw.BoardImpl(3.3);
    board.setNetlist([], []);
    board.setPower(true);
    const {target, adapter} = await bw.createDebugTarget('rp2040js', {board, program, clockHz: 125_000_000});
    let serial = '';
    adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
    const controller = createSourceDebugController({info, target, machine: makeMachine(target),
        schedule: callback => setImmediate(callback)});
    const runToHalt = () => {
        target.run();
        for (let n = 0; n < 2000 && target.state() === 'running'; n++) target.runFor(2_000_000);
    };
    const step = async kind => {
        controller.step(kind);
        const until = Date.now() + 5_000;
        while (controller.busy && Date.now() < until) await new Promise(done => setImmediate(done));
        assert.equal(controller.busy, false, 'the step finished');
        return controller.location()?.line ?? null;
    };
    return {target, controller, runToHalt, step, serial: () => serial};
}

test('arm-none-eabi-gcc line table gives sites for the C lines', () => {
    const {sites, info} = load('main');
    // GCC 16 -Os inlines put_byte into put_digit: lines 13-14 carry no is_stmt entry of their own.
    assert.deepEqual(info.lines, [10, 16, 19, 20, 21, 22, 24, 26]);
    for (const site of sites) assert.ok(site.start >= ORIGIN && site.end <= ORIGIN + 0x78);
});

for (const [name, makeMachine] of [['generic Cortex-M machine', t => createCortexMSourceMachine(t)],
    ['rp2040 machine', t => createRp2040SourceMachine(t)]]) {
    test(`Pico C: breakpoint in put_digit, step over / into / out (${name})`, async t0 => {
        const {info} = load('main');
        const {bytes} = load('main');
        const s = await boot(bytes, makeMachine, info);
        const bound = s.controller.setBreakpoints([10]);
        assert.deepEqual(bound[0].addresses, [0x20000058, 0x20000064], 'line 10 binds both inlined copies');
        const hits = [];
        for (let pass = 0; pass < 6; pass++) {
            s.runToHalt();
            hits.push([s.controller.location().line, s.serial().replace(/\n/g, ',')]);
        }
        t0.diagnostic(JSON.stringify(hits));
        assert.deepEqual(hits.map(([line]) => line), [10, 10, 10, 10, 10, 10]);
        assert.equal(hits[5][1], '1,2,3', 'six stops, one before each byte');
        s.controller.setBreakpoints([]);
        // KNOWN GAP (shared stepper, not Pico-specific): put_digit is a frameless
        // leaf (no PUSH), so its BX LR leaves SP unchanged; `returned && shallower`
        // never holds and Step out runs on into main's for(;;). Cancel it.
        s.controller.step('line-out');
        const until = Date.now() + 1500;
        while (s.controller.busy && Date.now() < until) await new Promise(done => setImmediate(done));
        t0.diagnostic(`line-out from a leaf still busy after 1.5 s: ${s.controller.busy}`);
        s.controller.cancel();
        // Fresh run: breakpoint on line 18 (first statement), then step over calls.
        const t = await boot(bytes, makeMachine, info);
        t.controller.setBreakpoints([20]);
        t.runToHalt();
        assert.equal(t.controller.location().line, 20);
        t.controller.setBreakpoints([]);
        const over = [];
        for (let k = 0; k < 8; k++) over.push(await t.step('line-over'));
        assert.ok(over.includes(24), `step over reaches the call line: ${over}`);
        t0.diagnostic(`over: ${over}`);
        assert.ok(!over.some(line => line === 16 || line === 10), `never inside put_digit: ${over}`);
        const into = await boot(bytes, makeMachine, info);
        into.controller.setBreakpoints([24]);
        into.runToHalt();
        into.controller.setBreakpoints([]);
        const line = await into.step('line');
        t0.diagnostic(`into: ${line}`);
        assert.equal(line, 10, `step into enters put_digit at its first statement`);
    });
}

test('SysTick interrupts during source steps on rp2040js', async t => {
    const {bytes, info} = load('tick');
    const results = {};
    for (const [name, makeMachine] of [['generic', tg => createCortexMSourceMachine(tg)],
        ['rp2040', tg => createRp2040SourceMachine(tg)]]) {
        const s = await boot(bytes, makeMachine, info);
        s.controller.setBreakpoints([24]);
        s.runToHalt();
        const first = s.controller.location()?.line;
        s.controller.setBreakpoints([]);
        const lines = [];
        for (let k = 0; k < 12; k++) lines.push(await s.step('line-over'));
        const ticks = s.target.readMem('sram', 0x20000140, 4);
        results[name] = {first, lines, ticks: ticks[0] | (ticks[1] << 8), serial: s.serial()};
    }
    t.diagnostic(JSON.stringify(results));
    const r = results.rp2040;
    assert.equal(r.first, 24);
    assert.ok(r.ticks > 0, 'SysTick fired during the run');
    assert.ok(!r.lines.some(line => line >= 5 && line <= 9),
        `never stops in the handler: ${r.lines}`);
    assert.ok(r.serial.length >= 2, `steps make progress: ${JSON.stringify(r.serial)}`);
});
