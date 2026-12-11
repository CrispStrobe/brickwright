// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const words = result => result.text.trim().split(/\s+/);

test('starter clock validates fields and rejects malformed numeric entry', async t => {
    const result = await runBasic(t, 'clock', `
PRINT FNclockValid(0,0,0);" ";FNclockValid(23,59,59)
PRINT FNclockValid(24,0,0);" ";FNclockValid(0,60,0);" ";FNclockValid(0,0,60);" ";FNclockValid(-1,0,0)
PRINT FNclockDigits("23",23);" ";FNclockDigits("00",59);" ";FNclockDigits("9",23)
PRINT FNclockDigits("",59);" ";FNclockDigits("24",23);" ";FNclockDigits("-1",59);" ";FNclockDigits("1.5",59)
PRINT FNclockDigits("x",59);" ";FNclockDigits("2x",59);" ";FNclockDigits(" 3",59);" ";FNclockDigits("100",59)
`);
    assert.deepEqual(words(result).map(Number), [
        -1, -1, 0, 0, 0, 0, -1, -1, -1, 0, 0, 0, 0, 0, 0, 0, 0
    ]);
});

test('starter clock follows elapsed ticks, retaining fractions through midnight', async t => {
    const result = await runBasic(t, 'clock', `
PROCclockSet(23,59,59,1000)
PROCclockAdvance(1099)
PRINT FNclockText$;" ";clockRemainder%
PROCclockAdvance(1101)
PRINT FNclockText$;" ";clockRemainder%
PROCclockAdvance(1101)
PRINT FNclockText$;" ";clockRemainder%
PROCclockSet(0,0,0,0)
PROCclockAdvance(18018400)
PRINT FNclockText$;" ";clockRemainder%
PROCclockSet(23,59,59,2147483600)
PROCclockAdvance(-2147483596)
PRINT FNclockText$;" ";clockRemainder%
`);
    assert.deepEqual(words(result), [
        '23:59:59', '99', '00:00:00', '1', '00:00:00', '1',
        '02:03:04', '0', '00:00:00', '0'
    ]);
});

test('starter sketch clamps edges and only marks pen-down movement', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PRINT sketchX%;" ";sketchY%;" ";sketchPen%;" ";sketchColour%
PROCsketchKey("")
PRINT sketchX%;" ";sketchY%;" ";sketchMark%
PROCsketchKey("p")
PROCsketchMove(5000,-5000)
PRINT sketchX%;" ";sketchY%;" ";sketchPen%;" ";sketchMark%
PROCsketchKey("P")
PROCsketchMove(1,-1)
PRINT sketchX%;" ";sketchY%;" ";sketchMark%
PROCsketchKey("w")
PRINT sketchOldX%;" ";sketchOldY%;" ";sketchX%;" ";sketchY%;" ";sketchMark%
PROCsketchMove(-5000,5000)
PRINT sketchX%;" ";sketchY%;" ";sketchMark%
PROCsketchKey("2")
PROCsketchKey("9")
PRINT sketchColour%;" ";sketchMark%
PROCsketchKey("3")
PRINT sketchColour%
`);
    assert.deepEqual(words(result).map(Number), [
        640, 480, -1, 1, 640, 480, 0,
        1216, 160, 0, 0, 1216, 160, 0,
        1216, 160, 1216, 176, -1, 64, 800, -1,
        2, 0, 3
    ]);
});

test('starter clock carries fractional elapsed time across launcher visits and ignores unrelated state', async t => {
    const result = await runBasic(t, 'clock', `
Z%=&454C53:V%=&434C4B:X%=86399:W%=1000
PROCclockRestore(1125)
PRINT FNclockText$;" ";clockRemainder%;" ";clockShared%
PROCclockStore(1155)
PRINT X%;" ";W%;" ";V%=&434C4B
PROCclockRestore(1220)
PRINT FNclockText$;" ";clockRemainder%
Z%=0:PROCclockRestore(1300):PRINT clockShared%
Z%=&454C53:V%=0:PROCclockRestore(1300):PRINT clockShared%
V%=&434C4B:X%=86400:PROCclockRestore(1300):PRINT clockShared%
`);
    assert.deepEqual(words(result), ['00:00:00', '25', '-1', '0', '1100', '-1', '00:00:01', '20', '0', '0', '0']);
});

test('starter planets pauses without time jumps and bounds its selectable speed', async t => {
    const result = await runBasic(t, 'planets', `
PROCplanetsInit
PROCplanetsAdvance(50)
PRINT planetTick%;" ";planetView%;" ";planetSpeedScale%
PROCplanetsControl("P"):PROCplanetsAdvance(1000)
PRINT planetTick%
PROCplanetsControl("P")
FOR i%=1 TO 10:PROCplanetsControl("+"):NEXT
PROCplanetsAdvance(25):PRINT planetTick%;" ";planetSpeedScale%
FOR i%=1 TO 10:PROCplanetsControl("-"):NEXT
PROCplanetsControl("v"):PROCplanetsControl("r")
PROCplanetsAdvance(4801):PRINT planetTick%;" ";planetView%;" ";planetSpeedScale%
PROCplanetsAdvance(-1):PRINT planetTick%
`);
    assert.deepEqual(words(result).map(Number), [50, 1, 1, 50, 150, 4, 1, 0, 1, 1]);
});

test('starter sphere projection preserves radius and never leaves its disc', async t => {
    const result = await runBasic(t, 'planets', `
FOR lat%=-12 TO 12
FOR lon%=0 TO 48
PROCwirePoint(216,lat%*PI/24,lon%*PI/24)
IF wireX*wireX+wireY*wireY>216*216+0.001 ERROR 100,"Projection outside disc"
IF ABS(wireX*wireX+wireY*wireY+wireDepth*wireDepth-216*216)>0.001 ERROR 100,"Rotation changed radius"
NEXT
NEXT
PRINT "projected"
`);
    assert.equal(result.text.trim(), 'projected');
});

test('starter piano maps all octave keys and ignores empty or unknown input', async t => {
    const result = await runBasic(t, 'piano', `
keys$="awsedftgyhujk"
FOR i%=1 TO LEN(keys$)
note%=FNpianoIndex(MID$(keys$,i%,1))
PRINT note%;" ";FNpianoPitch(note%);" ";FNpianoStep(note%);" ";FNpianoBlack(note%)
NEXT
PRINT FNpianoIndex("");" ";FNpianoIndex("Q");" ";FNpianoIndex("AW");" ";FNpianoIndex(" ")
PRINT FNpianoPitch(-1);" ";FNpianoPitch(13)
PRINT FNpianoName$(0);"/";FNpianoName$(1);"/";FNpianoName$(12)
`);
    const rows = result.text.trim().split(/\r?\n/);
    const steps = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6, 7];
    for (let note = 0; note < 13; note++) {
        assert.deepEqual(rows[note].trim().split(/\s+/).map(Number), [
            note, 53 + 4 * note, steps[note], [1, 3, 6, 8, 10].includes(note) ? -1 : 0
        ]);
    }
    assert.deepEqual(rows[13].trim().split(/\s+/).map(Number), [-1, -1, -1, -1]);
    assert.deepEqual(rows[14].trim().split(/\s+/).map(Number), [-1, -1]);
    assert.equal(rows[15].trim(), 'C /C#/C');
});

test('starter patterns applies all eight independent symmetry transforms', async t => {
    const result = await runBasic(t, 'patterns', `
FOR reflection%=0 TO 1
FOR turn%=0 TO 3
PROCpatternMirror(3,4,turn%,reflection%)
PRINT mirrorX;" ";mirrorY
NEXT
NEXT
PROCpatternPoint(100,PI/2)
PRINT ABS(patternX)<0.00001;" ";ABS(patternY-100)<0.00001
FOR i%=1 TO 32
PROCpatternInit
IF patternOuter<208 OR patternOuter>336 ERROR 100,"Pattern radius outside canvas"
IF patternGroups%<>0 OR patternBatches%<>0 ERROR 100,"Pattern reset failed"
NEXT
PRINT "bounded"
`);
    assert.deepEqual(words(result), [
        '3', '4', '-4', '3', '-3', '-4', '4', '-3',
        '-3', '4', '-4', '-3', '3', '-4', '4', '3', '-1', '-1', 'bounded'
    ]);
});

test('starter island formulas keep coast, waves and optional boat inside their regions', async t => {
    const result = await runBasic(t, 'island', `
FOR x%=0 TO 1280 STEP 8
y=FNcoastY(x%)
IF y<440 OR y>504 ERROR 100,"Coast out of bounds"
NEXT
FOR tick%=0 TO 2400 STEP 10
PROCislandBoat(tick%)
IF boatX<256 OR boatX>1024 OR boatY<248 OR boatY>272 ERROR 100,"Boat out of bounds"
FOR row%=0 TO 5
y=FNwaveY(tick% MOD 1280,row%,tick%)
IF y<135+row%*48 OR y>153+row%*48 ERROR 100,"Wave out of bounds"
NEXT
NEXT
PROCislandBoat(0)
PRINT boatX;" ";boatY
PROCislandBoat(600)
PRINT boatX;" ";boatY
PROCislandBoat(2400)
PRINT ABS(boatX-640)<0.00001;" ";ABS(boatY-260)<0.00001
`);
    assert.deepEqual(words(result).map(Number), [640, 260, 1024, 248, -1, -1]);
});

test('starter planets projects a flattened orbit with matching near/far depth', async t => {
    const result = await runBasic(t, 'planets', `
PROCorbitPoint(200,0)
PRINT orbitX;" ";orbitY;" ";orbitDepth
PROCorbitPoint(200,PI/2)
PRINT ABS(orbitX-640)<0.00001;" ";ABS(orbitY-552)<0.00001;" ";ABS(orbitDepth+200)<0.00001
PROCorbitPoint(200,3*PI/2)
PRINT ABS(orbitX-640)<0.00001;" ";ABS(orbitY-432)<0.00001;" ";ABS(orbitDepth-200)<0.00001
PROCplanetsInit
FOR tick%=0 TO 10000 STEP 53
PROCplanetsUpdate(tick%)
FOR i%=1 TO 4
IF planetX(i%)<160 OR planetX(i%)>1120 ERROR 100,"Orbit x out of bounds"
IF planetY(i%)<320 OR planetY(i%)>664 ERROR 100,"Orbit y out of bounds"
NEXT
FOR i%=0 TO 3
IF planetDepth(planetOrder%(i%))>planetDepth(planetOrder%(i%+1)) ERROR 100,"Depth order incorrect"
NEXT
NEXT
PRINT "ordered"
`);
    assert.deepEqual(words(result), ['840', '492', '0', '-1', '-1', '-1', '-1', '-1', '-1', 'ordered']);
});

test('starter planets includes the star and preserves index order for depth ties', async t => {
    const result = await runBasic(t, 'planets', `
PROCplanetsInit
planetDepth(0)=0
planetDepth(1)=20
planetDepth(2)=-20
planetDepth(3)=0
planetDepth(4)=-20
PROCplanetOrder
FOR i%=0 TO 4
PRINT planetOrder%(i%)
NEXT
`);
    assert.deepEqual(words(result).map(Number), [2, 4, 0, 3, 1]);
});
