// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {localFloppyMedia, pcXtFloppy, readLibraryFloppy, readLocalXtFloppy}
    from '../overlay/scratch-gui/src/lib/bw-machines/local-floppy.js';
import {fromDosboxConf} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const floppy = new Uint8Array(360 * 1024);
floppy.set([0xeb, 0x3c, 0x90]);
floppy.set([0x55, 0xaa], 510);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const original = {title: 'Reference floppy', machine: 'i8086',
    localFloppy: {name: 'reference.img', cylinders: 40, sectors: 9, sha256: hash(floppy)}};
const disk = (bytes = floppy, name = 'reference.img') => new File([bytes], name);

for (const [name, load] of [
    ['XT disk picker', readLocalXtFloppy],
    ['verified floppy library', file => readLibraryFloppy(file, original)]
]) {
    test(`${name} owns the bytes after reading the selected file`, async () => {
        const supplied = floppy.slice();
        const {config, fetcher} = await load({name: 'reference.img', size: supplied.length,
            arrayBuffer: async () => supplied.buffer});
        supplied[0] = 0x90;
        assert.equal((await fetcher(config.slots.floppy)).bytes[0], floppy[0]);
    });
}

test('local floppy: media resolution forwards cancellation to companion downloads', async t => {
    const controller = new AbortController();
    const error = new Error('reader cancelled');
    const requested = [];
    t.mock.method(globalThis, 'fetch', (url, opts) => {
        requested.push([url, opts?.signal]);
        return new Promise((resolve, reject) => {
            if (!opts?.signal) resolve(new Response('incorrect noncancellable download'));
            else opts.signal.addEventListener('abort', () => reject(opts.signal.reason), {once: true});
        });
    });
    const signal = controller.signal;
    const {fetcher} = localFloppyMedia({}, floppy);
    const pending = fetcher({url: '/companion.rom'}, {signal});
    controller.abort(error);
    await assert.rejects(pending, reason => reason === error);
    assert.deepEqual(requested, [['/companion.rom', signal]]);
    assert.throws(() => fetcher({url: 'local-media:floppy'}, {signal}), error);
});

test('local floppy: an XT image cannot be staged with a mismatched size and geometry', () => {
    assert.throws(() => pcXtFloppy({title: 'Mismatch', bytes: floppy, cylinders: 80, sectors: 18}),
        /geometry does not match/);
});

test('local floppy: a raw image still opens if the publisher ZIP has the same size', async () => {
    const lesson = {...original, localFloppy: {...original.localFloppy,
        archive: {size: floppy.length, sha256: '0'.repeat(64), member: 'disk.img'}}};
    const media = await readLibraryFloppy(disk(), lesson);
    const {detail} = await runMachineConfig(media.config, {fetcher: media.fetcher, dispatch () {}});
    assert.equal(detail.slotId, 'floppy');
    assert.deepEqual(detail.geometry, {cylinders: 40, heads: 2, sectors: 9, bytesPerSector: 512});
    assert.deepEqual(detail.bytes, floppy);
    await assert.rejects(readLibraryFloppy(disk(floppy, 'damaged.zip'), lesson), /Release ZIP checksum differs/);
});

test('local floppy: inconsistent File metadata fails before hashing or validating a saved disk', async t => {
    t.mock.method(globalThis.crypto.subtle, 'digest', assert.fail);
    await assert.rejects(readLibraryFloppy({size: floppy.length, arrayBuffer: () => new ArrayBuffer(512)}, original),
        /floppy file size changed/);
});

test('local floppy: reading failures name the selected image and retain the original cause', async () => {
    const failure = new Error('source volume was unmounted');
    const file = {size: floppy.length, async arrayBuffer () { throw failure; }};
    for (const load of [readLocalXtFloppy, selected => readLibraryFloppy(selected, original)]) {
        await assert.rejects(load(file), error => /Could not read the selected floppy file/.test(error.message) &&
            error.cause === failure);
    }
});

test('local floppy: cancellation during a failing read preserves the abort reason', async () => {
    const controller = new AbortController();
    const reason = new Error('selection was replaced');
    const selected = {size: floppy.length, async arrayBuffer () {
        controller.abort(reason);
        throw new Error('late file read error');
    }};
    await assert.rejects(readLocalXtFloppy(selected, controller.signal), error => error === reason);
});

test('local floppy: a pinned release ZIP names the missing image member', async () => {
    const archive = await new JSZip().file('wrong.img', floppy).generateAsync({type: 'uint8array'});
    const lesson = {...original, localFloppy: {...original.localFloppy,
        archive: {size: archive.length, sha256: hash(archive), member: 'wanted.img'}}};
    await assert.rejects(readLibraryFloppy(disk(archive, 'reference.zip'), lesson), /Release ZIP is missing wanted\.img/);
});

test('local floppy: revoking a saved image during verification never enters the saved-image checker', async t => {
    const controller = new AbortController();
    const reason = new Error('superseded during boot sector hashing');
    const edited = floppy.slice();
    edited[512] = 42;
    const lesson = {...original, localFloppy: {...original.localFloppy, bootSectorSha256: hash(floppy.subarray(0, 512)),
        verifySaved: assert.fail}};
    const digest = globalThis.crypto.subtle.digest.bind(globalThis.crypto.subtle);
    t.mock.method(globalThis.crypto.subtle, 'digest', async (algorithm, bytes) => {
        const value = await digest(algorithm, bytes);
        if (bytes.byteLength === 512) controller.abort(reason);
        return value;
    });
    await assert.rejects(readLibraryFloppy(disk(edited), lesson, controller.signal), error => error === reason);
});

async function verifyFloppyBoot(t, source) {
    const bootDisk = floppy.slice();
    bootDisk.set([
        0x31, 0xc0,       // xor ax,ax
        0x8e, 0xd8,       // mov ds,ax
        0xc6, 0x06, 0x00, 0x05, 0x42, // mov byte [0500h],42h
        0xeb, 0xfe        // jmp $
    ]);
    const lesson = {...original, localFloppy: {...original.localFloppy,
        sha256: hash(bootDisk), archive: {size: bootDisk.length, sha256: '0'.repeat(64), member: 'disk.img'}}};
    const media = source === 'verified local floppy'
        ? await readLibraryFloppy(disk(bootDisk), lesson)
        : {config: fromDosboxConf('[autoexec]\nboot "boot disk.img"'), fetcher: async ref => {
            assert.equal(ref.url, 'boot disk.img');
            return {bytes: bootDisk};
        }};
    const {detail} = await runMachineConfig(media.config, {fetcher: media.fetcher, dispatch () {}});
    assert.deepEqual(detail.geometry, {cylinders: 40, heads: 2, sectors: 9, bytesPerSector: 512});
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const app = new URL('../overlay/scratch-gui/', import.meta.url);
    const previousWindow = globalThis.window;
    const previousDocument = globalThis.document;
    globalThis.window = new EventTarget();
    globalThis.document = {baseURI: app.href};
    t.after(() => {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
        if (previousDocument === undefined) delete globalThis.document;
        else globalThis.document = previousDocument;
    });
    t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, new URL('static/roms/i8086-xt-bios.bin', app).href);
        return new Response(await readFile(new URL(url)));
    });

    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: {
        ...detail, slot: detail.slotId
    }});
    t.after(() => runner.destroy());
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    const target = window.__benchTarget;
    const marker = () => target.readMem('mem', 0x0500, 1)[0];
    assert.notEqual(marker(), 0x42);
    target.run();
    for (let quantum = 0; quantum < 100 && marker() !== 0x42; quantum++) target.runFor(20_000_000);
    assert.equal(marker(), 0x42, 'the BIOS loaded and executed the selected floppy boot sector');
}

test('the verified local floppy starts at its boot sector in the real XT runner', t =>
    verifyFloppyBoot(t, 'verified local floppy'));

test('the imported DOSBox floppy starts at its boot sector in the real XT runner', t =>
    verifyFloppyBoot(t, 'imported DOSBox floppy'));
