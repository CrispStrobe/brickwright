// SPDX-License-Identifier: BSD-3-Clause
import {readGuestFileBytes} from './guest-file-bytes.js';
import {createFreedosGuest, dosText, readFreedosGuestPackage} from './freedos-guest.js';
import {microWebCgaPack} from './microweb-cga.js';

export const microWebSourceUrl = 'https://github.com/jhhoward/MicroWeb/tree/da32421274f7ff926871714af76d1a3f660a4f60';
export const microWebDownload = 'https://github.com/jhhoward/MicroWeb/releases/download/v2.1/MicroWeb.zip';

const release = {
    title: 'MicroWeb 2.1', name: 'MicroWeb', size: 158469,
    sha256: 'fd0b48540b447e3d1399f9af478c5ee504cb6879f2a7e0449d76ba95d5e51459',
    files: ['MICROWEB.EXE']
};

export const microWebIndex = [
    '<html><head><title>Offline atlas</title></head><body>',
    '<h1>OFFLINE ATLAS</h1>',
    '<p>Two local pages on a single floppy.</p>',
    '<p><a href="MAP.HTM">Open the floppy map</a></p>',
    '</body></html>'
];

const mapPage = [
    '<html><head><title>Floppy map</title></head><body>',
    '<h1>FLOPPY MAP</h1>',
    '<p><img src="MAP.GIF" width="48" height="24" alt="Three disk tracks"></p>',
    '<p><a href="INDEX.HTM">Back to the atlas</a></p>',
    '</body></html>'
];
const mapGif = 'R0lGODlhMAAYAPABAAAAAP///yH5BAAAAAAALAAAAAAwABgAAAJwhI+py+0P4wq02ouz1mj7D1JdSJbBaKYbejKY8roV28SsKOOGVV+wn2vtZkHdwfYz8orCI3BCHBoTSGk02VxCtU4u9eq9Na1TWncsxpbP5u2VjGbL3eVqGxA+159YseqfBSioNCjoV0giobjI2NhYAAA7';

export async function readMicroWebIndex (file, signal) {
    signal?.throwIfAborted();
    if (!file) return dosText(microWebIndex);
    const size = file.size;
    if (!Number.isSafeInteger(size) || size < 1 || size > 12 * 1024) {
        throw new Error('Choose a nonempty HTML file up to 12 KiB.');
    }
    const bytes = await readGuestFileBytes(file, size, 'selected MicroWeb HTML', signal);
    const text = new TextDecoder().decode(bytes);
    if (!text.trim() || /[^\x09\x0a\x0d\x20-\x7e]/.test(text)) throw new Error('The MicroWeb lesson uses ASCII HTML.');
    return dosText(text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n'));
}

export async function createMicroWebMachine (floppy, signal, archive, index) {
    const input = await readMicroWebIndex(index, signal);
    return createFreedosGuest(floppy, {
        title: 'MicroWeb 2.1 (offline)', machine: 'i8086', floppyFormat: '120m',
        readFiles: async () => [
            ...await readFreedosGuestPackage(archive, release, signal),
            {name: 'CGA.DAT', bytes: microWebCgaPack()},
            {name: 'INDEX.HTM', bytes: input},
            {name: 'MAP.HTM', bytes: dosText(mapPage)},
            {name: 'MAP.GIF', bytes: Uint8Array.from(atob(mapGif), byte => byte.charCodeAt(0))}
        ],
        startup: ['MICROWEB -video=a -noxms -noems A:\\INDEX.HTM']
    }, signal);
}
