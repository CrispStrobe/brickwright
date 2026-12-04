// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readMinixConsolePage} from '../scripts/minix-console-page.mjs';
import artifacts from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json' with {type: 'json'};
import {canDownloadGuest, canDownloadGuestOnWeb, resolveGuestDownloads}
    from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {libraryLicenseUrl, libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {localDosboxMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-dosbox.js';
import {minixCompilerArchive, openMinixCompilerDisk}
    from '../overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js';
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
