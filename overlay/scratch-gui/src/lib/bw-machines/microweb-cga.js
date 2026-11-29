// SPDX-License-Identifier: BSD-3-Clause
import {FUNSCII} from 'bw-board/funscii-font.js';

const firstGlyph = 32;
const glyphCount = 256 - firstGlyph;
const glyphMetadataSize = 5;
const assetEntrySize = 12;

function bitmapFont (scale) {
    const width = 8 * scale;
    const pitch = scale;
    const bitmapOffset = glyphCount * glyphMetadataSize + 1;
    const bytes = new Uint8Array(bitmapOffset + glyphCount * width * pitch);
    const data = new DataView(bytes.buffer);
    bytes[bitmapOffset - 1] = width;
    for (let glyph = 0; glyph < glyphCount; glyph++) {
        const code = glyph + firstGlyph;
        const character = code < 127 || code >= 192 ? code : code === 160 ? 32 : 63;
        const index = glyph * glyphMetadataSize;
        const offset = glyph * width * pitch;
        bytes[index] = width;
        bytes[index + 2] = width - 1;
        data.setUint16(index + 3, offset, true);
        for (let y = 0; y < width; y++) {
            const row = FUNSCII[character * 8 + Math.floor(y / scale)];
            for (let x = 0; x < width; x++) {
                if (row & (1 << Math.floor(x / scale))) {
                    bytes[bitmapOffset + offset + y * pitch + (x >> 3)] |= 0x80 >> (x & 7);
                }
            }
        }
    }
    return bytes;
}

function icon (rows) {
    // MicroWeb's 16-bit DOS ImageMetadata has an eight-byte header.
    return Uint8Array.of(8, 0, 8, 0, 1, 0, 1, 0, ...rows);
}

function pointer () {
    const bytes = new Uint8Array(68);
    const data = new DataView(bytes.buffer);
    const rows = [0x8000, 0xc000, 0xa000, 0x9000, 0x8800, 0xf800, 0xa000, 0x1000];
    for (let y = 0; y < 16; y++) {
        const row = rows[y] || 0;
        data.setUint16(y * 2, ~row, true);
        data.setUint16(32 + y * 2, row, true);
    }
    return bytes;
}

export function microWebCgaPack () {
    const small = bitmapFont(1);
    const large = bitmapFont(2);
    const cursor = pointer();
    const assets = [
        ['FHELV1', small], ['FHELV2', small], ['FHELV3', large],
        ['FCOUR1', small], ['FCOUR2', small], ['FCOUR3', large],
        ['CMOUSE', cursor], ['CLINK', cursor], ['CTEXT', cursor],
        ['IIMG', icon([0xff, 0x81, 0xa1, 0x89, 0x95, 0xab, 0xff, 0])],
        ['IBROKEN', icon([0xff, 0xc3, 0xa5, 0x99, 0x99, 0xa5, 0xc3, 0xff])],
        ['ICHECK1', icon([0x7e, 0x42, 0x42, 0x42, 0x42, 0x42, 0x7e, 0])],
        ['ICHECK2', icon([0x7e, 0x42, 0x46, 0x4a, 0x72, 0x62, 0x7e, 0])],
        ['IRADIO1', icon([0x3c, 0x42, 0x81, 0x81, 0x81, 0x81, 0x42, 0x3c])],
        ['IRADIO2', icon([0x3c, 0x42, 0x99, 0xbd, 0xbd, 0x99, 0x42, 0x3c])],
        ['IDOWN', icon([0, 0, 0x7e, 0x3c, 0x18, 0, 0, 0])],
        ['END', new Uint8Array()]
    ];
    const header = 2 + assets.length * assetEntrySize;
    const bytes = new Uint8Array(assets.reduce((size, [, asset]) => size + asset.length, header));
    const data = new DataView(bytes.buffer);
    const encoder = new TextEncoder();
    data.setUint16(0, assets.length, true);
    let offset = header;
    assets.forEach(([name, asset], index) => {
        const entry = 2 + index * assetEntrySize;
        bytes.set(encoder.encode(name), entry);
        data.setUint32(entry + 8, offset, true);
        bytes.set(asset, offset);
        offset += asset.length;
    });
    return bytes;
}
