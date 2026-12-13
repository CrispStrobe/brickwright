// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {readLocalSpectrum} from '../overlay/scratch-gui/src/lib/bw-machines/local-spectrum.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {Z80Machine} from 'bw-board/z80-machine.js';
import {saveSNA128} from 'bw-board/zx-sna.js';
import {saveZ80} from 'bw-board/zx-z80file.js';

const tape = Uint8Array.of(3, 0, 0xff, 0x42, 0xbd);
const tapeFile = new File([tape], 'lesson.tap');
const tzxHeader = Uint8Array.of(...Buffer.from('ZXTape!'), 0x1a, 1, 20);
const tzx = Uint8Array.of(...tzxHeader, 0x10, 0xe8, 3, ...tape);
const tzxFile = new File([tzx], 'lesson.TZX');
const romBytes = new Uint8Array(16384);
const editorRom = new Uint8Array(16384);
// At reset, select ROM page 1 using port $7FFD; execution resumes at address 7.
editorRom.set([0x01, 0xfd, 0x7f, 0x3e, 0x10, 0xed, 0x79]);
// The 48K reset jumps to the same entry reached after the 128K ROM switch.
romBytes.set([0xc3, 0x07, 0x00]);
romBytes.set([
    0xf3,                    // DI
    0x3e, 0xff, 0x37,        // LD A,$FF and SCF for LD-BYTES
    0xdd, 0x21, 0x00, 0x90,  // LD IX,$9000
    0x11, 0x01, 0x00,        // LD DE,1
    0xcd, 0x56, 0x05,        // CALL $0556
    0x3a, 0x00, 0x90,        // LD A,($9000)
    0xd3, 0xfe, 0x76         // OUT ($FE),A and HALT
], 7);
romBytes[0x0556] = 0xc9; // RET when no tape trap is active.
const rom = new File([romBytes], 'basic.rom');
const editor = new File([editorRom], 'editor.rom');
const localItems = libraryMedia.filter(item => item.localSpectrum);
const [spectrum48, spectrum128] = localItems;

test('the local Spectrum entries require the right ROM files and make tape and snapshot optional', () => {
    assert.deepEqual(localItems.map(item => item.machine), ['zx48', 'zx128']);
    assert.deepEqual(spectrum48.guestFiles.filter(input => input.required).map(input => input.slot), ['rom']);
    assert.deepEqual(spectrum128.guestFiles.filter(input => input.required).map(input => input.slot), ['rom0', 'rom1']);
    for (const item of localItems) {
        assert.deepEqual(item.guestFiles.filter(input => !input.required).map(({slot, accept}) => ({slot, accept})), [
            {slot: 'tape', accept: '.tap,.tzx'},
            {slot: 'snapshot', accept: '.sna,.z80'}
        ]);
    }
});

for (const [item, files, expectedTape] of [
    [spectrum48, [rom, tapeFile], tape],
    [spectrum128, [editor, rom, tzxFile], tzx]
]) {
    test(`local ${item.machine} files boot through Machines, read the tape and publish the guest picture`, async t => {
        const {config, fetcher} = await readLocalSpectrum(item, files);
        const {mode, activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
        assert.equal(mode, 'functional');
        assert.equal(detail.spectrum.kind, item.machine);
        assert.deepEqual(detail.spectrum.entries, item.machine === 'zx48'
            ? {rom: romBytes, tape: expectedTape} : {rom0: editorRom, rom1: romBytes, tape: expectedTape});
        assert.deepEqual(detail.widgets.find(widget => widget.source === 'video').config, {width: 288, height: 224});

        const previous = globalThis.window;
        globalThis.window = new EventTarget();
        t.after(() => {
            if (previous === undefined) delete globalThis.window;
            else globalThis.window = previous;
        });
        const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia});
        try {
            await runner.start({paused: true});
            assert.equal(runner.state().phase, 'paused', runner.state().message);
            const target = window.__benchTarget;
            target.run();
            target.runFor(200_000_000);
            assert.deepEqual(target.readMem('mem', 0x9000, 1), Uint8Array.of(0x42));
            const frame = runner.video();
            assert.deepEqual([...frame.rgba.subarray(0, 4)], [205, 0, 0, 255]);
        } finally { runner.destroy(); }
    });
}

for (const [item, roms, format] of [[spectrum48, [rom], 'Z80'], [spectrum128, [editor, rom], 'SNA']]) {
    test(`local ${item.machine} restores a named ${format} alongside a TZX`, async t => {
        const is128 = item.machine === 'zx128';
        const source = new Z80Machine(is128 ? {zx128: true} : {ula: true}, {});
        if (is128) source._setBank(0x15); // BASIC ROM, with aliased RAM bank 5.
        source.cpu.pc = 0x8100;
        source.cpu.sp = 0xf000;
        source.mem.set(romBytes.subarray(7, 27), 0x8100);
        const snapshot = is128 ? saveSNA128(source) : saveZ80(source);
        const {config, fetcher} = await readLocalSpectrum(item, [
            ...roms, tzxFile, new File([snapshot], `saved.${format}`)
        ]);
        const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
        assert.equal(detail.spectrum.snapshotFormat, format.toLowerCase());

        const previous = globalThis.window;
        globalThis.window = new EventTarget();
        const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia});
        t.after(() => {
            runner.destroy();
            if (previous === undefined) delete globalThis.window;
            else globalThis.window = previous;
        });
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused', runner.state().message);
        const target = window.__benchTarget;
        assert.equal(target.regs().pc, 0x8100);
        target.run();
        target.runFor(200_000_000);
        assert.deepEqual(target.readMem('mem', 0x9000, 1), Uint8Array.of(0x42));
        assert.deepEqual([...runner.video().rgba.subarray(0, 4)], [205, 0, 0, 255]);
    });
}

const launchInvalidLocalMedia = async (item, files) => {
    const {config, fetcher} = await readLocalSpectrum(item, files);
    return runMachineConfig(config, {fetcher, dispatch: () => assert.fail('invalid media launched')});
};

test('invalid optional local Spectrum files are rejected before launch', async () => {
    await assert.rejects(launchInvalidLocalMedia(spectrum128, [editor, rom, new File([tzxHeader], 'empty.TZX')]),
        /no standard-speed data/i);
    await assert.rejects(readLocalSpectrum(spectrum48, [rom, undefined, new File([], 'empty.z80')]),
        /non-empty Spectrum snapshot/);
    await assert.rejects(launchInvalidLocalMedia(spectrum128, [editor, rom, undefined, new File(['bad'], 'invalid.SNA')]),
        /unsupported \.SNA snapshot size/i);
    const wide = saveSNA128(new Z80Machine({zx128: true}, {}));
    await assert.rejects(launchInvalidLocalMedia(spectrum48, [rom, undefined, new File([wide], 'wide.sna')]),
        /128K \.SNA requires a zx128/);
});

test('missing ROMs, incomplete tapes and cancelled selection never create a launch', async () => {
    await assert.rejects(readLocalSpectrum(spectrum128, [editor]), /ROM1 needs a 16 KiB/);
    await assert.rejects(readLocalSpectrum(spectrum48, [new File(['short'], 'boot.rom')]), /16 KiB/);
    await assert.rejects(launchInvalidLocalMedia(spectrum48, [rom, new File([tape, Uint8Array.of(4, 0)], 'cut.tap')]),
        /Spectrum TAP block 2 is truncated/);

    const abort = new AbortController();
    const cancelledRom = {
        size: rom.size,
        async arrayBuffer() {
            abort.abort();
            return rom.arrayBuffer();
        }
    };
    await assert.rejects(readLocalSpectrum(spectrum48, [cancelledRom], abort.signal), {name: 'AbortError'});
    const {config} = await readLocalSpectrum(spectrum48, [rom]);
    assert.deepEqual(Object.keys(config.slots), ['rom']);
});

test('local Spectrum tape intake reports which TAP block has a bad checksum', async () => {
    const badBlock = Uint8Array.of(3, 0, 0xff, 0x42, 0);
    for (const [item, roms] of [[spectrum48, [rom]], [spectrum128, [editor, rom]]]) {
        const firstBad = new File([badBlock, tape], 'first-bad.tap');
        const secondBad = new File([tape, badBlock], 'second-bad.tap');
        await assert.rejects(launchInvalidLocalMedia(item, [...roms, firstBad]), /TAP block 1.*bad checksum/);
        await assert.rejects(launchInvalidLocalMedia(item, [...roms, secondBad]), /TAP block 2.*bad checksum/);
    }
});

test('Spectrum intake: missing 128K ROM bank is reported before opening the other bank', async () => {
    let reads = 0;
    const first = {size: editor.size, arrayBuffer() { reads++; return editor.arrayBuffer(); }};
    await assert.rejects(readLocalSpectrum(spectrum128, [first]), /ROM1 needs a 16 KiB/);
    assert.equal(reads, 0);
});

test('Spectrum intake: opening with no selected files reports the required ROM', async () => {
    await assert.rejects(readLocalSpectrum(spectrum48), /ROM needs a 16 KiB/);
});

test('Spectrum intake: empty or unreadable companions fail before the ROM read', async () => {
    let reads = 0;
    const first = {size: rom.size, arrayBuffer() { reads++; return rom.arrayBuffer(); }};
    await assert.rejects(readLocalSpectrum(spectrum48, [first, new Blob()]), /non-empty Spectrum tape/);
    await assert.rejects(readLocalSpectrum(spectrum48, [first, {size: 5}]), /readable Spectrum tape/);
    assert.equal(reads, 0);
});

test('Spectrum intake: optional file sizes are validated before file I/O', async () => {
    let reads = 0;
    for (const size of [-1, NaN, 0.5, '5']) {
        const bad = {size, arrayBuffer() { reads++; return tapeFile.arrayBuffer(); }};
        await assert.rejects(readLocalSpectrum(spectrum48, [rom, bad]), /non-empty Spectrum tape/);
    }
    assert.equal(reads, 0);
});

test('Spectrum intake: replacement file metadata cannot silently change the selected size', async () => {
    const changed = {size: tape.length - 1, name: 'changed.tap', arrayBuffer() {
        this.size = tape.length;
        return tapeFile.arrayBuffer();
    }};
    await assert.rejects(readLocalSpectrum(spectrum48, [rom, changed]), /tape file size changed/);
});

test('Spectrum intake: a file reader cannot substitute an array length for a ROM buffer', async () => {
    await assert.rejects(readLocalSpectrum(spectrum48, [{size: rom.size, arrayBuffer: () => rom.size}]),
        /rom file did not return an ArrayBuffer/);
});

test('Spectrum intake: an unreadable volume reports the failing Spectrum file and preserves its cause', async () => {
    const error = new Error('device disappeared');
    const chosen = {size: tape.length, arrayBuffer() { throw error; }};
    await assert.rejects(readLocalSpectrum(spectrum48, [rom, chosen]), failure =>
        /Could not read the selected Spectrum tape file/.test(failure.message) && failure.cause === error);
});

test('Spectrum intake: a late read error after cancellation cannot replace the abort reason', async () => {
    const controller = new AbortController();
    const reason = new Error('selection closed');
    const obsolete = {size: rom.size, arrayBuffer() {
        controller.abort(reason);
        throw new Error('obsolete file handle');
    }};
    await assert.rejects(readLocalSpectrum(spectrum48, [obsolete], controller.signal), error => error === reason);
});

test('Spectrum intake: a prepared selection rejects cancelled or stale references', async () => {
    const {config, fetcher} = await readLocalSpectrum(spectrum48, [rom]);
    const reason = new Error('launch retired');
    assert.throws(() => fetcher(config.slots.rom, {signal: AbortSignal.abort(reason)}), error => error === reason);
    assert.throws(() => fetcher({url: 'local-media:spectrum.tape.tzx'}), /media is no longer selected.*tape\.tzx/);
});

test('Spectrum intake: mutating one launch does not change the prepared files for the next launch', async () => {
    const {config, fetcher} = await readLocalSpectrum(spectrum48, [rom, tapeFile]);
    const first = await runMachineConfig(config, {fetcher, dispatch () {}});
    first.detail.spectrum.entries.rom[0] = 0;
    first.detail.spectrum.entries.tape.fill(0);
    const second = await runMachineConfig(config, {fetcher, dispatch () {}});
    assert.deepEqual(second.detail.spectrum.entries.rom, romBytes);
    assert.deepEqual(second.detail.spectrum.entries.tape, tape);
});
