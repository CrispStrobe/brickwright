// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('CLOCK teaches both directions, scores all six rounds and restores the digital view', async t => {
    const {text} = await runSDL(t, 'clock', '', {main:true,
        keys:'\r2L2460\r0915\r 1435\r H1315\r 0547\r 1853\r 0025\r LQ'});
    assert.match(text, /Use 0000 to 2359[\s\S]*Correct![\s\S]*Read the dial[\s\S]*25 minutes later/);
    assert.match(text, /20 minutes earlier[\s\S]*37 minutes later[\s\S]*First try\s+6 \/ 6[\s\S]*MINUTES/);
});

test('INTRO first steps can be backed out of at the next file', async t => {
    const {text} = await runSDL(t, 'intro', '', {main:true, keys:'GH1SQ MQQ\r'});
    assert.match(text, /Who stops the tape[\s\S]*Press S[\s\S]*Practise now[\s\S]*Next file[\s\S]*CASSETTE TOUR/);
});
