// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import artifacts from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json' with {type: 'json'};
import {canDownloadGuest, canDownloadGuestOnWeb, guestWebMedia, resolveGuestDownloads} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';

import {downloadFreedosFloppy, freedosGuestFormat} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-guest.js';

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
        return new Response(new Uint8Array(5));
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

test('offline MicroWeb and Zmiy use the correct floppy and pinned archives on desktop', async () => {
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
        assert.deepEqual(await resolveGuestDownloads(profile, browserFiles, {web: true, invoke: assert.fail}),
            browserFiles);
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

test('Sudoku86 downloads the pinned FreeDOS repack and honors all three local inputs', async () => {
    const profile = 'sudoku86';
    assert.equal(canDownloadGuest(profile), true);
    assert.equal(canDownloadGuestOnWeb(profile), false);
    assert.match(new URL(artifacts.sudoku86.url).pathname, /repositories\/1\.4\/games\/sudoku86\.zip$/);
    const [boot, game, mouse] = ['boot', 'game', 'mouse'].map(name => new Blob([name]));
    const allLocal = [boot, game, mouse];
    assert.deepEqual(await resolveGuestDownloads(profile, allLocal, {artifacts, invoke: assert.fail}), allLocal);
    assert.deepEqual(await resolveGuestDownloads(profile, [null, game, mouse], {web: true, invoke: assert.fail}),
        [null, game, mouse]);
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
        return new Response(new Uint8Array(9));
    });
    await assert.rejects(resolveGuestDownloads('dojs-dos', [new Blob(['boot override'])], {web: true}), /sha256 mismatch/);
});

test('WDe, lDebug and gifsicle use the same reviewed archive in the browser and desktop', async t => {
    const local = new Blob(['boot override']);
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(9)));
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
        return new Response(new Uint8Array(8));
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
