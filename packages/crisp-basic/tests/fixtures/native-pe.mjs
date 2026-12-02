// SPDX-License-Identifier: BSD-3-Clause
// Structurally realistic PE images for parser tests only. These synthetic
// payloads are never executed; actual host builds supply execution evidence.
export function nativePeFixture({architecture = 'x64', sectionAlignment = 4096,
    fileAlignment = 512, bss = false} = {}) {
    const [machine, magic] = {ia32: [0x014c, 0x010b], x64: [0x8664, 0x020b], arm64: [0xaa64, 0x020b]}[architecture];
    const wide = magic === 0x020b, optionalSize = wide ? 240 : 224;
    const optional = 152, sections = optional + optionalSize, count = bss ? 3 : 2;
    const headersSize = Math.ceil((sections + count * 40) / fileAlignment) * fileAlignment;
    const textAddress = Math.ceil(headersSize / sectionAlignment) * sectionAlignment;
    const dataAddress = textAddress + Math.ceil(fileAlignment / sectionAlignment) * sectionAlignment;
    const bssAddress = dataAddress + Math.ceil(fileAlignment / sectionAlignment) * sectionAlignment;
    const bytes = Buffer.alloc(headersSize + fileAlignment * 2);
    bytes.write('MZ'); bytes.writeUInt32LE(128, 0x3c);
    bytes.writeUInt32LE(0x00004550, 128);
    bytes.writeUInt16LE(machine, 132); bytes.writeUInt16LE(count, 134);
    bytes.writeUInt16LE(optionalSize, 148); bytes.writeUInt16LE(wide ? 0x22 : 0x102, 150);
    bytes.writeUInt16LE(magic, optional);
    bytes.writeUInt32LE(fileAlignment, optional + 4);
    bytes.writeUInt32LE(fileAlignment, optional + 8);
    bytes.writeUInt32LE(textAddress, optional + 16);
    bytes.writeUInt32LE(textAddress, optional + 20);
    if (wide) bytes.writeBigUInt64LE(0x140000000n, optional + 24);
    else {
        bytes.writeUInt32LE(dataAddress, optional + 24);
        bytes.writeUInt32LE(0x400000, optional + 28);
    }
    bytes.writeUInt32LE(sectionAlignment, optional + 32);
    bytes.writeUInt32LE(fileAlignment, optional + 36);
    bytes.writeUInt16LE(6, optional + 40); bytes.writeUInt16LE(6, optional + 48);
    bytes.writeUInt32LE(bss ? bssAddress + sectionAlignment : bssAddress, optional + 56);
    bytes.writeUInt32LE(headersSize, optional + 60);
    bytes.writeUInt16LE(3, optional + 68);
    bytes.writeUInt32LE(16, optional + (wide ? 108 : 92));
    function section(index, name, virtualSize, address, rawSize, rawOffset, flags) {
        const offset = sections + index * 40;
        bytes.write(name, offset);
        bytes.writeUInt32LE(virtualSize, offset + 8); bytes.writeUInt32LE(address, offset + 12);
        bytes.writeUInt32LE(rawSize, offset + 16); bytes.writeUInt32LE(rawOffset, offset + 20);
        bytes.writeUInt32LE(flags, offset + 36);
    }
    section(0, '.text', 96, textAddress, fileAlignment, headersSize, 0x60000020);
    section(1, '.data', 64, dataAddress, fileAlignment, headersSize + fileAlignment, 0xc0000040);
    if (bss) section(2, '.bss', 128, bssAddress, 0, 0, 0xc0000080);
    bytes.fill(0x90, headersSize, headersSize + 96);
    bytes.fill(0x5a, headersSize + fileAlignment, headersSize + fileAlignment + 64);
    return bytes;
}
