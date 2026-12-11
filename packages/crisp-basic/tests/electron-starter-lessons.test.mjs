// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);

test('keyboard symbol and Shift guidance follows the selected host layout', async t => {
    const result = await runBasic(t, 'keyboard', `
FOR i%=0 TO 2
  PROCkeyboardLesson(4,0)
  PRINT FNlayoutName$;"|";typingTarget$;"|";FNkeyboardKey$(";");"|";STR$(FNkeyboardShift(";"))
  FOR j%=1 TO LEN(typingTarget$) STEP 3
    sign$=MID$(typingTarget$,j%+1,1)
    PRINT FNkeyboardKey$(sign$);STR$(FNkeyboardShift(sign$));" ";
  NEXT
  PRINT "ok"
  PROCkeyboardLayoutChange
NEXT
PRINT FNlayoutName$
`);
    assert.deepEqual(lines(result), [
        'UK QWERTY|1! 4$ 5% 7& 9( 0)|;|0', '1-1 4-1 5-1 7-1 9-1 0-1 ok',
        'US QWERTY|1! 4$ 5% 7& 9( 0)|;|0', '1-1 4-1 5-1 7-1 9-1 0-1 ok',
        'DE QWERTZ|1! 4$ 5% 6& 8( 9)|,|-1', '1-1 4-1 5-1 6-1 8-1 9-1 ok', 'UK QWERTY'
    ]);
});

test('keyboard hunt reveals mistakes only after an answer and times successful searches', async t => {
    const result = await runBasic(t, 'keyboard', `
PROCkeyboardLesson(5,0):PROCtypeReset("ER1")
PROChuntKey(CHR$(13),10)
PRINT STR$(keyboardReview%);",";STR$(FNmeanTime)
PROChuntKey(" ",55):PROChuntKey("e",105)
PRINT FNkeyboardFeedback$("E")
PRINT STR$(typingGood%);",";STR$(typingErrors%);",";STR$(keyboardReview%)
PROChuntContinue:PROChuntKey("e",180)
PRINT FNtimeLabel$(typingLastTime%);",";FNtimeLabel$(FNmeanTime)
PROChuntContinue:PROChuntKey("R",465)
PRINT FNtimeLabel$(typingLastTime%);",";FNtimeLabel$(FNmeanTime)
PROChuntContinue:PROChuntKey("1",600)
PRINT STR$(typingDone%);",";STR$(keyboardReview%);",";FNtimeLabel$(FNmeanTime)
PROCtypeReset(typingTarget$)
PRINT typingTarget$;",";STR$(typingErrors%);",";STR$(FNmeanTime);",";STR$(typingLastTime%)
`);
    assert.deepEqual(lines(result), ['0,0', 'Expected E. You pressed SPACE.', '0,1,-1',
        '1.80s,1.80s', '2.85s,2.33s', '-1,0,2.00s', 'ER1,0,0,0']);
});

test('keyboard hunt offers 12 distinct, playable targets and keeps Q available', async t => {
    const result = await runBasic(t, 'keyboard', `
FOR i%=1 TO 20
  PROCkeyboardLesson(5,0):PRINT typingTarget$
NEXT
PROChuntKey("q",100)
PRINT STR$(typingQuit%);",";STR$(keyboardReview%)
`);
    const decks = lines(result);
    assert.equal(decks.pop(), '-1,0');
    assert.equal(decks.length, 20);
    assert.ok(new Set(decks).size > 1);
    for (const deck of decks) {
        assert.match(deck, /^[A-PR-Z0-9]{12}$/);
        assert.equal(new Set(deck).size, 12);
    }
});

test('calendar labels round trip across Gregorian boundaries and accept compact dates', async t => {
    const result = await runBasic(t, 'biorhythms', `
PRINT FNdateLabel$(0);",";FNdateLabel$(3652058)
PRINT STR$(LEN(FNdateLabel$(-1)));",";STR$(LEN(FNdateLabel$(3652059)))
PRINT STR$(FNentryDate("29022000"));",";STR$(FNentryDate("29021900"));",";STR$(FNentryDate("29020x00"))
failures%=0
FOR year%=1 TO 9999 STEP 53
  FOR month%=1 TO 12
    ordinal%=FNdayNumber(FNmonthDays(month%,year%),month%,year%)
    IF NOT FNparseDate(FNdateLabel$(ordinal%)) failures%+=1
    IF FNdayNumber(dateDay%,dateMonth%,dateYear%)<>ordinal% failures%+=1
  NEXT
NEXT
PRINT STR$(failures%)
`);
    assert.deepEqual(lines(result), ['01/01/0001,31/12/9999', '0,0', '-1,0,0', '0']);
});

test('calendar moves by day, week and cycle and clamps to the chosen start and last civil day', async t => {
    const result = await runBasic(t, 'biorhythms', `
PROCdateInit(FNdayNumber(28,2,2000),FNdayNumber(29,2,2000))
PROCdateKey(CHR$(137)):PRINT FNdateLabel$(datePointer%)
PROCdateKey(CHR$(139)):PRINT FNdateLabel$(datePointer%)
PROCdateKey(CHR$(138)):PROCdateKey(CHR$(136)):PRINT FNdateLabel$(datePointer%)
PROCdateKey(CHR$(138)):PRINT FNdateLabel$(datePointer%)
FOR i%=1 TO 3
  PROCdateKey(CHR$(13)):PROCdateKey(STR$(i%)):PROCdateKey("n"):PROCdateKey("Z")
  PRINT STR$(datePointer%-dateReference%);",";STR$(dateSpan%)
NEXT
PROCdateKey("0"):PROCdateKey("N")
PRINT STR$(dateFocus%);",";STR$(datePointer%-dateReference%)
PROCdateInit(0,3652057):PROCdateKey("3"):PROCdateKey("N")
PRINT FNdateLabel$(datePointer%)
`);
    assert.deepEqual(lines(result), ['01/03/2000', '08/03/2000', '29/02/2000', '28/02/2000',
        '23,7', '28,30', '33,15', '0,33', '31/12/9999']);
});

test('wave guide distinguishes noon and midnight and advances past an exact zero', async t => {
    const result = await runBasic(t, 'biorhythms', `
start%=FNdayNumber(1,1,2000)
PRINT FNnextZero$(start%,start%,23)
PRINT FNnextZero$(start%,start%+12,23)
PRINT FNnextZero$(start%,start%+14,28)
PRINT FNnextZero$(start%,start%,33)
PRINT FNnextZero$(start%,3652058,33)
PRINT FNwaveValue$(7,28);",";FNwaveValue$(14,28);",";FNwaveValue$(21,28)
`);
    assert.deepEqual(lines(result), ['12/01/2000 12:00', '24/01/2000 00:00', '29/01/2000 00:00',
        '17/01/2000 12:00', 'Beyond 9999', '+1.00, 0.00,-1.00']);
});
