// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

const lines = result => result.text.trim().split(/\r?\n/).map(line => line.replace(/\s/g, ''));

test('patterns cycles eight families and closes all four new curves within the paper', async t => {
    const result = await runBasic(t, 'patterns', `
PROCpatternInit
PROCpatternControl("3"):PROCpatternControl("4")
FOR i%=1 TO 8
  PROCpatternControl("f")
  PROCpatternControl("D")
  PRINT patternFamily%;",";FNpatternFamily$;",";patternTurn%;",";patternRipple%
  IF patternGroups%<>160 OR patternBatches%<>10 OR patternPair$<>"" ERROR 100,"Preset"
  IF patternFamily%>=5 THEN
    FOR patternTurn%=1 TO 30 STEP 29
      FOR patternRipple%=1 TO 30 STEP 29
        PROCcurvePoint(0):x0=patternX:y0=patternY
        FOR n%=1 TO 160
          PROCcurvePoint(n%)
          IF ABS(patternX)>318.001 OR ABS(patternY)>318.001 ERROR 100,"Outside"
        NEXT
        IF ABS(patternX-x0)+ABS(patternY-y0)>0.001 ERROR 100,"Open curve"
      NEXT
    NEXT
  ENDIF
NEXT
`);
    assert.deepEqual(lines(result), ['5,Lissajous,3,2', '6,Rose,1,5', '7,Twinwheels,2,7',
        '8,Chordwheel,2,1', '1,Pinwheel,7,9', '2,Braids,7,9', '3,Petals,7,9', '4,Fans,7,9']);
});

test('patterns swaps a paused fan and an altered curve, with undo and a replacement bookmark', async t => {
    const result = await runBasic(t, 'patterns', `
PROCpatternInit
PROCpatternControl("B")
PRINT patternNotice$
PROCpatternControl("0"):PROCpatternControl("7")
patternGroups%=17:phase=patternPhase:colour%=patternPalette%
PROCpatternControl("S"):PROCpatternControl("J")
PRINT patternPair$;",";patternPalette%<>colour%;",";patternGroups%;",";patternPaused%
PROCpatternControl("F"):PROCpatternControl("J")
PRINT patternFamily%;",";patternTurn%<>3 OR patternRipple%<>2;",";patternGroups%
PROCpatternControl("D"):PROCpatternControl("M")
PROCpatternControl("V"):PROCpatternControl("B")
PRINT patternPair$;",";patternPhase=phase;",";patternGroups%;",";patternBatches%;",";patternPaused%;",";patternFull%
PROCpatternControl("u"):PROCpatternControl("s")
PRINT patternGroups%;",";patternBatches%
FOR i%=1 TO 20:PROCpatternControl("U"):NEXT
PRINT patternGroups%;",";patternBatches%
PROCpatternControl("B")
PRINT patternPair$;",";patternGroups%;",";patternBatches%
`);
    assert.deepEqual(lines(result), ['SavefirstwithS', '07,-1,0,0', '5,-1,0', '07,-1,17,2,-1,-1',
        '16,1', '0,0', '07,16,1']);
});

test('planets measures disc overlap continuously and stops on the first tick of each new contact', async t => {
    const result = await runBasic(t, 'planets', `
PROCplanetsInit
PRINT FNmoonOverlap(0);",";FNmoonOverlap(148);",";FNmoonOverlap(292);",";FNmoonOverlap(344)
last=1
FOR d%=1481 TO 2919
  now=FNmoonOverlap(d%/10)
  IF now<=0 OR now>=last ERROR 100,"Area should decrease"
  last=now
NEXT
FOR planetTilt%=0 TO 40 STEP 5
  planetTick%=4799
  FOR i%=1 TO 8
    was%=planetTick%:state%=FNmoonContact(was%)
    PROCplanetsControl("j")
    IF NOT planetPaused% OR FNmoonContact(planetTick%)=state% ERROR 100,"No contact"
    REPEAT
      IF FNmoonContact(was%)<>state% ERROR 100,"Skipped contact"
      was%=(was%+1) MOD 4800
    UNTIL was%=planetTick%
    PROCmoonUpdate(planetTick%)
    IF (FNmoonContact(planetTick%)=2 AND moonDepth<0)<>moonHidden% ERROR 100,"Occlusion"
  NEXT
NEXT
PRINT "contacts"
`);
    assert.deepEqual(lines(result), ['1,1,0,0', 'contacts']);
});

test('planets preserves distances, Kepler period ratios and energy under tilt and eccentricity changes', async t => {
    const result = await runBasic(t, 'planets', `
PROCplanetsInit
PROCplanetsControl("v")
FOR body%=1 TO 4
  PROCplanetsControl(STR$(body%))
  ratio=planetRadius(body%)^3/planetPeriod%(body%)^2
  IF ABS(ratio-440^3/4800^2)>0.00001 ERROR 100,"Period"
  FOR e%=0 TO 5
    IF planetE%(body%)<>e% ERROR 100,"Eccentricity"
    FOR planetSlant%=0 TO 4
      FOR sample%=0 TO 4800 STEP 113
        PROCorbitAt(body%,sample%)
        dist=SQR((orbitX-640)^2+(orbitY-492)^2+orbitDepth^2)
        IF ABS(dist-orbitRange)>0.001 ERROR 100,"Projection"
        IF orbitY<316 OR orbitY>756 OR orbitX<200 OR orbitX>1080 ERROR 100,"Clipping"
        energy=orbitVelocity^2/2-(2*PI*100)^2*ratio/orbitRange
        IF ABS(energy+(2*PI*100)^2*ratio/(2*planetRadius(body%)))>0.001 ERROR 100,"Energy"
      NEXT
    NEXT
    PROCplanetsControl("E")
  NEXT
  PRINT planetE%(body%)
NEXT
`);
    assert.deepEqual(lines(result), ['0', '0', '0', '0']);
});

test('planets keeps four independent shapes and pauses at both turning points, including after help', async t => {
    const result = await runBasic(t, 'planets', `
PROCplanetsInit
PROCplanetsControl("H"):PROCplanetsAdvance(75)
PROCplanetsControl("V"):PROCplanetsControl("E"):PROCplanetsAdvance(55)
PRINT planetTick%;",";planetView%;",";planetE%(1);",";planetHelp%
PROCplanetsControl("H"):PROCplanetsAdvance(4799)
FOR body%=1 TO 4
  PROCplanetsControl(STR$(body%))
  FOR i%=1 TO 5:PROCplanetsControl("e"):NEXT
  PROCplanetsControl("a"):PROCplanetsUpdate(planetTick%)
  IF planetTick%>=4800 OR NOT planetPaused% ERROR 100,"Jump"
  closest=planetRange(body%):fast=planetVelocity(body%)
  PROCplanetsControl("f"):PROCplanetsUpdate(planetTick%)
  IF ABS(planetRange(body%)-3*closest)>0.001 OR ABS(fast-3*planetVelocity(body%))>0.001 ERROR 100,"Turning points"
NEXT
PRINT planetE%(1);planetE%(2);planetE%(3);planetE%(4)
PRINT INT(planetRange(4));",";INT(planetVelocity(4)+0.5);",";planetTick%
`);
    assert.deepEqual(lines(result), ['0,0,0,-1', '5555', '660,33,2400']);
});
