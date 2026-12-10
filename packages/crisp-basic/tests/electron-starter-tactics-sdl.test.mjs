// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('Tactics starts at setup, corrects a miss, reveals both threats, retries and returns to normal play', async t => {
    const {text} = await runSDL(t, 'gomoku', '', {main: true, keys: 'tav h trh utf1vq'});
    assert.match(text, /T tactics[\s\S]*Tactics 1\/6[\s\S]*Complete the broken four[\s\S]*Winning cells: \+ you[\s\S]*Try again/);
    assert.match(text, /Hint: Complete five[\s\S]*Solved 1\/6[\s\S]*Correct![\s\S]*Tactics 2\/6[\s\S]*Block the broken four/);
    assert.match(text, /Solved 2\/6[\s\S]*Move taken back[\s\S]*Tactics 3\/6[\s\S]*Wins: you 0[\s\S]*Winning cells/);
});

test('Bugzap Storm is reachable by keyboard and independent of ten tries', async t => {
    const {text} = await runSDL(t, 'bugzap', '', {main: true, keys: 'bhh3cbbq'});
    assert.match(text, /B storm[\s\S]*STORM Best[\s\S]*Storm: dodge[\s\S]*QUICK[\s\S]*TEN TRIES/);
    assert.match(text, /TEN TRIES[\s\S]*STORM Best[\s\S]*B normal[\s\S]*HIT RATE[\s\S]*Bugzap signed off/);
});

test('Bugzap shows when to move, when to stay clear and what ended the storm', async t => {
    const {text} = await runSDL(t, 'bugzap', `
MODE 1:OFF
PROCsetup:storm%=TRUE:PROCnew
REPEAT:PROCphysics(0.02):UNTIL stormPhase%=1
PROCdraw:PROCcontrol("X")
REPEAT:PROCphysics(0.02):UNTIL stormPhase%=2
PROCdraw:REPEAT:PROCphysics(0.02):UNTIL lost%
PROCdraw
`);
    assert.match(text, /DODGE NOW![\s\S]*Stay clear[\s\S]*CAUGHT BY A SPARK/);
});

test('Fivefold independently selects contrasting markers and carries both choices to the next board', async t => {
    const {text} = await runSDL(t, 'gomoku', '', {main: true, keys: 'do1cq'});
    assert.match(text, /You cyan dot[\s\S]*CPU white ring[\s\S]*You cyan dot[\s\S]*CPU red ring/);
    assert.match(text, /Moves 0[\s\S]*You red dot[\s\S]*CPU gold ring[\s\S]*Night/);
});

test('Fivefold switches opponents and previews both future wins before the first move', async t => {
    const {text} = await runSDL(t,'gomoku','',{main:true,keys:'llttthe q'});
    assert.match(text,/3 Tactician[\s\S]*1 Builder[\s\S]*2 Guard/);
    assert.match(text,/One block fails[\s\S]*Your wins 2[\s\S]*L10 J12[\s\S]*Solved 1\/6/);
});
