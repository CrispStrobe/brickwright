// SPDX-License-Identifier: MIT
import {drives} from './profiles.mjs';

const encoder = new TextEncoder();
const recordSize = 128;
const sourceLimit = 128 * recordSize;
const erased = 0xe5;
const entrySize = 32;

export function stageSourceDisk(image, kind, text, filename = 'BWDEMO.ASM') {
    const parts = /^([A-Z0-9_]{1,8})\.(ASM|PAS)$/.exec(filename);
    if (!parts) throw new Error('Use an uppercase CP/M-65 ASM or PAS filename');
    const [, name, extension] = parts;
    const sourceName = name.padEnd(8) + extension;
    const drive = drives.find(profile => profile.kind === kind);
    if (!drive) throw new Error('Unknown CP/M-65 drive');
    const {bootBytes, blockSize, directoryEntries, allocationBytes, rawBytes} = drive;
    if (image.length !== rawBytes) throw new Error('Unexpected raw CP/M-65 disk size');
    if (typeof text !== 'string' || /[^\t\r\n\x20-\x7e]/.test(text) || !text.trim()) {
        throw new Error('CP/M-65 source must contain ASCII text');
    }
    const normalized = text.replace(/\r\n|\n|\r/g, '\r\n');
    if (normalized.length >= sourceLimit) throw new Error('CP/M-65 source must fit in one 16 KiB extent');
    const source = encoder.encode(normalized + '\x1a');

    const directoryEnd = bootBytes + directoryEntries * entrySize;
    const directoryBlocks = Math.ceil((directoryEnd - bootBytes) / blockSize);
    const totalBlocks = Math.floor((image.length - bootBytes) / blockSize);
    const usedBlocks = new Set();
    let freeEntry = -1;
    for (let offset = bootBytes; offset < directoryEnd; offset += entrySize) {
        const user = image[offset];
        if (user === erased) {
            if (freeEntry === -1) freeEntry = offset;
            continue;
        }
        if (user > 15) throw new Error('Unsupported CP/M-65 directory entry');
        const name = String.fromCharCode(...image.subarray(offset + 1, offset + 12).map(value => value & 0x7f));
        if (user === 0 && name === sourceName) throw new Error(`The source disk already contains ${filename}`);
        for (let slot = offset + 16; slot < offset + entrySize; slot += allocationBytes) {
            const block = allocationBytes === 2 ? image[slot] | (image[slot + 1] << 8) : image[slot];
            if (block === 0) continue;
            if (block < directoryBlocks || block >= totalBlocks || usedBlocks.has(block)) {
                throw new Error('Invalid CP/M-65 block allocation');
            }
            usedBlocks.add(block);
        }
    }
    if (freeEntry === -1) throw new Error('The CP/M-65 directory is full');

    const requiredBlocks = Math.ceil(source.length / blockSize);
    const blocks = [];
    for (let block = directoryBlocks; block < totalBlocks && blocks.length < requiredBlocks; block++) {
        if (!usedBlocks.has(block)) blocks.push(block);
    }
    if (blocks.length !== requiredBlocks) throw new Error('The CP/M-65 disk has insufficient free space');

    const disk = Uint8Array.from(image);
    const entry = disk.subarray(freeEntry, freeEntry + entrySize);
    entry.fill(0);
    entry.set(encoder.encode(sourceName), 1);
    // The pinned disk format stores the final record byte count in S1.
    entry[13] = source.length % recordSize;
    entry[15] = Math.ceil(source.length / recordSize);
    blocks.forEach((block, index) => {
        const slot = 16 + index * allocationBytes;
        entry[slot] = block & 0xff;
        if (allocationBytes === 2) entry[slot + 1] = block >>> 8;
        const start = bootBytes + block * blockSize;
        disk.fill(0x1a, start, start + blockSize);
        disk.set(source.subarray(index * blockSize, (index + 1) * blockSize), start);
    });
    return disk;
}
