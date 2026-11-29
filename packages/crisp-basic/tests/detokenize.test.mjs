import test from 'node:test';
import assert from 'node:assert/strict';
import {isTokenizedBbc, detokenizeBbc, prepareSource, SourceError} from '../index.mjs';
import {decodeInterpreterSource} from '../src/detokenize.mjs';
import {compileSource} from '../src/compiler/index.mjs';

const program = (body, number = 10) => Uint8Array.from([
    body.length + 4, number & 255, number >> 8, ...body, 13, 0
]);

test('isTokenizedBbc, detokenizeBbc, and decodeInterpreterSource handle numbered and unnumbered BBCSDL records', () => {
    const numbered = Uint8Array.from([
        10, 10, 0, 0xF1, 0x20, 0x22, 0x48, 0x49, 0x22, 0x0D,
        0x00, 0xFF, 0xFF
    ]);
    assert.equal(isTokenizedBbc(numbered), true);
    assert.equal(detokenizeBbc(numbered), '10 PRINT "HI"\n');
    const prep = prepareSource(decodeInterpreterSource(numbered, {filename: 'hello.bbc'}), {filename: 'hello.bbc'});
    assert.equal(prep.numberedSource, '10 PRINT "HI"\n');
    assert.throws(() => prepareSource(numbered, {filename: 'hello.bbc'}), {code: 'invalid-source-type'});

    const unnumbered = Uint8Array.from([
        9, 0, 0, 0xF1, 0x20, 0x31, 0x2B, 0x32, 0x0D,
        0x00, 0xFF, 0xFF
    ]);
    assert.equal(isTokenizedBbc(unnumbered), true);
    assert.equal(detokenizeBbc(unnumbered), 'PRINT 1+2\n');
});

test('detokenizeBbc never invents fake line numbers for mixed numbered/unnumbered records', () => {
    // Line 124 followed by unnumbered line 0:
    const mixed = Uint8Array.from([
        6, 124, 0, 0xF1, 0x31, 0x0D,
        6, 0, 0, 0xF1, 0x32, 0x0D,
        0x00
    ]);
    assert.equal(detokenizeBbc(mixed), '124 PRINT1\nPRINT2\n');
    assert.throws(
        () => prepareSource(decodeInterpreterSource(mixed, {filename: 'mixed.bbc'}), {filename: 'mixed.bbc'}),
        (err) => err instanceof SourceError && err.code === 'mixed-line-numbering' && err.line === 2
    );
});

test('detokenizeBbc decodes TLINO 3-byte line number references and REM/DATA/*cmd modes', () => {
    const prog = Uint8Array.from([
        10, 10, 0, 0xE5 /* GOTO */, 0x20, 0x8D /* TLINO */, 0x54, 0x54, 0x40, 0x0D,
        8, 20, 0, 0xF4 /* REM */, 0x20, 0xF1 /* raw byte inside REM */, 0x21, 0x0D,
        0x00
    ]);
    assert.equal(isTokenizedBbc(prog), true);
    assert.equal(detokenizeBbc(prog), '10 GOTO 20\n20 REM \xF1!\n');
});

test('detokenizeBbc reconstructs delimiter spaces for crunched token sequences', () => {
    // Crunched line: r=3:t=r<AND><SGN>r:<IF>0<ELSE><FOR>i=<TRUE><TO>0:<PRINT>;t:<NEXT>:<END>
    const body = [
        0x72, 0x3D, 0x33, 0x3A,
        0x74, 0x3D, 0x72, 0x80 /* AND */, 0xB4 /* SGN */, 0x72, 0x3A,
        0xE7 /* IF */, 0x30, 0x8B /* ELSE */,
        0xE3 /* FOR */, 0x69, 0x3D, 0xB9 /* TRUE */, 0xB8 /* TO */, 0x30, 0x3A,
        0xF1 /* PRINT */, 0x3B, 0x74, 0x3A,
        0xED /* NEXT */, 0x3A, 0xE0 /* END */
    ];
    const crunched = Uint8Array.from([body.length + 4, 10, 0, ...body, 0x0D, 0x00]);
    assert.equal(
        detokenizeBbc(crunched),
        '10 r=3:t=r ANDSGNr:IF0 ELSEFORi=TRUE TO0:PRINT;t:NEXT:END\n'
    );
});

test('isTokenizedBbc rejects plain text and malformed binary', () => {
    assert.equal(isTokenizedBbc(Buffer.from('10 PRINT "HI"\n')), false);
    assert.equal(isTokenizedBbc(Uint8Array.from([1, 2, 3])), false);
    assert.equal(isTokenizedBbc(Uint8Array.from([5, 10, 0, 0xF1, 0x00])), false);
    assert.throws(
        () => decodeInterpreterSource(Uint8Array.from([1, 2, 3]), {filename: 'bad.bbc'}),
        {code: 'invalid-source-type'}
    );
});

test('DATA, REM and star-command tails preserve raw Latin-1 bytes and quotes', () => {
    for (const [prefix, text] of [
        [[0xDC], 'DATA'], [[0xF4], 'REM'], [[0x2A, 0x4C, 0x4F, 0x41, 0x44], '*LOAD']
    ]) {
        const bytes = program([...prefix, 32, 0xE9, 34, 0xF1, 34]);
        assert.equal(detokenizeBbc(bytes), `10 ${text} é"ñ"\n`);
    }
});

test('keyword delimiters distinguish crunched constants from legal identifiers', () => {
    const compact = program([0xF1, 0xB3, 0x32, 58, 0xF1, 0x54, 0x52, 0x55, 0x45, 0x31]);
    assert.equal(detokenizeBbc(compact), '10 PRINTRND 2:PRINTTRUE1\n');
});

test('the independent compiler refuses interpreter binary input explicitly', () => {
    assert.throws(() => compileSource(program([0xF1, 32, 49]), {filename: 'input.bbc'}),
        {code: 'invalid-source-type', filename: 'input.bbc'});
});
