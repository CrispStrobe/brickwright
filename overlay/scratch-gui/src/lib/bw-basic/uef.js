// SPDX-License-Identifier: BSD-3-Clause
// Browser and CLI share exactly the same MOS tape writer. Numbers in the
// UEF container and MOS header are LE, CRC-16/XMODEM is sent high byte first.
const uef = Uint8Array.of(85, 69, 70, 32, 70, 105, 108, 101, 33, 0, 10, 0);
const view = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
const word = n => Uint8Array.of(n, n >>> 8);

function join (parts) {
    const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
    let start = 0;
    for (const part of parts) {
        out.set(part, start);
        start += part.length;
    }
    return out;
}

function chunk (type, bytes) {
    const header = new Uint8Array(6);
    view(header).setUint16(0, type, true);
    view(header).setUint32(2, bytes.length, true);
    return join([header, bytes]);
}

const carrier = cycles => chunk(0x110, word(cycles));

function crc16 (data) {
    let crc = 0;
    for (const byte of data) {
        crc ^= byte << 8;
        for (let bit = 0; bit < 8; bit++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
    return crc;
}

function protectedBlock (data) {
    const crc = crc16(data);
    return join([data, Uint8Array.of(crc >> 8, crc)]);
}

export function basicTape (id, program) {
    if (typeof id !== 'string' || !/^[a-z]{1,10}$/.test(id)) throw Error('Invalid Electron tape name');
    if (!program?.length || program.length > 20992 || program.at(-2) !== 13 || program.at(-1) !== 255) {
        throw Error('Expected tokenized BASIC II program');
    }
    return dataTape(id, program, 0xffff0e00, 0xffff8023);
}

// Sequential OPENIN uses unspecified load and execution addresses.
export function dataTape (id, program, load = 0xffffffff, exec = 0xffffffff) {
    if (typeof id !== 'string' || !/^[a-z]{1,10}$/.test(id) || !(program instanceof Uint8Array) ||
        !program.length || program.length > 20992) throw Error('Invalid data file');
    const filename = new TextEncoder().encode(id.toUpperCase() + '\0');
    const tape = [uef, carrier(1200), chunk(0x100, Uint8Array.of(0xaa))];
    for (let start = 0; start < program.length; start += 256) {
        const data = program.subarray(start, start + 256);
        const fields = new Uint8Array(17);
        const header = view(fields);
        header.setUint32(0, load, true);
        header.setUint32(4, exec, true);
        header.setUint16(8, start / 256, true);
        header.setUint16(10, data.length, true);
        if (start + data.length === program.length) fields[12] = 0x80;
        tape.push(carrier(start === 0 ? 2400 : 600),
            chunk(0x100, join([Uint8Array.of(0x2a), protectedBlock(join([filename, fields])), protectedBlock(data)])));
    }
    tape.push(carrier(1200));
    return join(tape);
}

export function collectionTape (files) {
    if (!files.length) throw Error('Empty tape');
    return join(files.map(({id, program}, index) =>
        basicTape(id, program).subarray(index === 0 ? 0 : 12)));
}

function check (condition) {
    if (!condition) throw Error('Invalid Electron data tape');
}

// Join implicit 1200-baud serial chunks before parsing. A recorder can split
// a block across chunks, or put several blocks in a single chunk. Never skip
// unsupported encodings, embedded snapshots, or bytes from a second file.
function serial (bytes) {
    check(bytes.length >= 12 && uef.subarray(0, 10).every((b, i) => bytes[i] === b) && bytes[11] === 0);
    const input = view(bytes);
    const data = new Uint8Array(bytes.length);
    let used = 0;
    for (let p = 12; p < bytes.length;) {
        check(p + 6 <= bytes.length);
        const type = input.getUint16(p, true);
        const length = input.getUint32(p + 2, true);
        p += 6;
        check(p + length <= bytes.length);
        if (type === 0x100) {
            data.set(bytes.subarray(p, p + length), used);
            used += length;
        } else if (type === 0x111) {
            check(!used && length === 4);
            data[used++] = 0xaa;
        } else {
            // Text metadata, carriers and silence.
            check(type < 0x10 || ((type === 0x110 || type === 0x112) && length === 2) ||
                (type === 0x116 && length === 4));
        }
        p += length;
    }
    return data.subarray(0, used);
}

export function readDataTape (bytes) {
    const stream = serial(bytes);
    const input = view(stream);
    let pos = stream[0] === 0xaa ? 1 : 0;
    let name;
    const parts = [];
    for (;;) {
        check(stream[pos++] === 0x2a);
        const end = stream.indexOf(0, pos);
        check(end > pos && end - pos <= 10 && end + 20 <= stream.length);
        const label = String.fromCharCode(...stream.subarray(pos, end));
        check(/^[A-Z]+$/.test(label) && (!name || name === label));
        name = label;
        const h = end + 1;
        check(crc16(stream.subarray(pos, h + 17)) === input.getUint16(h + 17));
        check(input.getUint32(h, true) === 0xffffffff && input.getUint32(h + 4, true) === 0xffffffff);
        check(input.getUint16(h + 8, true) === parts.length);
        const length = input.getUint16(h + 10, true);
        const flags = stream[h + 12];
        check(flags === 0 || flags === 0x80);
        pos = h + 19;
        check(length >= 1 && length <= 256 && (length === 256 || flags) && pos + length + 2 <= stream.length);
        const part = stream.subarray(pos, pos + length);
        check(crc16(part) === input.getUint16(pos + length));
        parts.push(part);
        pos += length + 2;
        if (flags) break;
    }
    check(pos === stream.length);
    return {name, data: join(parts)};
}
