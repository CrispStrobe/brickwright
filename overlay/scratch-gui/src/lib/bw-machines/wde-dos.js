// SPDX-License-Identifier: BSD-3-Clause
import {guestWebMedia} from './guest-downloads.js';
import {createFreedosGuest, dosText, readFreedosGuestPackage} from './freedos-guest.js';
import {writeDosFloppyFiles} from './kim1-xkim-fat.js';

export const wdeLicenseUrl = 'https://github.com/Baron-von-Riedesel/WDe/blob/f54e084571ec193e26f70031f798f619f9f9ba7a/readme.txt';
export const wdeDownload = 'https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/repositories/1.4/disk/wde.zip';

const release = {
    title: 'WDe 1.1', name: 'WDe', size: 219909,
    sha256: 'fde5e1469b3bf7c4aa70b4a91e620bbb9c512425075063752eaf923a8626f353',
    variants: [guestWebMedia.wde],
    files: ['BIN/WDE.COM', 'DOC/WDE/LICENSE.TXT']
};

export function createWdeSampleDisk () {
    const sectorSize = 512;
    const sectorCount = 128;
    const bytes = new Uint8Array(sectorSize * sectorCount);
    const bpb = new DataView(bytes.buffer);
    const encode = new TextEncoder();
    bytes.set([0xeb, 0x3c, 0x90]);
    bytes.set(encode.encode('BRICKWRT'), 3);
    bpb.setUint16(11, sectorSize, true);
    bytes[13] = 1; // Sectors per cluster
    bpb.setUint16(14, 1, true); // Reserved sectors
    bytes[16] = 2; // FAT copies
    bpb.setUint16(17, 32, true); // Root entries
    bpb.setUint16(19, sectorCount, true);
    bytes[21] = 0xf0; // Removable media
    bpb.setUint16(22, 1, true); // Sectors per FAT
    bpb.setUint16(24, 8, true); // Sectors per track
    bpb.setUint16(26, 1, true); // Heads
    bytes[38] = 0x29; // Extended boot signature
    bpb.setUint32(39, 0x42574c42, true);
    bytes.set(encode.encode('BRICK LAB  FAT12   '), 43);
    bytes.set([0x55, 0xaa], 510);
    for (const sector of [1, 2]) bytes.set([0xf0, 0xff, 0xff], sector * sectorSize);
    return writeDosFloppyFiles(bytes, [{name: 'SAMPLE.TXT', bytes: dosText(['BRICKWRIGHT FAT LAB'])}]);
}

export function createWdeMachine (floppy, signal, archive) {
    return createFreedosGuest(floppy, {
        title: 'WDe 1.1 (FAT12)', machine: 'i80386',
        readFiles: async () => [
            ...await readFreedosGuestPackage(archive, release, signal),
            {name: 'LAB.IMG', bytes: createWdeSampleDisk()}
        ],
        startup: ['WDE -m LAB.IMG']
    }, signal);
}
