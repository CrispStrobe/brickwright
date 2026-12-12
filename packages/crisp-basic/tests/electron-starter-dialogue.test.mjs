// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);

test('each river puzzle has an optimal safe solution, including the split goal and the reverse journey', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset
FOR number%=1 TO 5
  PROCriverKey("l"):PROCriverKey(STR$(number%))
  initial%=FNriverState
  WHILE riverStatus%=1 AND riverMoves%<9
    PROCriverHint
    IF riverHintSteps%<>riverPar%-riverMoves% PRINT "Incorrect distance"
    PROCriverMove(riverHintCargo%)
  ENDWHILE
  PRINT STR$(initial%);",";STR$(FNriverState);",";STR$(riverMoves%);",";STR$(riverStatus%);",";STR$(learn%(7))
  PROCriverUndo:PROCriverHint:PROCriverMove(riverHintCargo%)
  PROCriverKey("R")
  IF FNriverState<>initial% OR riverMoves%<>0 OR riverPuzzle%<>number% PRINT "Incorrect restart"
NEXT
PRINT STR$(learn%(0));",";STR$(learn%(1));",";STR$(learn%(2));",";STR$(learn%(3));",";STR$(learn%(6))
`);
    assert.deepEqual(lines(result), [
        '0,15,7,3,1', '0,15,5,3,3', '0,15,5,3,7', '0,10,6,3,15', '15,0,7,3,31', '5,5,35,0,35'
    ]);
});

test('all river forecasts identify independent risks and every safe state has a shortest route to its goal', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset
FOR number%=1 TO 5
  PROCriverPuzzle(number%)
  FOR state%=0 TO 15
    PROCriverState(state%)
    IF FNriverSafe THEN
      PROCriverHint
      PRINT STR$(number%);",";STR$(state%);",0,";STR$(riverHintSteps%);",";STR$(riverHintCargo%)
    ELSE
      PRINT STR$(number%);",";STR$(state%);",";STR$(FNriverRisk(state%))
    ENDIF
  NEXT
NEXT
`);
    // Independent reverse search. Compare distances, accepting either safe
    // shortest route where there is a tie.
    const observations = lines(result).map(line => line.split(',').map(Number));
    assert.equal(observations.length, 80);
    for (const [i, goal] of [15, 15, 15, 10, 0].entries()) {
        const puzzle = i + 1;
        function risk(state) {
            const alone = state & 1 ? 15 ^ state : state;
            return (puzzle !== 3 && (alone & 6) === 6 ? 1 : 0) +
                (puzzle !== 2 && (alone & 12) === 12 ? 2 : 0);
        }
        const distance = new Map([[goal, 0]]);
        for (const [s, steps] of distance) {
            for (const mask of [1, 3, 5, 9]) {
                const next = s ^ mask;
                if ((s & mask) && (s & mask) !== mask || risk(next) || distance.has(next)) continue;
                distance.set(next, steps + 1);
            }
        }
        for (let state = 0; state < 16; state++) {
            const [id, row, danger, steps, first] = observations[i * 16 + state];
            assert.deepEqual([id, row, danger], [puzzle, state, risk(state)]);
            if (danger) continue;
            assert.equal(steps, distance.get(state));
            if (!steps) assert.equal(first, -1);
            else {
                const mask = [1, 3, 5, 9][first];
                assert.ok((state & mask) === 0 || (state & mask) === mask);
                assert.equal(distance.get(state ^ mask), steps - 1);
            }
        }
    }
});

test('a river prediction can be retried or rejected without losing a staged boat or rewriting history', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset
keys$="BC2LC03CF0X"
FOR i%=1 TO LEN(keys$):PROCriverKey(MID$(keys$,i%,1)):NEXT
PRINT STR$(riverStage%);",";STR$(riverAboard%);",";STR$(riverPreview%);",";STR$(FNriverState);",";STR$(riverMoves%)
keys$="LCC0   "
FOR i%=1 TO LEN(keys$):PROCriverKey(MID$(keys$,i%,1)):NEXT
PRINT STR$(riverStage%);",";STR$(riverAboard%);",";STR$(FNriverState);",";STR$(riverMoves%)
PROCriverKey(" "):PROCriverKey("L"):PROCriverKey("T"):PROCriverKey("2"):PROCriverKey("1"):PROCriverKey("X")
PRINT STR$(riverPage%);",";STR$(riverStep%);",";STR$(FNriverState);",";STR$(riverHistoryCount%);",";STR$(learn%(4));",";STR$(learn%(5))
`);
    assert.deepEqual(lines(result), ['2,2,5,0,0', '3,2,0,0', '0,0,5,1,2,3']);
});

test('visitor-specific mood rules, greetings and voice are independent, editable and discarded on forgetting', async t => {
    const result = await runBasic(t, 'greeter', `
PROCgreeterInit
ok%=FNgreeterVisit("Ada")
PROCgreeterLearn("Welcome"):PROCgreeterLearn("Welcome")
PROCgreeterRule(1,4,"   Let's play   "):PROCgreeterRule(2,3,"")
PROCgreeterRule(1,4,STRING$(35,"x")):PROCgreeterRule(1,4,"  ")
PROCgreeterRule(1,9,""):PROCgreeterRule(4,1,"")
ok%=FNgreeterVisit("Grace"):PRINT FNgreeterReply$(1)
PROCgreeterRule(1,4,"Another guest")
ok%=FNgreeterVisit(" ADA ")
PRINT phrase$(greeterSlot%);"|";FNgreeterReply$(1);"|";FNgreeterReply$(2)
PROCgreeterRule(2,4,"-"):PRINT FNgreeterReply$(2)
PROCgreeterForget
ok%=FNgreeterVisit("New name")
PRINT STR$(greeterSlot%);",";STR$(LEN(custom$(1)));",";STR$(reply%(1));",";FNgreeterReply$(1)
ok%=FNgreeterVisit("Grace"):PRINT FNgreeterReply$(1)
PRINT STR$(learn%(0));",";STR$(learn%(1));",";STR$(learn%(2));",";STR$(learn%(3))
`);
    assert.deepEqual(lines(result), [
        "Let's put that energy into a tune.", "Welcome|Let's play|We can sit quietly for a while.",
        'What happens if you change my words?', "0,0,1,Let's put that energy into a tune.", 'Another guest', '5,2,1,4'
    ]);
});

test('greeter prediction streaks reset only after an error and learning counters stay bounded', async t => {
    const result = await runBasic(t, 'greeter', `
PROCgreeterInit
learn%(5)=9998
PROCgreeterMark(TRUE):PROCgreeterMark(TRUE):PROCgreeterMark(FALSE):PROCgreeterMark(TRUE)
PRINT STR$(learn%(4));",";STR$(learn%(5));",";STR$(learn%(6));",";STR$(greeterStreak%)
`);
    assert.deepEqual(lines(result), ['3,9999,2,1']);
});
