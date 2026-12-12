// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import {LiveBbcZ80Runner} from '../overlay/scratch-gui/src/lib/bw-basic/live-bbc-z80.js';
import {liveListing} from '../scripts/lib/electron-z80.mjs';

const [source, com] = await Promise.all([
    readFile(new URL('../packages/crisp-basic/examples/electron-starter/turtle.bas', import.meta.url), 'utf8'),
    readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);

test('TURTLE packing rejects changes to the reviewed storage contract', () => {
    for (const changed of [source.replace('turtleLimit%=512', 'turtleLimit%=1024'),
        source.replace('turtleFromX(511)', 'turtleFromX(512)'), source + '\nPRINT turtleInk%(0)']) {
        assert.throws(() => liveListing(changed, 'turtle', 'en'), /TURTLE/);
    }
});

// Run the generated listing with the shipped COM. Inspect only the new
// canvas, excluding both keystroke echoes and text from previous frames.
function open(lang) {
    const runner = new LiveBbcZ80Runner({com}).start(liveListing(source, 'turtle', lang));
    const decoder = new VduDecoder();
    let position = 0;
    function command(line) {
        if (line !== undefined) {
            for (const key of line + '\r') assert.ok(runner.feedKey(key.charCodeAt(0)));
        }
        const result = runner.runToCompletion();
        const events = decoder.pushAll(Buffer.from(result.output.slice(position), 'latin1'));
        position = result.output.length;
        const frame = events.slice(events.findLastIndex(event => event.type === 'cls') + 1);
        const text = frame.filter(event => event.type === 'char').map(event => event.char).join('');
        assert.doesNotMatch(text, / at line \d+/);
        if (line === 'Q') assert.equal(result.reason, 'ok');
        else assert.ok(result.waiting, JSON.stringify({line, reason: result.reason, text}));
        const draws = frame.filter(event => event.type === 'draw').map(event => [event.x, event.y]);
        const stamps = [];
        let graphics = false;
        for (const [i, event] of frame.entries()) {
            if (event.type === 'vdu') graphics = event.code === 5;
            if (graphics && event.type === 'char') {
                stamps.push([frame[i - 1].x, frame[i - 1].y, frame[i - 2].colour, event.char]);
            }
        }
        return {text, draws, stamps};
    }
    assert.match(command().text, /TURTLE.+0\/512/);
    return command;
}

for (const lang of ['en', 'de']) {
    test(lang + ' TURTLE keeps separate pictures, pen settings and undo stacks', () => {
        const command = open(lang);
        assert.match(command('TO BOX REPEAT 4 [F N; R 90]').text, lang === 'de' ? /Gespeichert/ : /Saved/);
        const box = command('DO BOX 140');
        assert.deepEqual(box.draws.slice(1, -3), [[780, 576], [780, 436], [640, 436], [640, 576]]);
        assert.match(command('GRID').text, /\(1,1\).+0\/512/);
        const goal = command('F 3; R 90; F 5');
        assert.match(goal.text, lang === 'de' ? /Bei \(6,4\) Ost.+Im Ziel!/ : /At \(6,4\) East.+On target!/);
        assert.deepEqual(goal.draws.slice(-5, -3), [[176, 400], [336, 400]]);
        const marks = command('INK 3; PAINT X; F 3');
        assert.deepEqual(marks.stamps, [[320, 416, 3, 'X'], [352, 416, 3, 'X'], [384, 416, 3, 'X']]);
        const over = command('INK 1; PAINT Y; B 2; U');
        assert.deepEqual(over.stamps, [...marks.stamps.slice(0, 2), [384, 416, 1, 'Y'], [416, 416, 1, 'Y']]);
        assert.deepEqual(command('FREE').draws, box.draws);
        assert.match(command('Z').text, /0\/512/);
        assert.deepEqual(command('GRID').stamps, over.stamps);
        const undo = command('Z');
        assert.deepEqual(undo.stamps, marks.stamps);
        assert.match(undo.text, lang === 'de' ? /Stift ab Farbe 3 Striche 3\/512  \[X\]/ : /Pen down  Ink 3  Lines 3\/512  \[X\]/);
        assert.deepEqual(command('Z').draws, goal.draws);
        assert.match(command('Z').text, /\(1,1\).+0\/512/);
        assert.match(command('FOR I=1 TO 3:PROCFORWARD(I):NEXT').text, /\(1,7\).+3\/512/);
        command('Q');
    });
}

test('TURTLE preserves fractional poses, rejects invalid expressions atomically and retains 32 undos', () => {
    const command = open('en');
    command('F 0.75');
    command('F 4');
    command('Z');
    assert.match(command('F 0.5').text, /X 641  Y 576.+Lines 2\/512/);
    assert.match(command('F 3; F BAD').text, /X 641.+Lines 2\/512.+needs a number/);
    command('CLEAR');
    for (let i = 0; i < 33; i++) command('F 1');
    for (let i = 0; i < 32; i++) command('Z');
    assert.match(command('Z').text, /X 641.+Lines 1\/512.+Nothing to undo/);
    command('Q');
});

test('TURTLE counts guarded moves, accepts 576 operations and restores a full 512-stroke page', () => {
    const command = open('en');
    command('GRID');
    command('PAINT X; R 90');
    command('TO ROW REPEAT 8 [F 29; B 29]');
    command('TO MANY REPEAT 36 [DO ROW]');
    command('TO SKIP REPEAT 36 [IF 1=2 THEN DO ROW]');
    assert.match(command('DO SKIP').text, /Lines 0\/512.+Done/);
    assert.match(command('F 1; DO SKIP').text, /Lines 0\/512.+Limit 576/);
    const full = command('DO MANY');
    assert.equal(full.stamps.length, 30);
    assert.match(full.text, /Lines 512\/512.+512 strokes full/);
    command('INK 3');
    assert.match(command('Z').text, /Ink 2  Lines 512\/512  \[X\]/);
    assert.match(command('Z').text, /Lines 0\/512  \[X\]/);
    command('Q');
});
