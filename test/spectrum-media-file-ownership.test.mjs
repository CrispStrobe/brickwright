// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {localSpectrumMedia, readLocalSpectrum} from '../overlay/scratch-gui/src/lib/bw-machines/local-spectrum.js';
import {readOpenSeMedia} from '../overlay/scratch-gui/src/lib/bw-machines/opense-basic.js';
import {readSpectrumFile} from '../overlay/scratch-gui/src/lib/bw-machines/spectrum-file-input.js';

const [local48, local128] = localSpectrumMedia;
const rom = new Uint8Array(0x4000);
const url = 'https://media.example/opense.rom';
const sha256 = createHash('sha256').update(rom).digest('hex');
const openSe = {title: 'OpenSE', localRom: {url, sha256}};
const file = (name, bytes, onRead = () => {}) => ({
    name, size: bytes.length, async arrayBuffer () {
        onRead();
        return bytes.buffer;
    }
});

const intake = [
    ['48K', (romFile, tape, snapshot) => readLocalSpectrum(local48, [romFile, tape, snapshot]), 'rom'],
    ['128K', (romFile, tape, snapshot) => readLocalSpectrum(local128, [file('editor.rom', rom), romFile, tape, snapshot]), 'rom1'],
    ['OpenSE', (romFile, tape, snapshot) => readOpenSeMedia(openSe, [romFile, tape, snapshot]), 'rom']
];

for (const [label, prepare, romSlot] of intake) {
    test(`${label} keeps the original ROM bytes through a later tape read`, async () => {
        const supplied = rom.slice();
        const launch = await prepare(file('basic.rom', supplied), file('demo.tap', Uint8Array.of(1), () => {
            supplied[1] = 0xff;
        }));
        assert.deepEqual(launch.fetcher(launch.config.slots[romSlot]).bytes, rom);
    });

    test(`${label} freezes the selected tape and snapshot formats before reading the ROM`, async () => {
        const tape = file('demo.TZX', Uint8Array.of(1));
        const snapshot = file('saved.SNA', Uint8Array.of(2));
        const launch = await prepare(file('basic.rom', rom, () => {
            tape.name = 'demo.tap';
            snapshot.name = 'saved.z80';
        }), tape, snapshot);
        assert.match(launch.config.slots.tape.url, /\.tzx$/);
        assert.match(launch.config.slots.snapshot.url, /\.sna$/);
    });
}

test('a Spectrum picker change cannot rewrite the machine or the selected ROM slots mid-read', async () => {
    const item = {...local128, guestFiles: local128.guestFiles.map(input => ({...input}))};
    const first = file('editor.rom', rom, () => {
        item.title = 'New';
        item.machine = 'zx48';
        item.guestFiles[0].slot = 'rom';
        item.guestFiles[1].slot = 'tape';
    });
    const {config} = await readLocalSpectrum(item, [first, file('basic.rom', rom)]);
    assert.equal(config.title, local128.title);
    assert.equal(config.machine, 'zx128');
    assert.deepEqual(Object.keys(config.slots), ['rom0', 'rom1']);
    assert.deepEqual(config.bootOrder, ['rom0', 'rom1']);
});

test('a Spectrum file read rejects byte-shaped objects that only claim to be ArrayBuffers', async () => {
    const object = {0: 42, length: 1, byteLength: 1, [Symbol.toStringTag]: 'ArrayBuffer'};
    await assert.rejects(readSpectrumFile({size: 1, arrayBuffer: async () => object}, 'tape'), /did not return an ArrayBuffer/);
});

test('hosted OpenSE stops an oversized ROM transfer as soon as it crosses 16 KiB', async t => {
    let source, cancelled = false;
    const body = new ReadableStream({
        start (controller) {
            source = controller;
            controller.enqueue(new Uint8Array(rom.length + 1));
        },
        cancel () { cancelled = true; }
    });
    t.mock.method(globalThis, 'fetch', async () => new Response(body));
    const deadline = setTimeout(() => { if (!cancelled) source.close(); }, 25);
    try {
        await assert.rejects(readOpenSeMedia(openSe), /expected 16384 bytes, got at least 16385/);
        assert.equal(cancelled, true);
    } finally { clearTimeout(deadline); }
});

test('hosted OpenSE reports a truncated ROM before a checksum mismatch', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(8192)));
    await assert.rejects(readOpenSeMedia(openSe), /expected 16384 bytes, got 8192/);
});

test('a cancelled local OpenSE import preserves its reason over a late checksum failure', async t => {
    const abort = new AbortController();
    const reason = new Error('Closed machine picker');
    t.mock.method(globalThis.crypto.subtle, 'digest', async () => {
        abort.abort(reason);
        throw new Error('Removed ROM during hash');
    });
    await assert.rejects(readOpenSeMedia(openSe, [file('basic.rom', rom)], abort.signal), reason);
});
