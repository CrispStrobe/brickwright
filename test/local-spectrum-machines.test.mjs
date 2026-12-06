// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {readLocalSpectrum} from '../overlay/scratch-gui/src/lib/bw-machines/local-spectrum.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';

const tape = Uint8Array.of(3, 0, 0xff, 0x42, 0xbd);
const tapeFile = new File([tape], 'lesson.tap');
const romBytes = new Uint8Array(16384);
const editorRom = new Uint8Array(16384);
// At reset, select ROM page 1 using port $7FFD; execution resumes at address 7.
editorRom.set([0x01, 0xfd, 0x7f, 0x3e, 0x10, 0xed, 0x79]);
// Paint a red border then halt. 48K starts at zero and 128K continues at seven.
const borderProgram = [0x3e, 0x02, 0xd3, 0xfe, 0x76];
romBytes.set(borderProgram);
romBytes.set(borderProgram, 7);
const rom = new File([romBytes], 'basic.rom');
const editor = new File([editorRom], 'editor.rom');
const localItems = libraryMedia.filter(item => item.localSpectrum);
const [spectrum48, spectrum128] = localItems;

test('the local Spectrum entries require the right ROM files and make tape optional', () => {
    assert.deepEqual(localItems.map(item => item.machine), ['zx48', 'zx128']);
    assert.deepEqual(spectrum48.guestFiles.filter(input => input.required).map(input => input.slot), ['rom']);
    assert.deepEqual(spectrum128.guestFiles.filter(input => input.required).map(input => input.slot), ['rom0', 'rom1']);
    assert.equal(spectrum128.guestFiles.at(-1).accept, '.tap');
});

for (const [item, files] of [[spectrum48, [rom, tapeFile]], [spectrum128, [editor, rom, tapeFile]]]) {
    test(`local ${item.machine} files boot through Machines and publish the guest picture`, async t => {
        const {config, fetcher} = await readLocalSpectrum(item, files);
        const {mode, activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
        assert.equal(mode, 'functional');
        assert.equal(detail.spectrum.kind, item.machine);
        assert.deepEqual(detail.spectrum.entries, item.machine === 'zx48'
            ? {rom: romBytes, tape} : {rom0: editorRom, rom1: romBytes, tape});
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
            const frame = runner.video();
            assert.deepEqual([...frame.rgba.subarray(0, 4)], [205, 0, 0, 255]);
        } finally { runner.destroy(); }
    });
}

test('missing ROMs, incomplete tapes and cancelled selection never create a launch', async () => {
    await assert.rejects(readLocalSpectrum(spectrum128, [editor]), /ROM1 needs a 16 KiB/);
    await assert.rejects(readLocalSpectrum(spectrum48, [new File(['short'], 'boot.rom')]), /16 KiB/);
    await assert.rejects(readLocalSpectrum(spectrum48, [rom, new File([tape, Uint8Array.of(4, 0)], 'cut.tap')]),
        /complete Spectrum TAP/);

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
