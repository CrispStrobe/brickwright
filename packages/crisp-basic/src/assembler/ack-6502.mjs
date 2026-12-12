// SPDX-License-Identifier: BSD-3-Clause
// ACK out.h, stamp 0. A single alignment-1 text section, exported labels,
// explicit imports and little-endian RELO2 fixups. All offsets are file
// offsets except symbol values and patch sites, which are section-relative.
const HEADER = 40, RELO = 10, NAME = 12;
const TEXT = 2, SECTION = 0x100 | TEXT, EXTERNAL = 0x80, DEFINED = EXTERNAL | TEXT;
const validName = /^[A-Za-z_][A-Za-z0-9_]*%?$/;

export function writeObject(assembler, text, labels, imports, relocations) {
    const symbols = [['.text.' + assembler, SECTION, 0]];
    for (const [name, address] of labels) symbols.push([name, DEFINED, address]);
    for (const name of imports) symbols.push([name, EXTERNAL, 0]);
    if (symbols.length > 65535 || relocations.length > 65535)
        throw new RangeError('ACK symbol or relocation count overflow');
    const indexes = new Map(symbols.map(([name], i) => [name, i]));
    const strings = new TextEncoder().encode(symbols.map(([name]) => name + '\0').join(''));
    const rel = HEADER + text.length, names = rel + RELO * relocations.length;
    const chars = names + NAME * symbols.length;
    const bytes = new Uint8Array(chars + strings.length);
    const view = new DataView(bytes.buffer);
    const word = (pos, value) => view.setUint16(pos, value, true);
    const long = (pos, value) => view.setUint32(pos, value, true);
    word(0, 0x0202);
    word(4, imports.size ? 4 : 0); // HF_LINK
    word(6, 1);
    word(8, relocations.length);
    word(10, symbols.length);
    long(12, text.length);
    long(16, strings.length);
    long(24, text.length);
    long(28, HEADER);
    long(32, text.length);
    long(36, 1);
    bytes.set(text, HEADER);
    for (const [i, {offset, symbol}] of relocations.entries()) {
        const pos = rel + RELO * i;
        word(pos, 2); // RELO2
        word(pos + 2, TEXT);
        word(pos + 4, indexes.get(symbol));
        long(pos + 6, offset);
    }
    let cursor = chars;
    for (const [i, [name, type, value]] of symbols.entries()) {
        const pos = names + NAME * i;
        long(pos, cursor);
        word(pos + 4, type);
        long(pos + 8, value);
        cursor += name.length + 1;
    }
    bytes.set(strings, chars);
    return bytes;
}

// Only admit the subset we emit. ACK itself is architecture-neutral, so
// retain the target in a local section name for offline profile checks.
export function readObject(bytes) {
    const fail = () => { throw new TypeError('Invalid or unsupported CrispBASIC 6502 ACK object'); };
    if (!(bytes instanceof Uint8Array) || bytes.length < HEADER) fail();
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const word = pos => view.getUint16(pos, true);
    const long = pos => view.getUint32(pos, true);
    const count = word(10), size = long(12), rel = HEADER + size;
    const names = rel + RELO * word(8), chars = names + NAME * count;
    if (long(0) !== 0x0202 || word(6) !== 1 || !count || !size || size > 65536 ||
        chars + long(16) !== bytes.length || long(20) || long(24) !== size ||
        long(28) !== HEADER || long(32) !== size || long(36) !== 1) fail();
    const labels = new Map(), imports = new Set(), symbols = [], decoder = new TextDecoder('utf-8', {ignoreBOM: true});
    let cursor = chars, assembler;
    for (let i = 0; i < count; ++i) {
        const pos = names + NAME * i, type = word(pos + 4), value = long(pos + 8);
        const end = bytes.indexOf(0, cursor);
        if (end < 0 || long(pos) !== cursor || word(pos + 6)) fail();
        const name = decoder.decode(bytes.subarray(cursor, end));
        cursor = end + 1;
        if (i === 0) {
            if (type !== SECTION || value || !/^\.text\.(nmos6502|w65c02)$/.test(name)) fail();
            assembler = name.slice(6);
        } else {
            if (!validName.test(name) || labels.has(name) || imports.has(name)) fail();
            if (type === DEFINED && value < size) labels.set(name, value);
            else if (type === EXTERNAL && !value) imports.add(name);
            else fail();
        }
        symbols.push(name);
    }
    if (cursor !== bytes.length || word(4) !== (imports.size ? 4 : 0)) fail();
    const relocations = [];
    let next = 0;
    for (let pos = rel; pos < names; pos += RELO) {
        const index = word(pos + 4), offset = long(pos + 6);
        if (word(pos) !== 2 || word(pos + 2) !== TEXT || !index || index >= count ||
            offset < next || offset + 2 > size) fail();
        relocations.push({offset, symbol: symbols[index], addend: word(HEADER + offset)});
        next = offset + 2;
    }
    return {assembler, text: bytes.subarray(HEADER, rel), labels, imports, relocations};
}
