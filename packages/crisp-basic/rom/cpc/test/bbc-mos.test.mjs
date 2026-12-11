// SPDX-License-Identifier: BSD-3-Clause
// CrispBASIC CPC's BBC MOS layer (ROM 1, src/os.s): VDU driver, OSBYTE,
// OSWORD and OSCLI, checked with small programs of our own. Needs the same
// environment as cpc-rom.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {bootCrispBasic} from './harness.mjs';

for (const name of ['BW_CHIPS', 'CPC_FIRMWARE', 'CPC_FONT']) {
    if (!process.env[name]) throw new Error(`${name} is required (see cpc-rom.test.mjs)`);
}

// Type a program, RUN it with the given input and return what it printed
// (the BBC VDU stream through OSWRCH, without the echo of the input).
async function run (program, {input = '', frames = 400} = {}) {
    const m = await bootCrispBasic({capture: true});
    m.run(50);
    for (const line of program.trim().split('\n')) {
        m.feed(line.trim() + '\n');
        for (let f = 0; f < 50 && !m.idle(); f++) m.run(1);
    }
    m.clearOut();
    m.feed('RUN\n' + input);
    for (let f = 0; f < frames && !m.idle(); f++) m.run(1);
    const out = Buffer.from(m.out).toString('latin1').replace(/^\r\n/, '').replace(/>$/, '');
    return {m, out};
}

const ramPixel = (m, x, y) => {     // CPC mode 1 pen at pixel x (0..319), row y (0..199 from the top)
    const b = m.M.HEAPU8[m.M._bw_ram_ptr(m.h) + 3 * 0x4000 + (y & 7) * 0x800 + (y >> 3) * 80 + (x >> 2)];
    const s = 3 - (x & 3);
    return ((b >> s) & 1) << 1 | ((b >> (s + 4)) & 1);
};

test('COLOUR, TAB and MODE go out as BBC VDU sequences', async () => {
    const {out} = await run(`
        10 MODE 1
        20 COLOUR 2 : COLOUR 129
        30 PRINT TAB(3,4);"X";
        40 CLS : CLG`);
    assert.equal(out, '\x16\x01\x11\x02\x11\x81\x1f\x03\x04X\x0c\x10');
});

test('POS, VPOS and MODE read back through OSBYTE', async () => {
    const {out} = await run(`
        10 MODE 6 : PRINT TAB(7,5);
        20 X%=POS : Y%=VPOS : M%=MODE
        30 PRINT TAB(0,10);X%;",";Y%;",";M%
        40 MODE 0 : M%=MODE : PRINT M%`);
    assert.match(out, /7,5,6/);
    assert.match(out, / +0\r\n$/);
});

test('BBC modes map to CPC modes by text width', async () => {
    for (const [mode, cols] of [[0, 80], [1, 40], [2, 20], [3, 80], [6, 40], [8, 80], [9, 40]]) {
        const {out} = await run(`10 MODE ${mode} : PRINT TAB(${cols - 1},0);:A%=POS:PRINT TAB(0,2);A%`);
        assert.match(out, new RegExp(`[^0-9]${cols - 1}\\r\\n$`), `MODE ${mode}`);
    }
});

test('a text window (VDU 28) and the cursor inside it', async () => {
    const {m} = await run(`
        10 MODE 6 : VDU 28,10,20,30,15
        20 PRINT "IN";
        30 X%=POS : Y%=VPOS : VDU 26 : PRINT TAB(0,0);X%;",";Y%`);
    assert.match(Buffer.from(m.out).toString('latin1'), /2,0/);
    assert.equal(m.text().split('\n')[15].slice(10, 12), 'IN');
});

test('negative INKEY scans BBC key numbers on the CPC keyboard; INKEY(-256)', async () => {
    const m = await bootCrispBasic({capture: true});
    m.run(50);
    m.feed('10 REPEAT UNTIL INKEY(-99)\n20 PRINT "SPACE";INKEY(-256)\n');
    for (let f = 0; f < 30 && !m.idle(); f++) m.run(1);
    m.clearOut();
    m.feed('RUN\n');
    m.run(30);
    assert.doesNotMatch(Buffer.from(m.out).toString('latin1'), /SPACE/);
    m.M._bw_key_down(m.h, 32);
    m.run(10);
    m.M._bw_key_up(m.h, 32);
    m.run(10);
    assert.match(Buffer.from(m.out).toString('latin1'), /SPACE67/);
});

test('INKEY with a time limit, GET and INKEY$ read scripted keys', async () => {
    const {out} = await run(`
        10 A%=GET : B$=GET$ : C$=INKEY$(100) : D%=INKEY(0)
        20 PRINT A%;B$;C$;D%`, {input: 'AB'});
    assert.match(out, /65BA? *-1/);
});

test('TIME counts centiseconds, WAIT waits, TIME$ is a date and time', async () => {
    const {out} = await run(`
        10 TIME=0 : WAIT 50 : T%=TIME
        20 PRINT T% >= 49 AND T% <= 60
        30 PRINT TIME$`, {frames: 200});
    assert.match(out, /^ +-1\r\n/);
    assert.match(out, /\r\n[A-Z][a-z]{2},\d\d [A-Z][a-z]{2} \d{4}\.\d\d:\d\d:\d\d\r\n$/);
});

test('*FX, *HELP and the settings commands are accepted; others are a Bad command', async () => {
    const {out} = await run(`
        10 *FX 15,1
        20 *TV 255
        30 *FLOAT 64
        40 OSCLI "HELP"
        50 *NONSENSE`);
    assert.match(out, /CrispBASIC CPC/);
    assert.match(out, /Bad command at line 50/);
});

test('PLOT fills: RECTANGLE FILL, triangles and CIRCLE FILL; POINT reads back', async () => {
    const {m, out} = await run(`
        10 MODE 1 : GCOL 0,1
        20 RECTANGLE FILL 0,0,200,200
        30 GCOL 0,2 : MOVE 600,100 : MOVE 800,100 : PLOT 85,700,300
        40 GCOL 0,3 : CIRCLE FILL 1000,700,100
        50 PRINT POINT(100,100);POINT(700,150);POINT(1000,700);POINT(1200,100)`);
    assert.match(out, / +1230\r\n$/);
    // BBC (100,100) is CPC user (50, 39): mode 1 pixel (25, 199 - 19); the
    // circle's centre BBC (1000, 700) is user (500, 273): pixel (250, 199 - 136)
    assert.equal(ramPixel(m, 25, 199 - 19), 1);
    assert.equal(ramPixel(m, 250, 199 - 136), 3);
    assert.equal(ramPixel(m, 300, 20), 0);
});

test('ORIGIN moves the graphics origin; DRAW BY is relative', async () => {
    const {out} = await run(`
        10 MODE 1 : ORIGIN 640,512
        20 MOVE 0,0 : DRAW BY 100,0
        30 PRINT POINT(50,0);POINT(-50,0)`);
    assert.match(out, / +30\r\n$/);
});

test('CALL &FFEE and &FFF4 reach OSWRCH and OSBYTE', async () => {
    const {out} = await run(`
        10 A%=72 : CALL &FFEE : A%=73 : CALL &FFEE
        20 A%=135 : PRINT (USR(&FFF4) AND &FF0000) DIV &10000`);
    assert.match(out, /^HI +1\r\n$/m);
});

test('ENVELOPE and SOUND with an envelope make a tone', async () => {
    const m = await bootCrispBasic({capture: true});
    m.run(50);
    m.M._bw_audio_clear(m.h);
    m.feed('ENVELOPE 1,1,0,0,0,0,0,0,126,-1,0,-1,126,100\nSOUND 1,1,100,20\n');
    m.run(20);
    const n = m.M._bw_audio_count(m.h);
    const ptr = m.M._bw_audio_ptr(m.h) >> 2;
    const samples = m.M.HEAPF32.subarray(ptr, ptr + n);
    const mean = samples.reduce((a, b) => a + b, 0) / n;
    const spread = Math.sqrt(samples.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
    assert.ok(spread > 0.01, `a tone (${spread})`);
});

test('filled shapes are quick: whole screen bytes are written directly', async () => {
    for (const mode of [0, 1, 2]) {
        const m = await bootCrispBasic({capture: true});
        m.run(50);
        m.feed(`MODE ${mode}\n`);
        for (let f = 0; f < 50 && !m.idle(); f++) m.run(1);
        const t0 = m.elapsed();
        m.feed('GCOL 0,1 : RECTANGLE FILL 0,0,1280,1024 : CIRCLE FILL 640,512,400\n');
        for (let f = 0; f < 500 && !m.idle(); f++) m.run(1);
        const seconds = (m.elapsed() - t0) / 1e6;
        assert.ok(m.idle() && seconds < 5, `MODE ${mode}: ${seconds} s`);
        m.feed('PRINT POINT(2,2);POINT(1278,1022);POINT(640,512)\n');
        for (let f = 0; f < 50 && !m.idle(); f++) m.run(1);
        assert.match(Buffer.from(m.out).toString('latin1'), / +111\r\n>$/, `MODE ${mode}`);
    }
});

test('lines are drawn by the layer itself, in every mode, without disturbing neighbours', async () => {
    for (const mode of [0, 1, 2]) {
        const m = await bootCrispBasic({capture: true});
        m.run(50);
        m.feed(`MODE ${mode} : GCOL 0,1\n`);
        for (let f = 0; f < 50 && !m.idle(); f++) m.run(1);
        const t0 = m.elapsed();
        m.feed('FOR I%=0 TO 19 : MOVE 0,I%*8 : DRAW 1279,1023-I%*8 : NEXT\n');
        for (let f = 0; f < 500 && !m.idle(); f++) m.run(1);
        const seconds = (m.elapsed() - t0) / 1e6;
        assert.ok(m.idle() && seconds < 6, `MODE ${mode}: ${seconds} s`);
        m.clearOut();
        m.feed('PRINT POINT(0,0);POINT(1279,1023);POINT(0,500);POINT(1279,500)\n');
        for (let f = 0; f < 50 && !m.idle(); f++) m.run(1);
        assert.match(Buffer.from(m.out).toString('latin1'), / +1100\r\n>$/, `MODE ${mode}`);
    }
});

test('BBC modes with 32 text rows spread them over the CPC\'s 25', async () => {
    const {m} = await run(`
        10 MODE 1 : PRINT TAB(0,0);"TOP";TAB(0,16);"MID";TAB(0,31);"END";`);
    const rows = m.text().split('\n');
    assert.equal(rows[0], 'TOP');
    assert.equal(rows[12], 'MID');      // 16 * 25 / 32
    assert.match(rows[24], /^END/);
});

test('HIMEM after boot: the free memory of a CPC 6128 (no disc ROM)', async () => {
    // The firmware hands over the memory pool &0040-&ABFF and the static area
    // &AC00-&B0FF; the layer keeps its variables in the static area and, like
    // Locomotive BASIC's SYMBOL AFTER 240, leaves &AB80-&ABFF above HIMEM.
    // BBC BASIC's HIMEM is the first byte above the program's memory, so &AB80
    // here is Locomotive BASIC's HIMEM &AB7F.
    const {out} = await run('10 PRINT ~HIMEM');
    assert.match(out, /AB80\r\n$/);
});
