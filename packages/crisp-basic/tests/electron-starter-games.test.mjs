// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));

// Every fixture invokes the procedures distributed in the standalone programs.
// Direct state setup constructs situations; no game rules are duplicated in JS.
test('starter dodgems: road bounds, queued turns and one-time parcel pickup', async t => {
    const result = await runBasic(t, 'dodgems', `
PROCsetup:PROCnew
PRINT remaining%
PRINT FNroad(0,7);",";FNroad(7,4);",";FNroad(1,1)
PRINT FNroad(-1,0);",";FNroad(19,0);",";FNroad(0,-1);",";FNroad(0,13)
px%=1:py%=0:pd%=0:want%=0
PROCturn(""):PROCturn("w"):PROCstep
PRINT px%;",";py%;",";pd%;",";want%;",";score%
px%=1:py%=0:PROCstep
PRINT score%
px%=5:py%=0:pd%=0:want%=1:PROCstep
PRINT px%;",";py%
PROCstep
PRINT px%;",";py%;",";pd%
px%=18:py%=0:pd%=0:want%=0:PROCstep
PRINT px%;",";py%
`);
    assert.deepEqual(lines(result), ['111', '-1,-1,0', '0,0,0,0', '2,0,0,1,1', '1', '6,0', '6,1,1', '18,0']);
});

test('starter dodgems: shared-cell and exchanged-edge collisions stop the game', async t => {
    const result = await runBasic(t, 'dodgems', `
PROCsetup:PROCnew
ex%=px%:ey%=py%:PROCstep
PRINT lost%;",";score%
PROCnew
px%=5:py%=0:pd%=0:want%=0
ex%=6:ey%=0:ed%=2:tick%=1
PROCstep
PRINT lost%;",";px%;",";ex%;",";score%
PROCnew
px%=5:py%=0:pd%=0:want%=0
ex%=6:ey%=1:ed%=3:tick%=1
PROCstep
PRINT lost%;",";px%;",";py%;",";ex%;",";ey%
`);
    assert.deepEqual(lines(result), ['-1,0', '-1,6,5,0', '-1,6,0,6,0']);
});

test('starter dodgems: district progression and bounded rival motion', async t => {
    const result = await runBasic(t, 'dodgems', `
PROCsetup:PROCnew
dot%()=0:dot%(1,0)=1:remaining%=1
PROCstep
PRINT level%;",";score%;",";remaining%;",";px%;",";py%
level%=100
PRINT FNperiod
legal%=TRUE
FOR i%=1 TO 500
  tick%+=1:PROCrival
  IF NOT FNroad(ex%,ey%) legal%=FALSE
NEXT
PRINT legal%
PROCnew
PRINT level%;",";score%;",";lost%
`);
    assert.deepEqual(lines(result), ['2,2,111,0,0', '7', '-1', '1,0,0']);
});

test('starter marslander: gravity, finite fuel, tilt limits and terrain', async t => {
    const result = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
PROCphysics(0.02)
PRINT ABS(vy+8.48)<0.00001
PRINT ABS(y-819.8304)<0.00001
PRINT fuel=100
PROCdescent
fuel=0.1:vy=0:thrusttime=1
PROCphysics(0.02)
PRINT fuel=0 AND ABS(vy-0.24)<0.00001
PROCphysics(0.02)
PRINT fuel=0 AND ABS(vy+0.24)<0.00001 AND NOT burning%
PROCcontrol("")
FOR i%=1 TO 20:PROCcontrol("a"):NEXT
PRINT angle=-65
FOR i%=1 TO 40:PROCcontrol("d"):NEXT
PRINT angle=65
PRINT FNground(315)=170 AND FNground(912)=225
PRINT ABS(FNground(470)-251.6)<0.00001
PRINT FNground(-20)=255 AND FNground(1300)=365
`);
    assert.deepEqual(lines(result), Array(10).fill('-1'));
});

test('starter marslander: upright slow landings score and impacts fail', async t => {
    const result = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
x=315:y=187:vx=0:vy=-10
PROCphysics(0.1)
PRINT status%;",";score%
oldscore%=score%:PROCphysics(1)
PRINT score%=oldscore%
PROCdescent
x=315:y=188:vy=-80
PROCphysics(0.1)
PRINT status%
PROCdescent
x=315:y=187:vy=-10:angle=14
PROCphysics(0.1)
PRINT status%
PROCdescent
x=410:y=187:vy=-10
PROCphysics(0.1)
PRINT status%
PROCdescent
x=315:y=187:vy=-10:vx=30
PROCphysics(0.1)
PRINT status%
`);
    assert.deepEqual(lines(result), ['1,3760', '-1', '2', '2', '2', '2']);
});

test('starter marslander: swept feet catch terrain crossed between endpoints', async t => {
    const result = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
x=450:y=330:vx=1000:vy=0
PROCphysics(0.2)
PRINT status%=2 AND x<600
PROCdescent
x=315:y=700:vy=-4000
PROCphysics(0.2)
PRINT status%=2 AND y>150
PROCdescent
x=1270:y=750:vx=100
PROCphysics(0.2)
PRINT status%=2
PROCnew
PRINT status%=0 AND score%=0 AND fuel=100 AND landing%=1
`);
    assert.deepEqual(lines(result), Array(4).fill('-1'));
});

test('starter bugzap: launcher bounds and one-bolt firing gate', async t => {
    const result = await runBasic(t, 'bugzap', `
PROCsetup:PROCnew
PROCcontrol("")
launcher=95:PROCcontrol("a"):PROCphysics(0.1)
PRINT launcher
launcher=1185:PROCcontrol("d"):PROCphysics(0.1)
PRINT launcher
launcher=640:PROCfire
PRINT shot%;",";boltx;",";bolty
bolty=300:launcher=800:PROCfire
PRINT boltx;",";bolty
boltx=500:bolty=934:bugx=140:PROCphysics(0.02)
PRINT shot%
`);
    assert.deepEqual(lines(result), ['90', '1190', '-1,640,156', '640,300', '0']);
});

test('starter bugzap: swept hits, misses, loss, progress and speed cap', async t => {
    const result = await runBasic(t, 'bugzap', `
PROCsetup:PROCnew
bugx=640:bugy=500:bugspeed=0
shot%=TRUE:boltx=640:bolty=400
PROCphysics(0.3)
PRINT score%;",";round%;",";shot%
PROCnew
bugx=640:bugy=500:bugspeed=0
shot%=TRUE:boltx=700:bolty=400
PROCphysics(0.3)
PRINT score%;",";round%;",";shot%
bugy=190:shot%=FALSE:PROCphysics(0.02)
PRINT lost%
PROCfire
PRINT shot%
PROCnew:round%=1000:PROCround
PRINT bugspeed
PROCnew
PRINT lost%;",";score%;",";round%;",";launcher
`);
    assert.deepEqual(lines(result), ['25,2,0', '0,1,-1', '-1', '0', '255', '0,0,1,640']);
});

test('starter gomoku: legal turns, occupied squares and bounds', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup:PROCnew
PROCplace(5,5,1)
PRINT accepted%;",";moves%;",";turn%;",";board%(5,5)
PROCplace(5,5,2)
PRINT accepted%;",";moves%;",";turn%
PROCplace(-1,0,2):PRINT accepted%
PROCplace(19,0,2):PRINT accepted%
PROCplace(6,5,1):PRINT accepted%
PROCplace(6,5,2)
PRINT accepted%;",";moves%;",";turn%;",";board%(6,5)
PRINT FNinside(-1,0);",";FNinside(18,18);",";FNinside(0,19)
`);
    assert.deepEqual(lines(result), ['-1,1,2,1', '0,1,2', '0', '0', '0', '-1,2,1,2', '0,-1,0']);
});

test('starter gomoku: all four axes win while edges do not wrap', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup
FOR axis%=0 TO 3
  PROCnew
  FOR i%=0 TO 4
    board%(3+i%*dx%(axis%),6+i%*dy%(axis%))=1
  NEXT
  PRINT FNwin(3,6,1)
NEXT
PROCnew
board%(16,0)=1:board%(17,0)=1:board%(18,0)=1
board%(0,1)=1:board%(1,1)=1
PRINT FNwin(18,0,1);",";FNwin(0,1,1)
PROCnew
FOR i%=0 TO 3:board%(i%,10)=1:NEXT
moves%=4:PROCplace(4,10,1)
PRINT state%;",";moves%
PROCplace(10,10,2)
PRINT accepted%;",";moves%
`);
    assert.deepEqual(lines(result), ['-1', '-1', '-1', '-1', '0,0', '1,5', '0,5']);
});

test('starter gomoku: computer wins immediately before blocking', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup:PROCnew
FOR i%=0 TO 3
  board%(i%,0)=1:board%(i%,2)=2
NEXT
moves%=8:turn%=2
PROCcomputer
PRINT state%;",";lastx%;",";lasty%;",";board%(4,2);",";board%(4,0)
PROCnew
FOR i%=0 TO 3:board%(i%,0)=1:NEXT
moves%=4:turn%=2
PROCcomputer
PRINT state%;",";lastx%;",";lasty%;",";board%(4,0);",";turn%
`);
    assert.deepEqual(lines(result), ['2,4,2,2,0', '0,4,0,2,1']);
});

test('starter gomoku: deterministic legal fallback and full-board draw', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup:PROCnew
PROCplace(5,5,1):PROCcomputer
firstx%=lastx%:firsty%=lasty%
PRINT moves%=2 AND turn%=1 AND board%(5,5)=1
PROCnew
PROCplace(5,5,1):PROCcomputer
PRINT lastx%=firstx% AND lasty%=firsty%
PROCnew
FOR y%=0 TO 18
  FOR x%=0 TO 18
    board%(x%,y%)=1+((x%+2*y%) MOD 4 DIV 2)
  NEXT
NEXT
board%(18,18)=0:moves%=360:turn%=2
PROCplace(18,18,2)
PRINT state%;",";moves%;",";accepted%
PROCnew
PRINT moves%;",";state%;",";turn%;",";board%(5,5)
`);
    assert.deepEqual(lines(result), ['-1', '-1', '3,361,-1', '0,0,1,0']);
});


test('starter dodgems: speed selection stays bounded and pause freezes the actual game', async t => {
    const result = await runBasic(t, 'dodgems', `
PROCsetup:PROCnew
PROCsetSpeed(1):slow%=FNperiod
PROCsetSpeed(9):fast%=FNperiod
PRINT slow%>fast% AND fast%>=7
PROCsetSpeed(-20):PRINT speed%
PROCcontrol("-"):PRINT speed%
PROCsetSpeed(30):PROCcontrol("+"):PRINT speed%
PROCcontrol("3"):PRINT speed%
PROCcontrol("p")
oldx%=px%:oldy%=py%:oldt%=tick%:oldr%=remaining%
FOR i%=1 TO 20:PROCstep:NEXT
PRINT paused% AND px%=oldx% AND py%=oldy% AND tick%=oldt% AND remaining%=oldr% AND score%=0
PROCcontrol(" "):PROCstep
PRINT NOT paused% AND tick%=1 AND score%=1
PROCcontrol("r")
PRINT speed%=3 AND score%=0 AND best%=1 AND NOT paused%
`);
    assert.deepEqual(lines(result), ['-1', '1', '1', '9', '3', '-1', '-1', '-1']);
});

test('starter gomoku: either player starts and rematches preserve the selection', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup:PROCstart(2)
PRINT turn%;",";first%;",";moves%;",";cursorx%;",";cursory%
PROCcomputer
PRINT turn%;",";moves%;",";lastx%;",";lasty%;",";board%(9,9)
PROCnew
PRINT turn%;",";moves%;",";board%(9,9)
PROCstart(1)
PRINT turn%;",";first%;",";moves%
PROCstart(0):PROCstart(3)
PRINT turn%;",";first%;",";moves%
PRINT FNboardX(0)>298 AND FNboardX(18)<982
PRINT FNboardY(0)<848 AND FNboardY(18)>164
`);
    assert.deepEqual(lines(result), ['2,2,0,9,9', '1,1,9,9,2', '2,0,0', '1,1,0', '1,1,0', '-1', '-1']);
});

test('starter gomoku: winning feedback follows complete lines on every axis', async t => {
    const result = await runBasic(t, 'gomoku', `
PROCsetup
FOR axis%=0 TO 3
  PROCnew
  FOR i%=0 TO 4
    board%(5+i%*dx%(axis%),12+i%*dy%(axis%))=1
  NEXT
  moves%=5
  PROCplace(5+5*dx%(axis%),12+5*dy%(axis%),1)
  PRINT state%=1 AND winlen%=6 AND winx%=5 AND winy%=12 AND windx%=dx%(axis%) AND windy%=dy%(axis%)
NEXT
PROCnew
PRINT winlen%=0 AND flash%=1
FOR i%=14 TO 17:board%(i%,18)=1:NEXT
moves%=4
PROCplace(18,18,1)
PRINT state%=1 AND winx%=14 AND winy%=18 AND winlen%=5
`);
    assert.deepEqual(lines(result), Array(6).fill('-1'));
});

test('courier runs three connected street plans with distinct road positions, then cycles', async t => {
    const r = await runBasic(t, 'dodgems', `
PROCsetup:PROCnew
FOR level%=1 TO 4
  PROCdistrict
  PRINT remaining%;",";avenue%(1);",";street%(1);",";FNroad(6,1)
  legal%=TRUE
  FOR i%=1 TO 350
    tick%+=1:PROCrival
    IF NOT FNroad(ex%,ey%) legal%=FALSE
  NEXT
  PRINT legal%
NEXT
`);
    assert.deepEqual(lines(r), ['111,6,4,-1', '-1', '111,4,5,0', '-1', '111,7,3,0', '-1', '111,6,4,-1', '-1']);
});

test('courier fast approach forces a legal turn, honours the queue and lets you brake before it', async t => {
    const r = await runBasic(t, 'dodgems', `
PROCsetup:PROCnew:PROCcontrol("7")
PROCstep:PRINT px%;",";py%
px%=6:py%=4:pd%=0:want%=0:PRINT FNsteer
PROCturn("/"):PRINT FNsteer
PROCturn(":"):PRINT FNsteer
PROCturn("X"):PROCcontrol("B"):PRINT speed%;",";FNsteer
PROCturn("Z"):PRINT FNsteer
PROCsetSpeed(9):px%=18:py%=12:pd%=0:want%=1:ex%=0:ey%=0:PROCstep
PRINT px%;",";py%;",";pd%;",";want%
`);
    assert.deepEqual(lines(r), ['1,0','1','3','1','5,0','2','18,11,3,3']);
});

test('lander accepts Z from the cassette instructions as well as Y from the manual', async t => {
    const r = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
PROCcontrol("Z"):PROCcontrol("y"):PROCcontrol("X"):PRINT angle
`);
    assert.deepEqual(lines(r), ['-7']);
});
