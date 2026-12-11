// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolveObjectURL} from 'node:buffer';
import {setTimeout as delay} from 'node:timers/promises';
import JSZip from 'jszip';
import {createXkimTerminal, readXkimMedia} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim.js';
import {readXkimFatImage, writeXkimFatImage} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [romPath] = process.argv.slice(2);
assert.ok(romPath && process.argv.length === 3, 'Pass the locally built xKIM.bin.');
const rom = new Blob([await readFile(romPath)]);
const encoder = new TextEncoder();
const readText = bytes => Buffer.from(bytes).toString('ascii');

function blankFloppy () {
    const bytes = new Uint8Array(1440 * 1024);
    const disk = new DataView(bytes.buffer);
    bytes.set([0xeb, 0x3c, 0x90]);
    disk.setUint16(11, 512, true);
    bytes[13] = 1;
    disk.setUint16(14, 1, true);
    bytes[16] = 2;
    disk.setUint16(17, 224, true);
    disk.setUint16(19, 2880, true);
    bytes[21] = 0xf0;
    disk.setUint16(22, 9, true);
    disk.setUint16(510, 0xaa55, true);
    for (const sector of [1, 10]) bytes.set([0xf0, 0xff, 0xff], sector * 512);
    return bytes;
}

const downloads = new Map();
// Capture what the Controller would download. Terminal, FAT and ZIP logic run unchanged.
globalThis.window = {URL, setTimeout: callback => callback()};
globalThis.HTMLAnchorElement = class {
    get download () { return this.filename; }
    set download (filename) { this.filename = filename; }
    click () { downloads.set(this.download, resolveObjectURL(this.href)); }
};
globalThis.document = {
    createElement: () => new globalThis.HTMLAnchorElement(),
    body: {appendChild () {}, removeChild () {}}
};

const input = writeXkimFatImage(blankFloppy(), [
    {name: 'HELLO.TXT', bytes: encoder.encode('HELLO FROM THE FAT IMAGE\r\n')}
]);
const open = bytes => readXkimMedia(rom, [], new File([bytes], 'work.img'));

async function withGuest (media, run) {
    const terminal = await createXkimTerminal(media);
    let transcript = '';
    terminal.subscribe(text => { transcript = text; });
    async function command (line, expected) {
        const previous = transcript.length;
        assert.ok(terminal.send(line), `xKIM refused ${line}`);
        const deadline = Date.now() + 15000;
        while (!expected.test(transcript.slice(previous))) {
            assert.ok(Date.now() < deadline, `xKIM timed out at ${line}\n${transcript}`);
            await delay(10);
        }
    }
    try {
        await terminal.prepare(AbortSignal.timeout(30000));
        assert.match(transcript, /Extended KIM Monitor v1[.]8/);
        await run(command, terminal);
    } finally {
        terminal.dispose();
    }
}

await withGuest(await open(input), async (command, terminal) => {
    await command('D', /HELLO[.]TXT[\s\S]*>\s*$/);
    await command('T', /Enter filename:\s*$/);
    await command('hello.txt', /HELLO FROM THE FAT IMAGE[\s\S]*>\s*$/);
    await command('E', /E\s*$/);
    await command('0200', /0200 EA\s*$/);
    await command('5A', /0201 00\s*$/);
    await command('?', />\s*$/);
    await command('S', /S\s*$/);
    await command('0200', /0200-\s*$/);
    await command('0200', /display to console:\s*$/);
    await command('SAVE.HEX', /SAVE[.]HEX[\s\S]*>\s*$/);
    await terminal.exportFiles();
    await terminal.exportImage();
});

const zip = await JSZip.loadAsync(await downloads.get('xkim-files.zip').arrayBuffer());
const saved = await zip.file('SAVE.HEX').async('string');
assert.equal(saved, ':010200005AA3\r\n:00000001FF');
const exported = new Uint8Array(await downloads.get('work-updated.img').arrayBuffer());
assert.deepEqual(exported.subarray(0, 512), input.subarray(0, 512));
const files = new Map(readXkimFatImage(exported).map(file => [file.name, file.bytes]));
assert.equal(readText(files.get('SAVE.HEX')), saved);
assert.equal(readText(files.get('HELLO.TXT')), 'HELLO FROM THE FAT IMAGE\r\n');
assert.equal(readXkimFatImage(input).some(file => file.name === 'SAVE.HEX'), false);

await withGuest(await open(exported), async command => {
    await command('L', /load from console:\s*$/);
    await command('SAVE.HEX', /Success![\s\S]*>\s*$/);
    await command('E', /E\s*$/);
    await command('0200', /0200 5A\s*$/);
});
console.log('xKIM mounted FAT12, exported guest changes as ZIP and FAT, and loaded the updated image in a fresh guest.');
