// SPDX-License-Identifier: BSD-3-Clause
import {drives} from './cpm65-media/profiles.mjs';
import {kim1T} from './kim1-l10n.js';

const entrySize = 32;
const recordSize = 128;

function* userZeroEntries (image, {bootBytes, directoryEntries}) {
    for (let index = 0; index < directoryEntries; index++) {
        const offset = bootBytes + index * entrySize;
        const entry = image.subarray(offset, offset + entrySize);
        if (entry[0] !== 0) continue;
        const name = String.fromCharCode(...entry.subarray(1, 12).map(value => value & 0x7f));
        yield {offset, entry, name};
    }
}

// Code stages one extent with a CP/M EOF marker and the final record byte count.
function readWorkspaceSource (image, drive, sourceEntry, invalid) {
    const {bootBytes, blockSize, directoryEntries, allocationBytes} = drive;
    const directoryBlocks = Math.ceil(directoryEntries * entrySize / blockSize);
    const totalBlocks = Math.floor((image.length - bootBytes) / blockSize);
    const records = sourceEntry[15];
    const tail = sourceEntry[13];
    if (sourceEntry[12] !== 0 || sourceEntry[14] !== 0 || records < 1 || records > 128 || tail >= recordSize) {
        throw invalid();
    }
    const size = (records - 1) * recordSize + (tail || recordSize);
    const bytes = new Uint8Array(size);
    const seen = new Set();
    for (let offset = 0; offset < size; offset += blockSize) {
        const slot = 16 + (offset / blockSize) * allocationBytes;
        const block = sourceEntry[slot] | (allocationBytes === 2 ? sourceEntry[slot + 1] << 8 : 0);
        if (block < directoryBlocks || block >= totalBlocks || seen.has(block)) throw invalid();
        seen.add(block);
        const start = bootBytes + block * blockSize;
        bytes.set(image.subarray(start, start + Math.min(blockSize, size - offset)), offset);
    }
    if (bytes[size - 1] !== 0x1a) throw invalid();
    const source = new TextDecoder('utf-8', {ignoreBOM: true}).decode(bytes.subarray(0, size - 1)).replace(/\r\n?/g, '\n');
    if (!source.trim() || /[^\t\n\x20-\x7e]/.test(source)) throw invalid();

    return source;
}

export function readAsmWorkspaceDisk (image, kind, locale) {
    const drive = drives.find(profile => profile.kind === kind);
    const invalid = () => new Error(kim1T(locale, 'cpmAsmWorkspaceInvalid'));
    if (!drive || image.length !== drive.rawBytes) throw invalid();
    const candidates = [];
    for (const {entry, name} of userZeroEntries(image, drive)) {
        const match = /^BWDEMO([1-9A-Z][0-9A-Z]?)? *ASM$/.exec(name);
        if (match) candidates.push({entry, number: Number.parseInt(match[1] || '0', 36)});
    }
    candidates.sort((left, right) => right.number - left.number);
    const [selected, other] = candidates;
    if (!selected) return undefined;
    if (other?.number === selected.number) throw invalid();
    return readWorkspaceSource(image, drive, selected.entry, invalid);
}

export function readPascalWorkspaceDisk (image, kind, locale) {
    const drive = drives.find(profile => profile.kind === kind);
    const invalid = () => new Error(kim1T(locale, 'cpmPascalWorkspaceInvalid'));
    if (!drive || image.length !== drive.rawBytes) throw invalid();
    const workEntries = [];
    let sourceEntry;
    for (const {offset, entry, name} of userZeroEntries(image, drive)) {
        if (name === 'DEMO    PAS') {
            if (sourceEntry) throw invalid();
            sourceEntry = entry;
        }
        if (name === 'DEMO    PAS' || name === 'DEMO    OBP' || name === 'DEMO    OBB') workEntries.push(offset);
    }
    if (!sourceEntry) throw new Error(kim1T(locale, 'cpmPascalWorkspaceMissing'));
    const source = readWorkspaceSource(image, drive, sourceEntry, invalid);

    // Leave unrelated files and other user areas alone. Removing the old output
    // names before compilation prevents a failed build from using stale code.
    const disk = Uint8Array.from(image);
    for (const offset of workEntries) disk[offset] = 0xe5;
    return {source, disk};
}
