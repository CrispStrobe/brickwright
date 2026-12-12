// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);
const pose = `PRINT STR$(turtleX);",";STR$(turtleY);",";STR$(turtleAngle);",";STR$(turtleLines%);",";STR$(turtleHistoryCount%);",";STR$(turtlePen%);",";STR$(turtleColour%)`;

test('GRID and FREE retain independent strokes, colours, pen settings and command histories', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleCommand("INK 3; F 150; U")
PROCturtleCommand(" grid ")
${pose}
PROCturtleCommand("F 3; R 90; F 5")
${pose}
PRINT FNturtleHeading$;",";STR$(FNturtleAtGoal)
PROCturtleCommand("FREE")
${pose}
PRINT STR$(turtleFromX(0));",";STR$(turtleToX(0));",";STR$(turtleInk%(0))
PROCturtleCommand("GRID")
PRINT STR$(turtleFromX(1));",";STR$(turtleToX(1));",";STR$(turtleInk%(1))
PROCturtleCommand("Z")
${pose}
PROCturtleCommand("SQUARE")
${pose}
PROCturtleCommand("C")
${pose}
PROCturtleCommand("FREE")
${pose}
PROCturtleCommand("UNDO")
${pose}
`);
    assert.deepEqual(lines(result), [
        '1,1,90,0,0,-1,2', '6,4,0,2,1,-1,2', 'East,-1', '790,576,0,1,1,0,3', '640,790,3',
        '1,6,2', '1,1,90,0,0,-1,2', '1,1,90,4,1,-1,2', '1,1,90,0,0,-1,2', '790,576,0,1,1,0,3',
        '640,576,0,0,0,-1,2'
    ]);
});

test('GRID refuses malformed sequences atomically and stops a valid route at the first edge', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleCommand("GRID")
PROCturtleCommand("F 4; L 12")
PRINT STR$(turtleValid%)
PROCturtleCommand("F 5; B .25")
PRINT STR$(turtleValid%)
PROCturtleCommand("F 1; SPIRAL")
PRINT STR$(turtleValid%)
PROCturtleCommand("F 2; FREE")
PRINT STR$(turtleValid%)
${pose}
PROCturtleCommand("F 19; R 90; F 30; L 90")
${pose}
PRINT STR$(turtleClipped%)
PROCturtleCommand("U; HOME; R 180; B 3; D")
${pose}
PROCturtleCommand("B 50")
${pose}
PROCturtleCommand("Z")
${pose}
`);
    assert.deepEqual(lines(result), [
        '0', '0', '0', '0', '1,1,90,0,0,-1,2', '30,20,0,2,1,-1,2', '-1',
        '1,4,270,2,2,-1,2', '1,20,270,3,3,-1,2', '1,4,270,2,2,-1,2'
    ]);
});

test('GRID offers executable route hints for all headings and five goals without moving automatically', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleCommand("GRID"):PROCturtleCommand("?")
PRINT turtleNotice$
FOR goal%=0 TO 4
  FOR face%=0 TO 7
    FOR place%=0 TO 3
      PROCturtleCommand("C")
      IF place%=1 turtleX=turtleGoalX%
      IF place%=2 turtleY=turtleGoalY%
      IF place%=3 turtleX=30:turtleY=20
      turtleAngle=45*face%
      oldX=turtleX:oldY=turtleY
      PROCturtleCommand("?")
      IF turtleX<>oldX OR turtleY<>oldY OR turtleHistoryCount%<>0 PRINT "mutated"
      IF NOT FNturtleAtGoal PROCturtleCommand(turtleNotice$)
      IF NOT FNturtleAtGoal OR NOT turtleValid% OR turtleClipped% PRINT "bad route"
    NEXT
  NEXT
  PROCturtleCommand("NEXT")
NEXT
PRINT STR$(turtleGoalX%);",";STR$(turtleGoalY%)
`);
    assert.deepEqual(lines(result), ['F 3; R 90; F 5', '6,4']);
});

test('GRID accepts the five observed Turtle spellings and validates the whole line before moving', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleCommand("GRID")
PROCturtleCommand("procforward(3); procright(90); PROCFORWARD(5)")
${pose}
PROCturtleCommand("PROCPENUP; PROCLEFT(90); PROCFORWARD(3)")
${pose}
PROCturtleCommand("PROCPENDOWN; PROCFORWARD(2)")
${pose}
FOR i%=1 TO 6
  READ bad$
  PROCturtleCommand("F 1; "+bad$)
  IF turtleValid% PRINT "accepted "+bad$
NEXT
${pose}
PROCturtleCommand("Z")
${pose}
DATA "PROCLEFT(23)","PROCFORWARD(2+*3)","PROCBACK(1)","PROCLEFT()","PROCLEFT(90","PROCPENUP(1)"
`);
    assert.deepEqual(lines(result), ['6,4,0,2,1,-1,2', '6,7,90,2,2,0,2', '6,9,90,3,3,-1,2',
        '6,9,90,3,3,-1,2', '6,7,90,2,2,0,2']);
});

test('GRID follows the eight-direction paint replay, clips at the first edge and undoes a compound line', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleCommand("GRID")
PROCturtleCommand("PROCCHANGEPAINT("+CHR$(34)+"O"+CHR$(34)+")")
PROCturtleCommand("PROCRIGHT(45):PROCFORWARD(5)")
${pose}
PRINT FNturtleHeading$
PROCturtleCommand("PAINT R")
PROCturtleCommand("PROCLEFT(45):PROCFORWARD(2)")
PROCturtleCommand("PROCRIGHT(135):PROCFORWARD(3)")
PROCturtleCommand("PROCLEFT(225):PROCFORWARD(2)")
${pose}
PROCturtleCommand("F 1:PROCRIGHT(12)")
PRINT STR$(turtleValid%)
PROCturtleCommand("PROCRIGHT(315)")
PROCturtleCommand("PROCFORWARD(30)")
${pose}
PRINT STR$(turtleClipped%);",";FNturtleHeading$
PROCturtleCommand("LINE:PROCCHANGEPAINT("+CHR$(34)+"AB"+CHR$(34)+")")
PRINT STR$(turtleValid%);",";CHR$(turtleMark%)
FOR i%=0 TO turtleLines%-1:PROCturtleStamp(i%):NEXT
PRINT CHR$(turtleCells%(1,1));CHR$(turtleCells%(5,5));CHR$(turtleCells%(6,6));CHR$(turtleCells%(4,2));STR$(turtleCells%(3,1))
PROCturtleCommand("UNDO")
PROCturtleCommand("B 2:LINE:F 1")
PRINT STR$(turtleMark%);",";CHR$(turtleMarks%(4));",";STR$(turtleMarks%(5))
PROCturtleCommand("FREE"):PROCturtleCommand("F 3")
PROCturtleCommand("GRID"):PROCturtleCommand("Z")
${pose}
PRINT CHR$(turtleMark%);",";CHR$(turtleMarks%(0))
`);
    assert.deepEqual(lines(result), [
        '6,6,45,1,2,-1,2', 'NE', '7,5,180,4,6,-1,2', '0', '3,1,225,5,8,-1,2', '-1,SW', '0,R',
        'OORR0', '0,R,0', '7,5,225,4,7,-1,2', 'R,O'
    ]);
});

test('SOLVER validates before walking, stops a route at a wall, and can follow a typed shortest path', async t => {
    const result = await runBasic(t, 'solver', `
PROCmazeInit:PROCmazeKey(CHR$(13))
FOR i%=1 TO 7
  PROCwalkCommand("PROCGETMAZE("+STR$(i%)+")")
  PRINT STR$(mazePreset%);",";STR$(walkBest%)
NEXT
PROCwalkCommand("MAZE 4")
FOR i%=1 TO 10
  READ bad$
  PROCwalkCommand(bad$)
  IF walkValid% PRINT "accepted "+bad$
NEXT
PROCwalkCommand(STRING$(17,"F 1:")+"F 2")
IF walkValid% PRINT "oversize"
PROCwalkCommand(STRING$(121," "))
PRINT STR$(walkValid%);",";STR$(walkCount%);",";STR$(walkY%)
PROCwalkCommand("F 8:R 90:F 4")
PRINT STR$(walkX%);",";STR$(walkY%);",";STR$(walkHeading%);",";walkNotice$
PROCwalkCommand("R 90:F 9:L 90:F 4:L 90:F 7")
PRINT STR$(walkSteps%);",";STR$(FNwalkWon);",";walkNotice$
PROCwalkCommand("Z"):PROCwalkCommand("F 10:R 90")
PRINT STR$(walkSteps%);",";walkNotice$
DATA "F 2:PROCRIGHT(45)","L 90;F 2+*3","R 1","MAZE 2:F 1","F 1:MAZE 2","MAZE 8","F 3:","PU 1","PROCFORWARD()","PAINT XX"
`);
    assert.deepEqual(lines(result), [
        '1,78', '2,22', '3,22', '4,22', '5,30', '6,14', '7,22', '0,0,2',
        '4,4,0,Wall ahead. Turn or ask for a hint.',
        '22,-1,Finished! A shortest route.', '22,Finished! A shortest route.'
    ]);
});

test('SOLVER free walk paints over walls, preserves the map and restores pen, glyphs and heading on undo', async t => {
    const result = await runBasic(t, 'solver', `
PROCmazeInit:PROCmazeKey(CHR$(13)):PROCwalkCommand("MAZE 4")
PROCwalkCommand("FREE"):PROCwalkCommand("PROCCHANGEPAINT("+CHR$(34)+"X"+CHR$(34)+")")
PROCwalkCommand("PROCRIGHT(45):PROCFORWARD(3)")
PRINT STR$(walkX%);",";STR$(walkY%);",";FNwalkFace$(walkHeading%);",";STR$(maze%(7,5))
PROCwalkCommand("PROCPENUP:PROCFORWARD(3)")
PRINT STR$(walkX%);",";STR$(walkY%);",";STR$(walkGlyph%(7,5));",";STR$(walkPaint%(8,6))
PROCwalkCommand("PROCPENDOWN:PROCLEFT(45):PROCFORWARD(1)")
PRINT STR$(walkX%);",";STR$(walkY%);",";CHR$(walkGlyph%(10,8))
PROCwalkCommand("F 9:L 90")
PRINT STR$(walkSteps%);",";STR$(walkHeading%);",";walkNotice$
FOR i%=1 TO 7:PROCwalkCommand("Z"):NEXT
PRINT STR$(walkX%);",";STR$(walkY%);",";STR$(walkPen%);",";STR$(walkGlyph%(10,8))
PROCwalkCommand("F 1")
PRINT CHR$(walkGlyph%(7,5));",";STR$(maze%(7,5))
PROCwalkCommand("Z"):PRINT STR$(walkGlyph%(7,5))
PROCwalkCommand("SAFE")
PRINT STR$(walkFree%);",";STR$(walkSteps%);",";STR$(walkCount%);",";STR$(walkBest%);",";STR$(walkMark%)
PROCwalkCommand("FREE"):PROCwalkCommand("F 6:R 90:F 2")
PRINT walkNotice$
`);
    assert.deepEqual(lines(result), [
        '7,5,NE,1', '10,8,0,0', '10,9,X', '7,0,Edge of the map. Turn or undo.',
        '7,5,-1,0', 'X,1', '0', '0,0,0,22,0', 'Exit reached in free walk. No score.'
    ]);
});
