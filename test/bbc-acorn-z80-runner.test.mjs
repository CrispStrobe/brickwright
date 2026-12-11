// SPDX-License-Identifier: BSD-3-Clause
// The Z80 bench's BBC BASIC profile runs the Acorn (Tube) build of BBC BASIC
// (Z80) over a MOS shim, so graphics and sound statements become VDU bytes and
// MOS calls instead of the CP/M build's "Sorry" (BBCZ80 src/HOOK.Z80).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';
import {BbcAcornZ80Runner, bbcNegativeInkey} from '../overlay/scratch-gui/src/lib/bbc-acorn-z80-runner.js';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url));
const acorn = read('overlay/scratch-gui/static/roms/bbcbasic-acorn.com');
const cpm = read('overlay/scratch-gui/static/roms/bbcbasic.com');

// The head of crispbasic examples/electron-starter/patterns.bas: line 8 is MODE 1.
const ELECTRON_HEAD = [
    '10 REM PATTERNS', '20 REM', '30 REM', '40 REM', '50 REM', '60 REM', '70 REM',
    '80 MODE 1', '90 VDU 19,1,6,0,0,0', '100 GCOL 0,1', '110 MOVE 100,100: DRAW 1180,900',
    '120 PLOT 85,640,512', '130 CIRCLE 640,512,100', '140 RECTANGLE FILL 10,10,50,50',
    '150 CLG: COLOUR 2', '160 SOUND 1,-15,53,10', '170 PRINT "done"'
].join('\n');

const run = (source, options = {}) => {
    const runner = new BbcAcornZ80Runner({com: acorn}).start(source, {maxSteps: 30_000_000, ...options});
    return {runner, result: runner.runToCompletion()};
};
const bytes = text => Array.from(text, ch => ch.charCodeAt(0));
const includesSequence = (haystack, needle) => {
    for (let i = 0; i + needle.length <= haystack.length; i++) {
        if (needle.every((value, j) => haystack[i + j] === value)) return true;
    }
    return false;
};

test('the shipped Acorn build is BBCZ80 bin/acorn/BBCBASIC.COM, unmodified', () => {
    assert.equal(createHash('sha256').update(acorn).digest('hex'),
        '4affc60afdb6a02fbd8d4331fe388d4a72ebd50cfd2a390c2236cb4ea79750e6');
    assert.deepEqual(read('packages/scratch-gui/static/roms/bbcbasic-acorn.com'), acorn);
    const notices = readFileSync(new URL('../THIRD-PARTY-NOTICES.md', import.meta.url), 'utf8');
    assert.match(notices, /static\/roms\/bbcbasic-acorn\.com/);
});

test('the CP/M build answers MODE with Sorry; the Acorn build turns it and the graphics into VDU bytes', () => {
    const legacy = new BbcZ80Runner({com: cpm}).start(ELECTRON_HEAD, {maxSteps: 30_000_000});
    legacy.runToCompletion();
    assert.match(legacy.programOutput, /Sorry at line 80/, 'the reported "Sorry at line 8" (numbered by tens here)');

    const {runner, result} = run(ELECTRON_HEAD);
    assert.equal(result.reason, 'ok');
    assert.doesNotMatch(runner.rawOutput, /Sorry/);
    const vdu = bytes(runner.programRaw);
    assert.ok(includesSequence(vdu, [22, 1]), 'MODE 1 = VDU 22,1');
    assert.ok(includesSequence(vdu, [19, 1, 6, 0, 0, 0]), 'VDU 19 passes through');
    assert.ok(includesSequence(vdu, [18, 0, 1]), 'GCOL 0,1 = VDU 18,0,1');
    assert.ok(includesSequence(vdu, [25, 4, 100, 0, 100, 0]), 'MOVE 100,100 = PLOT 4');
    assert.ok(includesSequence(vdu, [25, 5, 1180 & 255, 1180 >> 8, 900 & 255, 900 >> 8]), 'DRAW = PLOT 5');
    assert.ok(includesSequence(vdu, [25, 85, 640 & 255, 640 >> 8, 0, 2]), 'PLOT 85,640,512');
    assert.ok(vdu.includes(16), 'CLG = VDU 16');
    assert.ok(includesSequence(vdu, [17, 2]), 'COLOUR 2 = VDU 17,2');
    assert.deepEqual(runner.sounds, [{channel: 1, amplitude: -15, pitch: 53, duration: 10}]);
    assert.match(runner.programOutput, /done/);
});

test('POS, VPOS, MODE and TIME come from the MOS shim', () => {
    let clock = 0;
    const runner = new BbcAcornZ80Runner({com: acorn, now: () => clock}).start(
        '10 MODE 4\n20 PRINT TAB(5,3);\n30 P%=POS: V%=VPOS\n40 PRINT P%;",";V%;",";MODE\n50 T%=TIME\n60 PRINT "T";T%',
        {maxSteps: 30_000_000});
    clock = 1230;
    runner.runToCompletion();
    assert.match(runner.programOutput, /5,3,4/);
    assert.match(runner.programOutput, /T123/);
});

test('an interactive run waits for INPUT lines and GET keys and goes on when they arrive', () => {
    const runner = new BbcAcornZ80Runner({com: acorn}).start(
        '10 INPUT "Name" N$\n20 PRINT "Hi ";N$\n30 K=GET\n40 PRINT "key ";K', {maxSteps: Infinity, interactive: true});
    let r = runner.pump(2_000_000);
    assert.equal(r.done, false);
    assert.equal(r.waiting, 'line');
    assert.equal(runner.inputMethod, 'line');
    runner.sendLine('Ada');
    r = runner.pump(2_000_000);
    assert.equal(r.waiting, 'key');
    assert.match(runner.programRaw, /Hi Ada/);
    runner.sendKey('A');
    r = runner.runToCompletion();
    assert.equal(r.reason, 'ok');
    assert.match(runner.programOutput, /key 65/);
});

test('INKEY(-n) reads held keys and Escape breaks a running loop', () => {
    assert.equal(bbcNegativeInkey('z'), 98);
    assert.equal(bbcNegativeInkey('Z'), 98);
    assert.equal(bbcNegativeInkey('ArrowLeft'), 26);
    const runner = new BbcAcornZ80Runner({com: acorn}).start(
        '10 REPEAT\n20 IF INKEY(-98) PRINT "zap"\n30 UNTIL FALSE', {maxSteps: Infinity, interactive: true});
    runner.pump(300_000);
    assert.doesNotMatch(runner.programRaw, /zap/);
    runner.keyDown('z');
    runner.pump(300_000);
    assert.match(runner.programRaw, /zap/);
    runner.keyUp('z');
    runner.sendKey('\x1b');
    const r = runner.runToCompletion();
    assert.equal(r.reason, 'ok');
    assert.match(runner.programOutput, /Escape/);
});

test('a scripted run without input finishes instead of waiting', () => {
    const {result} = run('10 INPUT A\n20 PRINT A');
    assert.equal(result.reason, 'input-exhausted');
    const answered = run('10 INPUT A\n20 PRINT A*2', {inputs: ['21']});
    assert.equal(answered.result.reason, 'ok');
    assert.match(answered.runner.programOutput, /42/);
});
