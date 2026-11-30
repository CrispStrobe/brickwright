// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadCuteMouse} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-mouse.js';
import {guestWebMedia} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';

test('a local CuteMouse override takes precedence and a bad local ZIP does not trigger a download', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected download'));
    await assert.rejects(loadCuteMouse(new Blob(['wrong archive'])), /official CuteMouse/);
    assert.equal(fetch.mock.callCount(), 0);
});

test('the shared driver rejects a corrupt download and honors the launch signal', async t => {
    const controller = new AbortController();
    const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.ok(new URL(url).pathname.endsWith('/projects/dos-guest-media/cutemouse.zip'));
        assert.equal(options.signal, controller.signal);
        return new Response(new Uint8Array(guestWebMedia.cutemouse.size));
    });
    await assert.rejects(loadCuteMouse(null, controller.signal), /sha256 mismatch/);
    controller.abort();
    await assert.rejects(loadCuteMouse(null, controller.signal), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 1);
});
