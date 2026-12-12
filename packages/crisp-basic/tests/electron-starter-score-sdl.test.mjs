// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('PIANO edits a phrase, runs a selected loop and completes an ear test through the SDL entry point', async t => {
    const {text} = await runSDL(t, 'piano', '', {main: true,
        keys: 'ASD1\x89R R4G5516\x89\x897\r3AS G3Q'});
    assert.match(text, /Insert 2[\s\S]*Replace 3[\s\S]*Note G4[\s\S]*Loop  1-4  \* 1-3/);
    assert.match(text, /PLAY BY EAR[\s\S]*Rest here. Press Space.[\s\S]*Correct 3\/3[\s\S]*Misses 1[\s\S]*Phrase complete!/);
    assert.match(text, /Phrase complete![\s\S]*Replace 3  1-4  \* 1-3/);
});

test('PIANO German exercise explains hints and returns to the original recording', async t => {
    const {text} = await runSDL(t, 'piano', '', {
        main: true, keys: 'JA3A\bJA3Q',
        de: true
    });
    assert.match(text, /NACH GEHÖR[\s\S]*Versuch es höher[\s\S]*Achte auf H4/);
    assert.match(text, /Richtig 2\/2[\s\S]*Fehler 1    Tipps 1[\s\S]*Geschafft![\s\S]*2\/96/);
});
