// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {readOpenSeMedia} from '../overlay/scratch-gui/src/lib/bw-machines/opense-basic.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const item = libraryMedia.find(entry => entry.id === 'opense-basic');
const rom = new Uint8Array(0x4000);
const asFile = (bytes, name) => new File([bytes], name);

test('the OpenSE BASIC catalog requires the verified ROM and offers an optional TAP', async () => {
    assert.equal(item.machine, 'zx48');
    assert.equal(item.localRom.sha256, '7038f98c22105a03d8416f213fab0b53a248405bbb7e351366f0a7158cae4815');
    assert.equal(item.guestFiles[0].required, true);
    assert.equal(item.guestFiles[1].accept, '.tap');
    assert.ok(!item.guestFiles[1].required);
    await assert.rejects(readOpenSeMedia(item, []), /16 KiB/);
    await assert.rejects(readOpenSeMedia(item, [asFile(rom, 'wrong.rom')]), /checksum differs/);
});

test('the Machines launch delivers the local Spectrum ROM, optional tape and Controller video', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const tape = Uint8Array.of(3, 0, 0xff, 0, 0xff);
    const romFile = asFile(rom, 'opense.rom');
    const tapeFile = asFile(tape, 'lesson.tap');

    for (const files of [[romFile], [romFile, tapeFile]]) {
        const {config, fetcher} = await readOpenSeMedia(candidate, files);
        const launches = [];
        const {mode} = await runMachineConfig(config, {fetcher, dispatch: detail => launches.push(detail)});
        assert.equal(mode, 'functional');
        assert.equal(launches.length, 1);
        const [launch] = launches;
        assert.equal(launch.kind, 'z80');
        assert.equal(launch.spectrum.kind, 'zx48');
        assert.deepEqual(launch.spectrum.entries.rom, rom);
        assert.deepEqual(launch.spectrum.entries.tape, files.length === 2 ? tape : undefined);
        assert.deepEqual(launch.widgets.find(widget => widget.source === 'video').config, {width: 288, height: 224});
    }

    await assert.rejects(readOpenSeMedia(candidate, [romFile, asFile([], 'empty.tap')]), /non-empty/);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(readOpenSeMedia(candidate, [romFile], controller.signal), {name: 'AbortError'});
});
