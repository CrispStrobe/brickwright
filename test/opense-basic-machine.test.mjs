// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {readOpenSeMedia} from '../overlay/scratch-gui/src/lib/bw-machines/opense-basic.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const item = libraryMedia.find(entry => entry.id === 'opense-basic');
const rom = new Uint8Array(0x4000);
const asFile = (bytes, name) => new File([bytes], name);

test('the OpenSE BASIC catalog pins the hosted ROM and offers an optional TAP', async () => {
    assert.equal(item.machine, 'zx48');
    assert.equal(item.localRom.sha256, '7038f98c22105a03d8416f213fab0b53a248405bbb7e351366f0a7158cae4815');
    assert.equal(item.guestFiles[0].required, true);
    assert.equal(item.guestFiles[1].accept, '.tap');
    assert.ok(!item.guestFiles[1].required);
    assert.equal(item.guestFiles[0].optionalWithDownloads, true);
    assert.match(item.localRom.url, /^https:\/\/raw\.githubusercontent\.com\/CrispStrobe\/brickwright-media-lab\/[a-f0-9]{40}\/opense-basic\/opense\.rom$/);
    await assert.rejects(readOpenSeMedia(item, [asFile(rom, 'wrong.rom')]), /checksum differs/);
});

test('the Machines launch delivers the local Spectrum ROM, optional tape and Controller video', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const tape = Uint8Array.of(3, 0, 0xff, 0, 0xff);
    const romFile = asFile(rom, 'opense.rom');
    const tapeFile = asFile(tape, 'lesson.tap');

    for (const files of [[romFile], [romFile, tapeFile]]) {
        const {config, fetcher} = await readOpenSeMedia(candidate, files);
        const launches = [];
        const {mode} = await runMachineConfig(config, {fetcher, dispatch: detail => launches.push(detail)});
        assert.equal(mode, 'functional');
        assert.equal(launches.length, 1);
        const [launch] = launches;
        assert.equal(launch.kind, 'z80');
        assert.equal(launch.spectrum.kind, 'zx48');
        assert.deepEqual(launch.spectrum.entries.rom, rom);
        assert.deepEqual(launch.spectrum.entries.tape, files.length === 2 ? tape : undefined);
        assert.deepEqual(launch.widgets.find(widget => widget.source === 'video').config, {width: 288, height: 224});
    }

    await assert.rejects(readOpenSeMedia(candidate, [romFile, asFile([], 'empty.tap')]), /non-empty/);
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(readOpenSeMedia(candidate, [romFile], controller.signal), {name: 'AbortError'});
});

test('Run without a ROM downloads the verified image, while a local override never fetches', async t => {
    const candidate = {...item, localRom: {...item.localRom, sha256: await sha256Hex(rom)}};
    const tape = Uint8Array.of(3, 0, 0xff, 0, 0xff);
    const signal = new AbortController().signal;
    const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(rom));

    const {config, fetcher} = await readOpenSeMedia(candidate, [undefined, asFile(tape, 'lesson.tap')], signal);
    const launches = [];
    await runMachineConfig(config, {fetcher, signal, dispatch: detail => launches.push(detail)});
    assert.equal(fetch.mock.callCount(), 1);
    assert.deepEqual(fetch.mock.calls[0].arguments, [item.localRom.url, {signal}]);
    assert.deepEqual(launches[0].spectrum.entries, {rom, tape});

    await readOpenSeMedia(candidate, [asFile(rom, 'local.rom')], signal);
    assert.equal(fetch.mock.callCount(), 1);
    await assert.rejects(readOpenSeMedia(item, [asFile(rom, 'wrong.rom')]), /checksum differs/);
    assert.equal(fetch.mock.callCount(), 1);
    await assert.rejects(readOpenSeMedia(item), /sha256 mismatch/);

    const cancelled = new AbortController();
    cancelled.abort();
    await assert.rejects(readOpenSeMedia(candidate, [], cancelled.signal), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 2);
});

test('Restricted builds require the local ROM and never fetch it', async t => {
    t.mock.method(globalThis, 'fetch', () => assert.fail('Unexpected remote ROM fetch'));
    const previous = process.env.BW_REMOTE_MACHINE_IMAGES_POLICY;
    process.env.BW_REMOTE_MACHINE_IMAGES_POLICY = 'deny';
    t.after(() => {
        if (previous === undefined) delete process.env.BW_REMOTE_MACHINE_IMAGES_POLICY;
        else process.env.BW_REMOTE_MACHINE_IMAGES_POLICY = previous;
    });

    await assert.rejects(readOpenSeMedia(item), /Choose the 16 KiB/);
    const candidate = {...item, localRom: {...item.localRom, sha256: await sha256Hex(rom)}};
    const prepared = await readOpenSeMedia(candidate, [asFile(rom, 'local.rom')]);
    assert.equal(prepared.config.machine, 'zx48');
});

test('OpenSE BASIC rejects a malformed TAP before the Machines launch can mount it', async () => {
    const candidate = {...item, localRom: {sha256: await sha256Hex(rom)}};
    const romFile = asFile(rom, 'opense.rom');
    const validBlock = [3, 0, 0xff, 0x42, 0xbd];
    for (const [bytes, reason] of [
        [[3, 0, 0xff, 0x42], /block 1.*truncated/],
        [[...validBlock, 3], /block 2.*truncated/],
        [[...validBlock, 1, 0, 0xff], /block 2.*length/],
        [[...validBlock, 3, 0, 0xff, 0x42, 0], /block 2.*checksum/]
    ]) {
        await assert.rejects(readOpenSeMedia(candidate, [
            romFile, asFile(Uint8Array.from(bytes), 'broken.tap')
        ]), reason);
    }

    const tape = Uint8Array.from([...validBlock, ...validBlock]);
    const {config, fetcher} = await readOpenSeMedia(candidate, [romFile, asFile(tape, 'lesson.tap')]);
    assert.deepEqual(fetcher(config.slots.tape).bytes, tape);
});
