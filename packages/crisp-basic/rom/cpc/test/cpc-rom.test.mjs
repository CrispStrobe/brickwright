// SPDX-License-Identifier: BSD-3-Clause
// CrispBASIC CPC on the Open CPC firmware, on the floooh/chips CPC 6128 core,
// with no Amstrad or Locomotive ROM. Needs:
//   BW_CHIPS      directory with bw-chips.mjs (CrispStrobe/chips, bw-web, dist/web)
//   CPC_FIRMWARE  build/cpc-firmware.rom of CrispStrobe/open-cpc-firmware
//   CPC_FONT      font/charset.bin of the same repository
// and rom/cpc/build.sh to have built build/crispbasic-cpc.rom.
import test from 'node:test';
import assert from 'node:assert/strict';
import {bootCrispBasic} from './harness.mjs';

for (const name of ['BW_CHIPS', 'CPC_FIRMWARE', 'CPC_FONT']) {
    if (!process.env[name]) throw new Error(`${name} is required (see the header of this file)`);
}

test('boots to its banner and prompt', async () => {
    const m = await bootCrispBasic();
    m.run(50);
    const lines = m.text().split('\n');
    assert.equal(lines[0], 'CrispBASIC CPC (from BBCZ80 5)');
    assert.equal(lines[1], '(C) Copyright R.T.Russell 2025');
    assert.equal(lines[2], '>');
});

test('runs typed statements and a numbered program', async () => {
    const m = await bootCrispBasic();
    m.run(50);
    for (const line of ['PRINT 6*7', '10 FOR I=1 TO 3', '20 PRINT "BRICK";I*I', '30 NEXT', 'RUN']) await m.type(line);
    m.run(40);
    const screen = m.text();
    assert.match(screen, /^ +42$/m);
    for (const value of ['BRICK1', 'BRICK4', 'BRICK9']) assert.match(screen, new RegExp(`^${value}$`, 'm'));
});

test('MOVE and DRAW reach the firmware graphics, in BBC graphics units', async () => {
    const m = await bootCrispBasic();
    m.run(50);
    await m.type('MOVE 0,0:DRAW 1279,1023');
    m.run(20);
    const px = (x, y) => {
        const row = 199 - y;
        const b = m.M.HEAPU8[m.M._bw_ram_ptr(m.h) + 3 * 0x4000 + (row & 7) * 0x800 + (row >> 3) * 80 + (x >> 2)];
        return (b >> (7 - (x & 3))) & 1;
    };
    for (const [x, y] of [[0, 0], [160, 100], [319, 199]]) assert.equal(px(x, y), 1, `pixel ${x},${y}`);
});

test('Escape stops a running program', async () => {
    const m = await bootCrispBasic();
    m.run(50);
    await m.type('10 GOTO 10');
    await m.type('RUN');
    m.run(20);
    await m.press(3, 10);   // chips: ESC is key code 3
    m.run(20);
    assert.match(m.text(), /^Escape( at line 10)?$/m);
    // a held ESC must not reach the prompt as a character
    await m.press(3, 40);
    m.run(40);
    assert.match(m.text(), /^>$/m, m.text());
});

// Brickwright's CPC face taps ESC: one key down/up held for about two
// frames. The interpreter looks at ESC only every 20th TRAP, so a tap
// between two looks must still be seen (Open CPC firmware: KM TEST KEY
// reports a tap made since the last test), and the ESC the firmware also
// queued as a character must not print a second Escape at the prompt.
const tapEscape = m => { m.M._bw_key_down(m.h, 3); m.run(2); m.M._bw_key_up(m.h, 3); m.run(15); };
for (const [name, program, line] of [
    ['10 GOTO 10', ['10 GOTO 10'], '10'],
    ['a printing loop', ['10 MODE 1', '20 PRINT "HELLO FROM THE CPC ";', '30 GOTO 20'], '(20|30)']]) {
    test(`two short ESC taps during ${name}: Escape, then Escape at the prompt`, async () => {
        for (let phase = 0; phase < 4; phase++) {
            const m = await bootCrispBasic();
            m.run(50);
            for (const text of program) await m.type(text);
            await m.type('RUN');
            m.run(20 + phase);
            for (let i = 0; i < phase * 23; i++) m.M._bw_exec(m.h, 250);
            tapEscape(m);
            tapEscape(m);
            m.run(20);
            const screen = m.text();
            assert.match(screen, new RegExp(`^Escape at line ${line}$`, 'm'), `phase ${phase}: ${screen}`);
            const after = screen.slice(screen.search(/^Escape at line/m));
            assert.deepEqual(after.split('\n'), [after.split('\n')[0], '>', 'Escape', '>'], `phase ${phase}: ${screen}`);
        }
    });
}

test('SAVE, LOAD and *CAT go through the host; without one: No filing system', async () => {
    const files = new Map();
    const m = await bootCrispBasic({files});
    m.run(50);
    for (const line of ['10 PRINT "SAVED PROGRAM"', 'SAVE "DEMO"', 'NEW', 'LOAD "DEMO"', 'RUN', '*CAT']) await m.type(line);
    m.run(30);
    const screen = m.text();
    assert.ok(files.has('DEMO'), 'saved');
    assert.match(screen, /^SAVED PROGRAM$/m);
    assert.match(screen, /^DEMO$/m);
    await m.type('LOAD "NOPE"');
    m.run(10);
    assert.match(m.text(), /^File not found$/m);
    const plain = await bootCrispBasic();
    plain.run(50);
    await plain.type('SAVE "X"');
    plain.run(80);   // the doorbell times out after about a second
    assert.match(plain.text(), /^No filing system$/m);
});

test('SOUND plays through the firmware sound queue', async () => {
    const m = await bootCrispBasic();
    m.run(50);
    m.M._bw_audio_clear(m.h);
    await m.type('SOUND 1,-15,89,10');
    m.run(3);
    const n = m.M._bw_audio_count(m.h);
    const ptr = m.M._bw_audio_ptr(m.h) >> 2;
    const samples = m.M.HEAPF32.subarray(ptr, ptr + n);
    const mean = samples.reduce((a, b) => a + b, 0) / n;
    const spread = Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
    assert.ok(spread > 0.01, `a tone (${spread})`);
});

test('the inline assembler in ROM 1 assembles code that CALL runs', async () => {
    const m = await bootCrispBasic();
    m.run(50);
    for (const line of ['10 DIM C% 20', '20 P%=C%', '30 [OPT 0', '40 LD A,42', '50 LD (&9000),A', '60 RET', '70 ]',
        '80 CALL C%', '90 PRINT "RESULT ";?&9000', 'RUN']) await m.type(line);
    m.run(40);
    assert.match(m.text(), /^RESULT 42$/m, m.text());
});

test('without ROM 1 (OS layer and assembler) it says so instead of crashing', async () => {
    const m = await bootCrispBasic({rom1: null});
    m.run(50);
    assert.match(m.text(), /needs its ROM 1 in slot 1/, m.text());
});
