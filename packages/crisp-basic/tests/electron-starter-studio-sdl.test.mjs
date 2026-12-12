// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

async function picture(t, keys) {
    const {frame} = await runSDL(t, 'sketch', '', {main: true, capture: true, keys: keys + 'Q'});
    const width = frame.readInt32LE(18), height = frame.readInt32LE(22), offset = frame.readUInt32LE(10);
    assert.equal(width, 640);
    assert.equal(Math.abs(height), 512);
    assert.equal(frame.readUInt16LE(28), 24);
    return (x, y) => frame.readUIntLE(offset + ((height > 0 ? y : 511 - y) * width + x) * 3, 3);
}

test('sketch SDL: a mirrored bucket reaches all four panes, preserving the dividers and the outside', async t => {
    const panes = 'rrr++6tkkk\r8nn5g\r';
    const at = await picture(t, panes + 'r2euycuhx');
    const black = at(160, 160), cyan = at(320, 288), pink = at(338, 258);
    assert.equal(new Set([black, cyan, pink]).size, 3);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        assert.equal(at(320 + sx * 10, 240 + sy * 72), pink);
        assert.equal(at(320 + sx * 72, 240 + sy * 10), pink);
        assert.equal(at(320 + sx * 60, 240 + sy * 60), black);
        assert.equal(at(320 + sx * 11, 240), cyan);
        assert.equal(at(320, 240 + sy * 11), cyan);
    }
});

test('sketch SDL: a seed on ink does not flood an adjacent region or overwrite the frame', async t => {
    const at = await picture(t, '++6bkkk\r8ss2g\r');
    // Right edge at x=416, cursor at y=272.
    const black = at(10, 240), cyan = at(320, 272);
    assert.notEqual(cyan, black);
    assert.equal(at(416, 272), cyan);
    for (const x of [25, 319, 321, 415, 417, 615]) assert.equal(at(x, 272), black, 'x=' + x);
    const outside = await picture(t, '4g\r');
    const blue = outside(320, 240);
    assert.notEqual(blue, black);
    assert.equal(outside(25, 74), blue);
    assert.equal(outside(615, 407), blue);
    assert.equal(outside(24, 240), cyan);
    assert.equal(outside(23, 240), black);
    assert.equal(outside(320, 409), black);
});

test('sketch SDL: a cancelled flood and an undone broad eraser leave the original picture intact', async t => {
    const drawing = '++6bkkk\r8nn2g\r';
    const before = await picture(t, drawing);
    const after = await picture(t, drawing + '8nnn3grhxree0lkkk\ru5g');
    const green = before(340, 288);
    assert.notEqual(before(319, 288), green);
    assert.notEqual(before(320, 288), green);
    assert.equal(before(415, 302), green);
    for (let y = 72; y <= 408; y++) for (let x = 24; x <= 616; x++) {
        if (before(x, y) !== after(x, y)) assert.fail(`Unexpected change at ${x},${y}`);
    }
});

test('sketch SDL: rounded strokes, dots and solid triangles survive tool changes and redo', async t => {
    const at = await picture(t, '++ee4d8d2\r8d5tk \ru3ey');
    const black = at(160, 160), blue = at(330, 240), green = at(384, 240), pink = at(420, 244);
    assert.equal(new Set([black, blue, green, pink]).size, 4);
    assert.equal(at(330, 245), blue);
    assert.equal(at(355, 240), blue);
    assert.equal(at(384, 244), green);
    assert.equal(at(384, 248), black);
    assert.equal(at(440, 260), black);
});
