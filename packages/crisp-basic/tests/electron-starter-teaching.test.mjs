// SPDX-License-Identifier: BSD-3-Clause
// Exercise the distributed, original BASIC logic in the real native runtime.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runBasic, suiteRoot} from './helpers/electron-starter.mjs';

test('intro clock entry and command folding reject malformed input without changing empty input', async t => {
    const result = await runBasic(t, 'intro', `
PRINT LEN(FNmenuUpper$(""));" ";FNmenuUpper$("nPq1")
PRINT FNmenuClockValid("00:00:00");" ";FNmenuClockValid("23:59:59")
PRINT FNmenuClockValid("24:00:00");" ";FNmenuClockValid("12:60:00");" ";FNmenuClockValid("12:00:60")
PRINT FNmenuClockValid("12-00-00");" ";FNmenuClockValid("a2:00:00");" ";FNmenuClockValid("1:00:00");" ";FNmenuClockValid("")
`);
    assert.deepEqual(result.text.trim().split(/\s+/), ['0', 'NPQ1', '-1', '-1', '0', '0', '0', '0', '0', '0', '0']);
});

const lines = result => result.text.replace(/\r\n/g, '\n').trim().split('\n');

test('teaching programs identify their licence and expose a separate main procedure', async () => {
    for (const name of ['intro', 'keyboard', 'biorhythms', 'message', 'greeter', 'rivergame', 'turtle', 'solver']) {
        const source = await readFile(new URL(`${name}.bas`, suiteRoot), 'utf8');
        assert.match(source, /^REM SPDX-License-Identifier: BSD-3-Clause\nREM Original new work:/);
        assert.match(source, /\nPROCmain\nEND\n\nDEF PROCmain\b/);
    }
});

test('biorhythms validates Gregorian centuries, month lengths, and strict date input', async t => {
    const result = await runBasic(t, 'biorhythms', `
PRINT STR$(FNleap(1900));",";STR$(FNleap(2000));",";STR$(FNleap(2024));",";STR$(FNleap(2100));",";STR$(FNleap(2400))
PRINT STR$(FNdateValid(29,2,1900));",";STR$(FNdateValid(29,2,2000));",";STR$(FNdateValid(31,4,2024))
PRINT STR$(FNdateValid(0,1,2024));",";STR$(FNdateValid(1,0,2024));",";STR$(FNdateValid(1,1,0));",";STR$(FNdateValid(1,1,10000))
PRINT STR$(FNmonthDays(2,2000));",";STR$(FNmonthDays(2,1900));",";STR$(FNmonthDays(13,2024))
PRINT STR$(FNparseDate("29/02/2000"));",";STR$(dateDay%);",";STR$(dateMonth%);",";STR$(dateYear%)
PRINT STR$(FNparseDate("29/02/1900"));",";STR$(FNparseDate("1/01/2024"));",";STR$(FNparseDate("01-01-2024"));",";STR$(FNparseDate("0x/01/2024"))
`);
    assert.deepEqual(lines(result), ['0,-1,-1,0,-1', '0,-1,0', '0,0,0,0', '29,28,0', '-1,29,2,2000', '0,0,0,0']);
});

test('biorhythms ordinal days cross year and leap-day boundaries, and cycles repeat', async t => {
    const result = await runBasic(t, 'biorhythms', `
PRINT STR$(FNdayNumber(1,1,1));",";STR$(FNdayNumber(31,12,9999));",";STR$(FNdayNumber(31,2,2024))
PRINT STR$(FNdayNumber(1,1,2000)-FNdayNumber(31,12,1999))
PRINT STR$(FNdayNumber(1,3,2000)-FNdayNumber(28,2,2000));",";STR$(FNdayNumber(1,3,1900)-FNdayNumber(28,2,1900))
PRINT STR$(ABS(FNcycle(7,28)-1)<1E-10);",";STR$(ABS(FNcycle(21,28)+1)<1E-10);",";STR$(ABS(FNcycle(123,23)-FNcycle(146,23))<1E-10)
PRINT STR$(FNcycle(0,28));",";STR$(FNcycle(5,0))
`);
    assert.deepEqual(lines(result), ['0,3652058,-1', '1', '2,1', '-1,-1,-1', '0,0']);
});

test('keyboard ignores empty/control input, counts errors, and safely calculates rates', async t => {
    const result = await runBasic(t, 'keyboard', `
PROCtypeReset("ab")
PROCtypeKey(""):PROCtypeKey(CHR$(13)):PROCtypeKey("x"):PROCtypeKey("a")
PRINT STR$(typingGood%);",";STR$(typingErrors%);",";STR$(typingDone%)
PROCtypeKey("b"):PROCtypeKey("x")
PRINT STR$(typingGood%);",";STR$(typingErrors%);",";STR$(typingDone%)
PRINT STR$(ABS(FNtypingAccuracy-2/3)<1E-10);",";STR$(FNtypingRate(6000));",";STR$(FNtypingRate(0))
PROCtypeReset("test"):PROCtypeKey("Q")
PRINT STR$(typingQuit%);",";STR$(typingGood%);",";STR$(typingErrors%)
`);
    assert.deepEqual(lines(result), ['1,1,0', '2,1,-1', '-1,2,12000', '-1,0,0']);
});

test('keyboard lessons separate key finding, exact case, and sentence practice', async t => {
    const result = await runBasic(t, 'keyboard', `
PROCkeyboardLesson(1,0)
PRINT STR$(keyboardStage%);",";typingTarget$
FOR i%=1 TO LEN(typingTarget$):PROCtypeKey(MID$(typingTarget$,i%,1)):NEXT
PRINT STR$(typingDone%);",";STR$(typingErrors%)
PROCkeyboardLesson(2,0):PROCtypeKey("A"):PROCtypeKey("a"):PROCtypeKey("a"):PROCtypeKey("A")
PRINT STR$(typingGood%);",";STR$(typingErrors%);",";STR$(typingDone%)
PROCkeyboardLesson(3,2)
PRINT STR$(keyboardStage%);",";typingTarget$
PROCtypeKey("ab")
PRINT STR$(typingGood%);",";STR$(typingErrors%)
PROCkeyboardLesson(0,0)
PRINT STR$(keyboardStage%);",";STR$(typingGood%);",";STR$(typingErrors%)
`);
    assert.deepEqual(lines(result), [
        '1,asdfjkl;1234567890', '-1,0', '2,2,0',
        '3,slow and steady fingers find a rhythm', '0,0', '1,0,0'
    ]);
});

test('keyboard guide identifies letter keys and handles the signed timer boundary', async t => {
    const result = await runBasic(t, 'keyboard', `
PRINT FNkeyboardKey$("a");",";FNkeyboardKey$("A");",";FNkeyboardKey$("!");",";FNkeyboardKey$(" ")
PRINT STR$(FNkeyboardShift("A"));",";STR$(FNkeyboardShift("a"));",";STR$(FNkeyboardShift(""))
PRINT STR$(FNtypingElapsed(-2147483596,2147483600));",";STR$(FNtypingElapsed(350,100))
PROCtypeReset("")
PRINT STR$(typingDone%);",";STR$(FNtypingAccuracy);",";STR$(FNtypingRate(0))
`);
    assert.deepEqual(lines(result), ['A,A,1, ', '-1,0,0', '100,250', '-1,1,0']);
});

test('rivergame rejects absent cargo without moving and follows a complete safe solution', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset
PRINT STR$(FNriverSafe);",";STR$(FNriverWon);",";STR$(riverMoves%)
PROCriverMove(4)
PRINT STR$(riverStatus%);",";STR$(riverMoves%);",";STR$(bank%(0))
PROCriverMove(2)
PRINT STR$(riverStatus%);",";STR$(riverMoves%);",";STR$(bank%(0));",";STR$(bank%(2))
PROCriverMove(1)
PRINT STR$(riverStatus%);",";STR$(riverMoves%);",";STR$(bank%(0));",";STR$(bank%(1))
PROCriverMove(0):PROCriverMove(1):PROCriverMove(2):PROCriverMove(3):PROCriverMove(0):PROCriverMove(2)
PRINT STR$(riverStatus%);",";STR$(riverMoves%);",";STR$(FNriverSafe);",";STR$(FNriverWon)
PROCriverMove(0)
PRINT STR$(riverStatus%);",";STR$(riverMoves%)
`);
    assert.deepEqual(lines(result), ['-1,0,0', '0,0,0', '1,1,1,1', '0,1,1,0', '3,7,-1,-1', '3,7']);
});

test('rivergame detects both unattended pairs and freezes a lost round until reset', async t => {
    const result = await runBasic(t, 'rivergame', `
PROCriverReset:PROCriverMove(0)
PRINT STR$(riverStatus%);",";STR$(FNriverSafe)
PROCriverMove(2)
PRINT STR$(riverStatus%);",";STR$(riverMoves%)
PROCriverReset:PROCriverMove(1)
PRINT STR$(riverStatus%);",";STR$(FNriverSafe)
PROCriverReset
bank%(1)=1:bank%(2)=1
PRINT STR$(FNriverSafe)
bank%(0)=1
PRINT STR$(FNriverSafe)
`);
    assert.deepEqual(lines(result), ['2,0', '2,1', '2,0', '0', '-1']);
});

test('turtle moves and normalizes turns while clipping diagonals at the first edge', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleMove(100):PROCturtleTurn(90):PROCturtleMove(100)
PRINT STR$(INT(turtleX));",";STR$(INT(turtleY));",";STR$(turtleAngle);",";STR$(turtleClipped%)
PROCturtleTurn(-450)
PRINT STR$(turtleAngle)
PROCturtleReset:PROCturtleTurn(45):PROCturtleMove(2000)
PRINT STR$(ABS(turtleX-992)<1E-8);",";STR$(ABS(turtleY-928)<1E-8);",";STR$(turtleClipped%);",";STR$(turtleOldX);",";STR$(turtleOldY)
PROCturtleReset:PROCturtleTurn(180):PROCturtleMove(2000)
PRINT STR$(INT(turtleX));",";STR$(INT(turtleY));",";STR$(turtleClipped%)
PROCturtleReset:turtlePen%=0:PROCturtleMove(-100)
PRINT STR$(turtleX);",";STR$(turtleY);",";STR$(turtlePen%)
`);
    assert.deepEqual(lines(result), ['740,676,90,0', '0', '-1,-1,-1,640,576', '32,576,-1', '540,576,0']);
});

test('turtle command numbers reject junk and accept signed decimals', async t => {
    const result = await runBasic(t, 'turtle', `
PRINT STR$(FNisNumber(""));",";STR$(FNisNumber("."));",";STR$(FNisNumber("+"));",";STR$(FNisNumber("12x"));",";STR$(FNisNumber("1.2.3"))
PRINT STR$(FNisNumber("-.5"));",";STR$(FNisNumber("+12"));",";STR$(FNisNumber("12."));",";STR$(FNisNumber("1E2"));",";STR$(FNisNumber("1 2"))
PRINT STR$(FNnumber("-.5"));",";STR$(FNnumber("bad"))
`);
    assert.deepEqual(lines(result), ['0,0,0,0,0', '-1,-1,-1,0,0', '-0.5,0']);
});

test('turtle retains only pen-down segments and bounds drawing storage', async t => {
    const result = await runBasic(t, 'turtle', `
PROCturtleReset:PROCturtleTravel(100)
PRINT STR$(turtleLines%);",";STR$(turtleFromX(0));",";STR$(turtleToX(0))
turtlePen%=0:PROCturtleTravel(100)
PRINT STR$(turtleLines%);",";STR$(turtleX)
turtlePen%=-1:turtleLines%=512:PROCturtleTravel(10)
PRINT STR$(turtleLines%);",";STR$(turtleX);",";STR$(turtleFull%)
turtlePen%=0:PROCturtleTravel(-10)
PRINT STR$(turtleLines%);",";STR$(turtleX);",";STR$(turtleFull%)
PROCturtleReset
PRINT STR$(turtleLines%);",";STR$(turtleFull%)
`);
    assert.deepEqual(lines(result), ['1,640,740', '1,840', '512,840,-1', '512,830,0', '0,0']);
});

test('solver finishes the original maze and traces its route without entering walls', async t => {
    const result = await runBasic(t, 'solver', `
PROCmazeInit:PROCmazeSearchStart
steps%=0
WHILE mazeSearch%=0 AND steps%<188
PROCmazeSearchStep:steps%+=1
ENDWHILE
PRINT STR$(mazeSearch%);",";STR$(mazeLength%);",";STR$(mazeVisited%);",";STR$(steps%)
bad%=0:pathCells%=0
FOR y%=0 TO 10
FOR x%=0 TO 16
IF mazePath%(x%,y%) THEN pathCells%+=1:IF maze%(x%,y%) THEN bad%+=1
NEXT
NEXT
PRINT STR$(bad%);",";STR$(pathCells%);",";STR$(mazePath%(1,1));",";STR$(mazePath%(15,9))
PROCmazeSearchStep
PRINT STR$(mazeVisited%)
`);
    assert.deepEqual(lines(result), ['1,79,79,79', '0,79,1,1', '79']);
});

test('solver finds a shortest open-grid route and terminates when the end is unreachable', async t => {
    const result = await runBasic(t, 'solver', `
PROCmazeClear:PROCmazeSearchStart
FOR step%=1 TO 188
PROCmazeSearchStep
NEXT
PRINT STR$(mazeSearch%);",";STR$(mazeLength%);",";STR$(mazeVisited%<=187)
PROCmazeClear:maze%(14,9)=1:maze%(15,8)=1:PROCmazeSearchStart
FOR step%=1 TO 188
PROCmazeSearchStep
NEXT
PRINT STR$(mazeSearch%);",";STR$(mazeLength%);",";STR$(mazeVisited%);",";STR$(mazeTail%<=187)
PROCmazeClear:maze%(1,1)=1:PROCmazeSearchStart:PROCmazeSearchStep
PRINT STR$(mazeSearch%);",";STR$(mazeVisited%)
`);
    assert.deepEqual(lines(result), ['1,23,-1', '2,0,132,-1', '2,0']);
});

test('intro only accepts whole menu indices within the displayed list', async t => {
    const result = await runBasic(t, 'intro', `
PRINT STR$(FNmenuNumber("1"));",";STR$(FNmenuNumber("18"));",";STR$(FNmenuNumber("0"));",";STR$(FNmenuNumber("19"))
PRINT STR$(FNmenuNumber("1x"));",";STR$(FNmenuNumber("1.0"));",";STR$(FNmenuNumber(""));",";STR$(FNmenuNumber("../file"))
`);
    assert.deepEqual(lines(result), ['1,18,0,19', '0,0,0,0']);
});

test('intro resolves complete names case-insensitively and keeps keyboard selection on the displayed page', async t => {
    const result = await runBasic(t, 'intro', `
PROCmenuInit
PRINT STR$(FNmenuChoice(" piano "));",";STR$(FNmenuChoice("TURTLE"));",";STR$(FNmenuChoice("18"))
PRINT STR$(FNmenuChoice("pian"));",";STR$(FNmenuChoice("../piano"));",";STR$(FNmenuChoice("piano.bas"));",";STR$(FNmenuChoice(""))
PROCmenuMove(-1)
PRINT STR$(menuSelection%);",";STR$(menuPage%)
PROCmenuMove(1):PROCmenuMove(9)
PRINT STR$(menuSelection%);",";STR$(menuPage%)
PROCmenuMove(9):PROCmenuMove(8)
PRINT STR$(menuSelection%);",";STR$(menuPage%)
PROCmenuMove(1)
PRINT STR$(menuSelection%);",";STR$(menuPage%)
`);
    assert.deepEqual(lines(result), ['3,16,18', '0,0,0,0', '18,1', '9,1', '8,0', '9,1']);
});

test('intro activity cards match the shipped catalog and fit the native 40-column screen', async t => {
    const manifest = JSON.parse(await readFile(new URL('manifest.json', suiteRoot), 'utf8'));
    const result = await runBasic(t, 'intro', `
PROCmenuInit
FOR i%=0 TO 18
PRINT menuNames$(i%);"|";menuNotes$(i%);"|";menuControls$(i%);"|";menuTry$(i%)
NEXT
`);
    const entries = lines(result).map(line => line.split('|'));
    assert.equal(entries.length, manifest.programs.length);
    for (const [id, summary, controls, tryThis] of entries) {
        const program = manifest.programs.find(entry => entry.id === id);
        assert.ok(program, id);
        assert.deepEqual({summary, controls, try: tryThis},
            {summary: program.summary, controls: program.controls, try: program.try}, id);
        assert.ok(summary.length <= 35, `${id}: description fits after the list indent`);
        assert.ok(controls.length <= 38 && tryThis.length <= 38, `${id}: card text fits`);
    }
});
