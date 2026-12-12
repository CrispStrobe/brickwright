// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));

test('starter lander: landing rewards speed, refuels and takes off at the same pad', async t => {
    const result = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
x=315:y=187:vx=0:vy=-10:fuel=40
PROCphysics(0.1)
PRINT status%;",";score%;",";fuel;",";targetpad%;",";deliveries%
PRINT y=186 AND vy=0 AND vx=0
PROCtakeoff
PRINT status%;",";landing%;",";fuel;",";targetpad%
PRINT x=315 AND y=192 AND vy>0
PROCphysics(0.02)
PRINT status%=0 AND y>192 AND fuel<70
PRINT FNreward(0,0,0)=5000
PRINT FNreward(10,0,0)>FNreward(20,0,0)
PRINT FNreward(20,0,0)>FNreward(20,10,0)
`);
    assert.deepEqual(lines(result), ['1,3760,70,2,1', '-1', '0,2,70,2', '-1', '-1', '-1', '-1', '-1']);
});

test('starter lander: same-site return cannot farm score or fuel; next pad completes the trip', async t => {
    const result = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
x=315:y=187:vx=0:vy=-10:fuel=40
PROCphysics(0.1)
saved%=score%
PROCtakeoff
x=315:y=187:vx=0:vy=-10:thrusttime=0
PROCphysics(0.1)
PRINT status%;",";fuel;",";deliveries%;",";targetpad%
PRINT score%=saved% AND award%=0
PROCtakeoff
x=912:y=242:vx=0:vy=-10:thrusttime=0:fuel=82
PROCphysics(0.1)
PRINT status%;",";fuel;",";deliveries%;",";targetpad%
PRINT score%>saved% AND lastlandx=912
`);
    assert.deepEqual(lines(result), ['3,70,1,2', '-1', '1,100,2,1', '-1']);
});

test('starter lander: pause freezes physics and controls; historical tilt aliases work', async t => {
    const result = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
paused%=TRUE
PROCcontrol("x"):PROCcontrol(" "):PROCphysics(1)
PRINT x=315 AND y=820 AND fuel=100 AND angle=0 AND thrusttime=0
paused%=FALSE
PROCcontrol("x"):PRINT angle=7
PROCcontrol("y"):PRINT angle=0
x=315:y=186.5:vx=0:vy=-48
PROCphysics(0.02)
PRINT status%=1
PROCnew
x=315:y=186.5:vx=0:vy=-50
PROCphysics(0.02)
PRINT status%=2
`);
    assert.deepEqual(lines(result), Array(5).fill('-1'));
});

test('starter bugzap: visible long beam catches a bug crossing horizontally between frames', async t => {
    const result = await runBasic(t, 'bugzap', `
PROCsetup:PROCnew
bugx=500:bugy=500:bugdir%=1:bugspeed=1000
shot%=TRUE:boltx=640:bolty=610
PROCphysics(0.3)
PRINT score%;",";round%;",";hits%;",";best%
PROCnew
bugx=500:bugy=500:bugdir%=1:bugspeed=1000
shot%=TRUE:boltx=640:bolty=900
PROCphysics(0.3)
PRINT score%;",";round%;",";hits%
`);
    assert.deepEqual(lines(result), ['25,2,1,25', '0,1,0']);
});

test('starter bugzap: shot count, hit rate, best score and pause remain consistent', async t => {
    const result = await runBasic(t, 'bugzap', `
PROCsetup:PROCnew
launcher=640:bugx=640:bugy=500:bugspeed=0
PROCfire:PROCfire
PRINT shots%;",";FNaccuracy
bolty=400:PROCphysics(0.3)
PRINT shots%;",";hits%;",";FNaccuracy;",";best%
PROCfire
PRINT shots%;",";FNaccuracy
paused%=TRUE
savedx=bugx:savedtip=bolty:savedlauncher=launcher
PROCcontrol("x"):PROCfire:PROCphysics(1)
PRINT bugx=savedx AND bolty=savedtip AND launcher=savedlauncher AND shots%=2
PROCnew
PRINT score%;",";shots%;",";hits%;",";best%;",";FNaccuracy
PROCcontrol("z"):PRINT direction%=-1
PROCcontrol("x"):PRINT direction%=1
`);
    assert.deepEqual(lines(result), ['1,0', '1,1,100,25', '2,50', '-1', '0,0,0,25,100', '-1', '-1']);
});

test('starter lander: instruments and level shortcut reflect safe touchdown conditions', async t => {
    const result = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
PRINT FNaltitude;",";FNtargetX;",";FNlandingReady
x=315:y=180:PRINT FNaltitude
x=912:y=500:targetpad%=2:PRINT FNtargetX;",";FNaltitude
angle=20:PRINT FNlandingReady
PROCcontrol("0"):PRINT angle=0 AND FNlandingReady
vx=-23:PRINT FNlandingReady
vx=22:vy=-50:PRINT FNlandingReady
vy=-49.9:PRINT FNlandingReady
vy=1:PRINT FNlandingReady
`);
    assert.deepEqual(lines(result), ['634,315,-1', '0', '912,259', '0', '-1', '0', '0', '-1', '0']);
});

test('starter lander: help preserves paused state and restart retains the session best', async t => {
    const result = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
PROChelpToggle:PROCcontrol(" "):PROCphysics(1)
PRINT help% AND paused% AND y=820 AND thrusttime=0
PROChelpToggle:PRINT NOT help% AND NOT paused%
paused%=TRUE:PROChelpToggle:PROChelpToggle:PRINT paused% AND NOT help%
paused%=FALSE:x=315:y=187:vx=0:vy=-10
PROCphysics(0.1):saved%=score%
PROCnew:PRINT best%=saved% AND score%=0 AND NOT help% AND NOT paused%
y=187:vy=-60:PROCphysics(0.1)
PRINT status%=2 AND crash$="Reduce descent below 50."
PROCnew:x=1270:y=750:vx=100:PROCphysics(0.2)
PRINT status%=2 AND crash$="Flight boundary crossed."
`);
    assert.deepEqual(lines(result), Array(6).fill('-1'));
});

test('starter bugzap: consecutive hits reward aim, misses clear streak and bonus is bounded', async t => {
    const result = await runBasic(t, 'bugzap', `
PROCsetup:PROCnew
FOR attempt%=1 TO 3
  bugx=640:bugy=500:bugspeed=0:launcher=640
  PROCfire:bolty=400:PROCphysics(0.3)
  PRINT award%;",";streak%;",";score%
NEXT
PRINT flash>0 AND flashx=640 AND flashy=500
bugx=140:bugspeed=0:PROCfire:boltx=1000:bolty=934:PROCphysics(0.02)
PRINT streak%;",";score%;",";FNaccuracy
streak%=100:PRINT FNstreakBonus
streak%=0:PRINT FNstreakBonus
PROCnew:PRINT streak%=0 AND flash=0 AND score%=0 AND best%=165
`);
    assert.deepEqual(lines(result), ['25,1,25', '55,2,80', '85,3,165', '-1', '0,165,75', '20', '0', '-1']);
});

test('starter bugzap: selectable speeds reset an attempt and help never advances it', async t => {
    const result = await runBasic(t, 'bugzap', `
PROCsetup:PROCnew:normal=bugspeed
best%=120
PROCdifficulty(1):PRINT bugspeed<normal AND difficulty%=1
PROCdifficulty(3):PRINT bugspeed>normal AND difficulty%=3
round%=1000:PROCround:PRINT bugspeed=318.75
PROCdifficulty(0):PROCdifficulty(4):PRINT difficulty%=3 AND round%=1000
PROCdifficulty(2):PRINT bugspeed=normal AND round%=1 AND best%=120 AND score%=0
PROChelpToggle:savedy=bugy:savedx=bugx
PROCfire:PROCcontrol("x"):PROCphysics(1)
PRINT help% AND paused% AND NOT shot% AND bugx=savedx AND bugy=savedy AND launcher=640
PROChelpToggle:PRINT NOT help% AND NOT paused%
paused%=TRUE:PROChelpToggle:PROChelpToggle:PRINT paused% AND NOT help%
`);
    assert.deepEqual(lines(result), Array(8).fill('-1'));
});

test('Bugzap ten tries grades the last attempt only after it resolves and keeps records per speed', async t => {
    const result = await runBasic(t, 'bugzap', `
PROCsetup:challenge%=TRUE:PROCnew
FOR i%=1 TO 10
  bugx=640:bugy=500:bugspeed=0:PROCfire
  IF i%=3 OR i%=5 OR i%=10 THEN boltx=90:bolty=930 ELSE boltx=640:bolty=490
  IF i%=10 PRINT finished%;",";LEN(marks$);",";shots%
  PROCphysics(0.02)
NEXT
PRINT marks$;",";finished%;",";hits%;",";peak%;",";score%;",";record%(2);",";best%
PROCfire:PROCphysics(0.5):PRINT shots%;",";shot%;",";finished%
PROCdifficulty(3):PRINT record%(3);",";LEN(marks$);",";finished%;",";peak%
PROCdifficulty(2):PRINT recordHits%(2);",";record%(2)
bugy=180:PROCphysics(0.02)
PRINT lost%;",";finished%;",";record%(2)
`);
    assert.deepEqual(lines(result), ['0,9,10','++-+-++++-,-1,7,4,735,735,0','10,0,-1','0,0,0,0','7,735','-1,0,735']);
});

test('Courier rings use real bridge cells, lock a crossing and remember records by course', async t => {
    const r = await runBasic(t, 'dodgems', `
PROCsetup:PROCnew
PROCcontrol("T"):PRINT rings%
paused%=TRUE:best%=27:PROCcontrol("T")
PRINT rings%;",";remaining%;",";paused%;",";best%
PRINT FNroad(9,1);",";FNroad(1,6);",";FNroad(9,6);",";FNroad(10,3)
PROCcontrol("i"):PRINT FNnextLane
PROCcontrol("4"):PRINT FNnextLane
PROCcontrol("k"):PRINT FNnextLane
PROCcontrol("I"):PROCcontrol(" ")
FOR i%=1 TO 10:PROCstep:NEXT
PRINT px%;",";py%;",";crossing%;",";score%
PROCcontrol("9"):PROCcontrol("o")
FOR i%=1 TO 4:PROCstep:NEXT
PRINT px%;",";py%;",";lane%;",";FNnextLane;",";score%
PROCcontrol("p"):PROCcontrol("t"):PRINT rings%;",";remaining%;",";best%
PROCcontrol("T"):PRINT rings%;",";remaining%;",";best%
`);
    assert.deepEqual(lines(r), ['0', '-1,139,-1,0', '-1,-1,0,0', '1', '2', '0', '9,1,3,10',
        '10,4,2,1,14', '0,111,27', '-1,139,14']);
});

test('Courier ring changes work from every side and a rival can catch a car between lanes', async t => {
    const r = await runBasic(t, 'dodgems', `
PROCsetup:rings%=TRUE:PROCnew
FOR side%=0 TO 3
  px%=9+9*dx%(side%):py%=6+6*dy%(side%):lane%=0:leaving%=FALSE
  PROCcontrol("I")
  PROCfollowRing:PROCfollowRing
  PRINT lane%=1 AND px%=9+7*dx%(side%) AND py%=6+4*dy%(side%)
  PROCcontrol("O")
  FOR i%=1 TO 13:PROCfollowRing:NEXT
  PRINT lane%=0 AND FNroad(px%,py%)
NEXT
PROCnew:px%=9:py%=0:ex%=9:ey%=1
PROCcontrol("i"):PROCstep
PRINT lost% AND score%=0 AND crossing%=1
PROCnew:legal%=TRUE
FOR i%=1 TO 500
  tick%+=1:PROCrival:PROCfollowRing
  IF NOT FNroad(ex%,ey%) OR NOT FNroad(px%,py%) legal%=FALSE
NEXT
PRINT legal%
`);
    assert.deepEqual(lines(r), Array(10).fill('-1'));
});

test('Mars Courier sustains and cuts a burn, keeps impact data and never carries a delivery into a crash', async t => {
    const r = await runBasic(t, 'marslander', `
PROCsetup:PROCnew
vy=-80:PRINT FNbrakeHeight
angle=30:PRINT FNbrakeHeight>50
angle=0:PROCcontrol("B")
FOR i%=1 TO 25:PROCphysics(0.02):NEXT
PRINT ABS(vy+56)<0.001 AND continuous% AND ABS(fuel-95)<0.001
PROChelpToggle:PROCcontrol("B"):PROCphysics(1)
PRINT continuous% AND ABS(fuel-95)<0.001
PROChelpToggle:PROCcontrol("b"):PROCphysics(0.02)
PRINT NOT continuous% AND NOT burning%
PROCcontrol("B"):PROCcontrol(" ")
PRINT NOT continuous% AND thrusttime=0.2
PROCnew:fuel=0.1:PROCcontrol("B"):PROCphysics(0.02)
PRINT NOT continuous% AND fuel=0
PROCnew:x=315:y=187:vy=-10:vx=3
PROCphysics(0.1)
PRINT status%=1 AND contactX=3 AND ABS(contactY+12.4)<0.001
PRINT contactSpeed>12.4 AND contactSpeed<13 AND award%>0
PROCtakeoff:thrusttime=0:y=187:vy=-80
PROCphysics(0.1)
PRINT status%=2 AND contactSpeed>80 AND award%=0
`);
    assert.deepEqual(lines(r), ['50', ...Array(9).fill('-1')]);
});

test('Bugzap trainer lead predicts a real hit on either side of a bounce with a visible drop premium', async t => {
    const r = await runBasic(t, 'bugzap', `
PROCsetup:PROCdifficulty(1)
FOR i%=1 TO 2
  PROCnew
  IF i%=2 bugx=1139
  saved=bugx:launcher=FNlead
  PRINT bugx=saved AND bugy=810 AND shots%=0 AND dropBonus%=0
  PROCfire
  FOR j%=1 TO 64:PROCphysics(0.02):NEXT
  PRINT hits%;",";score%;",";lastDrop%;",";dropBonus%;",";FNrunBonus(streak%)
NEXT
PROCnew:bugx=141:bugy=198:bugdir%=-1
PRINT FNlead
PROCphysics(0.02)
PRINT lost% AND hits%=0
`);
    assert.deepEqual(lines(r), ['-1', '1,25,0,0,5', '-1', '1,30,5,0,5', '0', '-1']);
});

test('Mars Courier can brake from the actual initial descent using one pair of B presses', async t => {
    const r = await runBasic(t, 'marslander', `
PROCsetup
FOR scenario%=0 TO 1
  PROCnew
  FOR frame%=1 TO 500
    IF scenario%=1 AND frame%=280 PROCcontrol("B")
    IF continuous% AND vy>= -5 PROCcontrol("B")
    PROCphysics(0.02)
  NEXT
  PRINT status%;",";INT(contactSpeed*10+0.5);",";score%;",";deliveries%
NEXT
`);
    assert.deepEqual(lines(r), ['2,1746,0,0', '1,181,3192,1']);
});
