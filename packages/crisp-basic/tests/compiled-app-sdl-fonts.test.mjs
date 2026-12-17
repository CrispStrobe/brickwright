// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {extractNasmFontTable, extractCompiledAppSDLFonts} from '../scripts/compiled-app-sdl-fonts.mjs';

const sha = bytes => createHash('sha256').update(Buffer.from(bytes)).digest('hex');
const spec = {name: 'font', end: 'after', bits: 16, count: 3, sha256: sha([0, 0, 0x34, 0x12, 0xff, 0xff])};
const source = '; copyright\nfont:\n DW 00000H, 01234H ; comment\n\tdw 0FFFFH\n; end\nafter: DD 0\n';

test('font data uses exact little-endian canonical words and ignores comments only', () => {
    assert.deepEqual(extractNasmFontTable(source, spec).words, [0, 0x1234, 0xffff]);
    const bytes = {name: 'font', end: 'after', bits: 8, count: 2, sha256: sha([0, 255])};
    assert.deepEqual(extractNasmFontTable('font:\n DB 00H,0FFH\nafter:\n', bytes).words, [0, 255]);
});

test('font extraction refuses altered data, count, markers, widths and NASM expressions', () => {
    assert.throws(() => extractNasmFontTable(source.replace('01234H', '01235H'), spec), /SHA-256 mismatch/);
    assert.throws(() => extractNasmFontTable(source.replace(', 01234H', ''), spec), /expected 3/);
    assert.throws(() => extractNasmFontTable(source.replace('0FFFFH', '0FFFFH,00H'), spec), /more than 3/);
    assert.throws(() => extractNasmFontTable(source.replace('0FFFFH', '010000H'), spec), /exceeds 16 bits/);
    for (const value of ['01H + 02H', 'symbol', 'times 2 dw 0', '1', '0x1234'])
        assert.throws(() => extractNasmFontTable(source.replace('01234H', value), spec), /Invalid font value/);
    assert.throws(() => extractNasmFontTable(source.replace('dw 0FFFFH', 'db 0FFH'), spec), /Unexpected NASM/);
    assert.throws(() => extractNasmFontTable(source + 'font:\n', spec), /markers/);
    assert.throws(() => extractNasmFontTable(source.replace('after:', 'different:'), spec), /markers/);
    assert.throws(() => extractNasmFontTable('after:\nfont:\n', spec), /markers/);
});

test('font C extraction requires original notices before considering the tables', () => {
    assert.throws(() => extractCompiledAppSDLFonts(source, ''), /original BBCSDL license/);
    assert.throws(() => extractCompiledAppSDLFonts(source, 'notice'), /copyright header/);
});
