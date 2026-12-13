// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readMinixConsolePage} from '../scripts/minix-console-page.mjs';
import artifacts from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json' with {type: 'json'};
import {canDownloadGuest, canDownloadGuestOnWeb, resolveGuestDownloads}
    from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {libraryLicenseUrl, libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {localDosboxMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-dosbox.js';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {captureMinixCompilerDisk, minixCompilerArchive, minixCompilerDisk, openMinixCompilerDisk,
    openMinixSavedCompilerDisk} from '../overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

test('MINIX observes a result and prompt below row 25 within the first console page', () => {
    const video = new Uint8Array(0x4000);
    const writeRow = (offset, line) => {
        for (const [col, char] of [...line].entries()) {
            video[offset + col * 2] = char.charCodeAt(0);
            video[offset + col * 2 + 1] = 0x07;
        }
    };
    writeRow(0, 'MINIX login:');
    writeRow(49 * 160, 'edited-48');
    writeRow(50 * 160, '#');
    writeRow(0x2000, 'second console');
    const target = {readMem: (space, address, length) => {
        assert.equal(space, 'mem');
        assert.equal(address, 0xb8000);
        return video.subarray(0, length);
    }};
    const screen = readMinixConsolePage(target);
    assert.match(screen, /^MINIX login:$/m);
    assert.match(screen, /^edited-48\n#$/m);
    assert.doesNotMatch(screen, /second console/);
    assert.equal(screen.split('\n').length, 51);
});

test('MINIX native C has its own catalog entry and supports desktop download or a local override', async () => {
    const id = 'minix-native-cc';
    const item = libraryMedia.find(row => row.id === id);
    assert.equal(item.machine, 'i80386');
    assert.equal(item.minixNativeCc, true);
    assert.equal(item.guestPackage.url, minixCompilerArchive.url);
    assert.equal(item.guestPackage.localOnly, true);
    assert.match(libraryLicenseUrl(item), /davidgiven\/minix2\/blob\/[0-9a-f]{40}\/LICENSE$/);
    assert.ok(libraryMedia.some(row => row.id === 'minix-2.0'), 'keep the floppy entry');
    assert.equal(canDownloadGuest(id), true);
    assert.equal(canDownloadGuestOnWeb(id), false);
    assert.deepEqual(artifacts.minixNativeCc, minixCompilerArchive);
    const local = new Blob([Uint8Array.of(42)]);
    assert.deepEqual(await resolveGuestDownloads(id, [local], {invoke: assert.fail, artifacts}), [local]);
    await assert.rejects(resolveGuestDownloads(id, [], {artifacts, invoke: async (method, args) => {
        assert.equal(method, 'download_machine_media');
        assert.deepEqual(args, {artifactId: 'minixNativeCc'});
        return new Uint8Array(minixCompilerArchive.size);
    }}), /Download checksum differs/);
});

test('wrong, corrupted and cancelled MINIX media do not reach the gzip decoder', async () => {
    const invalid = {size: 42, arrayBuffer: () => assert.fail('unknown sizes must not be read')};
    await assert.rejects(openMinixCompilerDisk(invalid), /Choose the original MINIX/);
    const badArchive = new Blob([new Uint8Array(minixCompilerArchive.size)]);
    await assert.rejects(openMinixCompilerDisk(badArchive), /MINIX archive checksum differs/);
    await assert.rejects(openMinixCompilerDisk(invalid, AbortSignal.abort()), {name: 'AbortError'});
});

test('an opted-in 386 video launch selects Controller, and generic HDD launches keep their pane behavior', async () => {
    const config = localDosboxMachine({fileName: 'work.img', byteLength: 4 * 17 * 512});
    for (const controllerConsole of [false, true]) {
        await runMachineConfig(config, {
            controllerConsole,
            fetcher: () => ({bytes: new Uint8Array(4 * 17 * 512)}),
            dispatch: detail => {
                assert.equal(detail.machineView, controllerConsole ? 'controller' : undefined);
                assert.equal(detail.widgets[0].source, 'video');
                assert.deepEqual(detail.geometry, {cylinders: 1, heads: 4, sectors: 17});
            }
        });
    }
});

function savedDiskFixture () {
    const bytes = new Uint8Array(minixCompilerDisk.size);
    const header = new DataView(bytes.buffer);
    header.setUint16(510, 0xaa55, true);
    header.setUint8(446, 0x80);
    header.setUint8(450, 0x81);
    header.setUint32(454, 1, true);
    header.setUint32(458, bytes.length / 512 - 1, true);
    header.setUint16(512 + 1024 + 16, 0x2468, true);
    return {bytes, file: {size: bytes.length, arrayBuffer: async () => bytes.buffer}};
}

test('reopen admits the saved raw image only through the explicit MINIX disk picker', async () => {
    const {bytes, file} = savedDiskFixture();
    await assert.rejects(openMinixCompilerDisk(file), /prepared disk checksum differs/);
    const {config, fetcher} = await openMinixSavedCompilerDisk(file);
    assert.deepEqual(config.slots.hdd.geometry, {cylinders: 130, heads: 16, sectors: 63});
    assert.equal(config.widgets[0].config.minixNativeCc, true);
    assert.equal(config.widgets[0].config.diskImageFileName, 'minix204-session.img');
    const launched = fetcher(config.slots.hdd).bytes;
    bytes[512 + 1024 + 16] = 0;
    assert.equal(launched[512 + 1024 + 16], 0x68);
    await assert.rejects(openMinixSavedCompilerDisk(file), /partition layout/);
    await assert.rejects(openMinixSavedCompilerDisk(file, AbortSignal.abort()), {name: 'AbortError'});
});

test('Controller saves the checked ATA snapshot after reaching the MINIX boot monitor', async () => {
    const {bytes} = savedDiskFixture();
    const snapshot = {schema: 'bw.i80386-master-hdd-copy.v1', drive: 'master',
        byteLength: bytes.length, geometry: {cylinders: 130, heads: 16, sectors: 63},
        bytes, sha256: await sha256Hex(bytes)};
    const events = [];
    let line = '#';
    const runner = {
        readMem (space, addr, size) {
            assert.deepEqual([space, addr, size], ['mem', 0xb8000, 4000]);
            const screen = new Uint8Array(size);
            for (const [index, char] of Array.from(line).entries()) screen[index * 2] = char.charCodeAt(0);
            return screen;
        },
        pause () { events.push('pause'); },
        async snapshotAtaMaster () { events.push('snapshot'); return snapshot; }
    };
    await assert.rejects(captureMinixCompilerDisk(runner), /shutdown -h now/);
    assert.deepEqual(events, []);
    line = 'c0d0p0>';
    assert.equal(await captureMinixCompilerDisk(runner), bytes);
    assert.deepEqual(events, ['pause', 'snapshot']);
    snapshot.sha256 = 'f'.repeat(64);
    await assert.rejects(captureMinixCompilerDisk(runner), /saved disk checksum differs/);
    runner.snapshotAtaMaster = async () => ({refused: {reason: 'The current machine changed'}});
    await assert.rejects(captureMinixCompilerDisk(runner), /current machine changed/);
});
