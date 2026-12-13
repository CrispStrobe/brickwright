// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {activateConfig, defaultImageFetcher} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {downloadGuestWebArtifact} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';

const url = 'https://media.example/boot.img';
const digest = bytes => createHash('sha256').update(Uint8Array.from(bytes)).digest('hex');

for (const [label, ref, message] of [
    ['non-hex digest', {sha256: 'a'.repeat(63) + 'z'}, /invalid sha256/],
    ['non-string digest', {sha256: 42}, /invalid sha256/],
    ['fractional size', {bytes: 2.5}, /byte count/],
    ['negative size', {bytes: -1}, /byte count/]
]) {
    test(`an image with a ${label} is rejected before fetching`, async t => {
        const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(Uint8Array.of(1)));
        await assert.rejects(defaultImageFetcher({url, ...ref}), message);
        assert.equal(fetch.mock.callCount(), 0);
    });
}

test('published image URLs allow surrounding whitespace without changing the fetch URL', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(Uint8Array.of(1)));
    await defaultImageFetcher({url: `  ${url}\n`});
    assert.equal(fetch.mock.calls[0].arguments[0], url);
});

test('one image request keeps the original digest even if its reference changes', async t => {
    const ref = {url, bytes: 2, sha256: digest([1, 2])};
    t.mock.method(globalThis, 'fetch', async () => {
        ref.sha256 = digest([3, 4]);
        return new Response(Uint8Array.of(3, 4));
    });
    await assert.rejects(defaultImageFetcher(ref), /sha256 mismatch/);
});

test('one image request keeps the original extent even if its reference changes', async t => {
    const ref = {url, bytes: 2};
    t.mock.method(globalThis, 'fetch', async () => {
        ref.bytes = 3;
        return new Response(Uint8Array.of(1, 2, 3));
    });
    await assert.rejects(defaultImageFetcher(ref), /expected 2 bytes/);
});

test('an oversized response is cancelled after crossing the image extent', async t => {
    let source, cancelled = false;
    const body = new ReadableStream({
        start (controller) {
            source = controller;
            controller.enqueue(Uint8Array.of(1, 2));
            controller.enqueue(Uint8Array.of(3));
        },
        cancel () { cancelled = true; }
    });
    t.mock.method(globalThis, 'fetch', async () => new Response(body));
    const deadline = setTimeout(() => { if (!cancelled) source.close(); }, 25);
    try {
        await assert.rejects(defaultImageFetcher({url, bytes: 2}), /expected 2 bytes, got at least 3/);
        assert.equal(cancelled, true);
        assert.equal(body.locked, false);
    } finally { clearTimeout(deadline); }
});

test('truncated streamed data reports its size before any checksum mismatch', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response(Uint8Array.of(1)));
    await assert.rejects(defaultImageFetcher({url, bytes: 2, sha256: digest([1, 2])}), /expected 2 bytes, got 1/);
});

test('a streamless browser response still enforces the declared extent', async t => {
    t.mock.method(globalThis, 'fetch', async () => ({ok: true, arrayBuffer: async () => Uint8Array.of(1).buffer}));
    await assert.rejects(defaultImageFetcher({url, bytes: 2}), /expected 2 bytes, got 1/);
});

test('a streamless response cannot turn a missing body into an empty image', async t => {
    t.mock.method(globalThis, 'fetch', async () => ({ok: true, arrayBuffer: async () => undefined}));
    await assert.rejects(defaultImageFetcher({url}), /Could not read the downloaded image/);
});

test('a cancelled image request releases the body and keeps the reason over HTTP errors', async t => {
    let cancelled = false;
    const abort = new AbortController();
    const reason = new Error('Switched machine');
    t.mock.method(globalThis, 'fetch', async () => {
        abort.abort(reason);
        return new Response(new ReadableStream({cancel () { cancelled = true; }}), {status: 404});
    });
    await assert.rejects(defaultImageFetcher({url}, {signal: abort.signal}), reason);
    assert.equal(cancelled, true);
});

test('cancelling while reading releases the stream even if fetch ignores its signal', async t => {
    let source, entered, cancelled = false;
    const abort = new AbortController();
    const reason = new Error('Stopped guest');
    const waiting = new Promise(resolve => { entered = resolve; });
    const body = new ReadableStream({
        start (controller) { source = controller; },
        pull () { entered(); },
        cancel () { cancelled = true; }
    });
    t.mock.method(globalThis, 'fetch', async () => new Response(body));
    const loading = defaultImageFetcher({url, bytes: 2}, {signal: abort.signal});
    await waiting;
    await new Promise(resolve => setImmediate(resolve));
    const deadline = setTimeout(() => { if (!cancelled) source.close(); }, 25);
    try {
        abort.abort(reason);
        await assert.rejects(loading, reason);
        assert.equal(cancelled, true);
        assert.equal(body.locked, false);
    } finally { clearTimeout(deadline); }
});

test('hosted DOS guest archives use their published extent during transfer', async t => {
    let cancelled = false;
    let source;
    const body = new ReadableStream({
        start (controller) { source = controller; controller.enqueue(Uint8Array.of(1, 2, 3)); },
        cancel () { cancelled = true; }
    });
    t.mock.method(globalThis, 'fetch', async () => new Response(body));
    const deadline = setTimeout(() => { if (!cancelled) source.close(); }, 25);
    try {
        await assert.rejects(downloadGuestWebArtifact({url, size: 2, sha256: digest([1, 2])}), /expected 2 bytes/);
        assert.equal(cancelled, true);
    } finally { clearTimeout(deadline); }
});

test('a complete chunked image hashes the decoded bytes and ignores wire Content-Length', async t => {
    const body = new ReadableStream({start (controller) {
        controller.enqueue(Uint8Array.of(1));
        controller.enqueue(Uint8Array.of(2, 3));
        controller.close();
    }});
    t.mock.method(globalThis, 'fetch', async () => new Response(body, {
        headers: {'Content-Encoding': 'gzip', 'Content-Length': '35'}
    }));
    const expected = digest([1, 2, 3]);
    const image = await defaultImageFetcher({url, bytes: 3, sha256: expected.toUpperCase()});
    assert.deepEqual(image, {bytes: Uint8Array.of(1, 2, 3), sha256: expected});
    assert.equal(body.locked, false);
});

test('a failed companion closes another image stream before the machine launch reports the failure', async t => {
    const bootUrl = '/boot.img';
    const biosUrl = '/bios.rom';
    let bodyCancelled = false;
    let source;
    let biosResponse;
    let reading;
    const pulled = new Promise(resolve => { reading = resolve; });
    const body = new ReadableStream({
        start (controller) { source = controller; },
        pull () { reading(); },
        cancel () { bodyCancelled = true; }
    }, {highWaterMark: 0});
    t.mock.method(globalThis, 'fetch', requested => requested === bootUrl ?
        new Response(body) : new Promise(resolve => { biosResponse = resolve; }));
    const launch = activateConfig({machine: 'i80386', slots: {hdd: bootUrl, bios: biosUrl}});
    await pulled;
    try {
        biosResponse(new Response(null, {status: 404}));
        let failure;
        launch.catch(error => { failure = error; });
        // Wait for the default fetcher to reject and abort the sibling stream.
        await new Promise(resolve => setImmediate(resolve));
        assert.match(failure?.message || '', /bios: .*HTTP 404/);
        assert.equal(bodyCancelled, true);
        assert.equal(body.locked, false);
    } finally { if (!bodyCancelled) source.close(); }
});
