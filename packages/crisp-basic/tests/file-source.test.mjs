import assert from 'node:assert/strict';
import test from 'node:test';
import {sourceFromFileBytes} from '../src/file-source.mjs';
import {isTokenizedBbc, decodeInterpreterSource} from '../src/detokenize.mjs';
import {prepareSource} from '../src/source.mjs';

test('accented CRLF source is text despite matching the old compiler first-record heuristic', () => {
    const source = `10 PRINT "À${'A'.repeat(35)}"\r\n20 END\r\n`;
    const bytes = Buffer.from(source);
    assert.equal(bytes.length, 58);
    assert.equal(bytes[0], 49);
    assert.equal(bytes[48], 13);
    assert.ok(bytes.includes(0x80), 'the accented character has a UTF-8 continuation byte');
    assert.equal(isTokenizedBbc(bytes), false, 'the remaining file is not a second binary record');
    assert.equal(sourceFromFileBytes(bytes), source);
});

test('complete CR-only record framing still gives valid accented and ASCII text precedence', () => {
    const accented = `10 PRINT "À${'A'.repeat(35)}"\r`;
    const ascii = `${'10 PRINT "FIRST"'.padEnd(48)}\r${'20 PRINT "SECOND":END'.padEnd(49)}\r`;
    for (const source of [accented, ascii]) {
        const bytes = Buffer.from(source);
        assert.equal(isTokenizedBbc(bytes), true, 'this source intentionally also has binary framing');
        assert.equal(sourceFromFileBytes(bytes), source);
        assert.equal(prepareSource(sourceFromFileBytes(bytes)).source, source.replace(/\r/g, '\n'));
        assert.notEqual(decodeInterpreterSource(bytes), source.replace(/\r/g, '\n'),
            'explicit byte API input retains binary behavior instead of automatic file routing');
    }
});

test('ordinary source line endings, initial BOM, tabs and empty input retain their bytes as text', () => {
    for (const source of ['', '\uFEFF10\tPRINT "À"\r\n20 END\r\n', 'PRINT "é"\nEND\n', 'PRINT "ñ"\rEND\r']) {
        assert.equal(sourceFromFileBytes(Buffer.from(source)), source);
        prepareSource(sourceFromFileBytes(Buffer.from(source)));
    }
});

test('unsupported printable Unicode remains text even when it also has binary framing', () => {
    const source = `10 PRINT "☃${'A'.repeat(34)}"\r`;
    const bytes = Buffer.from(source);
    assert.equal(isTokenizedBbc(bytes), true);
    assert.equal(sourceFromFileBytes(bytes), source);
    assert.throws(() => prepareSource(sourceFromFileBytes(bytes)),
        {code: 'unsupported-character', line: 1, column: 11});
});

test('genuine tokenized records keep canonical, lone-zero and exact-EOF endings', () => {
    const record = [6, 10, 0, 0xF1, 49, 13];
    for (const trailer of [[0, 255, 255], [0], []]) {
        const bytes = Uint8Array.from([...record, ...trailer]);
        assert.equal(sourceFromFileBytes(bytes), bytes);
        assert.equal(decodeInterpreterSource(sourceFromFileBytes(bytes)), '10 PRINT1\n');
    }
});

test('UTF-8-decodable binary with source-control header bytes remains binary', () => {
    const bytes = Uint8Array.from([11, 10, 0, ...Buffer.from('a%=1   '), 13, 0]);
    assert.doesNotThrow(() => new TextDecoder('utf-8', {fatal: true}).decode(bytes));
    assert.equal(sourceFromFileBytes(bytes), bytes);
    assert.equal(decodeInterpreterSource(bytes), '10 a%=1   \n');
});

test('incomplete binary records do not win on a plausible first record alone', () => {
    const bytes = Uint8Array.from([6, 10, 0, 0xF1, 49, 13, 9, 20]);
    assert.equal(isTokenizedBbc(bytes), false);
    const source = sourceFromFileBytes(bytes);
    assert.equal(typeof source, 'string');
    assert.throws(() => prepareSource(source), {code: 'source-control-byte', line: 1, column: 1});
});

test('nonrecord raw controls, C1 characters and corrupt UTF-8 cannot become accepted source', () => {
    for (const bytes of [Buffer.from('PRINT "\0"\n'), Buffer.from('PRINT "\u0080"\n'), Buffer.from('PRINT "\u007F"\n')]) {
        assert.equal(isTokenizedBbc(bytes), false);
        assert.throws(() => prepareSource(sourceFromFileBytes(bytes)),
            {code: 'source-control-byte', line: 1, column: 8});
    }
    const corrupt = Buffer.from([80, 82, 73, 78, 84, 32, 34, 0x80, 34, 10]);
    assert.equal(isTokenizedBbc(corrupt), false);
    assert.throws(() => prepareSource(sourceFromFileBytes(corrupt)),
        {code: 'unsupported-character', line: 1, column: 8});
});
