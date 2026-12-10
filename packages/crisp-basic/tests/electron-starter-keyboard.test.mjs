// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);
const finish = `
FOR pos%=1 TO LEN(typingTarget$)
  PROCtypeTimed(MID$(typingTarget$,pos%,1),pos%*50)
NEXT`;

test('KEYBOARD coach revisits the intended character and retires misses only on fresh recalls', async t => {
    const result = await runBasic(t, 'keyboard', `
PROCkeyboardLesson(1,0)
slot%=FNlearnSlot("a")
PROCtypeTimed(CHR$(13),4):PROCtypeTimed("x",10):PROCtypeTimed("a",70)
PRINT STR$(learn%(slot%));",";STR$(learn%(slot%+1));",";STR$(learn%(slot%+2));",";STR$(learn%(slot%+3))
PRINT STR$(learn%(FNlearnSlot("x")+1));",";STR$(learn%(FNlearnSlot("A")+1))
PROCkeyboardLesson(7,0)
PRINT coachAim$;"|";typingTarget$;"|"
${finish}
PRINT STR$(learn%(slot%+3));",";STR$(roundBest%);",";STR$(learn%(0));",";STR$(learn%(1));",";STR$(learn%(2))
PRINT STR$(learn%(3));",";STR$(learn%(4));",";STR$(learn%(5))
PROCtypeTimed("x",4000):PROCkeyboardLesson(7,1)
PRINT coachAim$;"|";typingTarget$;"|"
`);
    const [first, other, drill, totals, rate, next] = lines(result);
    assert.equal(first, '1,1,70,3');
    assert.equal(other, '0,0');
    assert.equal(drill, 'Retry a|afajadafjadfjdaf|');
    assert.equal(totals, '0,16,1,17,1');
    assert.equal(rate, '870,120,1');
    assert.match(next, /^Explore new keys\|[^afjd]{16}\|$/);
});

test('KEYBOARD coach ranks pending reviews before slower searches and keeps Q playable', async t => {
    const result = await runBasic(t, 'keyboard', `
PROCkeyboardLesson(7,0):PROCtypeReset("Qqz")
PROCtypeTimed("Q",10):PROCtypeTimed("q",200):PROCtypeTimed("x",205):PROCtypeTimed("z",210)
PROCrankKeys
PRINT FNslotKey$(rank%(0));FNslotKey$(rank%(1));FNslotKey$(rank%(2))
PRINT STR$(typingDone%);",";STR$(typingQuit%);",";STR$(learn%(5));",";STR$(learn%(4))
PROCtypeReset("zzz")
${finish}
PROCkeyboardLesson(7,1):PRINT coachAim$
PROCtypeReset("q")
PROCtypeTimed("q",10)
PRINT STR$(learn%(FNlearnSlot("q")+2))
PROCkeyboardLesson(7,2):PRINT coachAim$
focusKey$="Q":PROCkeyboardLesson(7,3):PRINT coachAim$;"|";LEFT$(typingTarget$,1)
PROCkeyboardLesson(7,4):PRINT coachAim$
`);
    assert.deepEqual(lines(result), [
        'zqQ', '-1,0,0,0', 'Build speed on q', '145', 'Explore new keys', 'Focus on Q|Q', 'Explore new keys'
    ]);
});

test('KEYBOARD all ten stages work with all layouts and require 95% accuracy to advance', async t => {
    const result = await runBasic(t, 'keyboard', `
PROCkeyboardLesson(8,0):PROCtypeTimed("x",5):PROCtypeTimed("x",10)
${finish}
PRINT STR$(learn%(6));",";STR$(coursePassed%)
FOR layout%=0 TO 2
  FOR drill%=0 TO 9
    PROCkeyboardLesson(8,0)
    PRINT STR$(courseStep%);"|";typingTarget$
    IF drill%=0 PROCtypeTimed("x",5)
    ${finish}
    IF NOT typingDone% OR NOT coursePassed% PRINT "FAILED"
  NEXT
  PRINT FNfinger$("y");"|";FNfinger$("z")
  PROCkeyboardLayoutChange
NEXT
PRINT STR$(learn%(0));",";STR$(learn%(5));",";STR$(learn%(6))
`);
    const sequence = lines(result);
    assert.equal(sequence.shift(), '0,0');
    for (const layout of ['UK', 'US', 'DE']) {
        for (let step = 0; step < 10; step++) {
            const target = sequence.shift();
            assert.match(target, new RegExp('^' + step + '\\|.{10,36}$'));
            if (step === 3) assert.ok(target.includes(layout === 'DE' ? 'tzui' : 'tyui'));
        }
        assert.equal(sequence.shift(), layout === 'DE' ?
            'Left little finger. Return to A.|Right index finger. Return to J.' :
            'Right index finger. Return to J.|Left little finger. Return to A.');
    }
    assert.deepEqual(sequence, ['31,27,0']);
});

test('KEYBOARD hunt folds case in the profile and bounds review and delay measurements', async t => {
    const result = await runBasic(t, 'keyboard', `
PROCkeyboardLesson(5,0):PROCtypeReset("E")
FOR i%=1 TO 20
  PROChuntKey(" ",i%):PROChuntContinue
NEXT
PROChuntKey("e",10000)
slot%=FNlearnSlot("e")
PRINT STR$(learn%(slot%));",";STR$(learn%(slot%+1));",";STR$(learn%(slot%+2));",";STR$(learn%(slot%+3))
PRINT STR$(learn%(FNlearnSlot("E")));",";STR$(learn%(3));",";STR$(typingLastTime%)
PROCtypeReset("F"):PROChuntKey("q",80)
PRINT STR$(learn%(0));",";STR$(learn%(1));",";STR$(learn%(2))
`);
    assert.deepEqual(lines(result), ['1,20,6000,12', '0,6000,10000', '1,1,20']);
});

test('KEYBOARD every supported character has a unique slot and can appear in a copied line', async t => {
    const result = await runBasic(t, 'keyboard', `
PROClearnInit
FOR i%=1 TO LEN(keySet$)
  target$=MID$(keySet$,i%,1):ownLine$=target$
  PROCkeyboardLesson(10,0)
  IF FNlearnSlot(target$)<>8+(i%-1)*4 PRINT "collision"
  PROCtypeTimed(target$,100)
NEXT
PROCrankKeys
PRINT STR$(learn%(0));",";STR$(learn%(5));",";STR$(rankCount%);",";STR$(learn%(4))
PRINT STR$(FNlearnSlot(""));",";STR$(FNlearnSlot("#"))
`);
    assert.deepEqual(lines(result), ['73,73,73,0', '0,0']);
});
