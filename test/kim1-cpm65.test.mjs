// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {test} from 'node:test';
import JSZip from 'jszip';
import {
    canRunKim1PascalSample, createKim1PascalTerminal, kim1CpmProfiles,
    loadKim1CpmMedia, loadKim1PascalMedia, readKim1CpmArchive
} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';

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


test('a saved disk that reads fewer bytes than advertised is rejected before boot-track validation', async () => {
    const profile = kim1CpmProfiles.find(entry => entry.id === 'sdshield');
    const changed = {size: profile.diskSize, arrayBuffer: async () => new ArrayBuffer(profile.rawBootSize)};
    await assert.rejects(loadKim1CpmMedia(profile.id, null, 'en', undefined, changed), /correct size for this drive/);
});

test('each drive has pinned hosted media and a selected local file takes precedence', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', () => {
        throw new Error('unexpected download');
    });
    const names = ['spi-development.zip', 'corsham-development.zip', 'k1013-development.zip'];
    for (const [index, profile] of kim1CpmProfiles.entries()) {
        const url = new URL(profile.hosted.url);
        assert.match(url.pathname, /^\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/projects\/kim1-cpm65\//);
        // gate-shapes-allow (SEGMENT-MATCH): the line above already pins the whole directory; this names the file in it.
        assert.equal(url.pathname.split('/').at(-1), names[index]);
        assert.match(profile.hosted.sha256, /^[a-f0-9]{64}$/);
        await assert.rejects(loadKim1CpmMedia(profile.id, new Blob(['bad ZIP'])), /pinned upstream ZIP/);
    }
    assert.equal(fetch.mock.callCount(), 0);
});

test('all drives require their pinned development archives and reject same-size corrupt downloads', async t => {
    const expected = [
        {size: 58177, bootImage: 33554432, revision: 'ffa863cf74fc249268796fd646d61e5aba4e5c71'},
        {size: 25985, bootImage: 512512, revision: 'a497e3b36938e9e273fe95ad3ce61df5d0534522'},
        {size: 25557, bootImage: 34479, revision: 'ffa863cf74fc249268796fd646d61e5aba4e5c71'}
    ];
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        const profile = kim1CpmProfiles.find(entry => entry.hosted.url === url);
        assert.ok(profile);
        return new Response(new Uint8Array(profile.hosted.size));
    });
    for (const [index, profile] of kim1CpmProfiles.entries()) {
        const {size, bootImage, revision} = expected[index];
        assert.equal(profile.hosted.size, size);
        assert.equal(profile.hosted.diskSize ?? profile.diskSize, bootImage);
        assert.ok(new URL(profile.hosted.url).pathname.includes('/' + revision + '/'));
        await assert.rejects(loadKim1CpmMedia(profile.id), /sha256 mismatch/);
        const invalidLocalZip = new Blob([new Uint8Array(size)]);
        await assert.rejects(loadKim1CpmMedia(profile.id, invalidLocalZip), /checksum differs/);
    }
    assert.equal(fetch.mock.callCount(), 3);
});

test('a pinned local K-1013 development ZIP uses the development image length', async t => {
    const profile = kim1CpmProfiles.find(entry => entry.id === 'k1013');
    const original = profile.hosted;
    const tape = 'T'.repeat(profile.tapeSize);
    const disk = new Uint8Array(original.diskSize).fill(0xe5);
    const zip = new JSZip();
    zip.file(profile.tape, tape);
    zip.file(profile.disk, disk);
    const bytes = await zip.generateAsync({type: 'nodebuffer'});

    profile.hosted = {...original, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')};
    t.after(() => { profile.hosted = original; });
    const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('no download is needed'));
    const media = await loadKim1CpmMedia(profile.id, new Blob([bytes]));
    assert.equal(media.profile, profile);
    assert.equal(media.pascal, false);
    assert.equal(media.program, tape);
    assert.deepEqual(media.disk, disk);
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
    for (const {id} of kim1CpmProfiles) {
        await assert.rejects(loadKim1PascalMedia(id), /restricted build/);
    }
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

test('a saved disk with the wrong size or boot track fails before requesting media', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', () => {
        throw new Error('unexpected download');
    });
    const short = new Blob([new Uint8Array(128)]);
    const wrongTrack = new Blob([new Uint8Array(512512)]);
    await assert.rejects(loadKim1CpmMedia('sdshield', null, 'en', undefined, short), /correct size/);
    for (const drive of ['sdshield', 'k1013']) {
        await assert.rejects(loadKim1CpmMedia(drive, null, 'en', undefined, wrongTrack), /wrong boot track/);
    }
    assert.equal(fetch.mock.callCount(), 0);
});

test('compact Pascal ZIP refuses oversized or altered boot members before mounting a disk', async t => {
    const [spi, corsham] = kim1CpmProfiles;
    const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('Pascal media is local'));
    const localZip = async tape => {
        const zip = new JSZip();
        zip.file(spi.tape, tape);
        return new Blob([await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE'})]);
    };
    const altered = await localZip('T'.repeat(spi.tapeSize));
    const oversized = await localZip('T'.repeat(spi.tapeSize + 100000));
    await assert.rejects(loadKim1CpmMedia(spi.id, altered), /checksum differs/);
    await assert.rejects(loadKim1CpmMedia(spi.id, oversized), /unexpected lengths/);
    await assert.rejects(loadKim1CpmMedia(corsham.id, altered), /unexpected lengths/);
    assert.throws(() => createKim1PascalTerminal({profile: spi, pascal: false}), /original ZIP for the selected drive/);
    assert.equal(fetch.mock.callCount(), 0);
});

test('compact Pascal import honors cancellation before reading the local file', async () => {
    const [spi] = kim1CpmProfiles;
    const stop = new AbortController();
    stop.abort();
    const file = {size: 61258, arrayBuffer: () => assert.fail('aborted before reading')};
    await assert.rejects(readKim1CpmArchive(spi.id, file, 'en', stop.signal), {name: 'AbortError'});
});

test('all drives offer Pascal-M subject to the download policy and local media selection', async t => {
    const controller = new AbortController();
    const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
        const profile = kim1CpmProfiles.find(entry => entry.pascalHosted.url === url);
        assert.ok(profile);
        assert.equal(options.signal, controller.signal);
        return new Response(new Uint8Array(profile.pascalHosted.size));
    });
    for (const profile of kim1CpmProfiles) {
        assert.match(profile.pascalHosted.url, new RegExp(
            `^https://raw[.]githubusercontent[.]com/CrispStrobe/brickwright-media-lab/[a-f0-9]{40}/projects/kim1-cpm65/${profile.diskKind}-pascal[.]zip$`));
        assert.equal(canRunKim1PascalSample(profile, null, true), true);
        assert.equal(canRunKim1PascalSample(profile, null, false), false);
        assert.equal(canRunKim1PascalSample(profile, {size: profile.pascalHosted.size}, false), true);
        assert.equal(canRunKim1PascalSample(profile, {size: profile.size}, false), true);
        assert.equal(canRunKim1PascalSample(profile, {size: profile.hosted.size}, true), false);
        const before = fetch.mock.callCount();
        await assert.rejects(loadKim1PascalMedia(profile.id, new Blob(['bad ZIP']), 'en', controller.signal),
            /pinned upstream ZIP/);
        assert.equal(fetch.mock.callCount(), before);
        await assert.rejects(loadKim1PascalMedia(profile.id, null, 'en', controller.signal), /sha256 mismatch/);
    }
    await assert.rejects(loadKim1PascalMedia('unknown'), /original ZIP for the selected drive/);
    assert.equal(fetch.mock.callCount(), kim1CpmProfiles.length);
});

test('each compact floppy validates its own tape and disk format independently of the ZIP wrapper', async t => {
    const [, corsham, k1013] = kim1CpmProfiles;
    const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('supplied local media must not fetch'));
    for (const [profile, other] of [[corsham, k1013], [k1013, corsham]]) {
        const pins = profile.pascalLocal;
        const tape = 'T'.repeat(profile.tapeSize);
        const disk = Uint8Array.of(1, 2, 3);
        const hash = data => createHash('sha256').update(data).digest('hex');
        profile.pascalLocal = {...pins, diskSize: disk.length, tapeHash: hash(tape), diskHash: hash(disk)};
        try {
            const zip = new JSZip();
            zip.file(profile.tape, tape);
            zip.file(profile.disk, disk);
            const file = new Blob([await zip.generateAsync({type: 'nodebuffer'})]);
            const media = await loadKim1PascalMedia(profile.id, file);
            assert.equal(media.profile, profile);
            assert.equal(media.pascal, true);
            assert.deepEqual(media.disk, disk);
            await assert.rejects(loadKim1PascalMedia(other.id, file), /unexpected lengths/);
            zip.file(profile.disk, Uint8Array.of(1, 2, 4));
            const corrupt = new Blob([await zip.generateAsync({type: 'nodebuffer'})]);
            await assert.rejects(loadKim1PascalMedia(profile.id, corrupt), /checksum differs/);
        } finally {
            profile.pascalLocal = pins;
        }
    }
    assert.equal(fetch.mock.callCount(), 0);
});

test('the verified Pascal-M download returns SPI media with the Pascal startup enabled', async t => {
    const [spi] = kim1CpmProfiles;
    const tape = 'T'.repeat(spi.tapeSize);
    const disk = Uint8Array.of(1, 2, 3);
    const zip = new JSZip();
    zip.file(spi.tape, tape);
    zip.file(spi.disk, disk);
    const bytes = await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE'});
    const original = spi.pascalHosted;
    spi.pascalHosted = {...original, diskSize: disk.length, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')};
    t.after(() => { spi.pascalHosted = original; });
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, original.url);
        return new Response(bytes);
    });

    const media = await loadKim1PascalMedia(spi.id);
    assert.equal(media.profile, spi);
    assert.equal(media.pascal, true);
    assert.equal(media.program, tape);
    assert.deepEqual(media.disk, disk);
    assert.equal(fetch.mock.callCount(), 1);
});
