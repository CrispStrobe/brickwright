// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runBasic} from './helpers/electron-starter.mjs';

async function check(t, id, body) {
    const {text} = await runBasic(t, id, 'PROCsetup\n' + body);
    return text.trim().split(/\r?\n/).map(s => s.replaceAll(' ', ''));
}

test('flight log retains three practice deliveries, a crash and an unrewarded return across restarts', async t => {
    assert.deepEqual(await check(t, 'marslander', `
PROCnew:tutor%=TRUE:practice%=TRUE
FOR frame%=1 TO 1800:PROCtick:NEXT
FOR i%=0 TO 2
  PRINT flightSite%(i%);",";flightAward%(i%);",";flightTotal%(i%);",";flightPractice%(i%)
NEXT
PROCnew:y=187:vy=-90:PROCphysics(0.1):PROCphysics(0.1)
PRINT historyCount%=4 AND flightStatus%(3)=2 AND flightDown(3)>90 AND flightGain(3)=0 AND flightReason$(3)=crash$
PROCnew:y=187:vy=-10:fuel=91:PROCphysics(0.1)
PRINT flightStatus%(4)=1 AND flightFuel(4)=91 AND flightGain(4)=9 AND flightSite%(4)=1
PROCtakeoff:y=187:vy=-10:thrusttime=0:PROCphysics(0.1)
PRINT flightStatus%(5)=3 AND flightAward%(5)=0 AND flightGain(5)=0 AND flightRun%(5)=3
`), ['1,3192,3192,-1', '2,2838,6030,-1', '1,753,6783,-1', '-1', '-1', '-1']);
});

test('flight log rotates after twelve contacts and separates the map reward from speed points', async t => {
    assert.deepEqual(await check(t, 'marslander', `
FOR i%=1 TO 13
  PROCsurvey
  x=FNsite(1):y=FNground(x)+17:vx=0:vy=-10:fuel=20
  PROCphysics(0.1)
NEXT
PRINT historyCount%=13 AND flightRun%(0)=13 AND flightRun%(1)=2 AND flightGain(0)=40
PRINT flightAward%(0)=500+FNreward(flightDown(0),flightDrift(0),flightTilt(0))
`), ['-1', '-1']);
});

test('Bugzap log distinguishes hit bonuses, unearned value on a miss and interrupted shots at restart or loss', async t => {
    assert.deepEqual(await check(t, 'bugzap', `
storm%=TRUE:PROCnew
bugx=640:bugy=500:bugspeed=0:launcher=640:dropBonus%=10:dodgeBonus%=20
PROCfire:bolty=400:PROCphysics(0.3)
PRINT tryNumber%(0)=1 AND tryResult%(0)=1 AND tryTotal%(0)=55 AND tryDrop%(0)=10 AND tryDodge%(0)=20
bugx=140:bugspeed=0:PROCfire:boltx=1000:bolty=934:PROCphysics(0.02)
PRINT tryResult%(1)=0 AND tryTotal%(1)=55 AND tryRunBonus%(1)=5 AND tryDrop%(1)=0 AND dropBonus%=5
PROCfire:storm%=FALSE:PROCdifficulty(3)
PRINT tryResult%(2)=2 AND tryLevel%(2)=2 AND tryMode%(2)=2 AND tryTotal%(2)=55
PROCfire:bugx=130:bugy=200:PROCphysics(0.02)
PROCnew
PRINT historyCount%=4 AND tryResult%(3)=2 AND tryLevel%(3)=3 AND tryMode%(3)=0
`), ['-1', '-1', '-1', '-1']);
});

test('Bugzap records all ten tries per game and retains the last 24 results in order', async t => {
    assert.deepEqual(await check(t, 'bugzap', `
challenge%=TRUE
FOR game%=1 TO 3
  PROCnew
  FOR attempt%=1 TO 10
    bugx=140:bugspeed=0:PROCfire:boltx=1000:bolty=934:PROCphysics(0.02)
  NEXT
  PRINT finished% AND marks$="----------" AND historyCount%=10*game%
NEXT
PRINT tryNumber%(6)=7 AND tryRun%(6)=1 AND tryNumber%(5)=10 AND tryRun%(5)=3
`), ['-1', '-1', '-1', '-1']);
});
