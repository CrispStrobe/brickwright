// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));

test('starter turtle: aliases, semicolon sequences and repeat form a square with one undo', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset
PROCturtleCommand("  repeat 4 [forward 140; left 90]  ")
PRINT turtleValid%;",";turtleLines%;",";ABS(turtleX-640)<1E-8;",";ABS(turtleY-576)<1E-8;",";turtleAngle;",";turtleHistoryCount%
PROCturtleCommand("undo")
PRINT turtleLines%;",";turtleX;",";turtleY;",";turtleAngle;",";turtleHistoryCount%
PROCturtleCommand("fd 100; rt 90; bk 50; lt 90")
PRINT turtleValid%;",";turtleLines%;",";INT(turtleX);",";INT(turtleY);",";turtleAngle
`);
    assert.deepEqual(lines(result), ['-1,4,-1,-1,0,1', '0,640,576,0,0', '-1,2,740,626,0']);
});

test('starter turtle: a typo anywhere refuses the entire line without changing the picture', async t => {
    const invalid = [
        'F 20; NOPE', 'F 20;', '; F 20', 'F 20;; L 90', 'F 20; INK 0',
        'REPEAT 0 [F 20]', 'REPEAT 37 [F 20]', 'REPEAT 2.5 [F 20]',
        'REPEAT X [F 20]', 'REPEAT 2 [F 20', 'REPEAT 2 []',
        'REPEAT 2 [REPEAT 2 [F 20]]', 'REPEAT 2 [F 20; CLEAR]',
        'F 10001', 'INK 2.5', 'HOME 1', 'PU 1', 'F NaN',
        'REPEAT 2 [F 10] junk', 'F 20 [L 90]', 'F 20; H',
        Array(17).fill('L 1').join(';')
    ];
    const commands = invalid.map(command => `PROCturtleCommand("${command}")\nPRINT turtleValid%;",";turtleLines%;",";turtleX;",";turtleY;",";turtleAngle;",";turtleHistoryCount%`).join('\n');
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleCommand("F 10")
${commands}
`);
    assert.deepEqual(lines(result), invalid.map(() => '0,1,650,576,0,1'));
});

test('starter turtle: parser length and operation bounds reject input before executing it', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset
PROCturtleCommand(STRING$(31,"F 1;"))
PRINT turtleValid%;",";turtleLines%;",";turtleX;",";turtleHistoryCount%
PROCturtleCommand("REPEAT 36 [L 10]")
PRINT turtleValid%;",";turtleAngle;",";turtleHistoryCount%
`);
    assert.deepEqual(lines(result), ['0,0,640,0', '-1,0,0']);
});

test('starter turtle: ink persists per stroke and HOME adds no connecting line', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset
PROCturtleCommand("INK 1; F 40; INK 3; L 90; F 40")
PRINT turtleLines%;",";turtleInk%(0);",";turtleInk%(1);",";turtleColour%
PROCturtleCommand("PENUP; FD 30; HOME; PENDOWN")
PRINT turtleLines%;",";turtleX;",";turtleY;",";turtleAngle;",";turtlePen%;",";turtleColour%
PROCturtleCommand("Z")
PRINT turtleLines%;",";turtleX;",";turtleY;",";turtleAngle;",";turtlePen%;",";turtleColour%
PROCturtleCommand("Z")
PRINT turtleLines%;",";turtleX;",";turtleY;",";turtleColour%
`);
    assert.deepEqual(lines(result), ['2,1,3,3', '2,640,576,0,-1,3', '2,680,616,90,-1,3', '0,640,576,2']);
});

test('starter turtle: recipes close their shapes, preserve earlier drawings and undo as a group', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleCommand("SQUARE")
PRINT turtleLines%;",";ABS(turtleX-640)<1E-8;",";ABS(turtleY-576)<1E-8
PROCturtleCommand("STAR")
PRINT turtleLines%;",";ABS(turtleX-640)<1E-8;",";ABS(turtleY-576)<1E-8
PROCturtleCommand("Z"):PROCturtleCommand("SPIRAL")
PRINT turtleLines%;",";turtleClipped%;",";turtleFull%;",";turtleHistoryCount%
PROCturtleCommand("Z")
PRINT turtleLines%;",";ABS(turtleX-640)<1E-8;",";ABS(turtleY-576)<1E-8
`);
    assert.deepEqual(lines(result), ['4,-1,-1', '9,-1,-1', '36,0,0,2', '4,-1,-1']);
});

test('starter turtle: a clipped repeat stops immediately and undoes the partial drawing', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleCommand("REPEAT 36 [F 1000; L 90]")
PRINT turtleLines%;",";turtleX;",";turtleY;",";turtleAngle;",";turtleClipped%
PROCturtleCommand("UNDO")
PRINT turtleLines%;",";turtleX;",";turtleY;",";turtleClipped%;",";turtleFull%
`);
    assert.deepEqual(lines(result), ['1,1248,576,0,-1', '0,640,576,0,0']);
});

test('starter turtle: 512 strokes are enforced and a failed full command does not swallow undo', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset
FOR batch%=1 TO 8:PROCturtleCommand("REPEAT 32 [F 1; B 1]"):NEXT
PRINT turtleLines%;",";turtleX;",";turtleHistoryCount%
PROCturtleCommand("F 1")
PRINT turtleLines%;",";turtleX;",";turtleFull%;",";turtleHistoryCount%
PROCturtleCommand("Z")
PRINT turtleLines%;",";turtleX;",";turtleFull%;",";turtleHistoryCount%
PROCturtleCommand("U; F 20")
PRINT turtleLines%;",";turtleX;",";turtlePen%
PROCturtleCommand("C")
PRINT turtleLines%;",";turtleX;",";turtlePen%;",";turtleHistoryCount%;",";DIM(turtleFromX(),1)
`);
    assert.deepEqual(lines(result), ['512,640,8', '512,640,-1,8', '448,640,0,7', '448,660,0', '0,640,-1,0,511']);
});

test('starter turtle: undo retains the latest 32 commands and clear starts a fresh history', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset
FOR step%=1 TO 40:PROCturtleCommand("F 1"):NEXT
PRINT turtleLines%;",";turtleX;",";turtleHistoryCount%
FOR step%=1 TO 33:PROCturtleCommand("Z"):NEXT
PRINT turtleLines%;",";turtleX;",";turtleHistoryCount%
PROCturtleCommand("C"):PROCturtleCommand("F 10"):PROCturtleCommand("Z")
PRINT turtleLines%;",";turtleX;",";turtleHistoryCount%
`);
    assert.deepEqual(lines(result), ['40,680,32', '8,648,0', '0,640,0']);
});

test('starter turtle: empty input is inert and clearing or undoing the last stroke redraws no stale ink', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset
PROCturtleCommand(" ")
PRINT LEN(turtleLast$);",";turtleValid%;",";turtleHistoryCount%
PROCturtleCommand("F 100")
PROCturtleCommand("UNDO")
PROCturtleCanvas
PROCturtleCommand("F 100")
PROCturtleCommand("CLEAR")
PROCturtleCanvas
`);
    assert.match(result.text, /0\s*,\s*-1\s*,\s*0/);
    const staleStroke = Buffer.from([25, 4, 128, 2, 64, 2, 25, 5, 228, 2, 64, 2]);
    assert.equal(Buffer.from(result.output).includes(staleStroke), false, 'removed 640,576 to 740,576 line must not be redrawn');
});
