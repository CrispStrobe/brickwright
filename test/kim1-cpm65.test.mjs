// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {kim1CpmProfiles, loadKim1CpmMedia, readKim1CpmArchive} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';

test('CP/M-65 declares a separate pinned upstream archive and device for each drive', () => {
    assert.deepEqual(kim1CpmProfiles.map(({id, mount}) => ({id, mount})), [
        {id: 'sdcard', mount: 'mountSD'},
        {id: 'sdshield', mount: 'mountCorshamDisk'},
        {id: 'k1013', mount: 'mountK1013'}
    ]);
    for (const profile of kim1CpmProfiles) {
        assert.equal(profile.url, 'https://github.com/davidgiven/cpm65/releases/download/dev/kim-1-' + profile.id + '.zip');
        assert.match(profile.sha256, /^[a-f0-9]{64}$/);
    }
});

test('wrong profile and same-size corrupted archive fail before boot', async () => {
    const [spi, corsham] = kim1CpmProfiles;
    const file = new Blob([new Uint8Array(corsham.size)]);
    await assert.rejects(readKim1CpmArchive(spi.id, file), /pinned upstream ZIP/);
    await assert.rejects(readKim1CpmArchive(corsham.id, file), /checksum differs/);
    await assert.rejects(readKim1CpmArchive('unknown', file), /pinned upstream ZIP/);
});


test('only SPI has hosted media and a selected local file takes precedence', async t => {
    const [spi, corsham, k1013] = kim1CpmProfiles;
    const fetch = t.mock.method(globalThis, 'fetch', () => {
        throw new Error('unexpected download');
    });
    assert.match(spi.hosted.url, /brickwright-media-lab\/[a-f0-9]{40}\/projects\/kim1-cpm65\/spi-minimal[.]zip$/);
    assert.match(spi.hosted.sha256, /^[a-f0-9]{64}$/);
    assert.equal(corsham.hosted, undefined);
    assert.equal(k1013.hosted, undefined);
    await assert.rejects(loadKim1CpmMedia(spi.id, new Blob(['bad ZIP'])), /pinned upstream ZIP/);
    await assert.rejects(loadKim1CpmMedia(corsham.id), /pinned upstream ZIP/);
    await assert.rejects(loadKim1CpmMedia(k1013.id), /pinned upstream ZIP/);
    assert.equal(fetch.mock.callCount(), 0);
});

test('the hosted path forwards cancellation and rejects corrupted download bytes', async t => {
    const [spi] = kim1CpmProfiles;
    const controller = new AbortController();
    const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url, spi.hosted.url);
        assert.equal(options.signal, controller.signal);
        return new Response(new Uint8Array(spi.hosted.size));
    });
    await assert.rejects(loadKim1CpmMedia(spi.id, null, 'en', controller.signal), /sha256 mismatch/);
    assert.equal(fetch.mock.callCount(), 1);
    controller.abort();
    await assert.rejects(loadKim1CpmMedia(spi.id, null, 'en', controller.signal), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 1);
});

test('restricted builds block the hosted path before fetching', async t => {
    const prior = process.env.BW_REMOTE_MACHINE_IMAGES_POLICY;
    process.env.BW_REMOTE_MACHINE_IMAGES_POLICY = 'deny';
    t.after(() => {
        if (prior === undefined) delete process.env.BW_REMOTE_MACHINE_IMAGES_POLICY;
        else process.env.BW_REMOTE_MACHINE_IMAGES_POLICY = prior;
    });
    const fetch = t.mock.method(globalThis, 'fetch', () => {
        throw new Error('unexpected download');
    });
    await assert.rejects(loadKim1CpmMedia('sdcard'), /restricted build/);
    await assert.rejects(loadKim1CpmMedia('sdcard', new Blob(['bad ZIP'])), /pinned upstream ZIP/);
    assert.equal(fetch.mock.callCount(), 0);
});

test('cancelling an active hosted download propagates the original abort', async t => {
    const controller = new AbortController();
    t.mock.method(globalThis, 'fetch', (_url, {signal}) => new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), {once: true});
    }));
    const load = loadKim1CpmMedia('sdcard', null, 'en', controller.signal);
    controller.abort();
    await assert.rejects(load, {name: 'AbortError'});
});
