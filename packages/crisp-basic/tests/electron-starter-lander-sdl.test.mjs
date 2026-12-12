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

test('Mars trek shows the extra fuel rule, survey and restart in the real keyboard loop', async t => {
    const {text} = await runSDL(t, 'marslander', '', {main:true,keys:'ehhsreq'});
    assert.match(text,/TREK 1  0\/4[\s\S]*12 sites\. \+20 fuel per new site[\s\S]*SURVEY 2  0\/4[\s\S]*E: trek[\s\S]*TREK 1/);
});

for (const de of [false,true]) test('Landing lab explains route credit, drift, cap and bonuses without changing a flight · '+(de?'DE':'EN'),async t=>{
    const {text}=await runSDL(t,'marslander',`
MODE 1:PROCsetup:PROCnew:expedition%=TRUE:course%=1:PROCterrain
lastlandx=FNsite(1):visited%=1:deliveries%=1:seen%(1)=TRUE:mindistance=230
fuel=86:score%=400:paused%=TRUE
PROCmissionLab
PRINT "BACK ";paused%;",";score%;",";fuel;",";historyCount%;",";visited%;",";mindistance`,{
        keys:'12\x8a\x8b'+'\x89'.repeat(12)+'rfffm',de
    });
    assert.match(text,de?/Kein Auftrag[\s\S]*Angebot 60   Getankt 14[\s\S]*Verfallen 46[\s\S]*Angebot 50[\s\S]*Absturz![\s\S]*Angebot 60   Getankt 44/:
        /No delivery[\s\S]*Fuel offered 60   Kept 14[\s\S]*Overflow 46[\s\S]*Fuel offered 50[\s\S]*Crash![\s\S]*Fuel offered 60   Kept 44/);
    assert.match(text,/BACK -1,400,86,0,1,230/);
});
