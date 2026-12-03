// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createBerkeleyLogo53Machine} from '../overlay/scratch-gui/src/lib/bw-machines/berkeley-logo.js';
import {canDownloadGuest, canDownloadGuestOnWeb} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';

test('the AT Logo entry requires the publisher archive and keeps the XT source route', () => {
    const at = libraryMedia.find(item => item.id === 'berkeley-logo53-dos');
    const xt = libraryMedia.find(item => item.id === 'berkeley-logo-dos');
    assert.equal(at.machine, 'i80386');
    assert.equal(at.guestPackage.localOnly, true);
    assert.equal(at.guestPackage.accept, '.exe');
    assert.match(at.guestPackage.url, /berkeley\.edu\/.*\/blogo\.exe$/);
    assert.equal(canDownloadGuest(at.id), false);
    assert.equal(canDownloadGuestOnWeb(at.id), false);
    assert.equal(xt.machine, 'i8086');
    assert.equal(typeof xt.readGuestCode, 'function');
});

test('missing, short and changed Logo archives fail before boot media is touched', async () => {
    const floppy = {get size () { assert.fail('invalid Logo archive tried to open FreeDOS'); }};
    await assert.rejects(createBerkeleyLogo53Machine(floppy), /Choose the official Berkeley Logo/);
    await assert.rejects(createBerkeleyLogo53Machine(floppy, undefined, new Blob([new Uint8Array(16)])),
        /Choose the official Berkeley Logo/);
    await assert.rejects(createBerkeleyLogo53Machine(floppy, undefined, new Blob([new Uint8Array(1116327)])),
        /archive checksum differs/);
});

test('the Machines handler passes its selected file and rejects a cancelled launch before reading it', async () => {
    const at = libraryMedia.find(item => item.id === 'berkeley-logo53-dos');
    const archive = {get size () { assert.fail('cancelled launch read the archive'); }};
    const signal = AbortSignal.abort();
    await assert.rejects(at.freedosGuest(undefined, signal, archive), {name: 'AbortError'});
    const selected = new Blob([new Uint8Array(1116327)]);
    await assert.rejects(at.freedosGuest(undefined, undefined, selected), /archive checksum differs/);
});
