// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import artifacts from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json' with {type: 'json'};
import {canDownloadGuest, canDownloadGuestInput, canDownloadGuestOnWeb, downloadGuestNativeArtifact,
    downloadGuestWebArtifact, guestWebMedia, resolveGuestDownloads} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';

import {createFreedosGuest, downloadFreedosFloppy, freedosGuestFormat, readFreedosGuestPackage} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-guest.js';

const fixtures = [
    ['sqlite-dos', 'sqlite', 'cwsdpmi'],
    ['dojs-dos', 'dojs', 'djgpp205'],
    ['tpasm-dos', 'tpasm', 'djgpp205'],
    ['grafx2-dos', 'grafx2', 'cwsdpmi'],
    ['imgedit-dos', 'imgedit', 'cutemouse']
];

for (const [profile, program, runtime] of [
    ...fixtures, ['sopwith-dos', 'sopwith'], ['wde-dos', 'wde'], ['ldebug-dos', 'ldebug'], ['gifsicle-dos', 'gifsicle', 'cwsdpmi']
]) {
    test(`${profile} resolves missing files by approved ID and respects local overrides`, async () => {
        assert.equal(canDownloadGuest(profile), true);
        const stopAt = async (expected, files) => {
            const stopping = new Error('test reached the requested download');
            await assert.rejects(resolveGuestDownloads(profile, files, {artifacts, invoke: (command, input) => {
                assert.equal(command, 'download_machine_media');
                assert.deepEqual(input, {artifactId: expected});
                throw stopping;
            }}), stopping);
        };
        const local = new Blob(['local file']);
        await stopAt('freedos14', []);
        await stopAt(program, [local]);
        if (runtime) await stopAt(runtime, [local, local]);
        const allLocal = Array(5).fill(local);
        assert.deepEqual(await resolveGuestDownloads(profile, allLocal, {artifacts, invoke: assert.fail}), allLocal);
    });
}

test('the desktop download path rejects bad bytes and stops dispatch on cancellation', async () => {
    await assert.rejects(resolveGuestDownloads('sqlite-dos', [], {artifacts, invoke: async () => new Uint8Array(4)}),
        /Download checksum differs for freedos14/);
    const abort = new AbortController();
    let requests = 0;
    await assert.rejects(resolveGuestDownloads('dojs-dos', [], {artifacts, signal: abort.signal, invoke: async () => {
        requests++;
        abort.abort();
        return new Uint8Array(4);
    }}), {name: 'AbortError'});
    assert.equal(requests, 1);
    assert.equal(canDownloadGuest('license-unreviewed'), false);
    assert.deepEqual(await resolveGuestDownloads('license-unreviewed', [], {artifacts, invoke: assert.fail}), []);
});

test('browser auto-launch requires a hosted artifact for every dependency', async t => {
    for (const profile of ['sqlite-dos', 'tpasm-dos', 'grafx2-dos', 'dojs-dos', 'berkeley-logo-dos', 'alice-pascal', 'opengem']) assert.equal(canDownloadGuestOnWeb(profile), true);
    assert.equal(canDownloadGuestOnWeb('unknown-dos'), false);
    assert.equal(canDownloadGuestOnWeb('__proto__'), false);
    const local = new Blob(['local']);
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(new URL(url).hostname, 'raw.githubusercontent.com');
        assert.match(new URL(url).pathname, /[0-9a-f]{40}\/projects\/dos-guest-media\/sqlite-dos\.zip$/);
        return new Response(new Uint8Array(guestWebMedia.sqlite.size));
    });
    await assert.rejects(resolveGuestDownloads('sqlite-dos', [local], {web: true, invoke: assert.fail}), /sha256 mismatch/);
    assert.equal(fetch.mock.callCount(), 1);
    const allLocal = [local, local, local, local];
    assert.deepEqual(await resolveGuestDownloads('sqlite-dos', allLocal, {web: true}), allLocal);
    assert.equal(fetch.mock.callCount(), 1);
});

test('AMB Reader and TinyASM download the exact XT disk and publisher ZIP on desktop', async () => {
    const {ambReaderUrl} = await import('../overlay/scratch-gui/src/lib/bw-machines/amb-dos.js');
    const {tinyasmDownloadUrl} = await import('../overlay/scratch-gui/src/lib/bw-machines/tinyasm-dos.js');
    const local = new Blob(['local override']);
    for (const [profile, program, url] of [
        ['amb-reader', 'amb', ambReaderUrl],
        ['tinyasm-dos', 'tinyasm', tinyasmDownloadUrl]
    ]) {
        assert.equal(artifacts[program].url, url);
        assert.equal(canDownloadGuest(profile), true);
        assert.equal(canDownloadGuestOnWeb(profile), false);
        assert.deepEqual(await resolveGuestDownloads(profile, [local], {web: true, invoke: assert.fail}), [local]);
        for (const [expected, overrides] of [['freedos720', [null, local]], [program, [local]]]) {
            await assert.rejects(resolveGuestDownloads(profile, overrides, {artifacts, invoke (command, args) {
                assert.equal(command, 'download_machine_media');
                assert.deepEqual(args, {artifactId: expected});
                return new Uint8Array(artifacts[expected].size);
            }}), new RegExp(`Download checksum differs for ${expected}`));
        }
        const allLocal = [local, local, local];
        assert.deepEqual(await resolveGuestDownloads(profile, allLocal, {artifacts, invoke: assert.fail}), allLocal);
    }
});

test('offline MicroWeb and Zmiy use the correct floppy and pinned archives on desktop', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, {status: 404}));
    const {microWebDownload} = await import('../overlay/scratch-gui/src/lib/bw-machines/microweb-dos.js');
    assert.equal(artifacts.microweb.url, microWebDownload);
    assert.match(new URL(artifacts.zmiy.url).pathname, /repositories\/1\.4\/games\/zmiy\.zip$/);
    const local = new Blob(['local override']);
    for (const [profile, program, boot, extras] of [
        ['microweb-dos', 'microweb', 'freedos1200', [new Blob(['<h1>Local page</h1>'])]],
        ['zmiy', 'zmiy', 'freedos720', []]
    ]) {
        assert.equal(canDownloadGuest(profile), true);
        assert.equal(canDownloadGuestOnWeb(profile), false);
        const browserFiles = [null, local, ...extras];
        await assert.rejects(resolveGuestDownloads(profile, browserFiles, {web: true, invoke: assert.fail}), /HTTP 404/);
        const webDisk = boot === 'freedos1200' ? guestWebMedia.freedos14 : guestWebMedia.freedos720;
        assert.equal(fetch.mock.calls.at(-1).arguments[0], webDisk.url);
        for (const [expected, overrides] of [[boot, browserFiles], [program, [local, null, ...extras]]]) {
            await assert.rejects(resolveGuestDownloads(profile, overrides, {artifacts, invoke (command, args) {
                assert.equal(command, 'download_machine_media');
                assert.deepEqual(args, {artifactId: expected});
                return new Uint8Array(artifacts[expected].size);
            }}), new RegExp(`Download checksum differs for ${expected}`));
        }
        const allLocal = [local, local, ...extras];
        assert.deepEqual(await resolveGuestDownloads(profile, allLocal, {artifacts, invoke: assert.fail}), allLocal);
    }
});

test('Sudoku86 downloads the pinned FreeDOS repack and honors all three local inputs', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(null, {status: 404}));
    const profile = 'sudoku86';
    assert.equal(canDownloadGuest(profile), true);
    assert.equal(canDownloadGuestOnWeb(profile), false);
    assert.match(new URL(artifacts.sudoku86.url).pathname, /repositories\/1\.4\/games\/sudoku86\.zip$/);
    const [boot, game, mouse] = ['boot', 'game', 'mouse'].map(name => new Blob([name]));
    const allLocal = [boot, game, mouse];
    assert.deepEqual(await resolveGuestDownloads(profile, allLocal, {artifacts, invoke: assert.fail}), allLocal);
    await assert.rejects(resolveGuestDownloads(profile, [null, game, mouse], {web: true, invoke: assert.fail}), /HTTP 404/);
    assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [guestWebMedia.freedos14.url]);
    for (const [expected, overrides] of [
        ['freedos1200', [null, game, mouse]], ['sudoku86', [boot, null, mouse]], ['cutemouse', [boot, game]]
    ]) {
        await assert.rejects(resolveGuestDownloads(profile, overrides, {artifacts, invoke (command, args) {
            assert.equal(command, 'download_machine_media');
            assert.deepEqual(args, {artifactId: expected});
            return new Uint8Array(artifacts[expected].size);
        }}), new RegExp(`Download checksum differs for ${expected}`));
    }
});

test('applications which already fetch publisher media need only the hosted boot floppy', async t => {
    const local = new Blob(['boot override']);
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.match(new URL(url).pathname, /\/projects\/dos-guest-media\/freedos-1200\.img$/);
        return new Response(null, {status: 404});
    });
    for (const profile of ['berkeley-logo-dos', 'alice-pascal', 'opengem']) {
        assert.deepEqual(await resolveGuestDownloads(profile, [local], {web: true}), [local]);
        await assert.rejects(resolveGuestDownloads(profile, [], {web: true}), /HTTP 404/);
    }
    assert.equal(fetch.mock.callCount(), 3);
});

test('DOjS Run fetches the reviewed VGA profile from its own Media Lab project', async t => {
    t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(new URL(url).hostname, 'raw.githubusercontent.com');
        assert.match(new URL(url).pathname, /[0-9a-f]{40}\/projects\/dojs-dos\/dojs-vga\.zip$/);
        return new Response(new Uint8Array(guestWebMedia.dojs.size));
    });
    await assert.rejects(resolveGuestDownloads('dojs-dos', [new Blob(['boot override'])], {web: true}), /sha256 mismatch/);
});

test('WDe, lDebug and gifsicle use the same reviewed archive in the browser and desktop', async t => {
    const local = new Blob(['boot override']);
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        const media = ['wde', 'ldebug', 'gifsicle'].map(id => artifacts[id]).find(spec => spec.url === url);
        return new Response(new Uint8Array(media.size));
    });
    for (const id of ['wde', 'ldebug', 'gifsicle']) {
        assert.equal(canDownloadGuestOnWeb(`${id}-dos`), true);
        assert.deepEqual(guestWebMedia[id], artifacts[id]);
        assert.match(new URL(artifacts[id].url).pathname, new RegExp(`/[0-9a-f]{40}/projects/dos-guest-media/tools/${id}-dos\\.zip$`));
        await assert.rejects(resolveGuestDownloads(`${id}-dos`, [local], {web: true}), /sha256 mismatch/);
        assert.equal(fetch.mock.calls.at(-1).arguments[0], artifacts[id].url);
    }
});

test('hosted guest boot picks the correct XT or AT image and verifies the pinned digest', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(new URL(url).hostname, 'raw.githubusercontent.com');
        const media = url === guestWebMedia.freedos720.url ? guestWebMedia.freedos720 : guestWebMedia.freedos14;
        return new Response(new Uint8Array(media.size));
    });
    assert.equal(freedosGuestFormat('i8086'), '720k');
    assert.equal(freedosGuestFormat('i80386'), '120m');
    assert.equal(freedosGuestFormat('i8086', '120m'), '120m');
    await assert.rejects(downloadFreedosFloppy('720k'), /sha256 mismatch/);
    await assert.rejects(downloadFreedosFloppy('120m'), /sha256 mismatch/);
    assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [
        guestWebMedia.freedos720.url, guestWebMedia.freedos14.url
    ]);
});

test('Sopwith fetches its pinned original DOS ZIP and accepts local overrides', async t => {
    assert.equal(canDownloadGuestOnWeb('sopwith-dos'), true);
    assert.deepEqual(guestWebMedia.sopwith, artifacts.sopwith);
    const artifact = new URL(artifacts.sopwith.url);
    assert.equal(artifact.host, 'raw.githubusercontent.com');
    assert.match(artifact.pathname, /^\/fragglet\/sdl-sopwith\/[0-9a-f]{40}\/original-files\/swauth\.zip$/);
    const local = new Blob(['local override']);
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, artifact.href);
        return new Response(new Uint8Array(artifacts.sopwith.size));
    });
    await assert.rejects(resolveGuestDownloads('sopwith-dos', [local], {web: true}), /sha256 mismatch/);
    const allLocal = [local, local];
    assert.deepEqual(await resolveGuestDownloads('sopwith-dos', allLocal, {web: true}), allLocal);
    assert.equal(fetch.mock.callCount(), 1);
});

test('ImgEdit can resolve a hosted launch on both platforms and rejects a damaged editor ZIP', async t => {
    assert.equal(canDownloadGuestOnWeb('imgedit-dos'), true);
    assert.deepEqual(guestWebMedia.imgedit, artifacts.imgedit);
    assert.match(new URL(artifacts.imgedit.url).pathname, /[0-9a-f]{40}\/projects\/imgedit-dos\/imgedit\.zip$/);
    const local = new Blob(['local override']);
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, artifacts.imgedit.url);
        return new Response(new Uint8Array(artifacts.imgedit.size));
    });
    await assert.rejects(resolveGuestDownloads('imgedit-dos', [local, null, local], {web: true}), /sha256 mismatch/);
    const files = [local, local, local];
    assert.deepEqual(await resolveGuestDownloads('imgedit-dos', files, {web: true}), files);
    assert.equal(fetch.mock.callCount(), 1);
});

test('uHex desktop uses the matching FreeDOS floppy and pinned publisher ZIP for each machine', async () => {
    const {uhexDownloadUrl} = await import('../overlay/scratch-gui/src/lib/bw-machines/uhex-dos.js');
    assert.equal(artifacts.uhex.url, uhexDownloadUrl);
    const {file, ...freedos1200} = guestWebMedia.freedos14;
    assert.equal(file, 'freedos-1200.img');
    assert.deepEqual(artifacts.freedos1200, freedos1200);
    const local = new Blob(['local override']);
    for (const [profile, boot] of [['uhex-dos', 'freedos1200'], ['uhex-dos-xt', 'freedos720']]) {
        assert.equal(canDownloadGuest(profile), true);
        assert.equal(canDownloadGuestOnWeb(profile), false);
        assert.deepEqual(await resolveGuestDownloads(profile, [local], {web: true, invoke: assert.fail}), [local]);
        for (const [expected, overrides] of [[boot, [null, local]], ['uhex', [local]]]) {
            await assert.rejects(resolveGuestDownloads(profile, overrides, {artifacts, invoke (command, args) {
                assert.equal(command, 'download_machine_media');
                assert.deepEqual(args, {artifactId: expected});
                return new Uint8Array(artifacts[expected].size);
            }}), new RegExp(`Download checksum differs for ${expected}`));
        }
        const allLocal = [local, local];
        assert.deepEqual(await resolveGuestDownloads(profile, allLocal, {artifacts, invoke: assert.fail}), allLocal);
    }
});

test('DeSmet C resolves only the two pinned original ELKS publisher images on desktop', async () => {
    const {elksBootFloppy, elksCompilerDisk} = await import('../overlay/scratch-gui/src/lib/bw-machines/elks-desmet-c.js');
    assert.equal(canDownloadGuest('elks-desmet-c'), true);
    assert.equal(canDownloadGuestOnWeb('elks-desmet-c'), false);
    const stop = new Error('test reached the requested download');
    const chosen = new Blob(['local']);
    for (const [artifactId, {url, size, sha256}, overrides] of [
        ['elks092Floppy', elksBootFloppy, []],
        ['elks092HardDisk', elksCompilerDisk, [chosen]]
    ]) {
        assert.deepEqual(artifacts[artifactId], {url, size, sha256});
        await assert.rejects(resolveGuestDownloads('elks-desmet-c', overrides, {artifacts, invoke (command, args) {
            assert.equal(command, 'download_machine_media');
            assert.deepEqual(args, {artifactId});
            throw stop;
        }}), stop);
    }
    assert.deepEqual(await resolveGuestDownloads('elks-desmet-c', [chosen, chosen], {invoke: assert.fail}),
        [chosen, chosen]);
});

const mediaHash = bytes => createHash('sha256').update(bytes).digest('hex');
const digestPin = bytes => ({size: bytes.length, sha256: mediaHash(bytes)});

test('DOS media regression: supplying a local-only ZIP enables the rest of the web plan', async t => {
    const local = new Blob(['uHex ZIP']);
    const controller = new AbortController();
    const [profile, files] = ['uhex-dos', [null, local, 'extra']];
    const bytes = Uint8Array.of(42);
    t.mock.property(guestWebMedia, 'freedos14', {
        ...guestWebMedia.freedos14, ...digestPin(bytes)
    });
    const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(url, guestWebMedia.freedos14.url);
        assert.equal(options.signal, controller.signal);
        return new Response(bytes);
    });
    assert.equal(canDownloadGuestOnWeb(profile), false);
    assert.equal(canDownloadGuestOnWeb(profile, files), true);
    assert.equal(canDownloadGuestInput(profile, 0, true), true);
    assert.equal(canDownloadGuestInput(profile, 1, true), false);
    assert.equal(canDownloadGuestInput(profile, 1, false), true);
    assert.equal(canDownloadGuestInput(profile, 2, false), false);
    const output = await resolveGuestDownloads(profile, files, {web: true, signal: controller.signal, invoke: assert.fail});
    assert.deepEqual(new Uint8Array(await output[0].arrayBuffer()), bytes);
    assert.equal(output[1], local);
    assert.equal(output[2], 'extra');
    assert.equal(files[0], null);
    assert.equal(fetch.mock.callCount(), 1);
});

test('DOS media regression: even a local-only plan honors cancellation before resolving', async () => {
    const reason = new Error('dialog closed');
    await assert.rejects(resolveGuestDownloads('manual-only', [new Blob()], {signal: AbortSignal.abort(reason)}),
        error => error === reason);
});

test('DOS media regression: missing selection defaults to an empty input list', async () => {
    assert.deepEqual(await resolveGuestDownloads('manual-only'), []);
    const reached = new Error('reached the first native request');
    await assert.rejects(resolveGuestDownloads('uhex-dos-xt', undefined, {artifacts, invoke (command, args) {
        assert.equal(command, 'download_machine_media');
        assert.equal(args.artifactId, 'freedos720');
        throw reached;
    }}), error => error === reached);
});

test('DOS media regression: browser and desktop reject incomplete pins before starting I/O', async t => {
    t.mock.method(globalThis, 'fetch', assert.fail);
    await assert.rejects(downloadGuestWebArtifact({url: '/boot.img', size: 2}), /invalid media pin/i);
    await assert.rejects(downloadGuestWebArtifact({size: 2, sha256: 'a'.repeat(64)}), /has no download URL/);
    await assert.rejects(downloadGuestNativeArtifact('boot', {artifacts: {boot: {size: 0, sha256: '0'.repeat(64)}},
        invoke: assert.fail}), /invalid media pin/i);
});

test('DOS media regression: native result must contain bytes without coercion or integer wrapping', async () => {
    const boot = digestPin(Uint8Array.of(0));
    for (const payload of [[256], ['0'], new Array(1), new Int16Array(1), {length: 1, 0: 0}]) {
        await assert.rejects(downloadGuestNativeArtifact('boot', {artifacts: {boot}, invoke: () => payload}),
            /invalid bytes for boot/);
    }
});

test('DOS media regression: desktop drops a pending response when its dialog closes', async () => {
    const controller = new AbortController();
    const reason = new Error('launch retired');
    const transport = Promise.withResolvers();
    const started = Promise.withResolvers();
    const downloading = downloadGuestNativeArtifact('boot', {
        artifacts: {boot: digestPin(Uint8Array.of(8))}, signal: controller.signal, invoke () {
            started.resolve();
            return transport.promise;
        }
    });
    const outcome = downloading.then(() => null, error => error);
    await started.promise;
    controller.abort(reason);
    try {
        const first = await Promise.race([outcome, new Promise(resolve => setImmediate(resolve))]);
        assert.equal(first, reason);
    } finally { transport.reject(new Error('late native rejection')); }
});

test('DOS media regression: desktop returns the cancellation reason instead of a late transport error', async () => {
    const controller = new AbortController();
    const reason = new Error('new selection');
    await assert.rejects(downloadGuestNativeArtifact('boot', {
        artifacts: {boot: digestPin(Uint8Array.of(8))}, signal: controller.signal, invoke () {
            controller.abort(reason);
            throw new Error('closed port');
        }
    }), error => error === reason);
});

test('DOS media regression: desktop returns the exact detached bytes verified by its hash', async t => {
    const native = Uint8Array.of(13, 37);
    const boot = digestPin(native);
    const digest = globalThis.crypto.subtle.digest.bind(globalThis.crypto.subtle);
    t.mock.method(globalThis.crypto.subtle, 'digest', (algorithm, bytes) => {
        native[0] = 99;
        return digest(algorithm, bytes);
    });
    const result = await downloadGuestNativeArtifact('boot', {artifacts: {boot}, invoke: () => native.buffer});
    assert.deepEqual(new Uint8Array(await result.arrayBuffer()), Uint8Array.of(13, 37));
});

test('DOS media regression: desktop recognizes a hexadecimal pin independent of case', async () => {
    const bytes = Uint8Array.of(42);
    const pin = {...digestPin(bytes), sha256: mediaHash(bytes).toUpperCase()};
    const result = await downloadGuestNativeArtifact('boot', {artifacts: {boot: pin}, invoke: () => [42]});
    assert.deepEqual(new Uint8Array(await result.arrayBuffer()), bytes);
});

test('DOS media regression: desktop uses the admitted pin throughout the download', async () => {
    const bytes = Uint8Array.of(42);
    const boot = digestPin(bytes);
    const result = await downloadGuestNativeArtifact('boot', {artifacts: {boot}, invoke () {
        boot.size = 10;
        boot.sha256 = 'f'.repeat(64);
        return bytes;
    }});
    assert.deepEqual(new Uint8Array(await result.arrayBuffer()), bytes);
});

test('DOS media regression: unsupported FreeDOS geometry names get a useful error', async () => {
    await assert.rejects(downloadFreedosFloppy('__proto__'), /Unsupported FreeDOS floppy format/);
    await assert.rejects(createFreedosGuest(null, {floppyFormat: 'bad-floppy', readFiles: assert.fail}),
        /Unsupported FreeDOS floppy format: bad-floppy/);
});

test('DOS media regression: a local ZIP that changes size is rejected before hashing', async t => {
    const bytes = Uint8Array.of(1, 2);
    const digest = t.mock.method(globalThis.crypto.subtle, 'digest', assert.fail);
    const file = {size: 2, arrayBuffer: async () => new ArrayBuffer(1)};
    await assert.rejects(readFreedosGuestPackage(file, {name: 'Fixture', ...digestPin(bytes)}), /ZIP file size changed/);
    assert.equal(digest.mock.callCount(), 0);
});

test('DOS media regression: a changed floppy size is reported before checksum work', async t => {
    t.mock.method(globalThis.crypto.subtle, 'digest', assert.fail);
    const file = {size: 720 * 1024, arrayBuffer: async () => new ArrayBuffer(512)};
    await assert.rejects(createFreedosGuest(file, {machine: 'i8086', readFiles: assert.fail}), /media file size changed/);
});

test('DOS media regression: a late local ZIP read failure preserves cancellation', async () => {
    const controller = new AbortController();
    const reason = new Error('ZIP replaced');
    const file = {size: 1, arrayBuffer: async () => {
        controller.abort(reason);
        throw new Error('old handle disappeared');
    }};
    await assert.rejects(readFreedosGuestPackage(file, {name: 'Fixture', ...digestPin(Uint8Array.of(0))}, controller.signal),
        error => error === reason);
});

test('DOS media regression: cancellation during checksum takes priority over a release mismatch', async t => {
    const controller = new AbortController();
    const reason = new Error('dialog closed during hashing');
    t.mock.method(globalThis.crypto.subtle, 'digest', () => {
        controller.abort(reason);
        return new ArrayBuffer(32);
    });
    const bytes = Uint8Array.of(1);
    await assert.rejects(readFreedosGuestPackage(new Blob([bytes]), {name: 'Fixture', ...digestPin(bytes)}, controller.signal),
        error => error === reason);
});

test('DOS media regression: distinct ZIP members cannot overwrite the same DOS destination', async () => {
    const archive = await new JSZip().file('a/TEST.COM', 'first').file('b/test.com', 'other').generateAsync({type: 'uint8array'});
    await assert.rejects(readFreedosGuestPackage(new Blob([archive]), {
        name: 'Fixture', ...digestPin(archive), files: ['a/TEST.COM', 'b/test.com']
    }), /would overwrite TEST\.COM/);
});
