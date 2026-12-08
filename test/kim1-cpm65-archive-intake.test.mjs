// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import test from 'node:test';
import JSZip from 'jszip';
import {
    canRunKim1PascalSample, kim1CpmProfiles, loadKim1CpmMedia, loadKim1PascalMedia,
    mayBeCompactKim1Pascal, readKim1AsmWorkspace, readKim1CpmArchive
} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-cpm65.js';

const profile = kim1CpmProfiles.find(entry => entry.id === 'sdshield');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const tape = '0'.repeat(profile.tapeSize);
const disk = Uint8Array.of(10, 20, 30);
const savedSize = profile.rawDiskSize ?? profile.diskSize;
const compactFile = arrayBuffer => ({size: 16, arrayBuffer});

async function zip (program = tape, image = disk) {
    return new JSZip().file(profile.tape, program).file(profile.disk, image).generateAsync({
        type: 'arraybuffer', compression: 'DEFLATE'
    });
}

function pin (t, key, buffer, options = {}) {
    const original = profile[key];
    t.after(() => {profile[key] = original;});
    profile[key] = {...original, size: buffer.byteLength, sha256: hash(new Uint8Array(buffer)),
        diskSize: disk.byteLength, ...options};
}

function pinCompact (t) {
    const original = profile.pascalLocal;
    t.after(() => {profile.pascalLocal = original;});
    profile.pascalLocal = {...original, tapeHash: hash(tape), diskHash: hash(disk), diskSize: disk.length};
}

function streamFixture ({chunks, abort, state}) {
    return {
        internalStream (type) {
            assert.equal(type, 'uint8array');
            const events = {};
            return {
                on (event, callback) { events[event] = callback; return this; },
                resume () {
                    if (abort) abort();
                    for (const chunk of chunks) events.data(chunk);
                    events.end();
                },
                pause () { state.paused = true; }
            };
        },
        async () {
            if (abort) abort();
            return chunks[0];
        }
    };
}

test('compact archive metadata uses an integer byte count', () => {
    for (const size of ['32', 4.5, 0, Infinity]) {
        assert.equal(mayBeCompactKim1Pascal(profile, {size}), false);
    }
});

test('a short actual compact archive gets a media-length error', async () => {
    await assert.rejects(readKim1CpmArchive(profile.id, compactFile(async () => new ArrayBuffer(1))),
        /unexpected lengths/);
});

test('a longer actual archive is rejected even when its reported size is allowed', async () => {
    await assert.rejects(readKim1CpmArchive(profile.id, compactFile(async () => new ArrayBuffer(32))),
        /unexpected lengths/);
});

test('archive readers must return a real ArrayBuffer', async () => {
    await assert.rejects(readKim1CpmArchive(profile.id, compactFile(async () => new Uint8Array(16))),
        /Could not read the selected file \(CP\/M-65 ZIP\)/);
});

test('an archive read failure preserves its cause and is localized', async () => {
    const original = new Error('inaccessible file');
    const bad = compactFile(async () => { throw original; });
    await assert.rejects(readKim1CpmArchive(profile.id, bad, 'de'),
        error => /Datei konnte nicht gelesen/.test(error.message) && error.cause.cause === original);
});

test('a file read rejection after cancellation uses the cancellation reason', async () => {
    const controller = new AbortController();
    const reason = new Error('cancel during file read');
    const bad = compactFile(async () => {
        controller.abort(reason);
        throw new Error('late file error');
    });
    await assert.rejects(readKim1CpmArchive(profile.id, bad, 'en', controller.signal), error => error === reason);
});

test('a ZIP signature with an invalid body has a readable ZIP-open diagnostic', async () => {
    const bytes = Uint8Array.of(80, 75, 3, 4, 0, 0);
    await assert.rejects(readKim1CpmArchive(profile.id, new Blob([bytes])),
        error => /Could not open the CP\/M-65 ZIP/.test(error.message) && error.cause instanceof Error);
});

test('the exact hosted Pascal ZIP is selectable and usable offline above the compact repack limit', async t => {
    const bytes = await zip();
    pin(t, 'pascalHosted', bytes);
    const original = profile.pascalLocal;
    t.after(() => {profile.pascalLocal = original;});
    profile.pascalLocal = {...original, maxArchiveBytes: bytes.byteLength - 1};
    const file = new Blob([bytes]);
    assert.ok(canRunKim1PascalSample(profile, file, false));
    assert.deepEqual((await loadKim1PascalMedia(profile.id, file)).disk, disk);
});

test('a compact repack can still match the immutable member hashes when the hosted ZIP size collides', async t => {
    const bytes = await zip();
    pin(t, 'pascalHosted', bytes, {sha256: 'not the hash of the repack'});
    pinCompact(t);
    assert.deepEqual((await loadKim1PascalMedia(profile.id, new Blob([bytes]))).disk, disk);
});

test('the outer checksum and extraction share an owned copy of the archive', async t => {
    const bytes = await zip();
    pin(t, 'hosted', bytes);
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    t.mock.method(crypto.subtle, 'digest', (...args) => {
        const pending = digest(...args);
        new Uint8Array(bytes).fill(0);
        return pending;
    });
    const media = await readKim1CpmArchive(profile.id, {size: bytes.byteLength, arrayBuffer: async () => bytes});
    assert.deepEqual(media.disk, disk);
});

test('direct archive reads honor cancellation while the pinned digest is being computed', async t => {
    const bytes = await zip();
    pin(t, 'hosted', bytes);
    const controller = new AbortController();
    const reason = new Error('cancel during digest');
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    t.mock.method(crypto.subtle, 'digest', (...args) => {
        controller.abort(reason);
        return digest(...args);
    });
    await assert.rejects(readKim1CpmArchive(profile.id, new Blob([bytes]), 'en', controller.signal),
        error => error === reason);
});

test('direct pinned archive reads honor cancellation before extracting members', async t => {
    const bytes = await zip();
    pin(t, 'hosted', bytes);
    const controller = new AbortController();
    const reason = new Error('cancel during ZIP parse');
    const load = JSZip.loadAsync.bind(JSZip);
    t.mock.method(JSZip, 'loadAsync', async value => {
        const parsed = await load(value);
        controller.abort(reason);
        return parsed;
    });
    await assert.rejects(readKim1CpmArchive(profile.id, new Blob([bytes]), 'en', controller.signal),
        error => error === reason);
});

test('a falsy cancellation reason is preserved during compact ZIP inflation', async t => {
    const state = {};
    const controller = new AbortController();
    const chunks = [new TextEncoder().encode(tape)];
    t.mock.method(JSZip, 'loadAsync', async () => ({file: () =>
        streamFixture({chunks, state, abort: () => controller.abort(null)})}));
    const bytes = Uint8Array.of(80, 75, 3, 4);
    await assert.rejects(readKim1CpmArchive(profile.id, new Blob([bytes]), 'en', controller.signal),
        error => error === null);
    assert.ok(state.paused);
});

test('pinned ZIP inflation pauses and settles when the caller cancels', async t => {
    const bytes = await zip();
    pin(t, 'hosted', bytes);
    const state = {};
    const controller = new AbortController();
    const reason = new Error('cancel while inflating archive');
    t.mock.method(JSZip, 'loadAsync', async () => ({file: name => {
        assert.equal(name, profile.tape);
        return streamFixture({chunks: [new TextEncoder().encode(tape)], state, abort: () => controller.abort(reason)});
    }}));
    await assert.rejects(readKim1CpmArchive(profile.id, new Blob([bytes]), 'en', controller.signal),
        error => error === reason);
    assert.ok(state.paused);
});

test('invalid UTF-8 in the tape reports which boot file is broken', async t => {
    const bytes = await zip(new Uint8Array(profile.tapeSize).fill(255));
    pin(t, 'hosted', bytes);
    await assert.rejects(readKim1CpmArchive(profile.id, new Blob([bytes])), /boot tape is not valid UTF-8/);
});

test('opening a workspace without a disk shows the disk-size diagnostic', async () => {
    await assert.rejects(readKim1AsmWorkspace(profile.id, null), /correct size for this drive/);
});

test('a saved disk cannot masquerade as an ArrayBuffer with a typed array', async t => {
    const bytes = new Uint8Array(savedSize);
    const original = profile.rawBootSha256;
    t.after(() => {profile.rawBootSha256 = original;});
    profile.rawBootSha256 = hash(bytes.subarray(0, profile.rawBootSize));
    const fetch = t.mock.method(globalThis, 'fetch', () => assert.fail('Invalid disk triggered a download'));
    const file = {size: savedSize, arrayBuffer: async () => bytes};
    await assert.rejects(loadKim1CpmMedia(profile.id, null, 'en', undefined, file),
        /Could not read the selected file \(Saved CP\/M-65 disk/);
    assert.equal(fetch.mock.callCount(), 0);
});

test('cancellation during saved boot-track hashing precedes a stale checksum error', async t => {
    const controller = new AbortController();
    const reason = new Error('cancel during boot-track check');
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    t.mock.method(crypto.subtle, 'digest', (...args) => {
        controller.abort(reason);
        return digest(...args);
    });
    const file = new Blob([new Uint8Array(savedSize)]);
    await assert.rejects(readKim1AsmWorkspace(profile.id, file, 'en', controller.signal), error => error === reason);
});

test('hosted media cancellation precedes a stale checksum error', async t => {
    const controller = new AbortController();
    const reason = new Error('cancel during hosted checksum');
    const digest = crypto.subtle.digest.bind(crypto.subtle);
    t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(profile.hosted.size)));
    t.mock.method(crypto.subtle, 'digest', (...args) => {
        controller.abort(reason);
        return digest(...args);
    });
    await assert.rejects(loadKim1CpmMedia(profile.id, null, 'en', controller.signal), error => error === reason);
});

test('headless verification exits after clearing both a watchdog and a guest pump', () => {
    const entry = new URL('../scripts/lib/kim1-probe-timers.mjs', import.meta.url);
    const script = [
        'import {accelerateKim1ProbeTimers} from ' + JSON.stringify(entry.href),
        'accelerateKim1ProbeTimers()',
        "clearTimeout(setTimeout(() => { throw Error('watchdog leaked'); }, 90000))",
        "clearTimeout(setTimeout(() => { throw Error('guest pump leaked'); }, 0))",
        "setTimeout(() => console.log('next pump'), 0)"
    ].join('\n');
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', script], {
        timeout: 5000, encoding: 'utf8'
    });
    assert.ifError(child.error);
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout.trim(), 'next pump');
});
