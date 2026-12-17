// SPDX-License-Identifier: BSD-3-Clause
// Only the two bitmap tables are extracted from BBCSDL's assembly data file.
// Linking its entire data section would also import the interpreter tables.
import {createHash} from 'node:crypto';

export const COMPILED_APP_SDL_FONTS = Object.freeze([
    Object.freeze({name: 'bbcfont', end: 'ttxtfont', bits: 8, count: 2048,
        sha256: '6395ccd7052e97f115b6fea9d1a16befcb33b609404c94f1c0321d9db90d1e52'}),
    Object.freeze({name: 'ttxtfont', end: 'ptfmt', bits: 16, count: 5120,
        sha256: '52035cd2e3bd22d67bc613466b6d603f7962a3c147c3ce68f5af39e876518a84'})
]);
const digest = value => createHash('sha256').update(value).digest('hex');

/** Parse a bounded NASM DB/DW table, without evaluating NASM expressions.
 * Count and digest refer to canonical little-endian bytes, not source text. */
export function extractNasmFontTable(source, {name, end, bits, count, sha256}) {
    if (typeof source !== 'string' || !/^[a-z][a-z0-9_]*$/i.test(name) ||
            !/^[a-z][a-z0-9_]*$/i.test(end) || ![8, 16].includes(bits) ||
            !Number.isSafeInteger(count) || count < 1 || count > 65536 ||
            !/^[a-f0-9]{64}$/.test(sha256)) throw new TypeError('Invalid font table specification');
    const labels = source.split(/\r?\n/);
    const marker = label => new RegExp(`^${label}:[\\t ]*(?:;.*)?$`);
    const starts = labels.flatMap((line, index) => marker(name).test(line) ? [index] : []);
    const ends = labels.flatMap((line, index) => new RegExp(`^${end}:`).test(line) ? [index] : []);
    if (starts.length !== 1 || ends.length !== 1 || starts[0] >= ends[0])
        throw new Error(`Missing, duplicate or reordered font markers: ${name}/${end}`);
    const words = [];
    const directive = bits === 8 ? 'DB' : 'DW';
    for (const original of labels.slice(starts[0] + 1, ends[0])) {
        const line = original.split(';', 1)[0].trim();
        if (!line) continue;
        const match = new RegExp(`^${directive}\\s+(.+)$`, 'i').exec(line);
        if (!match) throw new Error(`Unexpected NASM statement in ${name}: ${line}`);
        for (const item of match[1].split(',')) {
            const value = item.trim();
            if (!/^0[0-9a-f]*h$/i.test(value)) throw new Error(`Invalid ${name} value: ${value}`);
            const number = Number.parseInt(value.slice(0, -1), 16);
            if (number >= 2 ** bits) throw new Error(`${name} value exceeds ${bits} bits`);
            words.push(number);
            if (words.length > count) throw new Error(`${name} contains more than ${count} values`);
        }
    }
    if (words.length !== count) throw new Error(`${name} has ${words.length} values; expected ${count}`);
    const bytes = Buffer.alloc(count * bits / 8);
    words.forEach((value, index) => bits === 8 ? bytes.writeUInt8(value, index) : bytes.writeUInt16LE(value, index * 2));
    if (digest(bytes) !== sha256) throw new Error(`${name} canonical SHA-256 mismatch`);
    return {name, bits, count, sha256, words};
}

export function extractCompiledAppSDLFonts(source, license) {
    if (typeof license !== 'string' || !license.trim() || license.includes('*/'))
        throw new Error('The original BBCSDL license is required');
    const header = source.match(/^((?:;[^\n]*\n)+)/)?.[1];
    if (!header || !header.includes('Copyright (c) R. T. Russell'))
        throw new Error('The original BBCSDL data copyright header is required');
    const tables = COMPILED_APP_SDL_FONTS.map(spec => extractNasmFontTable(source, spec));
    const text = tables.map(({name, bits, words}) => {
        const rows = [];
        for (let i = 0; i < words.length; i += 16)
            rows.push('    ' + words.slice(i, i + 16).map(value => `0x${value.toString(16).padStart(bits / 4, '0')}`).join(', '));
        return `unsigned ${bits === 8 ? 'char' : 'short'} ${name}[${words.length}] = {\n${rows.join(',\n')}\n};`;
    }).join('\n\n');
    const notice = header.replace(/^;/gm, '').replaceAll('/*', '/ *').replaceAll('*/', '* /');
    return {
        c: `/*\n${license.trim()}\n\n${notice}\n` +
            'Generated, altered representation of the pinned BBCSDL bitmap tables.\n' +
            'Only font data is retained; no interpreter data or function table.\n*/\n\n' + text + '\n',
        tables: tables.map(({words, ...record}) => record)
    };
}
