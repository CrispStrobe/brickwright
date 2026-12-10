// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));

test('sketch cassette keys select seven inks, travel, erase, row fill and line drawing', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey(" ")
PROCsketchKey("8"):PROCsketchKey(CHR$(137))
PRINT sketchTape%;",";sketchX%;",";sketchCount%;",";sketchPen%
FOR i%=1 TO 7
  PROCsketchKey(STR$(i%)):PROCsketchKey(CHR$(139))
  IF sketchLines%(i%-1,4)<>i% ERROR 100,"Wrong ink"
NEXT
PROCsketchKey("f"):PROCsketchKey(CHR$(136))
PROCsketchKey("d")
PRINT sketchX%;",";sketchCount%;",";sketchLines%(7,5);",";sketchSpan%
PROCsketchKey(CHR$(137))
PROCsketchKey("0"):PROCsketchKey(CHR$(136))
PRINT sketchCount%;",";sketchLines%(8,5);",";sketchLines%(9,4)
PROCsketchKey(" "):PROCsketchKey("D")
PRINT sketchTape%;",";sketchX%;",";sketchCount%
`);
    assert.deepEqual(lines(result), ['-1,656,0,0', '640,8,6,0', '10,0,0', '0,656,11']);
});

test('sketch previews are reversible, including tool changes and help while the pen is up', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("D"):PROCsketchKey("U"):PROCsketchKey("P")
PROCsketchKey("B"):PROCsketchKey("J"):PROCsketchKey("J")
PROCsketchKey("O"):PROCsketchKey(" "):PROCsketchKey("6")
PROCsketchKey("h"):PROCsketchKey("d")
PRINT sketchCount%;",";sketchStored%;",";sketchX%;",";sketchY%;",";FNsketchKind
PROCsketchKey("C"):PROCsketchKey("X")
PRINT sketchCount%;",";sketchStored%;",";sketchX%;",";sketchY%;",";sketchShape%
PROCsketchKey("Y")
PRINT sketchCount%;",";sketchX%;",";sketchLines%(0,4);",";sketchPen%
`);
    assert.deepEqual(lines(result), ['0,1,608,512,5', '0,1,640,480,0', '1,656,1,0']);
});

test('sketch rejects flat boxes but accepts horizontal lines and groups every shape for undo', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
PROCsketchKey("B"):PROCsketchKey("A"):PROCsketchKey(CHR$(13))
PRINT sketchCount%;",";sketchShape%;",";FNsketchReady
PROCsketchKey("L"):PROCsketchKey(CHR$(13))
PROCsketchKey("4"):PROCsketchKey("B"):PROCsketchKey("N")
PROCsketchKey(" "):PROCsketchKey(CHR$(13))
PRINT sketchCount%;",";sketchLines%(0,5);",";sketchLines%(1,5);",";sketchLines%(1,4)
PROCsketchKey("U"):PROCsketchKey("0")
PRINT sketchX%;",";sketchY%;",";sketchCount%
PROCsketchKey("Y")
PRINT sketchX%;",";sketchY%;",";sketchCount%;",";sketchLines%(1,4);",";sketchColour%
PROCsketchKey("O"):PROCsketchKey("M"):PROCsketchKey(CHR$(13))
PRINT sketchCount%;",";sketchLines%(2,4);",";sketchLines%(2,5)
`);
    assert.deepEqual(lines(result), ['0,2,0', '2,1,4,4', '624,480,1', '608,464,2,4,0', '3,0,5']);
});

test('sketch recovers a cleared picture until a new mark, with no writes past 512 slots', async t => {
    const result = await runBasic(t, 'sketch', `
PROCsketchInit
FOR i%=1 TO 255
  PROCsketchKey("M"):PROCsketchKey("J")
NEXT
PROCsketchKey("6"):PROCsketchKey("B"):PROCsketchKey("K"):PROCsketchKey(CHR$(13))
PROCsketchKey("O"):PROCsketchKey("N"):PROCsketchKey(CHR$(13))
PROCsketchKey("L")
PRINT sketchCount%;",";sketchShape%;",";INSTR(sketchNotice$,"Picture full")>0
PROCsketchKey("C"):PROCsketchKey("C"):PROCsketchKey("U")
PRINT sketchCount%;",";sketchLines%(511,4);",";sketchLines%(511,5)
PROCsketchKey("C"):PROCsketchKey("3"):PROCsketchKey("W"):PROCsketchKey("U"):PROCsketchKey("U")
PRINT sketchCount%;",";sketchStored%;",";sketchLines%(0,4)
`);
    assert.deepEqual(lines(result), ['512,0,-1', '512,6,3', '0,1,3']);
});

test('patterns accepts all digit pairs, changes colour and retains full view between designs', async t => {
    const result = await runBasic(t, 'patterns', `
PROCpatternInit
PROCpatternControl("V")
FOR i%=0 TO 99
  oldInk%=patternPalette%:patternGroups%=160
  pair$=RIGHT$("0"+STR$(i%),2)
  PROCpatternControl(LEFT$(pair$,1))
  IF patternGroups%<>160 OR patternRefresh% ERROR 100,"First digit destroyed the design"
  PROCpatternControl(RIGHT$(pair$,1))
  IF patternPair$<>pair$ OR patternDigit$<>"" OR patternFamily%<>4 ERROR 100,"Wrong pair"
  IF NOT patternFull% OR patternGroups%<>0 OR patternPalette%=oldInk% ERROR 100,"Wrong transition"
NEXT
PROCpatternControl("0"):PROCpatternControl(CHR$(8))
PRINT patternPair$;",";LEN(patternDigit$)
PROCpatternControl("7"):PROCpatternControl("X")
PRINT patternPair$;",";LEN(patternDigit$)
PROCpatternControl("N")
PRINT patternFamily%<4;",";LEN(patternPair$);",";patternFull%
`);
    assert.deepEqual(lines(result), ['99,0', '99,0', '-1,0,0']);
});

test('patterns tuning changes a paused design in place, replay and stepping preserve its parameters', async t => {
    const result = await runBasic(t, 'patterns', `
PROCpatternInit
PROCpatternControl("1"):PROCpatternControl("2")
patternGroups%=73:oldInk%=patternPalette%:oldPhase=patternPhase
PROCpatternControl("P"):PROCpatternControl("m"):PROCpatternControl("C")
FOR i%=1 TO 40
  PROCpatternControl(CHR$(136)):PROCpatternControl(CHR$(139))
NEXT
PRINT patternGroups%;",";patternPaused%;",";patternMirror%;",";oldInk%<>patternPalette%;",";patternTurn%;",";patternRipple%
FOR i%=1 TO 40
  PROCpatternControl(CHR$(137)):PROCpatternControl(CHR$(138))
NEXT
PROCpatternControl(CHR$(13))
PRINT patternGroups%;",";patternPaused%;",";patternTurn%;",";patternRipple%;",";patternPhase=oldPhase
patternGroups%=160:PROCpatternControl(" ")
PRINT patternGroups%;",";patternStepOnce%;",";patternPaused%;",";patternPair$
`);
    assert.deepEqual(lines(result), ['73,-1,0,-1,1,30', '0,0,30,1,-1', '0,-1,-1,12']);
});

test('patterns radial endpoints stay inside the paper at the tuning extremes', async t => {
    const result = await runBasic(t, 'patterns', `
PROCpatternInit
FOR patternFamily%=1 TO 3
  FOR patternTurn%=1 TO 30 STEP 29
    FOR patternRipple%=1 TO 30 STEP 29
      FOR g%=0 TO 159
        PROCpatternEnds(g%)
        IF patternX1^2+patternY1^2>patternOuter^2+0.001 ERROR 100,"Start outside"
        IF patternX2^2+patternY2^2>patternOuter^2+0.001 ERROR 100,"End outside"
      NEXT
    NEXT
  NEXT
NEXT
PRINT "bounded"
`);
    assert.deepEqual(lines(result), ['bounded']);
});

test('planets: opposite passes reveal the rear moon as the camera tilts', async t => {
    const result = await runBasic(t, 'planets', `
PROCplanetsInit
PROCplanetsControl("1"):PROCplanetsAdvance(200):PROCplanetsUpdate(planetTick%)
PRINT planetTick%;",";moonLabel$;",";moonDepth>0;",";moonHidden%
PROCplanetsControl("2"):PROCplanetsUpdate(planetTick%)
PRINT planetTick%;",";moonLabel$;",";moonDepth<0;",";moonHidden%
FOR i%=1 TO 12:PROCplanetsControl(CHR$(139)):NEXT
PROCplanetsUpdate(planetTick%)
PRINT planetTilt%;",";moonLabel$;",";moonHidden%;",";planetPaused%
PROCplanetsControl("g"):PROCplanetsControl("1"):PROCplanetsControl(CHR$(136))
PRINT planetTick%;",";planetGuide%
PROCplanetsControl(CHR$(137))
FOR i%=1 TO 12:PROCplanetsControl(CHR$(138)):NEXT
PRINT planetTick%;",";planetTilt%;",";planetPaused%
`);
    assert.deepEqual(lines(result), ['0,Infront,-1,0', '600,Hiddenbehind,-1,-1',
        '40,Partlyhidden,0,-1', '4750,0', '0,0,-1']);
});

test('planets: the moon follows a constant-radius orbit and never clips the instrument rows', async t => {
    const result = await runBasic(t, 'planets', `
PROCplanetsInit
FOR planetTilt%=0 TO 40 STEP 5
  FOR tick%=0 TO 1200 STEP 11
    PROCmoonUpdate(tick%)
    IF ABS((moonX-640)^2+(moonY-492)^2+moonDepth^2-344^2)>0.001 ERROR 100,"Radius changed"
    IF moonY-76<172 OR moonY+76>832 ERROR 100,"Instrument row overlap"
    IF moonHidden% AND moonDepth>0 ERROR 100,"Near moon hidden"
  NEXT
NEXT
PRINT "bounded"
`);
    assert.deepEqual(lines(result), ['bounded']);
});

test('island: day, dusk and night follow the clock, with independent time and weather controls', async t => {
    const result = await runBasic(t, 'island', `
PROCislandInit
PROCislandAdvance(1199)
PRINT islandLight%;",";islandRough%;",";islandBoatVisible%
PROCislandAdvance(1)
PRINT islandLight%
PROCislandControl("1"):PROCislandAdvance(1200)
PRINT islandLight%;",";islandRough%
PROCislandControl("A"):PROCislandControl("B"):PROCislandControl("P")
PROCislandAdvance(3500)
PRINT islandLight%;",";islandBoatVisible%;",";islandTick%
PROCislandControl(" "):PROCislandAdvance(1200)
PRINT islandLight%;",";islandRough%
PROCislandControl("t"):PROCislandAdvance(25200)
PRINT islandLight%;",";islandTick%;",";islandRough%
PROCislandControl("t")
PRINT islandRough%
`);
    assert.deepEqual(lines(result), ['1,0,0', '2', '1,-1', '3,-1,2400', '1,0', '1,0,-1', '0']);
});
