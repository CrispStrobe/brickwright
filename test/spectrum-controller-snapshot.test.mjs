import test from 'node:test';
import assert from 'node:assert/strict';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {Z80Machine} from 'bw-board/z80-machine.js';
import {loadZ80, parseZ80} from 'bw-board/zx-z80file.js';

const rom = new Uint8Array(16384);
// Write a known value through the guest CPU, then wait at a stable address.
rom.set([0x3e, 0x42, 0x32, 0, 0x80, 0x76]);
const boot = kind => ({
    name: kind,
    spectrum: {kind, entries: kind === 'zx128' ? {rom0: rom, rom1: rom} : {rom}}
});

test('the Spectrum runner captures guest RAM and refuses retired sessions', async () => {
    let next;
    const before = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
    globalThis.requestAnimationFrame = fn => { next = fn; return 1; };
    globalThis.cancelAnimationFrame = () => { next = null; };
    let ownsRunner = true;
    const runner = createDebugRunner({targetKind: 'z80', bootMedia: boot('zx48'), ownsRunner: () => ownsRunner});
    try {
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused');
        const capture = runner.captureSpectrumSnapshot;
        assert.throws(capture, /run past reset/);

        await runner.start();
        const now = performance.now();
        for (let frame = 1; frame <= 4; frame++) next(now + frame * 17);
        const snapshot = capture();
        assert.equal(parseZ80(snapshot).version, 1);
        const restored = new Z80Machine({ula: true}, {});
        loadZ80(restored, snapshot);
        assert.equal(restored.mem[0x8000], 0x42);
        assert.equal(restored.cpu.a, 0x42);
        assert.deepEqual(capture(), snapshot);

        ownsRunner = false;
        assert.throws(capture, /session has ended/, 'a retained screen cannot save a deselected runner');
        runner.destroy();
        assert.throws(capture, /session has ended/);
    } finally {
        runner.destroy();
        [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = before;
    }
});

test('the Spectrum runner captures 128K snapshots at reset and never offers the callback on a generic Z80', async () => {
    const spectrum = createDebugRunner({targetKind: 'z80', bootMedia: boot('zx128')});
    const generic = createDebugRunner({targetKind: 'z80', bootMedia: {name: 'Z80 ROM', bytes: rom}});
    try {
        await spectrum.start({paused: true});
        const snapshot = parseZ80(spectrum.captureSpectrumSnapshot());
        assert.equal(snapshot.is128, true);
        assert.equal(snapshot.regs.pc, 0);
        await generic.start({paused: true});
        assert.equal(generic.state().phase, 'paused');
        assert.equal(generic.captureSpectrumSnapshot, undefined);
    } finally {
        spectrum.destroy();
        generic.destroy();
    }
});
