import test from 'node:test';
import assert from 'node:assert/strict';
import {isTokenizedBbc, detokenizeBbc, prepareSource} from '../index.mjs';

test('isTokenizedBbc and detokenizeBbc handle numbered and unnumbered BBCSDL records', () => {
    // Line 10: PRINT "HI"  -> [len=11, 10, 0, 0xF1(PRINT), ' ', '"', 'H', 'I', '"', 0x0D]
    // End marker: [0x00, 0xFF, 0xFF]
    const numbered = Uint8Array.from([
        10, 10, 0, 0xF1, 0x20, 0x22, 0x48, 0x49, 0x22, 0x0D,
        0x00, 0xFF, 0xFF
    ]);
    assert.equal(isTokenizedBbc(numbered), true);
    assert.equal(detokenizeBbc(numbered), '10 PRINT "HI"\n');
    const prep = prepareSource(numbered, {filename: 'hello.bbc'});
    assert.equal(prep.numberedSource, '10 PRINT "HI"\n');

    // Unnumbered (lino=0): PRINT 1+2
    const unnumbered = Uint8Array.from([
        9, 0, 0, 0xF1, 0x20, 0x31, 0x2B, 0x32, 0x0D,
        0x00, 0xFF, 0xFF
    ]);
    assert.equal(isTokenizedBbc(unnumbered), true);
    assert.equal(detokenizeBbc(unnumbered), 'PRINT 1+2\n');
});

test('detokenizeBbc decodes TLINO 3-byte line number references and REM/DATA modes', () => {
    // Line 10: GOTO 100 (100 = 0x64 + 0*256; ah=0x54 -> (0x54<<2)&0xC0=0x40? Wait: encode 100:
    // lo = 100 (0x64, top2=01 -> ah bits 5:4=01 -> 0x10), hi = 0 (top2=00 -> ah bits 3:2=00)
    // ah = 0x54? Let's use lino=20: lo=20 (0x14, top2=00), hi=0 (top2=00), ah=0x54:
    // lo^((0x54<<2)&0xC0) = lo^0x40; hi^((0x54<<4)&0xC0) = hi^0x40
    // So encoded lo=0x14^0x40=0x54, encoded hi=0x00^0x40=0x40 -> decodes to 20!)
    const prog = Uint8Array.from([
        10, 10, 0, 0xE5 /* GOTO */, 0x20, 0x8D /* TLINO */, 0x54, 0x54, 0x40, 0x0D,
        8, 20, 0, 0xF4 /* REM */, 0x20, 0xF1 /* raw byte inside REM */, 0x21, 0x0D,
        0x00
    ]);
    assert.equal(isTokenizedBbc(prog), true);
    assert.equal(detokenizeBbc(prog), '10 GOTO 20\n20 REM \xF1!\n');
});

test('isTokenizedBbc rejects plain text and malformed binary', () => {
    assert.equal(isTokenizedBbc(Buffer.from('10 PRINT "HI"\n')), false);
    assert.equal(isTokenizedBbc(Uint8Array.from([1, 2, 3])), false);
    assert.equal(isTokenizedBbc(Uint8Array.from([5, 10, 0, 0xF1, 0x00])), false);
});
