// SPDX-License-Identifier: BSD-3-Clause
import {readGuestFileBytes} from './guest-file-bytes.js';
import {defaultImageFetcher} from './activate.js';
import {createFreedosGuest, readFreedosGuestPackage} from './freedos-guest.js';

export const ambProjectUrl = 'https://mateusz.fr/amb/';
export const ambReaderUrl = `${ambProjectUrl}archiwum/amb-20250827-dos.zip`;
const reader = {
    title: 'AMB Reader', name: 'AMB Reader', size: 10039,
    sha256: 'b8b8b4e51d19ab4204f4ab419bd2673fc535b9c9bf11ff36895adb519fb220fa',
    directory: '', files: ['amb.com', 'amb.txt']
};
const starterBook = {
    url: 'static/roms/brickwright-manual.amb',
    bytes: 796,
    sha256: 'ef26cb0d601ff390958f7496a4ff23d80e83b47cc97ed13c3a1c9eb92957109e'
};

const bookLimit = 64 * 1024;
export async function readAmbBook (file, signal) {
    signal?.throwIfAborted();
    if (!file) return (await defaultImageFetcher(starterBook, {signal})).bytes;
    const size = file.size;
    if (!Number.isSafeInteger(size) || size < 26 || size > bookLimit) {
        throw new Error('Choose an AMB book up to 64 KiB.');
    }
    const bytes = await readGuestFileBytes(file, size, 'selected AMB book', signal);
    const view = new DataView(bytes.buffer);
    const signature = new TextDecoder().decode(bytes.subarray(0, 4));
    if (signature !== 'AMB1') throw new Error('The book must use the AMB1 format.');
    const count = view.getUint16(4, true);
    const dataAt = 6 + 20 * count;
    if (!count || dataAt > bytes.length) throw new Error('The AMB directory is incomplete.');
    let index = false;
    for (let entry = 6; entry < dataAt; entry += 20) {
        const name = new TextDecoder().decode(bytes.subarray(entry, entry + 12)).replace(/\0.*$/, '').toLowerCase();
        const offset = view.getUint32(entry + 12, true);
        const length = view.getUint16(entry + 16, true);
        if (offset < dataAt || offset + length > bytes.length) throw new Error('An AMB article extends outside the book.');
        if (name === 'index.ama' || name === 'index.amc') index = true;
    }
    if (!index) throw new Error('The AMB book requires an index article.');
    return bytes;
}

export async function createAmbMachine (floppy, signal, readerArchive, book) {
    const selectedBook = book ? await readAmbBook(book, signal) : null;
    return createFreedosGuest(floppy, {
        title: reader.title,
        machine: 'i8086',
        readFiles: async () => {
            const program = await readFreedosGuestPackage(readerArchive, reader, signal);
            return [...program, {name: 'MANUAL.AMB', bytes: selectedBook ?? await readAmbBook(null, signal)}];
        },
        startup: ['AMB MANUAL.AMB']
    }, signal);
}
