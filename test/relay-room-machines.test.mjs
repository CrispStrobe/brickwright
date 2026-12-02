// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {canDownloadGuest, canDownloadGuestOnWeb} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {libraryLicenseUrl, libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {createRelayRoomMachine, relayRoomZip} from '../overlay/scratch-gui/src/lib/bw-machines/relay-room.js';

test('Relay Room is a functional XT guest with a pinned lesson and a user-supplied DOS interpreter', () => {
    const row = libraryMedia.find(item => item.id === 'relay-room-dos');
    assert.equal(row.machine, 'i8086');
    assert.equal(row.freedosGuest, createRelayRoomMachine);
    assert.equal(row.guestPackage.localOnly, true);
    assert.equal(canDownloadGuest(row.id), false);
    assert.equal(canDownloadGuestOnWeb(row.id), false);
    assert.equal(row.guestFile.required, true);
    assert.equal(row.guestFile.optionalWithDownloads, true);
    assert.equal(row.guestFile.url, relayRoomZip);
    assert.match(relayRoomZip, /[a-f0-9]{40}\/projects\/punyinform-zmachine\/relay-room\.zip$/);
    assert.match(libraryLicenseUrl(row), /[a-f0-9]{40}\/projects\/punyinform-zmachine\/README\.md$/);
});

test('Relay Room refuses an invalid boot disk or a cancelled build before fetching the lesson', async () => {
    await assert.rejects(createRelayRoomMachine(new Blob(), undefined, new Blob()), /720k\/x86BOOT\.img/);
    const signal = AbortSignal.abort();
    await assert.rejects(createRelayRoomMachine(new Blob(), signal, new Blob()), {name: 'AbortError'});
});
