// SPDX-License-Identifier: BSD-3-Clause
// The run-path fixes from the BASIC example sweep (docs/basic-example-sweep.md):
// BBC BASIC (Z80)'s text host, the dialect guard, the compiler-refusal
// message, CrispBASIC CPC numbering and the isolated SDL window.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';
import {bbcTextHost} from '../overlay/scratch-gui/src/lib/bbc-z80-text-host.js';
import {basicDialectRefusal, bbcOnlyFeature} from '../overlay/scratch-gui/src/lib/basic-dialect-check.js';
import {explainCompileRefusal} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {sdlWindowMount} from '../overlay/scratch-gui/src/lib/crispbasic-sdl-session.js';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';

const statics = new URL('../overlay/scratch-gui/static/', import.meta.url);
const com = async () => new Uint8Array(await readFile(new URL('roms/bbcbasic.com', statics)));

const SCREEN_PROGRAM = `10 MODE 1
20 COLOUR 1:GCOL 0,2:OFF
30 MOVE 0,0:DRAW 100,100:PLOT 85,200,0
40 SOUND 1,-10,50,5:ENVELOPE 1,1,0,0,0,0,0,0,0,0,0,0,0,0
50 CIRCLE FILL 640,512,40:RECTANGLE 10,10,20,20:ORIGIN 0,0:WAIT 5
60 CLS:PRINT TAB(3,4);"SCREEN OK":ON
70 T%=TIME:K$=INKEY$(50):PRINT "WAITED ";(TIME-T%)>=50
80 IF 1 THEN MODE 2 ELSE PRINT "NEVER"
90 PRINT "END"`;

test('BBC BASIC (Z80) stops at MODE without the text host', async () => {
    const {output} = new BbcZ80Runner({com: await com()}).start(SCREEN_PROGRAM).runToCompletion();
    assert.match(output, /Sorry at line 10/);
});

test('the text host runs screen statements as VDU equivalents or no-ops', async () => {
    const runner = bbcTextHost(new BbcZ80Runner({com: await com()}));
    assert.equal(runner.bbcTextHost.active, true, 'the shipped BBCBASIC.COM is recognised');
    const result = runner.start(SCREEN_PROGRAM).runToCompletion();
    assert.equal(result.reason, 'ok');
    assert.doesNotMatch(result.output, /Sorry|Mistake/);
    assert.match(result.output, /SCREEN OK/);
    assert.match(result.output, /WAITED -1/, 'INKEY$(50) times out on the simulated clock');
    assert.match(result.output, /END$/);
    assert.ok(!result.output.includes('NEVER'), 'a skipped statement keeps its ELSE');
    const raw = runner.rawOutput;
    for (const bytes of [[22, 1], [17, 1], [18, 0, 2], [25, 4, 0, 0, 0, 0], [12], [31, 3, 4], [22, 2]]) {
        assert.ok(raw.includes(String.fromCharCode(...bytes)), `VDU ${bytes.join(',')}`);
    }
    assert.deepEqual(new Set(runner.bbcTextHost.ignored), new Set(['MODE', 'COLOUR', 'GCOL', 'OFF', 'MOVE', 'DRAW',
        'PLOT', 'SOUND', 'ENVELOPE', 'CIRCLE', 'RECTANGLE', 'ORIGIN', 'WAIT', 'ON']));
});

test('screen functions still report Sorry; procedures and expressions are unaffected', async () => {
    const program = `10 DEF PROCa(n%):LOCAL i%:FOR i%=1 TO n%:MODE 1:NEXT:ENDPROC
20 PROCa(3):PRINT "AFTER";FNb(2)
30 X%=POINT(1,1)
40 DEF FNb(v%)=v%*21`;
    const result = bbcTextHost(new BbcZ80Runner({com: await com()})).start(program).runToCompletion();
    assert.match(result.output, /AFTER42/);
    assert.match(result.output, /Sorry at line 30/);
});

test('an interactive run waits for typed keys at INKEY$ and INPUT', async () => {
    const program = `10 REPEAT:K$=INKEY$(10):UNTIL K$="q"
20 INPUT "NAME";N$:PRINT "HI ";N$`;
    const runner = bbcTextHost(new BbcZ80Runner({com: await com()}), {interactive: true}).start(program, {maxSteps: 20_000_000});
    let result;
    let typed = 0;
    const story = ['x', 'q', 'A', 'd', 'a', '\r'];
    do {
        result = runner.pump(200_000);
        if (runner.phase === 'running' && runner._spent > 1_500_000 * (typed + 1) && typed < story.length) {
            runner._keys.push(story[typed++].charCodeAt(0));
        }
    } while (!result.done);
    assert.equal(result.reason, 'ok');
    assert.match(result.output, /HI Ada/);
});

test('BBC BASIC structure is refused on other dialects with a clear message', () => {
    const bbc = 'REM demo\nPROCmain\nEND\nDEF PROCmain\nPRINT "HI"\nENDPROC';
    assert.deepEqual(bbcOnlyFeature(bbc), {line: 2, feature: 'PROC call', text: 'PROCmain'});
    const refusal = basicDialectRefusal(bbc, 'ms', '6502 BASIC');
    assert.equal(refusal.line, 2);
    assert.match(refusal.message, /^Line 2 uses PROC call, which is BBC BASIC\. 6502 BASIC .*CrispBASIC · SDL \(Controller\)/);
    assert.match(basicDialectRefusal(bbc, 'cbm', 'C64', {german: true}).message, /^Zeile 2 verwendet PROC call/);
    for (const dialect of ['bbc', 'compact', 'sinclair', undefined]) assert.equal(basicDialectRefusal(bbc, dialect, 'x'), null);
    const ms = '10 DEF FNA(X)=X*2\n20 PRINT "REPEAT UNTIL PROC";FNA(2)\n30 REM PROCmain\n40 GOTO 10';
    assert.equal(basicDialectRefusal(ms, 'ms', '6502 BASIC'), null);
});

test('compiler graphics refusals name the construct and the profiles that run it', () => {
    const source = 'MODE 1\nREPEAT\nk$=INKEY$(10)\nUNTIL k$="q"';
    let error;
    try { compileSource(source, {target: 'em44', filename: 'editor.bas'}); } catch (caught) { error = caught; }
    assert.equal(error.code, 'unsupported-graphics-target');
    const explained = explainCompileRefusal(error, {source, target: 'em44'});
    assert.equal(explained.explained, true);
    assert.equal(explained.line, error.line);
    assert.equal(explained.compilerMessage, error.message);
    assert.match(explained.message, /^Line \d+ uses (MODE|INKEY\$) .*ACK EM44 console is a text console.*CrispBASIC · SDL \(Controller\)/);
    let compact;
    try { compileSource('PRINT 1\nMODE 1', {target: 'em44'}); } catch (caught) { compact = caught; }
    assert.equal(compact.code, 'target-profile');
    assert.match(explainCompileRefusal(compact, {source: 'PRINT 1\nMODE 1', target: 'em44'}).message,
        /^Line 2 uses MODE \(screen graphics\)\./);
    const other = new Error('x');
    assert.equal(explainCompileRefusal(other, {source}), other, 'other errors pass through unchanged');
});

test('the SDL window mount opens a popup and reports a blocked one', () => {
    const opened = [];
    let closed = 0;
    const mount = sdlWindowMount({open: (...args) => { opened.push(args); return {close: () => closed++}; }});
    const display = mount({url: 'https://app.example/static/crispbasic-sdl/viewer.html#00'});
    assert.equal(opened[0][0], 'https://app.example/static/crispbasic-sdl/viewer.html#00');
    assert.match(opened[0][2], /popup/);
    display.close();
    assert.equal(closed, 1);
    assert.throws(() => sdlWindowMount({open: () => null})({url: 'x'}), /blocked the SDL window/);
});

test('the SDL viewer document is isolated by its own headers', async () => {
    const vercel = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
    const viewer = vercel.headers.find(entry => entry.source === '/static/crispbasic-sdl/viewer.html');
    const headers = Object.fromEntries(viewer.headers.map(({key, value}) => [key, value]));
    assert.equal(headers['Cross-Origin-Opener-Policy'], 'same-origin');
    assert.equal(headers['Cross-Origin-Embedder-Policy'], 'require-corp');
});
