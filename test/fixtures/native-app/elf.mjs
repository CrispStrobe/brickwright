// SPDX-License-Identifier: BSD-3-Clause
// Independent small ELF images for format boundaries. These describe linked
// bytes; tests of actual machine-code execution belong to the native provider.
export function elfFixture ({bits = 64, little = true, type = 2, machine = bits === 64 ? 62 : 3,
    entry = 0x1000n, segments = [{type: 1, flags: 5, address: 0x1000n, bytes: Uint8Array.of(0xc3)}]} = {}) {
    const headerSize = bits === 64 ? 64 : 52;
    const programSize = bits === 64 ? 56 : 32;
    const dataStart = headerSize + segments.length * programSize;
    const bytes = new Uint8Array(dataStart + segments.reduce((size, segment) => size + segment.bytes.length, 0));
    const view = new DataView(bytes.buffer);
    const word = (offset, value) => bits === 64 ? view.setBigUint64(offset, BigInt(value), little) :
        view.setUint32(offset, Number(value), little);
    bytes.set([0x7f, 0x45, 0x4c, 0x46, bits === 64 ? 2 : 1, little ? 1 : 2, 1]);
    view.setUint16(16, type, little);
    view.setUint16(18, machine, little);
    view.setUint32(20, 1, little);
    word(24, entry);
    word(bits === 64 ? 32 : 28, headerSize);
    view.setUint16(bits === 64 ? 52 : 40, headerSize, little);
    view.setUint16(bits === 64 ? 54 : 42, programSize, little);
    view.setUint16(bits === 64 ? 56 : 44, segments.length, little);
    let dataOffset = dataStart;
    for (const [index, segment] of segments.entries()) {
        const offset = headerSize + index * programSize;
        view.setUint32(offset, segment.type, little);
        view.setUint32(offset + (bits === 64 ? 4 : 24), segment.flags || 0, little);
        word(offset + (bits === 64 ? 8 : 4), dataOffset);
        word(offset + (bits === 64 ? 16 : 8), segment.address || 0n);
        word(offset + (bits === 64 ? 32 : 16), segment.bytes.length);
        word(offset + (bits === 64 ? 40 : 20), segment.memorySize ?? segment.bytes.length);
        word(offset + (bits === 64 ? 48 : 28), 1);
        bytes.set(segment.bytes, dataOffset);
        dataOffset += segment.bytes.length;
    }
    return bytes;
}
