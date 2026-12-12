// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));

test('sketch: moving the bucket, changing ink and cancelling preserves the redo branch', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("D"):PROCsketchKey("U"):PROCsketchKey("G")
PROCsketchKey("M"):PROCsketchKey("0"):PROCsketchKey(CHR$(13))
PRINT sketchCount%;",";sketchStored%;",";FNsketchReady;",";sketchShape%
PROCsketchKey("4"):PROCsketchKey("R"):PROCsketchKey(" ")
PRINT FNsketchReady;",";FNsketchKind;",";sketchMirror%;",";sketchFilled%
PROCsketchKey("X")
PRINT sketchX%;",";sketchY%;",";sketchShape%;",";sketchCount%
PROCsketchKey("Y")
PRINT sketchCount%;",";sketchX%;",";sketchLines%(0,4);",";sketchLines%(0,6)
`);
    assert.deepEqual(lines(result), ['0,1,0,5', '-1,7,1,0', '640,480,0,0', '1,656,1,0']);
});

test('sketch: the four-pane exercise takes two marks and keeps the original settings through undo', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
keys$="rrr++6tkkk"+CHR$(13)+"8nn5g"+CHR$(13)
FOR i%=1 TO LEN(keys$):PROCsketchKey(MID$(keys$,i%,1)):NEXT
PRINT sketchCount%;",";sketchX%;",";sketchY%;",";sketchLines%(0,5);",";sketchLines%(1,5)
PROCsketchKey("R"):PROCsketchKey("E"):PROCsketchKey("2"):PROCsketchKey("U")
PRINT sketchCount%;",";sketchMirror%;",";sketchBrush%;",";sketchColour%
PROCsketchKey("Y"):PROCsketchKey("C"):PROCsketchKey("U")
PRINT sketchCount%;",";sketchLines%(1,4);",";sketchLines%(1,6);",";sketchLines%(1,7)
PROCsketchKey("T"):PROCsketchKey(" "):PROCsketchKey("D"):PROCsketchKey(CHR$(13))
PRINT sketchCount%;",";FNsketchReady
PROCsketchKey("S"):PROCsketchKey(CHR$(13))
PRINT sketchCount%;",";sketchLines%(2,5);",";sketchLines%(2,6)
`);
    assert.deepEqual(lines(result), ['2,704,544,8,7', '1,0,1,2', '2,5,3,0', '2,0', '3,9,0']);
});

test('sketch: dots, a mirrored brush and the bucket respect the 512-mark capacity', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("E"):PROCsketchKey("E"):PROCsketchKey("R")
FOR i%=1 TO sketchLimit%-1:PROCsketchKey(CHR$(13)):NEXT
PROCsketchKey("W"):PROCsketchKey("E"):PROCsketchKey("R")
PRINT sketchCount%;",";sketchLines%(511,6);",";sketchLines%(511,7);",";sketchBrush%
PROCsketchKey("G"):PROCsketchKey(CHR$(13)):PROCsketchKey("T")
PRINT sketchCount%;",";sketchShape%;",";sketchMark%;",";INSTR(sketchNotice$,"Picture full")>0
PROCsketchKey("U"):PROCsketchKey("G"):PROCsketchKey("W"):PROCsketchKey(CHR$(13))
PRINT sketchCount%;",";sketchLines%(511,5);",";sketchLines%(511,6);",";sketchY%
PROCsketchKey("U"):PRINT sketchY%
PROCsketchKey("Y"):PRINT sketchY%
`);
    assert.deepEqual(lines(result), ['512,1,2,0', '512,0,0,-1', '512,7,2,496', '480', '496']);
});

test('sketch: a VDU stream without pixel queries still emits the flood seed in each quadrant', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("R"):PROCsketchKey("R"):PROCsketchKey("R")
PROCsketchKey("G"):PROCsketchKey("K"):PROCsketchKey(CHR$(13))
PROCsketchReplay
`);
    const bytes = Buffer.from(result.output);
    for (const x of [624, 656]) for (const y of [464, 496]) {
        const seed = Buffer.from([25, 133, x & 255, x >> 8, y & 255, y >> 8]);
        assert.ok(bytes.includes(seed), `Missing PLOT 133 at ${x},${y}`);
    }
});
