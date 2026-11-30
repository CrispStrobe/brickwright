// SPDX-License-Identifier: BSD-3-Clause
// Convert the direct ACK C compiler's linked tiny-model image to DOS MZ.
import assert from 'node:assert/strict';

export function validateDosMz(input) {
    const bytes = Buffer.from(input);
    assert.ok(bytes.length >= 32 && bytes.readUInt16LE(0) === 0x5a4d, 'DOS output requires an MZ executable');
    const lastPage = bytes.readUInt16LE(2), pages = bytes.readUInt16LE(4);
    const headerBytes = bytes.readUInt16LE(8) * 16, relocations = bytes.readUInt16LE(6);
    assert.ok(pages > 0 && lastPage < 512 && (pages - 1) * 512 + (lastPage || 512) === bytes.length,
        'MZ page count does not match its file size');
    assert.ok(headerBytes >= 28 && headerBytes < bytes.length, 'Invalid MZ header size');
    assert.equal(relocations, 0, 'CrispBASIC tiny-model MZ must have no segment relocations');
    assert.equal(bytes.readUInt16LE(26), 0, 'MZ overlays are unsupported');
    const imageBytes = bytes.length - headerBytes, imageParagraphs = Math.ceil(imageBytes / 16);
    const minExtra = bytes.readUInt16LE(10), maxExtra = bytes.readUInt16LE(12);
    assert.ok(minExtra <= maxExtra && imageParagraphs + minExtra >= 0xff0,
        'MZ must allocate the complete 64 KiB tiny-model address space including its PSP');
    // DOS adds these 16-bit relative segments to the load segment, wrapping
    // modulo 65536. -16 selects the actual PSP, which precedes the load image.
    assert.equal(bytes.readUInt16LE(14), 0xfff0, 'MZ stack must share the PSP segment');
    assert.equal(bytes.readUInt16LE(16), 0xfffe, 'MZ stack must begin at the top of its near address space');
    assert.equal(bytes.readUInt16LE(20), 0x100, 'MZ entry must match ACK tiny-model origin 0100h');
    assert.equal(bytes.readUInt16LE(22), 0xfff0, 'MZ code must share the PSP segment');
    assert.ok(imageBytes <= 0xef00, 'MZ image leaves insufficient stack space');
    return {format: 'mz', imageBytes, headerBytes, memoryBytes: 65536,
        loadOffset: 0x100, executionOffset: 0x100, stackOffset: 0xfffe};
}

/** Read ACK's documented little-endian object layout after final linking.
 * DS/ES already identify the real DOS PSP on EXE entry. CS/SS are deliberately
 * relative -16 so the ordinary ACK tiny-model startup retains that same PSP,
 * its command line/environment and DOS memory-control block. No copied or
 * fabricated PSP, loader stub, or Cowgol-generated code is involved. */
export function packDosAckOut(input) {
    const bytes = Buffer.from(input);
    assert.ok(bytes.length >= 20 && bytes.readUInt16LE(0) === 0x0202, 'DOS conversion requires a linked ACK object');
    assert.equal(bytes.readUInt16LE(4), 0, 'DOS ACK image has unresolved references or special segment encoding');
    assert.equal(bytes.readUInt16LE(8), 0, 'DOS ACK image must have all relocations resolved');
    const count = bytes.readUInt16LE(6);
    assert.ok((count === 4 || count === 5) && 20 + 20 * count <= bytes.length, 'Invalid DOS ACK section table');
    const sections = [];
    let end = 0x100;
    for (let index = 0; index < count; index++) {
        const at = 20 + index * 20;
        const section = {address: bytes.readUInt32LE(at), size: bytes.readUInt32LE(at + 4),
            offset: bytes.readUInt32LE(at + 8), fileSize: bytes.readUInt32LE(at + 12)};
        assert.ok(section.address >= end && section.fileSize <= section.size &&
            section.offset >= 20 + 20 * count && section.offset + section.fileSize <= bytes.length,
        'DOS ACK sections overlap or are truncated');
        assert.ok(section.address + section.size <= 0xf000, 'DOS static storage must leave at least 4 KiB for its stack');
        if (index === 0) assert.ok(section.address === 0x100 && section.fileSize > 0, 'DOS text must begin at 0100h');
        if (index === 3) assert.equal(section.fileSize, 0, 'DOS BSS must be uninitialized');
        if (index === 4) assert.equal(section.size, 0, 'DOS ACK end section must be empty');
        end = section.address + section.size;
        sections.push(section);
    }
    const imageBytes = sections[2].address + sections[2].size - 0x100;
    const result = Buffer.alloc(32 + imageBytes), extra = 0xff0 - Math.ceil(imageBytes / 16);
    for (const [offset, value] of [[0, 0x5a4d], [2, result.length % 512], [4, Math.ceil(result.length / 512)],
        [8, 2], [10, extra], [12, extra], [14, 0xfff0], [16, 0xfffe], [20, 0x100], [22, 0xfff0], [24, 28]]) {
        result.writeUInt16LE(value, offset);
    }
    for (const section of sections.slice(0, 3)) {
        bytes.copy(result, 32 + section.address - 0x100, section.offset, section.offset + section.fileSize);
    }
    return {bytes: result, resources: {...validateDosMz(result), bssBytes: sections[3].size,
        staticEnd: end, stackReserveBytes: 65536 - end, cpu: '8086', os: 'MS-DOS 2+'}};
}
