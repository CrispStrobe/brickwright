import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {Z80Machine} from 'bw-board/z80-machine.js';
import {loadZ80, parseZ80} from 'bw-board/zx-z80file.js';
import {zxScreenText} from 'bw-board/zx-ula.js';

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

test('a 48K snapshot taken at reset restores through the Spectrum boot media slot', async () => {
    const original = createDebugRunner({targetKind: 'z80', bootMedia: boot('zx48')});
    let reopened;
    try {
        await original.start({paused: true});
        assert.equal(original.state().phase, 'paused');
        const captured = original.captureSpectrumSnapshot();
        const snapshot = parseZ80(captured);
        assert.equal(snapshot.version, 2);
        assert.equal(snapshot.is128, false);
        assert.equal(snapshot.regs.pc, 0);

        const media = boot('zx48');
        media.spectrum.entries.snapshot = captured;
        reopened = createDebugRunner({targetKind: 'z80', bootMedia: media});
        await reopened.start({paused: true});
        assert.equal(reopened.state().phase, 'paused');
        assert.deepEqual(reopened.captureSpectrumSnapshot(), captured);
    } finally {
        reopened?.destroy();
        original.destroy();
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

const openSeRomPath = process.env.BW_TEST_OPENSE_ROM;
test('OpenSE BASIC restores the Controller screen and accepts another command after a cold launch', {
    skip: !openSeRomPath && 'set BW_TEST_OPENSE_ROM to the Media Lab OpenSE BASIC ROM'
}, async t => {
    const firmware = await readFile(openSeRomPath);
    assert.equal(createHash('sha256').update(firmware).digest('hex'),
        '7038f98c22105a03d8416f213fab0b53a248405bbb7e351366f0a7158cae4815');
    const previous = [globalThis.window, globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
    globalThis.window = new EventTarget();
    globalThis.requestAnimationFrame = () => 1;
    globalThis.cancelAnimationFrame = () => {};
    t.after(() => {
        [globalThis.window, globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = previous;
    });

    const bootMachine = async snapshot => {
        const entries = {rom: firmware};
        if (snapshot) entries.snapshot = snapshot;
        const runner = createDebugRunner({targetKind: 'z80', bootMedia: {
            name: 'OpenSE BASIC',
            spectrum: {kind: 'zx48', entries}
        }});
        t.after(() => runner.destroy());
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused');
        return runner;
    };
    const screen = runner => {
        const {mem48k} = parseZ80(runner.captureSpectrumSnapshot());
        const memory = new Uint8Array(0x10000);
        memory.set(firmware);
        memory.set(mem48k, 0x4000);
        return zxScreenText(memory).join('\n');
    };
    const print = (runner, digits) => {
        const target = window.__benchTarget;
        for (const key of ['p', 'r', 'i', 'n', 't', 'space', ...digits, 'enter']) {
            runner.setSpectrumKeys([key]);
            target.runFor(90_000_000);
            runner.setSpectrumKeys([]);
            target.runFor(90_000_000);
        }
        target.runFor(300_000_000);
    };

    const original = await bootMachine();
    window.__benchTarget.run();
    window.__benchTarget.runFor(4_200_000_000);
    assert.match(screen(original), /Nine Tiles Networks Ltd/);
    print(original, '42');
    const before = screen(original);
    assert.match(before, /^42$/m);
    const captured = original.captureSpectrumSnapshot();
    original.destroy();

    const reopened = await bootMachine(captured);
    assert.deepEqual([reopened.video().width, reopened.video().height], [288, 224]);
    assert.equal(screen(reopened), before);
    window.__benchTarget.run();
    print(reopened, '87');
    assert.match(screen(reopened), /^87$/m);
});
