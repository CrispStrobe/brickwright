// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import JSZip from 'jszip';
import {libraryLicenseUrl, libraryMedia, loadLibraryFloppy} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const entries = ['edr-dos-xt', 'edr-dos-at'].map(id => libraryMedia.find(item => item.id === id));
const artifacts = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json', import.meta.url)));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

test('XT and AT share one reviewed publisher ZIP for native and browser launches', () => {
    assert.deepEqual(entries.map(row => row.machine), ['i8086', 'i80386']);
    for (const entry of entries) {
        const {nativeArtifact, archive, file, hostedArchive, cylinders, sectors} = entry.localFloppy;
        assert.match(libraryLicenseUrl(entry), /\/projects\/edr-dos\/README\.md$/);
        assert.equal(file, 'edrdos_20260309_image.zip');
        assert.equal(hostedArchive, true);
        assert.equal(typeof entry.localFloppy.verifySaved, 'function');
        assert.match(entry.revision, /^[0-9a-f]{40}$/);
        assert.equal(cylinders * 2 * sectors * 512, 1474560);
        const artifact = artifacts[nativeArtifact];
        assert.equal(artifact.size, archive.size);
        assert.equal(artifact.sha256, archive.sha256);
        assert.match(artifact.url, /github\.com\/SvarDOS\/edrdos\/releases\/download\/v20260309\//);
    }
});

const disk = new Uint8Array(1474560);
disk.set([0x55, 0xaa], 510);
async function syntheticMedia (entry) {
    const archive = await new JSZip().file('edrdos.img', disk).generateAsync({type: 'uint8array', compression: 'DEFLATE'});
    const spec = {size: archive.length, sha256: digest(archive)};
    const {localFloppy} = entry;
    return {
        archive, item: {...entry, localFloppy: {...localFloppy, sha256: digest(disk), archive: {...localFloppy.archive, ...spec}}},
        artifacts: {[localFloppy.nativeArtifact]: spec}
    };
}

test('EDR-DOS resolves the same original ZIP through desktop and local routes', async () => {
    for (const entry of entries) {
        const {item, archive, artifacts} = await syntheticMedia(entry);
        const requests = [];
        const desktop = await loadLibraryFloppy(item, null, null, {artifacts, async invoke (cmd, detail) {
            requests.push({cmd, detail});
            return archive;
        }});
        const local = await loadLibraryFloppy(item, new Blob([archive]), null, {invoke: assert.fail});
        assert.deepEqual(requests, [{cmd: 'download_machine_media', detail: {artifactId: 'edrdos20260309'}}]);
        for (const media of [desktop, local]) {
            const result = await runMachineConfig(media.config, {fetcher: media.fetcher, dispatch (detail) {
                assert.equal(detail.kind, entry.machine);
                assert.equal(detail.slotId, 'floppy');
                assert.deepEqual(detail.bytes, disk);
            }});
            assert.equal(result.mode, 'functional');
        }
    }
});

test('EDR-DOS rejects an altered ZIP, archive member or cancelled desktop fetch', async () => {
    const {item, archive, artifacts} = await syntheticMedia(entries[0]);
    const damaged = archive.slice();
    damaged[0] ^= 0xff;
    await assert.rejects(loadLibraryFloppy(item, null, null, {artifacts, invoke: async () => damaged}), /Download checksum differs/);
    const wrongDisk = {...item, localFloppy: {...item.localFloppy, sha256: '0'.repeat(64)}};
    await assert.rejects(loadLibraryFloppy(wrongDisk, new Blob([archive])), /checksum differs/i);
    const cancel = new AbortController();
    await assert.rejects(loadLibraryFloppy(item, null, cancel.signal, {artifacts, async invoke () {
        cancel.abort();
        return archive;
    }}), {name: 'AbortError'});
});

test('web Run verifies the hosted EDR-DOS ZIP and honors local input and cancellation', async t => {
    const {item, archive} = await syntheticMedia(entries[0]);
    const controller = new AbortController();
    const fetch = t.mock.method(globalThis, 'fetch', async (url, {signal}) => {
        assert.equal(signal, controller.signal);
        const hosted = new URL(url);
        assert.equal(hosted.origin, 'https://raw.githubusercontent.com');
        assert.equal(hosted.pathname, `/CrispStrobe/brickwright-media-lab/${item.revision}/projects/edr-dos/edrdos_20260309_image.zip`);
        return new Response(archive);
    });
    const first = await loadLibraryFloppy(item, null, controller.signal);
    assert.deepEqual(first.fetcher(first.config.slots.floppy).bytes, disk);
    assert.equal(fetch.mock.callCount(), 1);
    await loadLibraryFloppy(item, new Blob([archive]), controller.signal);
    assert.equal(fetch.mock.callCount(), 1);

    const wrongDisk = {...item, localFloppy: {...item.localFloppy, sha256: '0'.repeat(64)}};
    await assert.rejects(loadLibraryFloppy(wrongDisk, null, controller.signal), /checksum differs/i);
    const wrongArchive = {...item, localFloppy: {...item.localFloppy,
        archive: {...item.localFloppy.archive, sha256: '0'.repeat(64)}}};
    await assert.rejects(loadLibraryFloppy(wrongArchive, null, controller.signal), /sha256 mismatch/i);

    controller.abort();
    await assert.rejects(loadLibraryFloppy(item, null, controller.signal), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 3);
});

test('saved floppy selection stays local and refuses a different boot sector or disk size', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', assert.fail);
    for (const entry of entries) {
        const invoke = t.mock.fn(assert.fail);
        const desktop = {invoke, artifacts};
        await assert.rejects(loadLibraryFloppy(entry, new Blob([disk]), undefined, desktop), /boot sector differs/);
        await assert.rejects(loadLibraryFloppy(entry, new Blob([disk.subarray(0, 737280)]), undefined, desktop),
            /Choose the original/);
        const signal = AbortSignal.abort();
        await assert.rejects(loadLibraryFloppy(entry, new Blob([disk]), signal, desktop), {name: 'AbortError'});
        assert.equal(invoke.mock.callCount(), 0);
    }
    assert.equal(fetch.mock.callCount(), 0);
});
