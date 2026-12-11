// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);

test('cassette reversal preserves the physical head, transport interlock and automatic stop', async t => {
    const result = await runBasic(t, 'message', `
PROCdeckReset
FOR pos%=0 TO 40
  deckPos%=pos%
  PROCdeckKey(" ")
  IF NOT deckSide% OR deckPos%<>40-pos% PRINT "bad reverse"
  PROCdeckKey(" ")
  IF deckSide% OR deckPos%<>pos% PRINT "bad return"
NEXT
PROCdeckKey("P"):PRINT STR$(deckPlay%)
PROCdeckKey(" "):PROCdeckKey("p"):PROCdeckKey(" "):PROCdeckKey("F")
PRINT STR$(deckSide%);",";STR$(deckPos%);",";STR$(deckDone%)
FOR i%=1 TO 41:PROCdeckKey(""):NEXT
PRINT STR$(deckPos%);",";STR$(deckPlay%)
PROCdeckKey("R"):PROCdeckKey(CHR$(136)):PRINT STR$(deckPos%)
`);
    assert.deepEqual(lines(result), ['0', '-1,0,1', '40,0', '0']);
});

test('a deck task is earned only with the requested side and start, all five cues are reachable', async t => {
    const result = await runBasic(t, 'message', `
PROCdeckReset:PROCdeckKey("R"):PROCdeckKey("P"):PROCdeckKey("S")
PROCdeckKey(" "):PROCdeckKey("R"):PROCdeckKey(CHR$(137)):PROCdeckKey("P"):PROCdeckKey("S")
PRINT STR$(deckDone%)
PROCdeckKey(CHR$(136))
FOR n%=1 TO 5
  PROCdeckKey("P"):PROCdeckKey("S"):PROCdeckKey("N"):PROCdeckKey("F")
NEXT
PRINT STR$(deckSide%);",";STR$(deckDone%);",";STR$(deckTask%);",";STR$(deckPos%)
`);
    assert.deepEqual(lines(result), ['0', '-1,31,0,40']);
});

test('BYE rejects invalid edits and toggles undo and redo as one operation', async t => {
    const result = await runBasic(t, 'bye', `
PROCbyeReset:PROCbyeChange("See you!",6,129,2)
PROCbyeKey(CHR$(137)):PROCbyeKey(CHR$(139))
PROCbyeChange(STRING$(23,"A"),2,53,1):PROCbyeChange(CHR$(34),2,53,1)
PROCbyeChange("Bad",2,53,4)
FOR n%=1 TO 3
  PRINT byeWords$;"|";STR$(byeCount%);",";STR$(byePitch%);",";STR$(byeInk%)
  PROCbyeKey("U")
NEXT
`);
    assert.deepEqual(lines(result), ['See you!|6,129,2', 'See you at the keys!|3,81,1', 'See you!|6,129,2']);
});
