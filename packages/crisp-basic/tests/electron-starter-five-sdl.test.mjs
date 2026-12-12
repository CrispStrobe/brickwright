// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

test('Fivefold SDL changes colours before and after a move and restores the human cursor', async t => {
    const {text} = await runSDL(t, 'gomoku', '', {main: true, keys: 'cyZ: cX/ucrQ'});
    assert.match(text, /You red dot[\s\S]*CPU white ring[\s\S]*You gold dot[\s\S]*CPU cyan ring/);
    assert.match(text, /Cell I9[\s\S]*Moves 2[\s\S]*You blue dot[\s\S]*CPU black ring/);
    assert.match(text, /Cell J10[\s\S]*Cell I9[\s\S]*Moves 0[\s\S]*Move taken back/);
    assert.match(text, /Move taken back[\s\S]*Classic[\s\S]*Fivefold board closed/);
});

test('Fivefold SDL renders a solid human piece and hollow computer piece in all three palettes', async t => {
    const backgrounds = new Set();
    for (let palette = 0; palette < 3; palette++) {
        const {frame} = await runSDL(t, 'gomoku', `
MODE 1
OFF
PROCsetup:PROCnew
PROCplace(6,8,1):PROCplace(7,8,2)
palette%=${palette}
PROCdraw
`, {capture: true});
        const width = frame.readInt32LE(18), height = frame.readInt32LE(22);
        assert.equal(frame.readUInt16LE(28), 24);
        const stride = (width * 3 + 3) & ~3;
        const sample = (x, y) => {
            const row = Math.floor(y * Math.abs(height) / 1024);
            const offset = frame.readUInt32LE(10) + (height > 0 ? row : -height - row - 1) * stride;
            return frame.readUIntLE(offset + Math.floor(x * width / 1280) * 3, 3);
        };
        const background = sample(50, 500);
        backgrounds.add(background);
        const y = 830 - 8 * 36, dot = 316 + 6 * 36, ring = 316 + 7 * 36;
        assert.notEqual(sample(dot, y), background);
        assert.equal(sample(ring, y), background);
        assert.notEqual(sample(ring + 10, y), background);
        assert.notEqual(sample(ring + 10, y), sample(dot, y));
    }
    assert.equal(backgrounds.size, 3);
});

test('Fivefold H explains an opening and lets the player accept or take it back', async t => {
    const {text} = await runSDL(t, 'gomoku', '', {main: true, keys: '1ah uq'});
    assert.match(text, /Cell I10[\s\S]*Cell J10[\s\S]*Hint: Control the centre\.[\s\S]*Moves 2[\s\S]*CPU: [\s\S]*Move taken back/);
});
