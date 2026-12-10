// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

async function fly(t, body) {
    const {text} = await runBasic(t, 'marslander', 'PROCsetup\n' + body);
    return text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));
}

test('Mars Courier training lands three times without moving the craft outside the simulation', async t => {
    const result = await fly(t, `
PROCnew:tutor%=TRUE:practice%=TRUE:best%=175
FOR frame%=1 TO 1800
  prior%=status%
  PROCtick
  IF prior%<>status% AND status%=1 PRINT landpad%;",";score%;",";INT(contactSpeed*10+0.5)
NEXT
PRINT status%=1 AND NOT tutor% AND practice% AND deliveries%=3 AND best%=175
PROCnew
PRINT NOT practice% AND NOT tutor% AND best%=175
`);
    assert.deepEqual(result, ['1,3192,181', '2,6030,216', '1,6783,425', '-1', '-1']);
});

test('Mars Courier pauses the demonstration clock and lets a pilot take over a powered descent', async t => {
    const result = await fly(t, `
PROCnew:tutor%=TRUE:practice%=TRUE
FOR frame%=1 TO 280:PROCtick:NEXT
PROChelpToggle
oldFuel=fuel
FOR frame%=1 TO 200:PROCtick:NEXT
PRINT lessonTick%=280 AND fuel=oldFuel AND continuous%
PROChelpToggle
tutor%=FALSE:PROCcontrol("B")
FOR frame%=1 TO 300:PROCtick:NEXT
PRINT lessonTick%=280 AND status%=2 AND fuel=oldFuel
`);
    assert.deepEqual(result, ['-1', '-1']);
});

test('Mars Courier survey can land using only V and B from its fast entry', async t => {
    const result = await fly(t, `
PROCsurvey
FOR frame%=1 TO 600
  IF frame%=151 THEN
    PRINT FNpad(FNstopX)=3 AND vx=150
    PROCcontrol("V")
  ENDIF
  IF frame%=268 PRINT NOT driftBrake% AND ABS(vx)<1.3 AND angle=0 AND fuel<77
  IF frame%=425 PROCcontrol("B")
  IF frame%>425 AND continuous% AND vy>= -5 PROCcontrol("B")
  PROCtick
NEXT
PRINT status%=1 AND landpad%=3 AND deliveries%=1 AND visited%=1 AND seen%(3)
PRINT score%=FNreward(contactY,contactX,contactTilt)+500 AND best%=score%
PRINT mindistance=230 AND FNeligible(1) AND FNeligible(2) AND NOT FNeligible(3) AND FNeligible(4)
PRINT fuel>90 AND fuel<100 AND ABS(x-800)<1
`);
    assert.deepEqual(result, Array(6).fill('-1'));
});

test('Survey measures distances across the seam and grants each mapping bonus once per set', async t => {
    const result = await fly(t, `
PROCsurvey
PRINT FNgap(1210)=-70 AND FNgap(-1210)=70
FOR leg%=1 TO 7
  READ site%
  IF leg%>1 PROCtakeoff
  x=FNsite(site%):y=FNground(x)+17:vx=0:vy=-10:fuel=30:thrusttime=0
  PROCphysics(0.1)
  PRINT status%;",";visited%;",";award%;",";fuel;",";mindistance
NEXT
DATA 1,2,3,4,2,3,1
`);
    assert.deepEqual(result, ['-1', '1,1,4260,70,230', '1,2,4260,70,350',
        '3,2,0,30,350', '1,3,4260,70,500', '1,3,3760,70,230',
        '1,4,4260,70,350', '1,1,4260,70,500']);
});

test('Survey wraps at altitude, samples ground over the seam and keeps the local course bounded', async t => {
    const result = await fly(t, `
PROCsurvey
x=1279:y=500:vx=100:vy=0
PROCphysics(0.02)
PRINT status%=0 AND ABS(x-1)<0.001
vx=-100:PROCphysics(0.02)
PRINT status%=0 AND ABS(x-1279)<0.001
PRINT FNground(-2)=FNground(1278) AND FNground(1282)=FNground(2)
x=1240:y=318:vx=500:vy=0
PROCphysics(0.2)
PRINT status%=2 AND x<1280 AND x>1240
PROCnew
PRINT sites%=2 AND FNground(912)=225 AND FNpad(150)=0 AND NOT visited%
x=1279:y=500:vx=100:PROCtick
PRINT status%=2
`);
    assert.deepEqual(result, Array(6).fill('-1'));
});

test('Drift brake can be cancelled or overridden, respects pause and spends real fuel', async t => {
    const result = await fly(t, `
PROCsurvey
PROCcontrol("v"):PROCtick
PRINT driftBrake% AND vx<150 AND angle=-63 AND fuel<100
PROChelpToggle:PROCcontrol("v"):PROCtick
PRINT driftBrake% AND angle=-63
PROChelpToggle:PROCcontrol("v")
PRINT NOT driftBrake% AND NOT continuous% AND angle=0
vx=-100:PROCcontrol("V"):PROCtick
PRINT vx> -100 AND angle=63
PROCcontrol("x")
PRINT NOT driftBrake% AND NOT continuous% AND angle=7
PROCcontrol("V"):PROCcontrol("B")
PRINT NOT driftBrake% AND NOT continuous%
fuel=0.05:PROCcontrol("V"):PROCtick
PRINT NOT driftBrake% AND NOT continuous% AND fuel=0
PROCcontrol("V"):PRINT NOT driftBrake%
`);
    assert.deepEqual(result, Array(8).fill('-1'));
});

test('All three survey approaches are flyable using the marker, a drift burn and one vertical burn', async t => {
    const result = await fly(t, `
PROCnew
FOR map%=1 TO 3
  PROCsurvey
  brakeAt%=425
  IF map%=3 brakeAt%=423
  FOR frame%=1 TO 600
    IF frame%=151 PROCcontrol("V")
    IF frame%=brakeAt% PROCcontrol("B")
    IF frame%>brakeAt% AND continuous% AND vy>= -5 PROCcontrol("B")
    PROCtick
  NEXT
  PRINT course%;",";status%;",";landpad%;",";visited%
  allReachable%=TRUE
  FOR site%=1 TO 4
    lastlandx=FNsite(site%):mindistance=500
    IF FNnearest=0 allReachable%=FALSE
  NEXT
  PRINT allReachable%
  x=FNsite(4):angle=0
  PRINT FNover(4)
  x=tx(FNvertex(4))+9
  PRINT NOT FNover(4)
NEXT
PROCsurvey
PRINT course%=1 AND visited%=0 AND score%=0 AND vx=150
`);
    assert.deepEqual(result, ['1,1,3,1', '-1', '-1', '-1', '2,1,2,1', '-1', '-1', '-1',
        '3,1,4,1', '-1', '-1', '-1', '-1']);
});
