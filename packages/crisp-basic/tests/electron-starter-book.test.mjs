// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.trim());
const grid = 'PROCturtleReset:PROCturtleCommand("GRID")';
const maze = 'PROCmazeInit:PROCmazeKey(CHR$(13))';
const pose = 'PRINT STR$(turtleX);",";STR$(turtleY);",";STR$(turtleAngle);",";STR$(turtleLines%);",";STR$(turtleHistoryCount%)';

test('TURTLE runs the observed arithmetic, square, increasing legs and conditional movement', async t => {
    const result = await runBasic(t, 'turtle', `
${grid}
PROCturtleCommand("PROCFORWARD(2+3)")
PROCturtleCommand("PROCRIGHT(45*2)")
PROCturtleCommand("FOR I=1 TO 4:PROCFORWARD(3):PROCLEFT(90):NEXT")
${pose}
PROCturtleCommand("PROCFORWARD(3*2)")
PROCturtleCommand("PROCFORWARD(2.5)")
PROCturtleCommand("PROCRIGHT(450)")
PROCturtleCommand("FOR I=1 TO 5:PROCFORWARD(I):PROCLEFT(90):NEXT")
${pose}
PROCturtleCommand("IF 2+2=4 THEN PROCFORWARD(1)")
${pose}
PROCturtleCommand("CLEAR")
PROCturtleCommand("PROCFORWARD(3.9)"):PROCturtleCommand("PROCRIGHT(45.5)")
PROCturtleCommand("PROCFORWARD(2+3*2)")
PROCturtleCommand("IF 2+2=3 THEN PROCFORWARD(1)")
${pose}
PROCturtleCommand("IF 2+2=4 THEN PROCFORWARD(1)")
${pose}
PROCturtleCommand("FOR I=1 TO 5:IF I=3 THEN F I:NEXT")
${pose}
`);
    assert.deepEqual(lines(result), ['1,6,0,5,3', '7,3,0,12,7', '8,3,0,13,8',
        '9,12,45,2,3', '10,13,45,3,4', '13,16,45,4,5']);
});

test('TURTLE saves parameterized shapes across pages, composes them and undoes the whole call', async t => {
    const result = await runBasic(t, 'turtle', `
${grid}
PROCturtleCommand("to box repeat 4 [f n; r 90]")
PROCturtleCommand("TO PAIR DO BOX N; F N; DO BOX N*2")
PROCturtleCommand("DO PAIR 3")
${pose}
PRINT turtleToY(0);",";turtleToY(5)
PROCturtleCommand("Z")
${pose}
PROCturtleCommand("TO BOX F 3; BAD")
PRINT STR$(turtleValid%)
PROCturtleCommand("TO BOX DO PAIR 3")
PRINT STR$(turtleValid%)
PROCturtleCommand("EDIT BOX"):PRINT turtleEdit$
PROCturtleCommand("CLEAR"):PROCturtleCommand("FREE")
PROCturtleCommand("REPEAT 3 [DO BOX 10; F 20]")
${pose}
PROCturtleCommand("TO BOX F N")
PROCturtleCommand("DO PAIR 20")
${pose}
PROCturtleCommand("DROP BOX"):PROCturtleCommand("F 1; DO PAIR 3")
PRINT STR$(turtleValid%)
${pose}
`);
    assert.deepEqual(lines(result), ['1,4,90,9,1', '4,10', '1,1,90,0,0', '0', '0',
        'TO BOX REPEAT 4 [F N; R 90]', '700,576,0,15,1', '780,576,0,18,2', '0', '780,576,0,18,2']);
});

test('TURTLE rejects invalid calls, over-expansion, full storage and late loop errors without drawing', async t => {
    const invalid = [
        'TO A DO A', 'TO A1 F N', 'TO BAD F X', 'DO UNKNOWN', 'F 1; DO A I', 'DO A 2+*3',
        'PROCFORWARD(-3)', 'PROCFORWARD(0)', 'PROCRIGHT(-90)', 'PROCFORWARD(0.5)',
        'FOR I=1 TO 37:F 1:NEXT', 'FOR I=1 TO 4:F 1;INK I:NEXT', 'FOR I=1 TO 4:NEXT',
        'IF 1=2 THEN BAD', 'IF 2= THEN F 3', 'IF ABC THEN F 3', 'F 2+*3',
        'REPEAT 36 [DO A; DO A]', 'REPEAT 36 [DO B; DO B]', 'TO NINTH F N'
    ];
    const result = await runBasic(t, 'turtle', `
${grid}
PROCturtleCommand("TO A REPEAT 36 [F N]")
PROCturtleCommand("TO B IF N=2 THEN DO A")
FOR letter%=67 TO 72:PROCturtleCommand("TO "+CHR$(letter%)+" F 1"):NEXT
${invalid.map(line => `PROCturtleCommand("${line}")\nIF turtleValid% PRINT turtleLast$`).join('\n')}
${pose}
PROCturtleCommand("DROP H"):PROCturtleCommand("TO NINTH F N")
PROCturtleCommand("DO NINTH 3")
${pose}
`);
    assert.deepEqual(lines(result), ['1,1,90,0,0', '1,4,90,1,1']);
});

test('SOLVER evaluates number arguments and validates every iteration before the first step', async t => {
    const result = await runBasic(t, 'solver', `
${maze}
PROCwalkCommand("PROCGETMAZE(1+3)"):PROCwalkCommand("FREE")
PROCwalkCommand("PROCFORWARD(2+3)")
PROCwalkCommand("FOR I=1 TO 2:PROCRIGHT(45):NEXT")
PROCwalkCommand("PROCFORWARD(5)")
PRINT STR$(walkX%);",";STR$(walkY%);",";STR$(walkHeading%);",";STR$(walkSteps%)
PROCwalkCommand("PROCFORWARD(2.5)")
PROCwalkCommand("FOR I=1 TO 4:PROCFORWARD(I):PROCRIGHT(90):NEXT")
PRINT STR$(walkX%);",";STR$(walkY%);",";STR$(walkHeading%);",";STR$(walkSteps%)
PROCwalkCommand("SAFE")
FOR i%=1 TO 8
  READ bad$:PROCwalkCommand(bad$)
  IF walkValid% PRINT bad$
NEXT
PRINT STR$(walkCount%)
PROCwalkCommand("R 45*2:F 1+2*3")
PRINT STR$(walkX%);",";STR$(walkY%)
DATA "FOR I=1 TO 37:F 1:NEXT","FOR I=1 TO 4:F 3-I:NEXT","FOR I=1 TO 1:MAZE 1:NEXT","FOR I=1 TO 4:NEXT","F I","F 2+*3","F 999+1","F 20*100"
`);
    assert.deepEqual(lines(result), ['9,7,1,10', '9,9,1,22', '0', '11,2']);
});

test('SOLVER lab predicts every live priority run on all seven maps, including loops and shortest paths', async t => {
    const result = await runBasic(t, 'solver', `
${maze}
FOR layout%=1 TO 7
  PROCwalkCommand("MAZE "+STR$(layout%))
  PROCrobotCompare
  PRINT STR$(layout%);",";STR$(robotSolved%);",";STR$(robotOptimal%)
  FOR bot%=0 TO 23
    PROCwalkCommand("RESET"):PROCwalkCommand("RULE "+robotOrders$(bot%))
    IF NOT walkValid% PRINT "bad rule"
    PROCwalkCommand("GO")
    WHILE robotRunning% AND walkSteps%<=540:PROCrobotStep:ENDWHILE
    IF robotRunning% PRINT "unbounded"
    IF FNwalkWon THEN
      IF walkSteps%<>robotScores%(bot%) OR walkSteps%<walkBest% PRINT "bad distance"
    ELSE
      IF robotScores%(bot%)<>-1 OR LEFT$(walkNotice$,4)<>"Loop" PRINT "bad loop"
    ENDIF
  NEXT
  PROCwalkCommand("RESET"):PROCwalkCommand("RULE BEST"):PROCwalkCommand("GO")
  WHILE robotRunning% AND walkSteps%<=540:PROCrobotStep:ENDWHILE
  IF NOT FNwalkWon OR walkSteps%<>walkBest% PRINT "bad search"
NEXT
`, {emulatedTimeoutMs: 90000});
    assert.deepEqual(lines(result), ['1,6,6', '2,6,5', '3,2,0', '4,0,0', '5,2,0', '6,5,0', '7,5,4']);
});

test('SOLVER lab leaves live history alone and distinguishes a trapped start from a cycle', async t => {
    const result = await runBasic(t, 'solver', `
${maze}
PROCwalkCommand("MAZE 7"):PROCwalkCommand("RULE RFLB")
PROCwalkCommand("RULE RFRB"):PRINT STR$(walkValid%);",";robotRule$
PROCwalkCommand("STEP"):PROCwalkCommand("LAB")
PRINT STR$(walkX%);",";STR$(walkY%);",";STR$(walkCount%);",";STR$(robotRunning%)
PROCwalkCommand("GO")
WHILE robotRunning%:PROCrobotStep:ENDWHILE
PRINT STR$(walkSteps%);",";walkNotice$
PROCwalkCommand("Z"):PRINT STR$(walkSteps%)
PROCwalkCommand("FREE"):PROCwalkCommand("GO"):PRINT STR$(walkSteps%);",";STR$(robotRunning%)
PROCmazeClear:maze%(1,2)=1:maze%(2,1)=1
PROCmazeKey(CHR$(13)):PROCrobotCompare:PROCwalkCommand("GO")
PRINT STR$(robotSolved%);",";STR$(robotOptimal%);",";STR$(robotScores%(0));",";STR$(robotRunning%);",";STR$(walkSteps%)
`);
    assert.deepEqual(lines(result), ['0,RFLB', '2,5,2,0', '4,Loop! RESET and try a new RULE.', '3', '3,0', '0,0,-2,0,0']);
});

test('SOLVER large boards compare every live strategy with the lab and keep BEST inside the walls', async t => {
    const result = await runBasic(t, 'solver', `
${maze}
FOR layout%=0 TO 3
  PROCwalkCommand("BIG "+STR$(layout%))
  PROCrobotCompare
  PRINT STR$(layout%);",";STR$(walkBest%);",";STR$(robotSolved%);",";STR$(robotOptimal%)
  FOR bot%=0 TO 23
    PROCwalkCommand("RESET"):PROCwalkCommand("RULE "+robotOrders$(bot%))
    PROCwalkCommand("GO")
    WHILE robotRunning% AND walkSteps%<=2400:PROCrobotStep:ENDWHILE
    IF robotRunning% PRINT "unbounded"
    IF FNwalkWon THEN
      IF walkSteps%<>robotScores%(bot%) OR walkSteps%<walkBest% PRINT "bad score"
    ELSE
      IF robotScores%(bot%)<>-1 PRINT "bad cycle"
    ENDIF
  NEXT
  PROCwalkCommand("RESET"):PROCwalkCommand("RULE BEST"):PROCwalkCommand("GO")
  WHILE robotRunning% AND walkSteps%<=600
    IF maze%(walkX%,walkY%) PRINT "wall"
    PROCrobotStep
  ENDWHILE
  IF NOT FNwalkWon OR walkSteps%<>walkBest% PRINT "bad search"
NEXT
PROCwalkCommand("MAZE 1")
PRINT STR$(mazeWidth%);",";STR$(mazeHeight%);",";STR$(walkBest%)
`, {emulatedTimeoutMs: 90000});
    assert.deepEqual(lines(result), ['0,48,6,5', '1,68,0,0', '2,112,2,0', '3,68,0,0', '15,9,78']);
});

test('SOLVER edits all 600 cells, preserves the border, reopens a shortcut and restores high coordinates', async t => {
    const result = await runBasic(t, 'solver', `
PROCmazeInit:PROCmazeKey("8"):PROCmazeKey("C")
PROCmazeSearchStart
WHILE mazeSearch%=0:PROCmazeSearchStep:ENDWHILE
PRINT STR$(mazeVisited%);",";STR$(mazeTail%);",";STR$(mazeLength%)
FOR i%=1 TO 32:PROCmazeKey("W"):PROCmazeKey("D"):NEXT
PROCmazeKey(" "):PROCmazeKey("B")
PRINT STR$(mazeCursorX%);",";STR$(mazeCursorY%);",";STR$(maze%(30,20));",";STR$(maze%(31,20));",";STR$(maze%(30,21))
PROCmazeKey("A"):PROCmazeKey(" "):PROCmazeKey("B")
PROCmazeKey(CHR$(13)):PROCwalkCommand("FREE"):PROCwalkCommand("PAINT X")
PROCwalkCommand("R 90:F 1"):PROCwalkCommand("Z")
PRINT STR$(walkX%);",";STR$(walkY%);",";STR$(walkHeading%);",";STR$(walkSteps%);",";STR$(walkGlyph%(29,20))
PROCwalkCommand("BIG 1")
PROCwalkCommand("BIG 4")
PRINT STR$(walkValid%);",";STR$(mazePreset%);",";STR$(walkBest%)
PROCwalkCommand(""):PROCmazeKey("T")
mazeCursorX%=29:mazeCursorY%=7
PROCmazeKey(" "):PROCmazeKey("T")
PRINT STR$(walkBest%)
PROCmazeKey("T"):PROCmazeKey(" "):PROCmazeKey("T")
PRINT STR$(walkBest%)
`);
    assert.deepEqual(lines(result), ['600,600,49', '30,20,0,1,1', '29,20,1,0,0', '0,11,68', '104', '68']);
});
