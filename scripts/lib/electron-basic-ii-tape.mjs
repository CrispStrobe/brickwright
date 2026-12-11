// SPDX-License-Identifier: BSD-3-Clause
// Uncompressed UEF tapes. Only ordinary carrier and
// implicit 1200-baud serial data chunks, including the initial dummy byte.
import {Buffer} from 'node:buffer';

function chunk (type, bytes) {
    const header = Buffer.alloc(6);
    header.writeUInt16LE(type);
    header.writeUInt32LE(bytes.length, 2);
    return Buffer.concat([header, bytes]);
}

function carrier (cycles) {
    const data = Buffer.alloc(2);
    data.writeUInt16LE(cycles);
    return chunk(0x110, data);
}

function protectedBlock (data) {
    // CRC-16/XMODEM, polynomial 0x1021, initial zero. The two CRC bytes
    // are sent high byte first even though the header integers are LE.
    let crc = 0;
    for (const byte of data) {
        crc ^= byte << 8;
        for (let bit = 0; bit < 8; bit++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
    return Buffer.concat([data, Buffer.from([crc >> 8, crc & 255])]);
}

export function basicTape (id, program) {
    if (typeof id !== 'string' || !/^[a-z]{1,10}$/.test(id)) throw Error('Invalid Electron tape name');
    if (!program?.length || program.length > 20992 || program.at(-2) !== 13 || program.at(-1) !== 255) {
        throw Error('Expected tokenized BASIC II program');
    }
    return dataTape(id, program, 0xffff0e00, 0xffff8023);
}

// Data files have no BASIC line marker. Leave load and execution addresses
// unspecified for sequential OPENIN. Block boundaries and CRCs are shared.
export function dataTape (id, program, load = 0xffffffff, exec = 0xffffffff) {
    if (!/^[a-z]{1,10}$/.test(id) || !program?.length || program.length > 20992) throw Error('Invalid data file');
    const filename = Buffer.from(id.toUpperCase() + '\0', 'ascii');
    const tape = [Buffer.from('UEF File!\0\x0a\0', 'ascii'), carrier(1200), chunk(0x100, Buffer.from([0xaa]))];
    for (let start = 0; start < program.length; start += 256) {
        const data = program.subarray(start, start + 256);
        const fields = Buffer.alloc(17);
        fields.writeUInt32LE(load, 0);
        fields.writeUInt32LE(exec, 4);
        fields.writeUInt16LE(start / 256, 8);
        fields.writeUInt16LE(data.length, 10);
        if (start + data.length === program.length) fields[12] = 0x80;
        const header = protectedBlock(Buffer.concat([filename, fields]));
        tape.push(carrier(start === 0 ? 2400 : 600),
            chunk(0x100, Buffer.concat([Buffer.from([0x2a]), header, protectedBlock(data)])));
    }
    tape.push(carrier(1200));
    return Buffer.concat(tape);
}

// Each file starts with its own leader and dummy byte. A multi-file UEF
// keeps one container header and all of the per-file carriers and blocks.
export function collectionTape (files) {
    if (!files.length) throw Error('Empty tape');
    return Buffer.concat(files.map(({id, program}, index) =>
        basicTape(id, program).subarray(index === 0 ? 0 : 12)));
}
