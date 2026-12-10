// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('Mars Courier exposes practice, manual takeover, survey and return to deliveries through real keys', async t => {
    const {text} = await runSDL(t, 'marslander', '', {main: true, keys: 'tptpsvhhvrQ'});
    assert.match(text, /Coast\. T: take control[\s\S]*Practice flight[\s\S]*SURVEY 1  0\/4/);
    assert.match(text, /V brakes drift to the white arrow[\s\S]*Stopping drift[\s\S]*T flies 3 legs[\s\S]*T: watch a flight/);
});

test('Mars Courier draws the three training reports and speed grades in full SDL', async t => {
    const {text} = await runSDL(t, 'marslander', `
MODE 1
PROCsetup:PROCnew
tutor%=TRUE:practice%=TRUE
FOR frame%=1 TO 1800
  prior%=status%
  PROCtick
  IF status%=1 AND prior%=0 PROCdraw
NEXT
`);
    assert.match(text, /SILK[\s\S]*Delivery \+3192\. Next leg soon[\s\S]*STEADY[\s\S]*ROUGH[\s\S]*Delivery \+753\. N: take off/);
});
