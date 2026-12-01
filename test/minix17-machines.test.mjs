// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {libraryLicenseUrl, libraryMedia, loadLibraryFloppy, localizedMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const item = libraryMedia.find(row => row.id === 'minix-1.7');
const disk = new Uint8Array(1474560);
const digest = createHash('sha256').update(disk).digest('hex');
const testItem = {...item, localFloppy: {...item.localFloppy, sha256: digest}};

test('MINIX XT advertises the pinned original media and low-memory boot instructions', () => {
    assert.equal(item.machine, 'i8086');
    assert.equal(item.license, 'BSD-3-Clause');
    assert.match(item.revision, /^[0-9a-f]{40}$/);
    const base = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/minix-1.7/`;
    assert.equal(libraryLicenseUrl(item), base + 'LICENSE');
    assert.equal(item.localFloppy.url, base + 'minix17.img');
    assert.equal(item.localFloppy.sha256, 'a582fdffd79045b8ff3d1be2a1b35e5f83fa69a99bac444c919097b6409bf359');
    for (const locale of ['en', 'de']) {
        assert.match(localizedMedia(item, locale).summary, /Esc.*rootdev=fd0.*boot.*010196120000.*root/);
    }
});

test('MINIX XT boots the verified hosted floppy or an explicit local copy', async context => {
    const fetch = context.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, item.localFloppy.url);
        return new Response(disk);
    });
    const media = [await loadLibraryFloppy(testItem), await loadLibraryFloppy(testItem, new Blob([disk]))];
    assert.equal(fetch.mock.callCount(), 1);
    for (const {config, fetcher} of media) {
        assert.deepEqual(config.slots.floppy.geometry, {cylinders: 80, heads: 2, sectors: 18, bytesPerSector: 512});
        await runMachineConfig(config, {fetcher, dispatch (detail) {
            assert.equal(detail.kind, 'i8086');
            assert.equal(detail.slotId, 'floppy');
            assert.ok(detail.widgets.some(widget => widget.source === 'video'));
            assert.deepEqual(detail.bytes, disk);
        }});
    }
});

test('MINIX XT rejects damaged stock images before launch', async context => {
    context.mock.method(globalThis, 'fetch', async () => new Response(Uint8Array.of(42)));
    await assert.rejects(loadLibraryFloppy(item), /sha256 mismatch/);
    await assert.rejects(loadLibraryFloppy(item, new Blob([disk])), /checksum differs/);
});
