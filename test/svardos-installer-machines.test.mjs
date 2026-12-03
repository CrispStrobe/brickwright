// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import JSZip from 'jszip';
import {libraryLicenseUrl, libraryMedia, loadLibraryFloppy, localizedMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const item = libraryMedia.find(row => row.id === 'svardos-installer');
const floppy = item.localFloppy;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('SvarDOS exposes an original publisher media entry for the functional AT', () => {
    assert.equal(item.machine, 'i80386');
    assert.match(libraryLicenseUrl(item), /\/[0-9a-f]{40}\/projects\/svardos\/README\.md$/);
    assert.deepEqual([floppy.cylinders, floppy.sectors], [80, 18]);
    assert.match(floppy.url, /svardos\.org\/download\/20250427\/svardos-20250427-floppy-1\.44M\.zip$/);
    assert.equal(floppy.file, undefined);
    assert.equal(floppy.nativeArtifact, undefined);
    assert.equal(floppy.archive.size, 1350716);
    assert.equal(floppy.archive.member, 'svdos-1.44M-disk-1.img');
    assert.equal(floppy.archive.sha256, '3a648ab160167d0e5cc96db35d3bef487c5995a9da93f1262be02ec5c1aca6dd');
    assert.equal(floppy.sha256, '4db7fcab7388909d8e1d1cd4433f30d96cf3740ae363c889243e9f39bcdccda5');
    assert.match(localizedMedia(item, 'en').summary, /Save image.*Esc.*VER or DIR INSTALL\.COM/);
});

test('SvarDOS ZIP and raw images go through checksum verification and the named 386 boot', async context => {
    context.mock.method(globalThis, 'fetch', assert.fail);
    await assert.rejects(loadLibraryFloppy(item), /Choose the original/);
    const disk = new Uint8Array(1474560);
    disk.set([0x55, 0xaa], 510);
    const archive = await new JSZip().file(floppy.archive.member, disk)
        .generateAsync({type: 'uint8array', compression: 'DEFLATE'});
    const synthetic = {...item, localFloppy: {...floppy, sha256: sha(disk),
        archive: {...floppy.archive, size: archive.length, sha256: sha(archive)}}};
    const damaged = archive.slice();
    damaged[0] ^= 0xff;
    await assert.rejects(loadLibraryFloppy(synthetic, new Blob([damaged])), /ZIP checksum differs/);
    await assert.rejects(loadLibraryFloppy(item, new Blob([disk])), /boot sector differs/);
    const wrongMember = {...item, localFloppy: {...synthetic.localFloppy, sha256: item.localFloppy.sha256,
        verifySaved: () => assert.fail('Only raw images may use saved-floppy verification')}};
    await assert.rejects(loadLibraryFloppy(wrongMember, new Blob([archive])), /checksum differs/);
    for (const file of [archive, disk]) {
        const {config, fetcher} = await loadLibraryFloppy(synthetic, new Blob([file]));
        assert.equal(config.nativeBlocks, false);
        const result = await runMachineConfig(config, {fetcher, dispatch (detail) {
            assert.equal(detail.kind, 'i80386');
            assert.equal(detail.machinePreset, 'freedos-vga');
            assert.equal(detail.slotId, 'floppy');
            assert.deepEqual(detail.bytes, disk);
            assert.ok(detail.widgets.some(widget => widget.source === 'video'));
        }});
        assert.equal(result.mode, 'functional');
    }
});
