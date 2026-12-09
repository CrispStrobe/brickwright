// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import JSZip from 'jszip';
import {createXkimArchive, createXkimMemoryMap, createXkimTerminal, readXkimMedia} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim.js';

test('xKIM maps expansion RAM and ROM while retaining the original KIM reset vectors', () => {
    const rom = new Uint8Array(8192).fill(0xea);
    const map = createXkimMemoryMap(rom);
    const cell = address => Array.from(map.subarray(address * 2, address * 2 + 2));
    assert.deepEqual(cell(0x1700), [0, 1]);
    assert.deepEqual(cell(0x1ea0), [0, 1]);
    assert.deepEqual(cell(0x2000), [0, 2]);
    assert.deepEqual(cell(0xdfff), [0, 2]);
    assert.deepEqual(cell(0xe000), [0xea, 0]);
    assert.deepEqual(cell(0xfff9), [0xea, 0]);
    assert.deepEqual(cell(0xfffc), [0, 1]);
});

test('local xKIM media validates ROM size and case-insensitive 8.3 names', async () => {
    const rom = new Blob([new Uint8Array(8192)]);
    const text = new File(['hello'], 'intro.txt');
    const result = await readXkimMedia(rom, [text]);
    assert.deepEqual(result.files, [{name: 'intro.txt', bytes: new TextEncoder().encode('hello')}]);
    await assert.rejects(readXkimMedia(new Blob(), []), /8 KiB/);
    await assert.rejects(readXkimMedia(rom, [text, new File([], 'INTRO.TXT')]), /unique 8.3/);
    await assert.rejects(readXkimMedia(rom, [new File([], '../secret.txt')]), /unique 8.3/);
});

test('xKIM export preserves empty and binary files byte for byte', async () => {
    const files = [{name: 'EMPTY.TXT', bytes: new Uint8Array()}, {name: 'PROGRAM.BIN', bytes: Uint8Array.of(0, 255, 128)}];
    const blob = await createXkimArchive(files);
    const archive = await JSZip.loadAsync(await blob.arrayBuffer());
    for (const {name, bytes} of files) assert.deepEqual(await archive.file(name).async('uint8array'), bytes);
});

test('native FAT export streams bounded chunks, then finalizes or discards the staged image', async t => {
    // xKIM's Controller saves through the shared disk-image exporter (kim1-xkim.js
    // exportImage), so that is the function exercised here.
    const {saveDiskImage} = await import('../overlay/scratch-gui/src/lib/bw-machines/disk-image-download.js');
    const calls = [];
    const descriptors = Object.fromEntries(['window', 'FileReader'].map(key =>
        [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    t.after(() => {
        for (const [key, descriptor] of Object.entries(descriptors)) {
            if (descriptor) Object.defineProperty(globalThis, key, descriptor);
            else delete globalThis[key];
        }
    });
    globalThis.window = {__TAURI__: {core: {invoke: async (command, args) => {
        calls.push({command, ...args});
    }}}};
    globalThis.FileReader = class {
        async readAsDataURL (blob) {
            this.result = 'data:application/octet-stream;base64,' + Buffer.from(await blob.arrayBuffer()).toString('base64');
            this.onload();
        }
    };
    const bytes = new Uint8Array(700 * 1024).map((_, index) => index & 255);
    await saveDiskImage('saved.img', bytes, () => true);
    const finish = calls.pop();
    assert.equal(finish.command, 'finish_fat_image_export');
    assert.equal(finish.size, bytes.length);
    assert.equal(finish.filename, 'saved.img');
    let position = 0;
    for (const call of calls) {
        assert.equal(call.command, 'stage_fat_image_chunk');
        assert.equal(call.id, finish.id);
        assert.equal(call.offset, position);
        const chunk = Buffer.from(call.data, 'base64');
        assert.ok(chunk.length <= 192 * 1024);
        assert.deepEqual(new Uint8Array(chunk), bytes.subarray(position, position += chunk.length));
    }
    assert.equal(position, bytes.length);
    calls.length = 0;
    await saveDiskImage('cancelled.img', bytes, () => calls.length === 0);
    assert.deepEqual(calls.map(call => call.command), ['stage_fat_image_chunk', 'discard_fat_image_export']);
    assert.equal(calls[0].id, calls[1].id);
});

test('xKIM archive export belongs to the terminal through ZIP creation and native staging', async t => {
    const files = [{name: 'LESSON.BIN', bytes: Uint8Array.of(0, 0x42, 0xff)}];
    const previousWindow = globalThis.window;
    t.after(() => {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
    });
    for (const [phase, expected] of [
        ['open', ['is_mobile', 'write_temp_project', 'share_file_native', 'save_project']],
        ['already closed', []],
        ['creating ZIP', []],
        ['staging file', ['is_mobile', 'write_temp_project']]
    ]) {
        await t.test(phase, async () => {
            const terminal = await createXkimTerminal({rom: new Uint8Array(8192), files});
            const calls = [];
            globalThis.window = {__TAURI__: {core: {invoke: async (method, args) => {
                calls.push([method, args]);
                if (method === 'write_temp_project') {
                    if (phase === 'staging file') terminal.dispose();
                    return '/local/staged.zip';
                }
                return false;
            }}}};
            try {
                if (phase === 'already closed') terminal.dispose();
                const request = terminal.exportFiles();
                if (phase === 'creating ZIP') terminal.dispose();
                await request;
                assert.deepEqual(calls.map(([method]) => method), expected);
                if (phase === 'open') {
                    const {filename, bytes} = calls.at(-1)[1];
                    assert.equal(filename, 'xkim-files.zip');
                    const archive = await JSZip.loadAsync(Uint8Array.from(bytes));
                    assert.deepEqual(await archive.file('LESSON.BIN').async('uint8array'), files[0].bytes);
                }
            } finally { terminal.dispose(); }
        });
    }
});

const romFile = () => new Blob([new Uint8Array(8192)]);
const romWithRead = arrayBuffer => ({size: 8192, arrayBuffer});
const loose = (name, size, arrayBuffer = () => new ArrayBuffer(size)) => ({name, size, arrayBuffer});

test('xKIM ROM intake rejects a short read before inspecting the selected loose file', async () => {
    const file = loose('DATA.BIN', 1, assert.fail);
    await assert.rejects(readXkimMedia(romWithRead(() => new ArrayBuffer(8191)), [file]), /Could not read xKIM ROM/);
});

test('xKIM refuses an oversized ROM returned by a file with valid metadata', async () => {
    await assert.rejects(readXkimMedia(romWithRead(() => new ArrayBuffer(8193)), []), /Could not read xKIM ROM/);
});

test('xKIM reports a missing ROM reader through its localized picker error', async () => {
    await assert.rejects(readXkimMedia({size: 8192}, [], null, 'de-CH'), /xKIM-ROM konnte nicht gelesen werden/);
});

test('xKIM loose file size is checked before the ROM or any file is opened', async () => {
    const file = loose('EMPTY.TXT', -1, assert.fail);
    await assert.rejects(readXkimMedia(romWithRead(assert.fail), [file]), /unique 8\.3/);
});

test('xKIM rejects an unsafe claimed loose byte count', async () => {
    await assert.rejects(readXkimMedia(romWithRead(assert.fail), [loose('DATA.BIN', NaN)]), /unique 8\.3/);
});

test('xKIM reports a malformed loose filename before touching the ROM', async () => {
    await assert.rejects(readXkimMedia(romWithRead(assert.fail), [loose(42, 0)]), /unique 8\.3/);
});

test('xKIM distinguishes a changed file length from the valid original selection', async () => {
    const file = loose('DATA.BIN', 1, () => new ArrayBuffer(2));
    await assert.rejects(readXkimMedia(romFile(), [file]), error => {
        assert.match(error.message, /Could not read DATA.BIN/);
        return /size changed/.test(error.cause?.message);
    });
});

test('xKIM requires real ArrayBuffer bytes even when a loose file response has the right length', async () => {
    const file = loose('DATA.BIN', 1, () => [0x42]);
    await assert.rejects(readXkimMedia(romFile(), [file]), error => /ArrayBuffer/.test(error.cause?.message));
});

test('xKIM rejection names the unreadable file and preserves its read error', async () => {
    const cause = new Error('device ejected');
    const file = loose('DATA.BIN', 1, async () => { throw cause; });
    await assert.rejects(readXkimMedia(romFile(), [file]), error => {
        assert.match(error.message, /Could not read DATA.BIN/);
        return error.cause?.cause === cause;
    });
});

test('xKIM stops an obsolete launch even when the pending ROM read rejects', async () => {
    const controller = new AbortController();
    const pending = Promise.withResolvers();
    const opening = readXkimMedia(romWithRead(() => pending.promise), [], null, 'en', {signal: controller.signal});
    const cancelled = new Error('another machine was selected');
    controller.abort(cancelled);
    pending.reject(new Error('old file read failed'));
    await assert.rejects(opening, error => error === cancelled);
});

test('xKIM keeps the selected filenames and file collection across the ROM read', async () => {
    const selected = loose('ORIGINAL.BIN', 1);
    const files = [selected];
    const rom = romWithRead(() => {
        selected.name = 'RENAMED.BIN';
        files[0] = loose('OTHER.BIN', 1, assert.fail);
        return new ArrayBuffer(8192);
    });
    const mounted = await readXkimMedia(rom, files);
    assert.deepEqual(mounted.files, [{name: 'ORIGINAL.BIN', bytes: Uint8Array.of(0)}]);
});

test('xKIM media owns the ROM buffer after validation', async () => {
    const input = new Uint8Array(8192).fill(0xea);
    const {rom} = await readXkimMedia(romWithRead(() => input.buffer), []);
    input.fill(0);
    assert.equal(createXkimMemoryMap(rom)[0xe000 * 2], 0xea);
});

test('xKIM mounted loose files retain their original bytes after their source buffer changes', async () => {
    const input = Uint8Array.of(0x42);
    const {files} = await readXkimMedia(romFile(), [loose('DATA.BIN', 1, () => input.buffer)]);
    input.fill(0);
    assert.deepEqual(files[0].bytes, Uint8Array.of(0x42));
});

test('xKIM refuses an undersized disk before opening the ROM', async () => {
    const disk = loose('FLOPPY.IMG', 511, assert.fail);
    await assert.rejects(readXkimMedia(romWithRead(assert.fail), [], disk), /512 bytes and 128 MiB/);
});

test('xKIM accepts a ROM-only launch without a file selection', async () => {
    const mounted = await readXkimMedia(romFile());
    assert.deepEqual(mounted.files, []);
});

test('xKIM ZIP export rejects two names that collide in the guest', async () => {
    const files = ['hello.txt', 'HELLO.TXT'].map(name => ({name, bytes: Uint8Array.of(0)}));
    await assert.rejects(createXkimArchive(files), /unique 8\.3/);
});

test('xKIM ZIP export admits guest 8.3 filenames only', async () => {
    await assert.rejects(createXkimArchive([{name: 'sub/a.txt', bytes: new Uint8Array()}]), /unique 8\.3/);
});

test('xKIM ZIP export validates binary data and the guest file-count limit', async () => {
    await assert.rejects(createXkimArchive([{name: 'A.TXT', bytes: 'text'}]), /unique 8\.3/);
    const files = Array.from({length: 65}, (_, index) => ({name: `F${index}.TXT`, bytes: new Uint8Array()}));
    await assert.rejects(createXkimArchive(files), /up to 64 Corsham files/);
});

test('xKIM ZIP captures filenames and payloads before asynchronous compression', async () => {
    const file = {name: 'ORIGINAL.BIN', bytes: Uint8Array.of(0, 0x42, 0xff)};
    const request = createXkimArchive([file]);
    file.name = 'LATER.BIN';
    file.bytes.fill(0);
    const archive = await JSZip.loadAsync(await (await request).arrayBuffer());
    assert.deepEqual(Object.keys(archive.files), ['ORIGINAL.BIN']);
    assert.deepEqual(await archive.file('ORIGINAL.BIN').async('uint8array'), Uint8Array.of(0, 0x42, 0xff));
});
