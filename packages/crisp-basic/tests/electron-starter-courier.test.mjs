// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

async function drive(t, program) {
    const r = await runBasic(t, 'dodgems', program, {emulatedTimeoutMs: 60000});
    return r.text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));
}

// These are inputs, not saved positions. Press each letter then J. A lower
// case i or o means select speed 4 before the shift, capitals use 5.
// The same routes should also work using N one step at a time.
const streets = [
    'WDDDWWAAASDDDSSAAWWWDSSSAAWW', 'WDDSAWWDDWAAASDWDSSDWSSAAAWW',
    'DDDWWWAASASDWDSDWAWAASSSDWDS', 'DDDWWWAASASDDDWAASSDWWWAASSS',
    'WDSDWAWWDDSAAAWDDSSDWSSAAAWW', 'DDDWWAAASDWWDSSDWWAAASSSDWDS',
    'DDDWWWAASASDDDWAASSDWWWAASSS', 'WDSDWAWAWDDSAWDDSASDWSSAAAWW'
];
const rings = [
    ...Array(3).fill('KioiOKKOioiOO'), ...Array(4).fill('KIIOIoIOIIoio'), 'KiOOIOiOIOOio'
];

for (const [name, routes, points, steps] of [
    ['streets', streets, 112, 1142], ['rings', rings, 140, 1304]
]) {
    test(`Courier ${name}: clear boards 1-8 twice with the live rival and check every prediction`, async t => {
        const trace = await drive(t, `
PROCsetup:PROCnew:paused%=TRUE
${name === 'rings' ? 'PROCcontrol("T")' : ''}
DIM plans$(8)
${routes.map((path, i) => `plans$(${i+1})="${path}"`).join('\n')}
FOR pass%=1 TO 2
  PROCcontrol("R"):PROCcontrol("P")
  ok%=TRUE:count%=0
  FOR boardNo%=1 TO 8
    path$=plans$(boardNo%)
    FOR letter%=1 TO LEN(path$)
      command$=MID$(path$,letter%,1)
      IF command$="i" OR command$="o" THEN PROCcontrol("4") ELSE PROCcontrol("5")
      PROCcontrol(command$)
      IF pass%=1 THEN
        PROCcontrol("J")
      ELSE
        REPEAT
          PROCforecast:PROCcontrol("N"):count%+=1
          IF level%=boardNo% AND (redX%<>ex% OR redY%<>ey% OR hazard%<>lost%) ok%=FALSE
        UNTIL FNdecision OR lost% OR level%<>boardNo% OR count%>1500
      ENDIF
      IF lost% OR NOT paused% OR (tick%>0 AND NOT FNdecision) ok%=FALSE
    NEXT
    PRINT level%;",";score%;",";FNstyle;",";remaining%;",";history%;",";ok%
  NEXT
  PRINT best%;",";count%
NEXT`);
        const boards = routes.map((_, i) => [i+2, points*(i+1), i<2 ? 2 : 3, points-1, 0, -1].join(','));
        assert.deepEqual(trace, [...boards, `${points*8},0`, ...boards, `${points*8},${steps}`]);
    });
}

test('Courier: distinguish greedy, road-distance and interception decisions from the same approaches', async t => {
    const trace = await drive(t, `
PROCsetup:rings%=TRUE:PROCnew:tick%=12
px%=16:py%=0
ex%=18:ey%=6:ed%=3:PROCrival
PRINT ed%
ex%=18:ey%=6:ed%=3:opponent%=2:PROCrival
PRINT ed%;",";hops%(18,7);",";hops%(19,6)
rings%=FALSE:PROCnew
px%=6:py%=4:pd%=0:want%=0:tick%=10
ex%=12:ey%=0:ed%=2:PROCrival
PRINT ed%;",";aimX%;",";aimY%
ex%=12:ey%=0:ed%=2:opponent%=3:PROCrival
PRINT ed%;",";aimX%;",";aimY%
PRINT px%;",";py%;",";pd%;",";want%;",";tick%
want%=1:ex%=12:ey%=0:ed%=2:PROCrival
PRINT aimX%;",";aimY%;",";want%;",";tick%
`);
    // Cutting inward looks close, yet requires 21 road steps instead of 7.
    // On streets, changing the queued turn alters the six-step prediction.
    assert.deepEqual(trace, ['2', '3,21,7', '2,6,4', '1,12,4', '6,4,0,0,10', '6,10,1,10']);
});

test('Courier: forecast an edge swap, retry before the crash and choose another exit', async t => {
    const trace = await drive(t, `
PROCsetup:PROCnew
px%=6:py%=0:tick%=1:ex%=7:ey%=0:ed%=2
PROCforecast
PRINT hazard%;",";redX%;",";ex%;",";score%;",";history%;",";lost%
PROCcontrol("J")
PRINT lost%;",";tick%;",";score%;",";history%
PROCcontrol("U")
PRINT lost%;",";tick%;",";px%;",";ex%;",";paused%;",";practice%
PROCcontrol("W"):PROCcontrol("N")
PRINT lost%;",";px%;",";py%;",";score%;",";best%
`);
    assert.deepEqual(trace, ['-1,6,7,0,0,0','-1,2,0,1','0,1,6,7,-1,-1','0,6,1,1,0']);
});

test('Courier: restore a bridge decision, queue while locked and swap to a shorter crossing', async t => {
    const trace = await drive(t, `
PROCsetup:PROCnew:paused%=TRUE
PROCcontrol("T"):PROCcontrol("J"):PROCcontrol("4"):PROCcontrol("I")
PROCcontrol("N"):PROCcontrol("9"):PROCcontrol("O")
PRINT crossing%;",";FNnextLane;",";shift%;",";score%
PROCcontrol("J")
PRINT lane%;",";px%;",";py%;",";FNnextLane;",";tick%;",";score%
PROCcontrol("U")
PRINT speed%;",";px%;",";py%;",";shift%;",";lane%;",";tick%;",";score%;",";remaining%
PRINT dot%(9,0);",";dot%(9,1);",";dot%(9,2);",";dot%(14,6)
PROCcontrol("5"):PROCcontrol("J")
PRINT lane%;",";px%;",";py%;",";score%;",";best%;",";practice%
PROCcontrol("U"):PROCcontrol("U")
PRINT score%;",";remaining%;",";ex%;",";ey%;",";history%;",";best%
`);
    assert.deepEqual(trace, ['3,2,-1,10','2,14,6,1,20,20','4,9,0,1,0,9,9,130',
        '0,1,1,1','1,16,6,22,20,-1','0,139,17,12,0,20']);
});

test('Courier: solo, bounded history, help freeze, practice records and return to campaign', async t => {
    const trace = await drive(t, `
PROCsetup:PROCnew:paused%=TRUE
PROCcontrol("T"):PROCcontrol("V")
FOR i%=1 TO 12:PROCcontrol("J"):NEXT
PRINT tick%;",";history%;",";score%;",";best%;",";FNstyle;",";lost%
FOR i%=1 TO 9:PROCcontrol("U"):NEXT
PRINT tick%;",";history%;",";score%;",";remaining%
PROCcontrol("h"):PROCcontrol("N"):PROCcontrol("J"):PROCcontrol("V"):PROCcontrol("T"):PROCcontrol("R")
PRINT tick%;",";opponent%;",";help%;",";paused%;",";score%
PROCcontrol("h")
FOR i%=1 TO 3
  PROCcontrol("v"):PROCcontrol("n")
  PRINT FNstyle;",";practice%;",";score%;",";best%
NEXT
`);
    assert.deepEqual(trace, ['174,8,59,0,0,0','54,0,54,85','54,1,-1,-1,54',
        '2,-1,1,0','3,-1,1,0','1,0,1,1']);
});

test('Courier: brake, cancel turns, stop at street ends and keep repeated stalls out of history', async t => {
    const trace = await drive(t, `
PROCsetup:PROCnew:paused%=TRUE
PROCcontrol("J"):PROCcontrol("7")
PRINT px%;",";py%;",";FNsteer
PROCcontrol("B"):PROCcontrol("W"):PRINT FNsteer
PROCcontrol("K"):PRINT FNsteer
PROCcontrol("J"):PROCcontrol("J")
FOR i%=1 TO 4:PROCcontrol("J"):NEXT
PRINT px%;",";py%;",";tick%;",";history%;",";score%
PROCcontrol("U"):PRINT px%;",";py%;",";tick%;",";history%
`);
    assert.deepEqual(trace, ['6,0,1','1','0','18,0,22,4,18','18,0,18,3']);
});

test('Courier: all 324 bridge choices, including clamps, locked speed changes and next-side queues', async t => {
    const trace = await drive(t, `
PROCsetup:rings%=TRUE:opponent%=1
DIM targetLane%(2,2,1)
REM Rows are origin lanes. Columns are out, keep and in.
targetLane%()=0
FOR origin%=0 TO 2
  targetLane%(origin%,1,0)=origin%:targetLane%(origin%,1,1)=origin%
  targetLane%(origin%,2,0)=2:targetLane%(origin%,2,1)=2
NEXT
targetLane%(0,2,1)=1:targetLane%(2,0,1)=1
cases%=0:ok%=TRUE
FOR side%=0 TO 3
  FOR origin%=0 TO 2
    FOR request%=0 TO 2
      FOR pace%=1 TO 9
        PROCnew:lane%=origin%
        px%=9+(9-2*lane%)*dx%(side%):py%=6+(6-2*lane%)*dy%(side%)
        pd%=FNalong(px%,py%,lane%):tick%=1
        PROCcontrol(STR$(pace%)):PROCcontrol(MID$("OKI",request%+1,1))
        goal%=targetLane%(origin%,request%,ABS(pace%>4))
        IF FNnextLane<>goal% ok%=FALSE
        PROCcontrol("N")
        IF NOT FNroad(px%,py%) ok%=FALSE
        PROCcontrol(STR$(10-pace%)):PROCcontrol("O")
        PROCcontrol("J")
        following%=(side%+1) MOD 4
        IF lane%<>goal% OR NOT FNdecision OR shift%<>-1 ok%=FALSE
        IF px%<>9+(9-2*goal%)*dx%(following%) OR py%<>6+(6-2*goal%)*dy%(following%) ok%=FALSE
        cases%+=1
      NEXT
    NEXT
  NEXT
NEXT
PRINT cases%;",";ok%
`);
    assert.deepEqual(trace, ['324,-1']);
});

test('Traffic lab: compare rivals with the same steering, then play each forecast for real', async t => {
    const trace = await drive(t, `
PROCsetup
FOR shape%=0 TO 1
  rings%=(shape%=1):ok%=TRUE
  FOR board%=1 TO 9
    FOR rival%=1 TO 3
      opponent%=1:PROCnew:level%=board%:PROCdistrict:paused%=TRUE
      PROCcontrol("J"):PROCcontrol("L")
      IF rings% THEN PROCcontrol("I") ELSE PROCcontrol("W")
      shown%=rival%:PROCcompare
      IF testing% OR NOT paused% OR tick%<>parcels% OR history%<>1 OR lost% ok%=FALSE
      PROCcontrol("L"):opponent%=0:testing%=rival%
      FOR stepNo%=0 TO 16
        IF stepNo%>0 AND NOT lost% PROCcontrol("N")
        IF px%<>trail%(stepNo%,0) OR py%<>trail%(stepNo%,1) ok%=FALSE
        IF ex%<>trail%(stepNo%,2) OR ey%<>trail%(stepNo%,3) ok%=FALSE
        IF lost%<>(impact%(rival%)>0 AND stepNo%>=impact%(rival%)) ok%=FALSE
      NEXT
    NEXT
  NEXT
  PRINT ok%
NEXT
`);
    assert.deepEqual(trace, ['-1','-1']);
});

test('Traffic lab: cancelling a board keeps the drive, starting practice protects records', async t => {
    const trace = await drive(t, `
PROCsetup:PROCnew:PROCcontrol("J")
PROCcontrol("L"):PROCcontrol("8"):PROCcontrol("L")
PRINT level%;",";tick%;",";best%;",";history%;",";practice%
PROCcontrol("L"):PROCcontrol("8"):PROCcontrol(CHR$(13))
PRINT level%;",";practice%;",";best%;",";history%;",";tick%;",";compare%
PROCcontrol("L"):PROCcompare
FOR i%=1 TO 3:PRINT redSteps%(i%);",";closest%(i%);",";impact%(i%):NEXT
PROCcontrol("L"):PROCcontrol("J"):PROCcontrol("J")
PRINT score%>best% AND best%=6 AND practice% AND paused%
PROCcontrol("R")
PRINT level%=1 AND NOT practice% AND best%=6
`);
    assert.deepEqual(trace, ['1,6,6,1,0','8,-1,6,0,0,0','16,12,0','16,2,0','16,6,0','-1','-1']);
});

for (const de of [false, true]) {
    test(`Traffic lab ${de ? 'de' : 'en'}: scrub, locate a split and branch at the next bridge`, async t => {
        const {text} = await runBasic(t, 'dodgems', `
PROCsetup:PROCnew:paused%=TRUE
PROCcontrol("T"):PROCcontrol("J"):PROCcontrol("I"):PROCcontrol("L")
PROCcontrol("n"):PRINT frame%
PROCcontrol("0"):PROCcontrol("b"):PRINT frame%
PROCcontrol("j"):PRINT frame%
PROCcontrol("J"):PRINT frame%
PROCcontrol("f"):PRINT frame%;",";split%;",";turnHere%(frame%)
FOR j%=0 TO split%-1
  IF pathCell%(j%,1)<>pathCell%(j%,2) OR pathCell%(j%,2)<>pathCell%(j%,3) PRINT "premature split"
NEXT
PRINT pathCell%(frame%,1)<>pathCell%(frame%,3)
PROCcontrol("B"):PRINT frame%
PROCcontrol("N"):PROCcontrol("V"):PROCcontrol("v")
PRINT frame%;",";shown%;",";tick%;",";score%;",";history%;",";best%;",";practice%
PROCcontrol("e")
PRINT compare%;",";paused%;",";practice%;",";FNstyle;",";tick%;",";score%;",";best%
PRINT px%;",";py%;",";lane%;",";FNdecision
PROCcontrol("O"):PROCcontrol("N"):PRINT crossing%;",";FNnextLane
PROCcontrol("U"):PRINT tick%;",";lane%;",";score%;",";best%
`, {de, emulatedTimeoutMs: 60000});
        assert.deepEqual(text.trim().split(/\r?\n/).map(row => row.replace(/\s/g, '')), [
            '16','0','13','0','13,13,-1','-1','12','13,3,9,9,1,9,0',
            '0,-1,-1,3,22,22,9','16,6,1,-1','1,0','22,1,22,9'
        ]);
    });
}

test('Traffic lab: rehearse every rival on both maps with live pickups and a stop before impact', async t => {
    const trace = await drive(t, `
PROCsetup
FOR shape%=0 TO 1
  rings%=(shape%=1):ok%=TRUE:stops%=0
  FOR board%=1 TO 9
    FOR rival%=1 TO 3
      best%=0:opponent%=0:PROCnew:level%=board%:PROCdistrict:paused%=TRUE
      PROCcontrol("J"):PROCcontrol("L")
      IF rings% THEN PROCcontrol("I") ELSE PROCcontrol("W")
      shown%=rival%:PROCcontrol("0"):PROCcontrol("R"):PROCcompare
      goal%=16
      IF impact%(shown%)>0 goal%=impact%(shown%)-1:stops%+=1
      start%=tick%:points%=score%:before%=remaining%
      PROCcontrol("E")
      IF lost% OR compare% OR NOT practice% OR NOT paused% OR FNstyle<>rival% ok%=FALSE
      IF tick%<>start%+goal% OR best%<>points% OR remaining%<>before%+points%-score% ok%=FALSE
      IF px%<>trail%(goal%,0) OR py%<>trail%(goal%,1) ok%=FALSE
      IF ex%<>trail%(goal%,2) OR ey%<>trail%(goal%,3) ok%=FALSE
      IF goal%<16 THEN
        PROCforecast
        IF NOT hazard% ok%=FALSE
      ENDIF
    NEXT
  NEXT
  PRINT ok%;",";stops%>0
NEXT
`);
    assert.deepEqual(trace, ['-1,-1','-1,-1']);
});

test('Traffic lab: skip stalled repeats, keep a missing split inert and stop at the district boundary', async t => {
    const trace = await drive(t, `
PROCsetup:PROCnew:paused%=TRUE
PROCcontrol("J"):PROCcontrol("W"):PROCcontrol("L")
PROCcontrol("B"):PROCcontrol("F"):PRINT frame%;",";split%
FOR i%=1 TO 5:PROCcontrol("J"):PRINT frame%:NEXT
PROCcontrol("L"):PROCnew
remaining%=1:PROCcontrol("L"):PROCcontrol("E")
PRINT level%;",";score%;",";best%;",";tick%;",";paused%;",";practice%
PROCcontrol("R"):PRINT rehearse%;",";practice%;",";level%
`);
    assert.deepEqual(trace, ['15,0','0','4','8','12','0','2,2,6,0,-1,-1','0,0,1']);
});
