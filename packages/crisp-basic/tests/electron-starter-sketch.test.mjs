// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));

test('starter sketch: arrow keys and adjustable steps keep the cursor within the canvas', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PRINT sketchStep%;",";sketchCount%
PROCsketchKey(CHR$(137)):PROCsketchKey(CHR$(139))
PRINT sketchX%;",";sketchY%;",";sketchCount%
PROCsketchKey("-"):PROCsketchKey("["):PROCsketchKey("-")
PRINT sketchStep%
PROCsketchKey("a"):PROCsketchKey(CHR$(138))
PRINT sketchX%;",";sketchY%
FOR i%=1 TO 10:PROCsketchKey("+"):NEXT
PRINT sketchStep%
PROCsketchMove(5000,5000)
oldcount%=sketchCount%
PROCsketchKey("D"):PROCsketchKey("W")
PRINT sketchX%;",";sketchY%;",";sketchCount%=oldcount%;",";sketchMark%
`);
    assert.deepEqual(lines(result), ['16,0', '656,496,2', '4', '652,492', '64', '1216,800,-1,0']);
});

test('starter sketch: undo retains earlier colours and pen-up travel never adds a stroke', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("d")
PROCsketchKey("2"):PROCsketchKey("w")
PROCsketchKey("3"):PROCsketchKey("a")
PRINT sketchCount%;",";sketchLines%(0,4);",";sketchLines%(1,4);",";sketchLines%(2,4)
PROCsketchKey("p"):PROCsketchKey("s")
PRINT sketchCount%;",";sketchPen%;",";sketchMark%
PROCsketchKey("u")
PRINT sketchCount%;",";sketchX%;",";sketchY%;",";sketchColour%;",";sketchPen%;",";sketchRedraw%
PRINT sketchLines%(0,4);",";sketchLines%(1,4)
PROCsketchKey("u"):PROCsketchKey("u"):PROCsketchKey("u")
PRINT sketchCount%;",";sketchX%;",";sketchY%;",";sketchMark%
`);
    assert.deepEqual(lines(result), ['3,1,2,3', '3,0,0', '2,656,496,3,0,-1', '1,2', '0,640,480,0']);
});

test('starter sketch: bounded storage refuses unrecorded ink and recovers after undo or clear', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
FOR i%=1 TO sketchLimit%
  IF i% MOD 2=1 THEN PROCsketchMove(1,0) ELSE PROCsketchMove(-1,0)
NEXT
PRINT sketchCount%;",";sketchX%
PROCsketchMove(16,0)
PRINT sketchCount%;",";sketchX%;",";sketchMark%;",";INSTR(sketchNotice$,"Picture full")>0
PROCsketchKey("p"):PROCsketchMove(16,0)
PRINT sketchX%;",";sketchCount%
PROCsketchKey("u"):PROCsketchKey("p"):PROCsketchMove(1,0)
PRINT sketchCount%;",";sketchMark%
PROCsketchKey("2"):PROCsketchKey("-"):PROCsketchKey("c")
PRINT sketchCount%;",";sketchColour%;",";sketchStep%;",";sketchRedraw%
PROCsketchKey("w")
PRINT sketchCount%;",";sketchLines%(0,4);",";sketchMark%
`);
    assert.deepEqual(lines(result), ['512,640', '512,640,0,-1', '656,512', '512,-1', '0,2,8,-1', '1,2,-1']);
});

test('starter sketch: redraw emits each retained stroke with its original ink after undo', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("d")
PROCsketchKey("2"):PROCsketchKey("w")
PROCsketchKey("3"):PROCsketchKey("a")
PROCsketchKey("u")
PROCsketchReplay
`);
    const bytes = Buffer.from(result.output);
    // Raw VDU 18 selects ink; VDU 25 moves/draws absolute coordinates.
    const red = Buffer.from([18, 0, 1, 25, 4, 128, 2, 224, 1, 25, 5, 144, 2, 224, 1]);
    const green = Buffer.from([18, 0, 2, 25, 4, 144, 2, 224, 1, 25, 5, 144, 2, 240, 1]);
    assert.ok(bytes.includes(red), 'first retained stroke is drawn in red');
    assert.ok(bytes.includes(green), 'second retained stroke is drawn in green');
    assert.equal(bytes.includes(Buffer.from([18, 0, 3])), false, 'removed yellow stroke is not redrawn');
});

test('starter sketch: redo restores ink and endpoint across pen-up travel and changed settings', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("D"):PROCsketchKey("2"):PROCsketchKey("W")
PROCsketchKey("U"):PROCsketchKey("P"):PROCsketchKey("A"):PROCsketchKey("3")
PRINT sketchCount%;",";sketchStored%;",";sketchX%;",";sketchY%
PROCsketchKey("Y")
PRINT sketchCount%;",";sketchX%;",";sketchY%;",";sketchLines%(1,4);",";sketchColour%;",";sketchPen%;",";sketchMark%;",";sketchRedraw%
PROCsketchKey("Y")
PRINT sketchCount%;",";sketchStored%;",";sketchMark%;",";sketchRedraw%
`);
    assert.deepEqual(lines(result), ['1,2,640,480', '2,656,496,2,3,0,0,-1', '2,2,0,0']);
});

test('starter sketch: drawing a new branch or clearing invalidates redo without retaining stale ink', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("D"):PROCsketchKey("2"):PROCsketchKey("W"):PROCsketchKey("D")
PROCsketchKey("U"):PROCsketchKey("U")
PRINT sketchCount%;",";sketchStored%
PROCsketchKey("3"):PROCsketchKey("S"):PROCsketchKey("Y")
PRINT sketchCount%;",";sketchStored%;",";sketchX%;",";sketchY%;",";sketchLines%(1,4)
PROCsketchKey("U"):PROCsketchKey("C"):PROCsketchKey("Y")
PRINT sketchCount%;",";sketchStored%;",";sketchMark%
`);
    assert.deepEqual(lines(result), ['1,3', '2,2,656,464,3', '0,0,0']);
});
