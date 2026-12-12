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

test('Mars trek: twelve first visits, two repeat deliveries and two transfers in one run', async t => {
    const result = await fly(t, `
PROCnew:expedition%=TRUE:course%=1:PROCterrain
ok%=TRUE
FOR leg%=1 TO 14
  READ site%
  IF NOT FNeligible(site%) ok%=FALSE
  REM Isolate contact and transfer. The short final approach starts with 20 fuel.
  x=FNsite(site%):y=FNground(x)+17:vx=0:vy=-10:angle=0:fuel=20:thrusttime=0
  PROCphysics(0.1)
  IF status%<>1 OR deliveries%<>leg% OR historyRun%<>1 ok%=FALSE
  IF leg%=4 OR leg%=13 THEN
    IF fuel<>60 OR award%<>3760 ok%=FALSE
  ELSE
    IF fuel<>80 OR award%<>4260 ok%=FALSE
  ENDIF
  oldScore%=score%:oldFuel=fuel
  PROCtakeoff
  IF score%<>oldScore% OR fuel<>oldFuel ok%=FALSE
  IF leg%=5 OR leg%=9 PRINT course%;",";visited%;",";mindistance;",";vx;",";status%
NEXT
PRINT ok%;",";course%;",";visited%;",";status%;",";score%;",";historyCount%
PROCnew:PRINT NOT expedition% AND course%=0 AND score%=0 AND best%=58640
DATA 1,2,4,2,3,1,3,2,4,1,2,4,2,3
`);
    assert.deepEqual(result, ['2,0,0,-150,0','3,0,0,170,0','-1,3,4,1,58640,14','-1']);
});

test('Mars trek: complete all twelve sites with fourteen live flights using only pilot controls', async t => {
    const {text} = await runBasic(t, 'marslander', `
PROCsetup:PROCnew:expedition%=TRUE:course%=1:PROCterrain
REM Fly map entries using V and B. Then each row of five numbers gives
REM lift ticks, signed tilt taps, burn ticks, coast ticks and final braking.
REM Accelerate and decelerate for equal durations at opposite tilts.
FOR leg%=1 TO 14
  IF leg%>1 PROCtakeoff
  IF visited%=0 THEN
    brake%=425:IF course%=3 brake%=423
    FOR tick%=1 TO 600
      IF tick%=151 PROCcontrol("V")
      IF tick%=brake% PROCcontrol("B")
      IF tick%>brake% AND continuous% AND vy>= -5 PROCcontrol("B")
      PROCtick
    NEXT
  ELSE
    READ lift%,turn%,burn%,coast%,stop%
    PROCcontrol("B")
    FOR tick%=1 TO lift%:PROCtick:NEXT
    FOR phase%=1 TO 2
      turn$="X":IF turn%<0 turn$="Z"
      FOR tap%=1 TO ABS(turn%):PROCcontrol(turn$):NEXT
      FOR tick%=1 TO burn%:PROCtick:NEXT
      PROCcontrol("0")
      IF phase%=1 THEN
        PROCcontrol("B")
        FOR tick%=1 TO coast%:PROCtick:NEXT
        PROCcontrol("B")
        turn%=-turn%
      ENDIF
    NEXT
    FOR tick%=1 TO stop%:PROCtick:NEXT
    PROCcontrol("B")
    FOR tick%=1 TO 100:PROCtick:NEXT
  ENDIF
  PRINT course%;",";landpad%;",";status%;",";visited%;",";deliveries%;",";INT(fuel*10+0.5);",";score%
  IF status%<>1 THEN PRINT x;",";y;",";crash$:END
NEXT
DATA 13,-6,54,280,28, 35,4,82,520,57, 48,8,57,393,77, 17,-8,42,257,50
DATA 70,8,53,461,92, 63,-3,51,548,86, 47,-6,66,449,64
DATA 16,-7,48,263,36, 26,7,68,365,58, 12,-8,80,255,28, 18,-9,42,255,59
`, {emulatedTimeoutMs:90000});
    const rows = text.trim().split(/\r?\n/).map(s => s.split(',').map(Number));
    assert.deepEqual(rows.map(row => row[1]), [3,2,4,2,1, 2,4,3,1, 4,3,1,3,2]);
    rows.forEach(([map, , status, , count, tank], i) => {
        assert.equal(map, i < 5 ? 1 : i < 9 ? 2 : 3);
        assert.equal(status,1);
        assert.equal(count,i + 1);
        assert.ok(tank > 0 && tank <= 1000);
    });
    assert.deepEqual(rows.at(-1), [3,2,1,4,14,1000,65718]);
});

test('flight log separates gross and tank-limited fuel and captures the range before the next leg',async t=>{
    const {text}=await runBasic(t,'marslander',`
PROCsetup:PROCnew:expedition%=TRUE:course%=1:PROCterrain
x=FNsite(1):fuel=86:vx=10:vy=-20:angle=5:PROCtouchdown(1)
PRINT flightGross%(0)=60 AND flightGain(0)=14 AND flightRange(0)=-1
x=FNsite(2):fuel=40:vx=11:vy=-20:angle=5:PROCtouchdown(2)
PRINT flightGross%(1)=50 AND flightGain(1)=50 AND flightMin(1)=230 AND flightRange(1)=300
PROCtouchdown(2)
PRINT flightGross%(2)=0 AND flightGain(2)=0 AND flightMin(2)=350 AND flightRange(2)=0
`);
    assert.deepEqual(text.trim().split(/\s+/),['-1','-1','-1']);
});
