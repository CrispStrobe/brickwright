// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLibraryKim1TinyBasic, libraryMedia, libraryLicenseUrl, localizedMedia} from
    '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';

const item = libraryMedia.find(entry => entry.id === 'kim1-tiny-basic');

test('Tiny BASIC is an immutable GPL KIM-1 entry with the corresponding source', () => {
    assert.equal(item.machine, 'kim1');
    assert.equal(item.license, 'GPL-3.0-only');
    assert.match(item.revision, /^[0-9a-f]{40}$/);
    assert.match(item.kim1Basic.sha256, /^[0-9a-f]{64}$/);
    const path = '/' + item.revision + '/projects/kim1-tiny-basic/';
    assert.ok(new URL(libraryLicenseUrl(item)).pathname.endsWith(path + 'COPYING'));
    assert.ok(new URL(item.supportSource.url).pathname.endsWith(path + 'tinybasic-source.zip'));
    assert.match(localizedMedia(item, 'de').summary, /LIST und RUN/);
});

test('the BASIC terminal rejects corrupt downloaded bytes and forwards cancellation', async t => {
    const controller = new AbortController();
    const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.ok(new URL(url).pathname.endsWith('/projects/kim1-tiny-basic/tinybasic.bin'));
        assert.equal(options.signal, controller.signal);
        return new Response(new Uint8Array(item.kim1Basic.size));
    });
    await assert.rejects(createLibraryKim1TinyBasic(item, 'en', controller.signal), /sha256 mismatch/);
    controller.abort();
    await assert.rejects(createLibraryKim1TinyBasic(item, 'en', controller.signal), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 1);
});
