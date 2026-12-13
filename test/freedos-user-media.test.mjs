// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createAmbMachine, readAmbBook} from '../overlay/scratch-gui/src/lib/bw-machines/amb-dos.js';
import {createGrafx2Machine, grafx2StarterBmp} from '../overlay/scratch-gui/src/lib/bw-machines/grafx2-dos.js';
import {createMicroWebMachine, readMicroWebIndex} from '../overlay/scratch-gui/src/lib/bw-machines/microweb-dos.js';
import {createTinyasmMachine, readTinyasmSource} from '../overlay/scratch-gui/src/lib/bw-machines/tinyasm-dos.js';

const decoder = new TextDecoder();
const encoder = new TextEncoder();
const unopenedFloppy = {get size () { assert.fail('Read the floppy before validating the selected attachment'); }};
const makeBook = () => {
    const bytes = new Uint8Array(27);
    const view = new DataView(bytes.buffer);
    bytes.set(encoder.encode('AMB1'));
    view.setUint16(4, 1, true);
    bytes.set(encoder.encode('index.ama'), 6);
    view.setUint32(18, 26, true);
    view.setUint16(22, 1, true);
    bytes[26] = 65;
    return bytes;
};
const withAttachment = (create, precedingInputs = []) => (file, signal) =>
    create(unopenedFloppy, signal, ...precedingInputs, file);

const cases = [
    ['AMB book', makeBook(), withAttachment(createAmbMachine, [null])],
    ['GrafX2 BMP', grafx2StarterBmp(), withAttachment(createGrafx2Machine, [null, null, null, null])],
    ['MicroWeb HTML', encoder.encode('<p>Hello</p>'), withAttachment(createMicroWebMachine, [null])],
    ['TinyASM source', encoder.encode('ret'), withAttachment(createTinyasmMachine, [null])]
];

for (const [label, bytes, launch] of cases) {
    test(`${label} extent is captured and verified before opening the boot disk`, async () => {
        let size = bytes.length + 1;
        const changed = {
            get size () { return size; },
            async arrayBuffer () {
                size = bytes.length;
                return bytes.buffer;
            },
            async text () { return 'ret'; }
        };
        await assert.rejects(launch(changed), new RegExp(`selected ${label} file size changed`));
    });

    test(`cancelling the selected ${label} read keeps the launch reason`, async () => {
        const owner = new AbortController();
        const reason = new Error('Switched machines while opening the attachment');
        const read = async () => {
            owner.abort(reason);
            return bytes.buffer;
        };
        await assert.rejects(launch({size: bytes.length, arrayBuffer: read, text: read}, owner.signal),
            error => error === reason);
    });
}

test('AMB keeps its own accepted bytes when the file adapter returns a shared buffer', async () => {
    const bytes = makeBook();
    const book = await readAmbBook({size: bytes.length, arrayBuffer: async () => bytes.buffer});
    bytes[26] = 90;
    assert.equal(book[26], 65);
});

test('the bundled AMB book download has the cancelling launch as its owner', async t => {
    const owner = new AbortController();
    const reason = new Error('Closed Machines during the bundled AMB download');
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.match(url, /brickwright-manual[.]amb$/);
        assert.equal(options?.signal, owner.signal);
        owner.abort(reason);
        throw new Error('Fetch stopped');
    });
    await assert.rejects(readAmbBook(undefined, owner.signal), error => error === reason);
});

test('the bundled AMB download checks the expected byte count', async t => {
    t.mock.method(globalThis, 'fetch', async () => new Response(new Uint8Array(797)));
    await assert.rejects(readAmbBook(), /expected 796/);
});

test('MicroWeb and TinyASM retain BOM handling and normalize uploaded DOS text', async () => {
    assert.equal(decoder.decode(await readMicroWebIndex(new Blob(['\ufeff<p>Hello</p>\r<p>World</p>\n']))),
        '<p>Hello</p>\r\n<p>World</p>\r\n');
    assert.equal(decoder.decode(await readTinyasmSource(new Blob(['\ufefforg 100h\nret\r']))),
        'org 100h\r\nret\r\n');
});

test('the TinyASM catalog Code handoff forwards the active launch signal to a selected source', async () => {
    const {libraryMedia} = await import('../overlay/scratch-gui/src/lib/bw-machines/library-media.js');
    const entry = libraryMedia.find(item => item.id === 'tinyasm-dos');
    const owner = new AbortController();
    const reason = new Error('Cancelled while importing source into Code');
    const bytes = encoder.encode('ret');
    const file = {
        size: bytes.length,
        async arrayBuffer () {
            owner.abort(reason);
            return bytes.buffer;
        },
        async text () { return 'ret'; }
    };
    await assert.rejects(entry.readGuestCode([undefined, undefined, file], owner.signal), error => error === reason);
});
