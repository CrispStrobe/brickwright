// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';
import {suiteRoot} from './helpers/electron-starter.mjs';

const [left, right, down, up] = [136,137,138,139].map(n => String.fromCharCode(n));

test('ISLAND SDL solves all three wave experiments with the real controls', async t => {
    const keys = 'PWH CN\r' + down.repeat(2) + '\r' + right.repeat(8) + '\r+++' + left.repeat(4) + '\rQ';
    const {text} = await runSDL(t, 'island', '', {main:true, keys});
    assert.match(text, /WAVE LAB[\s\S]*gold[\s\S]*Aim for 24/);
    assert.match(text, /Period 6\.40s[\s\S]*Length 480   Speed 75/);
    assert.match(text, /Length 720   Speed 150[\s\S]*All 3 solved!/);
});

test('ISLAND SDL German sailing help, undo, docking and current forecast respond to real arrows', async t => {
    const dict = JSON.parse(await readFile(new URL('de/island.json', suiteRoot), 'utf8'));
    const moves = {L:left, R:right, D:down, U:up};
    const keys = 'SH G' + right + 'U' + 'RRRUURRRRDDDRRRRUURD'.replace(/[LRDU]/g, d => moves[d]) + '\r' + right + 'Q';
    const {text} = await runSDL(t, 'island', 'PROCmain', {
        keys, transformDefinitions: s => germanStarterSource(s,'island',dict)
    });
    assert.match(text, /SEGELSCHULE[\s\S]*Versuche rechts\. Züge zum Ziel 5[\s\S]*Ein Zug zurück/);
    assert.match(text, /Am Steg![\s\S]*Kurs 2\/3[\s\S]*Links\/Rechts 1 hoch/);
});

test('ISLAND SDL the float moves a full amplitude after one quarter period', async t => {
    const captures = await Promise.all(['', 'PROCwaveKey("N")'].map(action => runSDL(t,'island',`
MODE 9:OFF:PROCislandScene
PROCislandControl("W")
${action}
PROCislandSea(islandTick%)
`, {capture:true})));
    const colourAt = (frame, y) => {
        const start = frame.readUInt32LE(10), height = frame.readInt32LE(22);
        const row = height > 0 ? y : 511-y;
        return frame.readUIntLE(start + (row * 640 + 80)*3,3);
    };
    // x = 160 graphics units. The float centre drops 48 units (24 pixels).
    assert.equal(colourAt(captures[0].frame,140),0xebf3f8);
    assert.notEqual(colourAt(captures[0].frame,116),0xebf3f8);
    assert.equal(colourAt(captures[1].frame,116),0xebf3f8);
});
