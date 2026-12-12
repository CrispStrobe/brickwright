// SPDX-License-Identifier: BSD-3-Clause
/**
 * Amstrad CPC assembler syntax on Cowgol's Z80 assembler (cowasm-z80):
 * the source reader (cpc-asm-syntax.js) and the `z80-asm` route through the
 * vendored wasm. Snippets are hand-written; the corpus measurement is
 * scripts/measure-cpc-asm-syntax.mjs.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {normalizeCpcZ80Source} from '../overlay/scratch-gui/src/lib/cowgol-wasm/cpc-asm-syntax.js';
import {toolsForTarget, Z80_ASM_TARGET} from '../overlay/scratch-gui/src/lib/cowgol-wasm/pipeline.js';
import {createCowgolWasmToolchain} from '../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const norm = text => normalizeCpcZ80Source(text).source;

test('&, # and $ hex constants become 0x where a value stands', () => {
    assert.equal(norm(' ld a,&FF'), ' ld a,0xFF');
    assert.equal(norm(' ld hl,#C000'), ' ld hl,0xC000');
    assert.equal(norm(' call $BB5A'), ' call 0xBB5A');
    assert.equal(norm(' org &4000'), ' org 0x4000');
    assert.equal(norm(' defb &01,#02,$03'), ' defb 0x01,0x02,0x03');
    assert.equal(norm('scr equ &C000'), 'scr equ 0xC000');
    assert.equal(norm(' ld a,(ix+&10)'), ' ld a,(ix+0x10)');
    assert.equal(norm(' ld bc,&7F00+%10001100'), ' ld bc,0x7F00+10001100b');
});

test('$ alone stays the program counter; # in front of a decimal is an immediate marker', () => {
    assert.equal(norm(' jr $'), ' jr $');
    assert.equal(norm(' djnz $-2'), ' djnz $-2');
    assert.equal(norm(' ld a,#6'), ' ld a,0x6');
    assert.equal(norm(' ld a,#label'), ' ld a,label');
});

test('strings and comments are left alone, except ! in a comment', () => {
    assert.equal(norm(' defm "&FF #12 $34 a:b",0'), ' defm "&FF #12 $34 a:b",0');
    assert.equal(norm(" db '&FF'"), " db '&FF'");
    assert.equal(norm(' nop ; costs &04 cycles! really'), ' nop ; costs &04 cycles. really');
    assert.equal(norm(" ex af,af'"), " ex af,af'");
});

test('& | ^ << >> % after a value are operators', () => {
    assert.equal(norm(' ld a,lbl&#FF'), ' ld a,lbl AND 0xFF');
    assert.equal(norm(' ld a,lbl & &FF'), ' ld a,lbl  AND  0xFF');
    assert.equal(norm(' ld a,(1<<4)|2'), ' ld a,(1 SHL 4) OR 2');
    assert.equal(norm(' ld a,x>>8'), ' ld a,x SHR 8');
    assert.equal(norm(' ld a,x%3'), ' ld a,x MOD 3');
    assert.equal(norm(' ld a,x^&FF'), ' ld a,x XOR 0xFF');
});

test('CPC label and directive spellings', () => {
    assert.equal(norm('.main'), 'main:');
    assert.equal(norm('  .loop: djnz loop'), '  loop: djnz loop');
    assert.equal(norm('glob:: nop'), 'glob: nop');
    assert.equal(norm('count = 5'), 'count  set  5');
    assert.equal(norm('equ SCREEN, &C000'), 'SCREEN equ 0xC000');
    assert.equal(norm('start    ENT  $'), 'start    ;ENT  $');
    assert.equal(norm(' write "demo.bin"'), ' ;write "demo.bin"');
    assert.equal(norm('run &4000'), ';run &4000');
    assert.equal(norm('buf defs 16,0'), 'buf defs 16');
    assert.equal(norm(' ex af,af'), " ex af,af'");
    assert.equal(norm(' ld a,1 : ret'), ' ld a,1 ! ret');
    assert.equal(norm('loop                ; wait'), 'loop:                ; wait');
    // A lone no-operand instruction at column 0 stays an instruction.
    assert.equal(norm('ret'), 'ret');
});

test('labels spelled like cowasm words are renamed where Maxam reads them as labels', () => {
    const src = [' jr c,end', ' ret', 'end', ' ld (ret),a', 'ret db 0'].join('\n');
    assert.deepEqual(norm(src).split('\n'), [' jr c,_end', ' ret', '_end:', ' ld (_ret),a', '_ret db 0']);
    // END at the end of a file is the directive.
    assert.equal(norm(' nop\nend'), ' nop\nend');
});

test('line structure is preserved, so error lines point at the user source', () => {
    const src = 'a equ &10\n\n ld a,a ; one\n';
    assert.equal(norm(src).split('\n').length, src.split('\n').length);
});

test('z80-asm on the vendored cowasm-z80: a CPC listing assembles unchanged', async () => {
    assert.deepEqual(toolsForTarget(Z80_ASM_TARGET), ['cowasm-z80']);
    const toolchain = createCowgolWasmToolchain({
        bundledBase: pathToFileURL(path.join(ROOT, 'overlay/scratch-gui/src/lib/cowgol-wasm/dist') + '/').href});
    const listing = [
        '; Maxam-style CPC listing',
        '         ORG  &4000',
        'txtout   EQU  #BB5A',
        'start    ENT  $',
        '         LD   hl,msg',
        'loop     LD   a,(hl)',
        '         OR   a : RET z',
        '         CALL txtout',
        '         INC  hl',
        '         JR   loop',
        '.msg     DEFM "Hi!",&0D,%00001010,0'
    ].join('\n');
    const result = await toolchain.compile({target: Z80_ASM_TARGET, code: listing});
    assert.equal(result.success, true, result.error);
    assert.equal(result.syntax, 'cpc');
    assert.ok(result.rewrites > 0);
    assert.equal(Buffer.from(result.base64, 'base64').toString('hex'),
        '210c40' + '7e' + 'b7' + 'c8' + 'cd5abb' + '23' + '18f7' + '486921' + '0d' + '0a' + '00');
    const raw = await toolchain.compile({target: Z80_ASM_TARGET, code: listing, syntax: 'cowasm'});
    assert.equal(raw.success, false);
    assert.equal(raw.stage, 'assemble');
    assert.match(raw.error, /line \d+/);
    const bad = await toolchain.compile({target: Z80_ASM_TARGET, code: ' ld a,&FF\n ld (bc),5\n'});
    assert.equal(bad.success, false);
    assert.match(bad.error, /line 2/);
    assert.deepEqual(await toolchain.compile({target: Z80_ASM_TARGET, code: 'x', syntax: 'masm'}),
        {success: false, stage: 'options', error: 'unknown Z80 syntax "masm"'});
});
