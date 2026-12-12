// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);

test('ISLAND wave tank advances by quarters and separates propagation from float motion', async t => {
    const result = await runBasic(t, 'island', `
PROCislandInit:PROCislandControl("W"):PROCislandControl("C")
FOR i%=1 TO 4
  PROCislandControl("N"):PROCislandAdvance(333)
  PRINT STR$(islandTick%);",";STR$(INT(FNwaveOffset(160)+0.5));",";STR$(INT(FNwaveOffset(160+120*i%)+0.5))
NEXT
PROCislandControl(CHR$(137))
PRINT STR$(wavePeriod%);",";STR$(INT(FNwaveSpeed+0.5));",";STR$(waveCompare%)
PROCislandControl("N")
PRINT STR$(islandTick%);",";STR$(INT(wavePhase*100));",";STR$(INT(goldPhase*100))
PROCislandControl("H"):PROCislandAdvance(500):PROCislandControl("N")
PRINT STR$(islandHelp%);",";STR$(islandTick%);",";STR$(islandPaused%)
`);
    assert.deepEqual(lines(result), ['80,-48,0', '160,0,0', '240,48,0', '320,0,0',
        '360,133,-1', '410,25,28', '0,410,-1']);
});

test('ISLAND wave controls clamp safely and the lab accepts distinct exact solutions', async t => {
    const result = await runBasic(t, 'island', `
PROCislandInit:PROCislandControl("W")
FOR i%=1 TO 30
  PROCwaveKey(CHR$(138)):PROCwaveKey(CHR$(136)):PROCwaveKey("-")
NEXT
PRINT STR$(waveHeight%);",";STR$(wavePeriod%);",";STR$(waveLength%)
FOR i%=1 TO 30
  PROCwaveKey(CHR$(139)):PROCwaveKey(CHR$(137)):PROCwaveKey("+")
NEXT
PRINT STR$(waveHeight%);",";STR$(wavePeriod%);",";STR$(waveLength%)
PROCwaveKey("R"):PROCwaveCheck
PRINT STR$(waveTask%);",";STR$(waveHint%)
PROCwaveKey(CHR$(138)):PROCwaveKey(CHR$(138)):PROCwaveCheck
FOR i%=1 TO 8:PROCwaveKey(CHR$(137)):NEXT
PROCwaveCheck
PRINT STR$(waveTask%);",";STR$(waveHint%)
FOR i%=1 TO 6:PROCwaveKey("+"):NEXT
PROCwaveCheck
PRINT STR$(waveTask%);",";STR$(FNwaveSpeed)
PROCwaveKey("R")
PRINT STR$(waveTask%);",";STR$(waveCompare%);",";STR$(wavePhase)
`);
    assert.deepEqual(lines(result), ['0,80,160','96,640,960','0,-1','2,0','3,150','0,0,0']);
});

test('ISLAND shortest-route hints solve the three courses without advancing the ship', async t => {
    const result = await runBasic(t, 'island', `
PROCislandInit:PROCislandControl("S")
FOR i%=1 TO 3
  PROCsailKey(CHR$(13))
  plan$=""
  REPEAT
    movesBefore%=sailMoves%:lastFlag%=sailFlag%
    PROCislandControl("G")
    IF sailMoves%<>movesBefore% OR sailDistance%<1 PRINT "bad hint"
    plan$+=MID$("LRDU",sailHint%+1,1)
    before%=sailDistance%
    PROCislandControl(CHR$(136+sailHint%))
    IF sailFlag%=lastFlag% THEN
      PROCsailHint
      IF before%<>sailDistance%+1 PRINT "not closer"
    ENDIF
  UNTIL sailFlag%=4 OR LEN(plan$)>=60
  PRINT STR$(sailLevel%);"|";plan$;"|";STR$(sailBest%(i%))
  PROCsailKey("U")
  PRINT STR$(sailFlag%);",";STR$(sailMoves%)
  PROCsailHint:PROCsailStep(sailHint%)
  PROCsailKey(CHR$(13))
NEXT
PRINT STR$(sailLevel%);",";STR$(sailMoves%);",";STR$(sailBest%(1))
`);
    assert.deepEqual(lines(result), [
        '1|RRRUURRRRDDDRRRRUURD|20', '3,19',
        '2|RRRURRRRDDDRRRRUUR|18', '3,17',
        '3|RURRRRRRDDDRRURRUR|18', '3,17', '1,0,20'
    ]);
});

test('ISLAND rejects edges and reefs before charging a move, bounds the log and keeps the route between views', async t => {
    const result = await runBasic(t, 'island', `
PROCislandInit:PROCislandControl("S"):PROCsailReset(3)
PROCsailStep(0):PRINT sailNote$
PROCsailStep(1):PROCsailStep(1):PRINT sailNote$
PROCislandControl("W"):PROCislandControl("R"):PROCislandControl("S")
PRINT STR$(sailX%);",";STR$(sailY%);",";STR$(sailMoves%)
PROCsailKey("R")
FOR i%=1 TO 101:PROCsailStep(2):PROCsailStep(3):NEXT
PRINT STR$(sailMoves%);",";sailNote$
FOR i%=1 TO 201:PROCsailKey("U"):NEXT
PRINT STR$(sailX%);",";STR$(sailY%);",";STR$(sailMoves%);",";STR$(sailLevel%)
`);
    assert.deepEqual(lines(result), ['Edge! Change row before crossing.', 'Reef! Find a different approach.',
        '1,2,1', '200,Log full. U undo or R restart.', '0,2,0,3']);
});
