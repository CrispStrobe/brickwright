import test from 'node:test';
import assert from 'node:assert/strict';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';

function circuitFixture() {
    const advances = [];
    const pinWrites = [];
    const circuitBoard = {
        parts: [{id: 'led'}], timeNs: 0n,
        advanceTo(time) { advances.push(time); },
        setPin(...args) { pinWrites.push(args); }
    };
    return {vm: {runtime: {circuitBoard}}, circuitBoard, advances, pinWrites};
}

function frameHost(t) {
    const win = new EventTarget();
    let frame;
    for (const [name, value] of Object.entries({
        window: win,
        requestAnimationFrame: callback => { frame = callback; return 1; },
        cancelAnimationFrame: () => { frame = undefined; }
    })) {
        const previous = globalThis[name];
        t.after(() => {
            if (previous === undefined) delete globalThis[name];
            else globalThis[name] = previous;
        });
        globalThis[name] = value;
    }
    return {win, pump() { assert.ok(frame, 'guest scheduled a frame'); frame(); }};
}

const rom = new Uint8Array(16384);
// Write a red border on Spectrum. The argument can also feed a Z80 I/O latch.
rom.set([0x3e, 0x02, 0xd3, 0xfe, 0x76]);

for (const kind of ['zx48', 'zx128']) {
    test(`virtual ${kind} runs without claiming or clocking the open Circuit board`, async t => {
        const {vm, circuitBoard, advances, pinWrites} = circuitFixture();
        const {win, pump} = frameHost(t);
        let publications = 0;
        win.addEventListener('bw-board-ready', () => publications++);
        const runner = createDebugRunner({
            vm, targetKind: 'z80', bootMedia: {name: kind,
                spectrum: {kind, entries: kind === 'zx128' ? {rom0: rom, rom1: rom} : {rom}}}
        });
        try {
            await runner.start();
            assert.equal(runner.state().phase, 'running', runner.state().message);
            pump();
            assert.deepEqual([...runner.video().rgba.subarray(0, 4)], [205, 0, 0, 255]);
            assert.equal(runner.board(), null);
            assert.equal(vm.runtime.circuitBoard, circuitBoard);
            assert.equal(vm.runtime.bwRunBoard, undefined);
            assert.equal(publications, 0);
            assert.deepEqual(advances, []);
            assert.deepEqual(pinWrites, []);
        } finally { runner.destroy(); }
    });
}

test('explicitly wired Z80 ROM still publishes and advances its Circuit board', async t => {
    const {vm, circuitBoard, advances, pinWrites} = circuitFixture();
    const {pump} = frameHost(t);
    const runner = createDebugRunner({vm, targetKind: 'z80', bootMedia: {
        name: 'Wired Z80', bytes: rom, wiredZ80Board: circuitBoard,
        machineConfigZ80: {clockHz: 3_500_000, regions: [{kind: 'rom', start: 0, end: 0x3fff}],
            ports: [{kind: 'latch', name: 'latch', at: 0xfe}]}
    }});
    try {
        await runner.start();
        assert.equal(runner.state().phase, 'running', runner.state().message);
        assert.equal(runner.board(), circuitBoard);
        assert.equal(vm.runtime.bwRunBoard, circuitBoard);
        pump();
        assert.ok(advances.length > 0);
        assert.ok(pinWrites.some(([pin, mode, high]) => pin === 'latch.Q1' && mode === 'pushpull' && high));
    } finally { runner.destroy(); }
    assert.equal(vm.runtime.bwRunBoard, undefined);
});
