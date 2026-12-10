// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';

const com = readFileSync(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url));

// The only substitution is for performance.now. Use the shipped interpreter,
// real Z80, ordinary keyboard bytes and unmodified BBC BASIC statements.
function start (program, {maxSteps = 500000, inputs, maxOutputBytes} = {}) {
    let ms = 1234567;
    const runner = new LiveBbcZ80Runner({com, now: () => ms, maxOutputBytes}).start(program, {maxSteps, inputs});
    const advance = delta => {
        ms += delta;
        return runner.runToCompletion(7000);
    };
    const type = (...bytes) => {
        for (const byte of bytes) assert.ok(runner.feedKey(byte));
        return advance(0);
    };
    return {runner, advance, type};
}

test('TIME and INKEY use the real COM timeout across a centisecond boundary', () => {
    const {advance, runner} = start('10 PRINT TIME:PRINT INKEY(50):PRINT TIME');
    assert.equal(advance(0).output.trim(), '0');
    assert.ok(advance(499).waiting);
    const spent = runner._spent;
    for (let i = 0; i < 100; i++) assert.ok(advance(0).waiting);
    assert.equal(runner._spent, spent);
    const end = advance(1);
    assert.equal(end.reason, 'ok');
    assert.deepEqual(end.output.trim().split(/\s+/), ['0', '-1', '50']);
});

test('TIME assignment and the high word of the millisecond clock survive an open GET', () => {
    const {advance, type} = start('10 TIME=7:PRINT TIME:A=GET:PRINT TIME');
    assert.equal(advance(0).output.trim(), '7');
    assert.ok(advance(655370).waiting);
    assert.deepEqual(type(97).output.trim().split(/\s+/), ['7', '65544']);
});

test('German bytes, arrows, Backspace, Tab, Return and repeated keys cross the native keyboard unchanged', () => {
    const bytes = [228, 246, 252, 223, 136, 137, 138, 139, 8, 9, 13, 65, 65, 255];
    const {advance, type} = start('1 REM BW-LIVE\r\n10 FOR I=1 TO ' + bytes.length + ':PRINT ASC(INKEY$(50)):NEXT');
    const ready = advance(0);
    assert.ok(ready.live && ready.waiting);
    assert.ok(advance(490).waiting);
    const end = type(...bytes);
    assert.equal(end.reason, 'ok');
    assert.deepEqual(end.output.trim().split(/\s+/).map(Number), bytes);
});

test('queued GET and GET$ do not leak into the CP/M source loader or get eaten by Escape polling', () => {
    const {type} = start('10 PRINT "Start":PRINT GET:PRINT GET$');
    const end = type(97, 98);
    assert.equal(end.reason, 'ok');
    assert.equal(end.output, 'Start\r\n        97\r\nb\r\n');
});

test('INPUT resumes one character at a time or with multiple lines queued', () => {
    const {advance, type} = start('10 INPUT ">" A$:PRINT A$:INPUT N:PRINT N*2');
    assert.equal(advance(0).output, '>');
    assert.equal(type(65).output, '>A');
    const end = type(66, 13, 50, 49, 13);
    assert.equal(end.reason, 'ok');
    assert.equal(end.output, '>AB\r\nAB\r\n? 21\r\n        42\r\n');
});

test('a real prompt terminates the session even with no newline, VDU and PRINT prompts do not', () => {
    const {runner} = start('10 VDU 13,10,22,1,31,10,62,25,4,13,62,0,0\n20 PRINT ">";');
    const end = runner.runToCompletion(113);
    assert.equal(end.reason, 'ok');
    assert.equal(end.output, '\r\n\x16\x01\x1f\n>\x19\x04\r>\0\0>');
    assert.equal(runner.programOutput, end.output);
    assert.ok(runner.rawOutput.includes('RUN\r\n'));
});

test('a prompt on the last instruction of a frame never reaches the canvas', () => {
    const source = '10 PRINT "X";';
    const reference = start(source);
    assert.equal(reference.advance(0).reason, 'ok');
    const {runner} = start(source);
    const frame = runner.pump(reference.runner._spent);
    assert.equal(frame.done, false);
    assert.equal(frame.output, 'X');
    assert.equal(runner.pump().output, 'X');
});

test('zero-time checks finish without waiting for a clock tick', () => {
    const {advance} = start('10 FOR I=1 TO 10:A$=INKEY$(0):NEXT:PRINT "OK"');
    const end = advance(0);
    assert.equal(end.reason, 'ok');
    assert.equal(end.output.trim(), 'OK');
});

test('a repeated INKEY$ lesson can wait longer than its instruction budget, then respond', () => {
    const {runner, advance, type} = start('10 REPEAT:K$=INKEY$(1):UNTIL K$<>"":PRINT K$', {maxSteps: 60000});
    assert.ok(advance(0).waiting);
    for (let frame = 0; frame < 300; frame++) assert.ok(advance(16).waiting);
    assert.ok(runner._spent > 600000);
    assert.equal(type(90).output, 'Z\r\n');
});

test('infinite computation and nonblocking polling still hit the watchdog, even with keys queued', () => {
    for (const program of ['10 GOTO 10', '10 REPEAT:A=INKEY(0):UNTIL FALSE']) {
        const {runner, advance} = start(program, {maxSteps: 200000});
        if (program.includes('GOTO')) assert.ok(runner.feedKey(86));
        assert.equal(advance(0).reason, 'budget');
        assert.equal(runner._spent, 200000);
        assert.equal(runner.feedKey(86), false);
    }
});

test('keystrokes and program output are bounded independently of command echo and final prompt', () => {
    const {runner} = start('10 PRINT "ABCD";', {maxOutputBytes: 4});
    for (const bad of [NaN, -1, 0, 256, 3.5, 'a']) assert.throws(() => runner.feedKey(bad), RangeError);
    for (let i = 0; i < 128; i++) assert.ok(runner.feedKey(65));
    assert.equal(runner.feedKey(65), false);
    assert.equal(runner.runToCompletion().reason, 'ok');
    assert.equal(runner.programOutput, 'ABCD');
    const other = start('10 PRINT "ABCDE";', {maxOutputBytes: 4}).advance(0);
    assert.equal(other.reason, 'output-limit');
    assert.equal(other.output, 'ABCD');
    assert.throws(() => runner.start('10 PRINT 1'), /fresh/);
});

test('scripted INPUT works and the original batch runner keeps its dry-input result', () => {
    const program = '10 INPUT A:PRINT A*2';
    const {advance} = start(program, {inputs: ['21']});
    assert.match(advance(0).output, /42/);
    const batch = new BbcZ80Runner({com}).start(program);
    assert.equal(batch.runToCompletion().reason, 'input-exhausted');
});
