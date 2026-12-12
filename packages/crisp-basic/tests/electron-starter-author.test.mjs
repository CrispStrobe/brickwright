// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/);

// Model the far bank as a collection of letters. Work backwards from the
// goal so that this checks all possible destinations of the BASIC search.
function solve(goal, rules) {
    const far = Array.from({length: 16}, (_, n) =>
        [...'MFCG'].filter((_, i) => n & (1 << i)).join(''));
    const safe = far.map(bank => ['FC','CG','FG'].every((pair, i) =>
        !(rules & (1 << i)) || [...pair].some(x => bank.includes(x) === bank.includes('M'))));
    const paths = new Map();
    if (safe[goal]) paths.set(goal, {distance: 0, count: 1});
    for (const [state, {distance, count}] of paths) {
        const here = far[state];
        for (const [target, there] of far.entries()) {
            if (!safe[target] || here.includes('M') === there.includes('M')) continue;
            const [small, large] = here.includes('M') ? [there, here] : [here, there];
            if (large.length - small.length > 2 || ![...small].every(x => large.includes(x))) continue;
            if (!paths.has(target)) paths.set(target, {distance: distance + 1, count: 0});
            if (paths.get(target).distance === distance + 1) paths.get(target).count += count;
        }
    }
    return paths;
}

test('river maker checks safety, reachability, par, optimal route counts and codes for all 2048 designs', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset
FOR draftRules%=0 TO 7
  FOR draftGoal%=0 TO 15
    FOR draftStart%=0 TO 15
      PROCriverCheck
      PRINT FNriverCode$(draftStart%,draftGoal%,draftRules%);",";STR$(draftPar%);",";STR$(draftWays%)
    NEXT
  NEXT
NEXT
`, {emulatedTimeoutMs: 90000});
    const rows = lines(result);
    assert.equal(rows.length, 2048);
    let n = 0, playable = 0;
    for (let rules = 0; rules < 8; rules++) {
        for (let goal = 0; goal < 16; goal++) {
            const paths = solve(goal, rules);
            for (let start = 0; start < 16; start++) {
                const path = start === goal ? undefined : paths.get(start);
                const code = [start, goal].map(x => String(x).padStart(2, '0')).join('') + rules;
                assert.equal(rows[n++], [code, path?.distance || 0, path?.count || 0].join(','));
                if (path) playable++;
            }
        }
    }
    assert.equal(playable, 936);
});

test('editing, inspecting invalid codes or cancelling a draft cannot change a staged crossing', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset
keys$="CBC2"
FOR i%=1 TO LEN(keys$):PROCriverKey(MID$(keys$,i%,1)):NEXT
keys$="LDMTFGK16008"+CHR$(13)
FOR i%=1 TO LEN(keys$):PROCriverKey(MID$(keys$,i%,1)):NEXT
PRINT STR$(riverPage%);" ";FNriverCode$(draftStart%,draftGoal%,draftRules%)
keys$="XK00157"+CHR$(13)+CHR$(13)
FOR i%=1 TO LEN(keys$):PROCriverKey(MID$(keys$,i%,1)):NEXT
PRINT STR$(riverPage%);" ";draftWhy$
PROCriverKey("X")
PRINT STR$(riverPuzzle%);",";STR$(riverRules%);",";STR$(riverGoal%);",";STR$(FNriverState);",";STR$(riverMoves%)
PRINT STR$(riverStage%);",";STR$(riverAboard%);",";STR$(riverPreview%);",";STR$(riverHistoryCount%);",";STR$(learn%(2))
PRINT STR$(FNriverCodeValid("12001"));STR$(FNriverCodeValid("1A001"));STR$(FNriverCodeValid("00168"));STR$(FNriverCodeValid("00158"));STR$(FNriverCodeValid("02"))
`);
    assert.deepEqual(lines(result), [
        '7 01053', '6 No route. Try removing a rule.', '1,3,15,5,1', '1,2,0,1,1', '-10000'
    ]);
});

test('new pair rules drive hazards, shortest hints, undo, prediction and restart without marking presets', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset
keys$="D24"+CHR$(13)+"LCC4 "
FOR i%=1 TO LEN(keys$):PROCriverKey(MID$(keys$,i%,1)):NEXT
PRINT STR$(riverRules%);",";STR$(riverStatus%);",";STR$(learn%(4));",";STR$(learn%(5));",";FNriverMessage$
PROCriverUndo
WHILE NOT FNriverWon AND riverMoves%<10
  PROCriverHint
  IF riverHintSteps%<>riverPar%-riverMoves% OR riverHintCargo%<0 THEN ERROR 99,"Bad hint"
  PROCriverMove(riverHintCargo%)
ENDWHILE
PRINT STR$(riverMoves%);",";STR$(riverStatus%);",";STR$(learn%(0));",";STR$(learn%(1));",";STR$(learn%(7))
PROCriverUndo:PROCriverHint:PROCriverMove(riverHintCargo%)
PROCriverKey("D"):PROCriverKey("2"):PROCriverKey("X"):PROCriverKey("R")
PRINT FNriverCode$(FNriverState,riverGoal%,riverRules%);",";STR$(riverMoves%);",";STR$(learn%(0))
`);
    assert.deepEqual(lines(result), ['5,2,1,1,Unguarded   F+G  U undoes.', '7,3,1,1,0', '00155,0,1']);
});

test('greeter counts wins, finds a shadowed rule and reorders rules without changing the visitor', async t => {
    const result = await runBasic(t, 'greeter', `
PROCgreeterInit
ok%=FNgreeterVisit("Ada"):PROCgreeterRule(2,4,"Fallback")
PROCgreeterWrite(1,4,2,0,"Return")
PROCgreeterWrite(2,2,3,1,"Curious")
PROCgreeterWrite(3,4,1,3,"Playful")
PROCgreeterCensus
PRINT STR$(wins%(0));",";STR$(wins%(1));",";STR$(wins%(2));",";STR$(wins%(3))
PROCgreeterPromote(2)
PROCgreeterCensus
PRINT STR$(wins%(0));",";STR$(wins%(1));",";STR$(wins%(2));",";STR$(wins%(3))
FOR mood%=0 TO 3
  FOR visit%=1 TO 4
    FOR voice%=1 TO 3
      PRINT STR$(FNgreeterWinner(mood%,visit%,voice%))
    NEXT
  NEXT
NEXT
PRINT FNgreeterResult$(2,99,1);",";FNgreeterResult$(2,2,1);",";FNgreeterResult$(2,1,3);",";FNgreeterReply$(2)
PRINT STR$(visits%(0));",";STR$(style%(0));",";STR$(learn%(0));",";STR$(learn%(3))
`);
    const expected = ['8,24,0,4', '8,1,23,4'];
    for (let mood = 0; mood <= 3; mood++) for (let visit = 1; visit <= 4; visit++) {
        for (let voice = 1; voice <= 3; voice++) {
            const winner = mood === 2 && visit >= 3 && voice === 1 ? 1 : visit >= 2 ? 2 : voice === 3 ? 3 : 0;
            expected.push(String(winner));
        }
    }
    assert.deepEqual(lines(result), [...expected, 'Curious,Return,Playful,Fallback', '1,1,1,5']);
});

test('invalid edits are ignored, rule text is private to a page and forgetting frees every condition', async t => {
    const result = await runBasic(t, 'greeter', `
PROCgreeterInit
ok%=FNgreeterVisit("Ada")
PROCgreeterWrite(1,4,0,0," First "):PROCgreeterWrite(1,4,0,0,"First")
PROCgreeterWrite(1,2,1,2," "):PROCgreeterWrite(1,1,2,3,STRING$(35,"X"))
PROCgreeterWrite(1,5,1,1,"bad"):PROCgreeterWrite(1,1,4,1,"bad"):PROCgreeterWrite(1,1,1,4,"bad")
PROCgreeterWrite(4,1,1,1,"bad"):PROCgreeterPromote(1):PROCgreeterPromote(2)
ok%=FNgreeterVisit("Grace"):PROCgreeterWrite(3,4,0,0,"Other")
ok%=FNgreeterVisit("ada")
PRINT FNgreeterReply$(1);",";STR$(learn%(3))
PROCgreeterForget
ok%=FNgreeterVisit("Third")
PRINT FNgreeterReply$(1);",";STR$(ifMood%(0));",";STR$(ifVisit%(0));",";STR$(ifVoice%(0));",";STR$(LEN(say$(0)))
ok%=FNgreeterVisit("grace"):PRINT FNgreeterReply$(1)
PROCgreeterWrite(3,4,0,0,"-")
PRINT STR$(FNgreeterWinner(0,1,1));",";STR$(learn%(3))
`);
    assert.deepEqual(lines(result), ['First,2', "Let's put that energy into a tune.,4,0,0,0", 'Other', '0,3']);
});
