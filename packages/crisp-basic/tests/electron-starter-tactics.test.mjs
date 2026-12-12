// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.trim());

test('Tactics accepts legal solutions to all six positions and leaves match results alone', async t => {
    const r = await runBasic(t, 'gomoku', `
PROCsetup:PROCstart(2)
FOR n%=1 TO 6
  lesson%=n%:PROCrestart
  before%=moves%:cursorx%=0:cursory%=18:PROCtryMove
  PRINT NOT accepted% AND recorded%=0 AND completed%=n%-1 AND before%=moves% AND turn%=1
  PROChint:PRINT CHR$(65+cursorx%);cursory%+1
  PROCtryMove
  PRINT accepted% AND view% AND recorded%=1 AND completed%=n% AND solved%(n%)
  PROCcomputer:PROCtakeBack:PROCtakeBack
  PRINT recorded%=0 AND before%=moves% AND results%(1)=0 AND results%(2)=0 AND state%=0
  PROChint:PROCtryMove
  PRINT completed%=n%
NEXT
lesson%=0:PROCrestart
PRINT moves%;",";turn%;",";completed%;",";view%
`);
    const cells = ['K10', 'K10', 'J10', 'J10', 'K10', 'O17'];
    assert.deepEqual(lines(r), [...cells.flatMap(cell => ['-1', cell, '-1', '-1', '-1']), '0,2,6,0']);
});

test('Fivefold answers two broken fours, chooses an immediate win over defence and plays out the fork', async t => {
    const r = await runBasic(t, 'gomoku', `
PROCsetup
FOR n%=1 TO 3
  PROCnew
  board%(9,9)=1:board%(12,9)=1:board%(8,9)=1
  board%(10,8)=2:board%(10,7)=2:board%(10,6)=2
  moves%=6
  IF n%=1 PROCplace(11,9,1)
  IF n%=2 PROCplace(10,9,1)
  IF n%=3 THEN
    board%(10,5)=2:board%(7,9)=1:moves%=8
    PROCplace(6,9,1)
  ENDIF
  PROCcomputer:PRINT CHR$(65+lastx%);lasty%+1;",";state%
NEXT
lesson%=3:PROCrestart
PROChint:PROCtryMove:PROCcomputer
PRINT recorded%=2 AND state%=0
PROChint:PROCtryMove
PRINT state%=1 AND winlen%=5 AND results%(1)=0 AND recorded%=3
`);
    assert.deepEqual(lines(r), ['K10,0', 'L10,0', 'K5,2', '-1', '-1']);
});

test('Storm locks once, freezes during help and either catches the player or rewards a dodge', async t => {
    const r = await runBasic(t, 'bugzap', `
PROCsetup:storm%=TRUE
FOR level%=1 TO 3
  FOR move%=0 TO 1
    PROCdifficulty(level%)
    REPEAT:PROCphysics(0.02):UNTIL stormPhase%=1
    PROChelpToggle:saved=delay
    PROCcontrol("X"):PROCphysics(1)
    PRINT delay=saved AND launcher=640 AND lockX=640
    PROChelpToggle
    IF move%=1 PROCcontrol("X")
    REPEAT:PROCphysics(0.02):UNTIL stormPhase%=2
    PRINT lockX=640 AND trail=0 AND originY=810
    REPEAT:PROCphysics(0.02):UNTIL lost% OR dodges%>0
    PRINT blocked%;",";lost%;",";dodges%;",";FNnextAward
  NEXT
NEXT
`);
    assert.deepEqual(lines(r), Array(3).fill(['-1', '-1', '-1,-1,0,25', '-1', '-1', '0,0,1,35']).flat());
});

test('Storm rewards evasions once, cancels the spark on a hit, drops on misses and tracks best by speed', async t => {
    const r = await runBasic(t, 'bugzap', `
PROCsetup:storm%=TRUE:PROCnew
FOR i%=1 TO 4
  stormPhase%=2:trail=0.999:travel=1:lockX=200
  PROCphysics(0.02)
NEXT
PRINT dodges%;",";dodgeBonus%;",";FNnextAward
PROCfire:boltx=90:bolty=934:PROCphysics(0.02)
PRINT shots%;",";shot%;",";bugy;",";FNnextAward
bugx=640:bugspeed=0
stormPhase%=2:trail=0.999:travel=1:lockX=640
PROCfire:bolty=730:PROCphysics(0.02)
PRINT score%;",";award%;",";lastDodge%;",";lastDrop%;",";FNnextAward
PRINT lost%;",";stormPhase%;",";dodgeBonus%;",";hits%;",";best%;",";stormBest%(2)
PROCdifficulty(3):PRINT stormBest%(3);",";stormBest%(2);",";dodges%
bugy=230:PROCfire:boltx=90:bolty=934:PROCphysics(0.02)
PRINT lost%;",";blocked%
storm%=FALSE:PROCnew
FOR i%=1 TO 250:PROCphysics(0.02):NEXT
PRINT NOT lost% AND stormPhase%=0 AND stormBest%(2)=60 AND best%=0
`);
    assert.deepEqual(lines(r), ['4,30,55', '1,0,742,60', '60,60,30,5,55',
        '0,0,0,1,0,60', '0,60,0', '-1,0', '-1']);
});

test('Fivefold compares a fork, a race and both ends of a four without altering a single stone', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup:lesson%=3:PROCrestart
cursorx%=9:cursory%=9:PROCinspect
PRINT mine$;"|";theirs$;"|";message$
PRINT recorded%;",";board%(9,9);",";moves%;",";turn%
lesson%=5:PROCrestart
cursorx%=10:cursory%=9:PROCinspect
PRINT message$
cursorx%=10:cursory%=4:PROCinspect
PRINT theirs$;"|";message$
lesson%=0:PROCnew
FOR i%=6 TO 9:board%(10,i%)=2:NEXT
cursorx%=10:cursory%=5:PROCinspect:PRINT theirs$
cursory%=10:PROCinspect:PRINT theirs$
cursory%=7:PROCinspect:PRINT message$
`);
    assert.deepEqual(result.text.trim().split(/\r?\n/).map(s => s.replace(/ +/g,' ').trim()), [
        'L10 J12 ||Two wins or more. One block fails.', '0,0,12,1','That move wins now.',
        'K10 |Careful! The CPU can win first.', 'K11','K6','That cell is occupied. Choose another.'
    ]);
});

test('Fivefold Builder, Guard and Tactician differ on blocking a four and preventing a fork', async t => {
    const result = await runBasic(t,'gomoku', `
PROCsetup
FOR skill%=1 TO 3
  lesson%=1:PROCrestart:lesson%=0:PROCchoose(2)
  PRINT reason$
  lesson%=3:PROCrestart:lesson%=0:PROCchoose(2)
  PRINT reason$
NEXT
`);
    assert.deepEqual(result.text.trim().split(/\r?\n/),[
        'Make two winning threats.','Build an open line.',
        'Block an immediate win.','Build an open line.',
        'Block an immediate win.','Stop a double threat.'
    ]);
});

test('Bugzap previews match actual scoring, misses and breaches over all three practice scenes', async t => {
    const result = await runBasic(t,'bugzap',`
PROCsetup:PROCnew
FOR scene%=1 TO 3
  checks%=0:contacts%=0:misses%=0:breaches%=0
  FOR aim%=90 TO 1190 STEP 20
    PROClabStart(scene%):launcher=aim%
    x=bugx:y=bugy:d%=bugdir%:bonus%=dropBonus%
    PROClabForecast
    IF x<>bugx OR y<>bugy OR d%<>bugdir% OR bonus%<>dropBonus% OR shot% OR labFrame%<>0 PRINT "MUTATED"
    IF best%<>0 OR score%<>0 OR historyCount%<>0 PRINT "RECORDED"
    at%=forecastSteps%:expected%=forecast%
    PROClabKey(" "):PROClabStep(1)
    head=bolty:PROClabForecast
    IF head<>bolty OR boltx<>aim% OR NOT shot% OR forecast%<>expected% OR forecastSteps%+1<>at% PRINT "SHIFTED"
    PROClabStep(70)
    IF labFrame%<>at% OR labResult%<>expected% OR forecastX<>bugx OR forecastY<>bugy PRINT "MISSED"
    IF labResult%=1 contacts%+=1
    IF labResult%=2 misses%+=1
    IF labResult%=3 breaches%+=1
    REM Replay in the regular scoring loop, from the very same initial position.
    PROClabStart(scene%):practice%=FALSE:launcher=aim%
    PROCfire
    tick%=0
    REPEAT
      PROCphysics(0.02):tick%+=1
    UNTIL lost% OR NOT shot%
    IF tick%<>at% OR (score%>0)<>(expected%=1) OR lost%<>(expected%=3) PRINT "DIFFERENT"
    IF expected%=1 AND score%<>forecastValue% PRINT "VALUE"
    checks%+=1:PROCnew:historyCount%=0:best%=0
  NEXT
  PRINT checks%;",";contacts%>0;",";misses%>0;",";breaches%>0
NEXT
`);
    assert.deepEqual(lines(result), ['56,-1,-1,0','56,-1,-1,0','56,-1,0,-1']);
});

test('Bugzap timing exercises freeze on the result, restart cleanly and leave the log alone', async t => {
    const result = await runBasic(t,'bugzap',`
PROCsetup:PROCnew
PROClabStart(1):PROClabForecast
PRINT forecast%;",";forecastSteps%
PROClabKey("P"):PROClabKey("n")
PRINT labLive%;",";labFrame%
PROClabKey("r")
FOR i%=1 TO 6:PROClabKey("J"):NEXT
PROClabForecast:PRINT labFrame%;",";forecast%;",";forecastValue%
PROClabKey("2"):PROClabKey("Z"):PROClabKey(" "):PROClabStep(90)
PROClabKey("p"):PROClabStep(10)
PRINT labLive%;",";labFrame%;",";labResult%;",";FNnextAward
PROClabKey("3"):PROClabStep(90)
PRINT labFrame%;",";labResult%;",";historyCount%;",";score%;",";best%;",";shots%
`);
    assert.deepEqual(lines(result), ['2,63','0,1','60,1,25','0,35,1,90','25,3,0,0,0,0']);
});

test('Timing Relay mirrors the second lap, caps streak bonuses and records only complete runs', async t => {
    const r = await runBasic(t, 'bugzap', `
PROCsetup:PROCnew
PROClabStart(1):PROClabKey("M")
FOR leg%=1 TO 6
  IF leg%=1 OR leg%=4 THEN
    FOR press%=1 TO 6:PROClabKey("j"):NEXT
  ENDIF
  IF leg%=2 PROClabKey("Z")
  IF leg%=5 PROClabKey(CHR$(137))
  PROClabKey(" ")
  PROClabStep(90)
  PRINT relayTurn%;",";relayLimit%;",";relayAt%(leg%);",";labFrame%;",";relayOutcome%(leg%)
  PRINT relayPoints%(leg%);",";relayTotal%;",";relayBest%;",";relayHits%;",";relayRun%
  PROClabStep(90):PROClabKey(" "):PROClabKey(CHR$(13))
NEXT
PRINT relayRecord%;",";relayTotal%;",";historyCount%;",";score%;",";best%;",";shots%
PROClabKey("r")
PRINT relayTurn%;",";relayTotal%;",";relayRun%;",";relayHits%;",";relayRecord%;",";relayBest%
FOR leg%=1 TO 6
  PROClabStep(120)
  PRINT labResult%;",";labFrame%;",";relayAt%(leg%);",";relayPoints%(leg%)
  PROClabKey(CHR$(13))
NEXT
PRINT relayTotal%;",";relayHits%;",";relayRecord%;",";relayBest%
FOR leg%=1 TO 6:PRINT relayGuide%(leg%):NEXT
PROClabKey("M")
PRINT relay%;",";labScene%;",";streak%;",";shot%;",";labFrame%;",";historyCount%
`);
    assert.deepEqual(lines(r), [
        '1,90,60,116,1', '25,25,0,1,1',
        '2,45,0,35,1', '95,120,0,2,2',
        '3,22,0,18,1', '180,300,0,3,3',
        '4,72,60,116,1', '40,340,0,4,4',
        '5,36,0,35,1', '110,450,0,5,5',
        '6,17,0,18,1', '190,640,640,6,6',
        '-1,640,0,0,0,0', '1,0,0,0,0,640',
        ...[90,45,22,72,36,17].map(n => '4,' + n + ',-1,0'),
        '0,0,0,640', '60','0','0','60','0','0', '0,1,0,0,0,0'
    ]);
});

test('Relay deadlines govern launch, not arrival. A late miss or breach breaks the next streak', async t => {
    const r = await runBasic(t, 'bugzap', `
PROCsetup:PROCnew
PROClabStart(1):PROClabKey("m")
PROClabStep(60):PROClabKey(" "):PROClabStep(100)
PROClabKey(CHR$(13))
PROClabStep(44):PROClabKey(" ")
PROClabKey(CHR$(13)):PROClabStep(100)
PRINT relayTurn%;",";labResult%;",";labFrame%;",";relayRun%;",";relayTotal%
PROClabKey(CHR$(13))
PRINT streak%;",";FNnextAward
PROClabKey("z"):PROClabKey("z"):PROClabStep(21):PROClabKey(" "):PROClabStep(20)
PRINT labResult%;",";labFrame%;",";relayTotal%;",";relayBest%
PROClabKey("R"):PROClabKey("p"):PROClabKey("n")
PRINT labFrame%;",";labLive%;",";relayTurn%;",";relayHits%;",";relayBest%;",";historyCount%
`);
    assert.deepEqual(lines(r), ['2,2,107,0,25', '0,170', '3,25,25,0', '1,0,1,0,0,0']);
});
