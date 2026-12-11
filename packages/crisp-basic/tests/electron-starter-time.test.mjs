// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

test('clock lesson handles midnight, retries and 24-hour rollover without setting the live clock', async t => {
    const result = await runBasic(t, 'clock', `
PROCclockSet(23,59,59,200)
PROClessonStart(0)
FOR i%=1 TO 6
  PROClessonRound(i%)
  PRINT FNlessonTime$(lessonAnswer%);" ";
  lessonGuess%=lessonAnswer%:PROClessonAct(CHR$(13))
  PROClessonAct(" ")
NEXT
PRINT lessonScore%;" ";lessonRound%
PROClessonAct(" "):PRINT FNlessonTime$(lessonAnswer%);" ";lessonScore%
PROClessonRound(6):lessonGuess%=0
PROClessonAct(CHR$(136)):PRINT FNlessonTime$(lessonGuess%)
PROClessonAct(CHR$(139)):PRINT FNlessonTime$(lessonGuess%)
PROClessonAct(" "):PROClessonAct("A"):PRINT lessonRevealed%;" ";lessonScore%
PROCclockAdvance(312):PRINT FNclockText$;" ";clockRemainder%
`);
    assert.deepEqual(result.text.trim().split(/\s+/), ['09:15','14:35','13:15','05:47','18:53','00:25',
        '6','7','10:15','0','23:59','00:59','-1','0','00:00:00','12']);
});

test('clock lesson rejects malformed entries without spending an attempt, scores only first answers', async t => {
    const result = await runBasic(t, 'clock', `
PROClessonStart(0)
keys$="2960"+CHR$(13)+"0"+CHR$(13)+"915"+CHR$(13)
FOR i%=1 TO LEN(keys$):PROClessonAct(MID$(keys$,i%,1)):NEXT
PRINT lessonTries%;" ";lessonScore%;" ";lessonRight%
PROClessonAct(" "):PROClessonAct("H")
keys$="1434"+CHR$(13)+"1435"+CHR$(13)
FOR i%=1 TO LEN(keys$):PROClessonAct(MID$(keys$,i%,1)):NEXT
PRINT lessonHint%;" ";lessonTries%;" ";lessonScore%;" ";lessonRight%
PROClessonAct("N"):PRINT lessonRound%;" ";lessonHint%
`);
    assert.deepEqual(result.text.trim().split(/\s+/).map(Number), [1,1,-1,-1,2,1,-1,3,0]);
});
