// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);

test('boarding, checking and docking are reversible previews with no moves recorded before landing', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset:PROCriverKey("b"):PROCriverKey("c"):PROCriverKey("1")
PRINT STR$(riverStage%);",";STR$(riverAboard%);",";FNriverMessage$
PROCriverKey(CHR$(137)):PROCriverKey("h")
PRINT STR$(riverStage%);",";STR$(riverHintCargo%);",";STR$(riverHintSteps%);",";STR$(riverPreview%);",";STR$(FNriverState)
PROCriverKey(CHR$(13)):PROCriverKey("F")
PRINT STR$(riverStage%);",";STR$(riverAboard%);",";STR$(riverHistoryCount%);",";STR$(riverMoves%);",";STR$(FNriverState)
PROCriverKey("X")
PRINT STR$(riverStage%);",";STR$(riverAboard%);",";STR$(riverPreview%);",";STR$(FNriverState)
PROCriverKey("C"):PROCriverKey("2"):PROCriverKey(" "):PROCriverKey(" ")
PRINT STR$(riverStage%);",";STR$(riverHistoryCount%);",";STR$(riverMoves%);",";STR$(FNriverState)
PROCriverKey("F")
PRINT STR$(riverStage%);",";FNriverMessage$
PROCriverKey("0"):PROCriverKey(CHR$(136)):PROCriverKey("u")
PRINT STR$(riverStage%);",";STR$(riverMoves%);",";STR$(FNriverState)
PROCriverKey("u")
PRINT STR$(riverStage%);",";STR$(riverMoves%);",";STR$(FNriverState)
`);
    assert.deepEqual(lines(result), [
        '1,2,Already here. Pick the opposite bank.', '2,2,7,5,0', '3,2,0,0,0', '0,-1,-1,0',
        '0,1,1,5', '0,That passenger is on the other bank.', '0,1,5', '0,0,0'
    ]);
});

test('each possible boarding from a safe unsolved arrangement predicts the exact committed outcome', async t => {
    const result = await runBasic(t, 'rivergame', `
checked%=0:unsafe%=0:absent%=0
FOR original%=0 TO 14
  FOR passenger%=0 TO 3
    PROCriverReset:PROCriverState(original%)
    IF FNriverSafe THEN
      PROCriverKey("B"):PROCriverKey(MID$("0FCG",passenger%+1,1))
      IF bank%(passenger%)<>bank%(0) THEN
        absent%+=1
        IF riverStage%<>0 OR FNriverState<>original% PRINT "bad boarding"
      ELSE
        checked%+=1
        PROCriverKey(" ")
        prediction%=riverPreview%:notice$=FNriverMessage$
        IF NOT FNriverSafeState(prediction%) unsafe%+=1
        IF riverStage%<>2 OR FNriverState<>original% PRINT "bad preview"
        PROCriverKey(" "):PROCriverKey(" ")
        IF FNriverState<>prediction% OR riverMoves%<>1 PRINT "bad landing"
        IF FNriverSafeState(prediction%)<>(riverStatus%<>2) PRINT "bad safety"
        IF riverStatus%=2 THEN
          IF bank%(1)=bank%(2) AND INSTR(notice$,"fox eats chicken")=0 PRINT "wrong fox warning"
          IF bank%(1)<>bank%(2) AND INSTR(notice$,"chicken eats grain")=0 PRINT "wrong grain warning"
        ENDIF
        PROCriverKey("U")
        IF FNriverState<>original% OR riverMoves%<>0 PRINT "bad undo"
      ENDIF
    ENDIF
  NEXT
NEXT
PRINT STR$(checked%);",";STR$(unsafe%);",";STR$(absent%)
`);
    assert.deepEqual(lines(result), ['26,7,10']);
});

test('the boat trace follows the pending move and switching modes or restarting discards the preview', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset:PROCriverKey("B"):PROCriverKey("t"):PROCriverKey("C")
PRINT FNriverBank$(FNriverState,0);",";FNriverBank$(FNriverState,1);",";FNriverBank$(riverPreview%,0);",";FNriverBank$(riverPreview%,1)
PROCriverKey("R")
PRINT STR$(riverGuided%);",";STR$(riverTrace%);",";STR$(riverStage%);",";STR$(riverAboard%)
PROCriverKey("F"):PROCriverKey(" "):PROCriverKey("B")
PRINT STR$(riverStage%);",";STR$(riverGuided%);",";STR$(riverMoves%)
PROCriverKey("C")
PRINT STR$(FNriverState);",";STR$(riverMoves%)
`);
    assert.deepEqual(lines(result), ['MFCG,-,FG,MC', '-1,-1,0,-1', '0,0,0', '5,1']);
});
