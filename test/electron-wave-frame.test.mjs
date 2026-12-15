// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {biorhythmsInputPixels} from './helpers/electron-wave-frame.mjs';

const black = [0, 0, 0, 255];
const yellow = [255, 255, 0, 255];
const put = (frame, x, y, color) => frame.data.set(color, (y * frame.width + x) * 4);
const fixture = (cursor = false) => {
    const frame = {width: 320, height: 256, data: new Uint8ClampedArray(320 * 256 * 4)};
    for (let i = 3; i < frame.data.length; i += 4) frame.data[i] = 255;
    // Keep independent content both next to and far away from the prompt.
    put(frame, 23, 191, yellow);
    put(frame, 100, 50, [0, 255, 255, 255]);
    if (cursor) for (let x = 24; x <= 31; x++) put(frame, x, 191, yellow);
    return frame;
};

test('BIORHYTHMS compares the complete input frame across both real cursor phases without mutating it', () => {
    const off = fixture();
    const on = fixture(true);
    const original = on.data.slice();
    assert.deepEqual(biorhythmsInputPixels(on, 'line'), off.data);
    assert.deepEqual(biorhythmsInputPixels(off, 'line'), off.data);
    assert.deepEqual(on.data, original);
});

test('BIORHYTHMS keeps every neighboring and distant pixel in the frame comparison', () => {
    const original = fixture();
    for (const [x, y] of [[23, 191], [32, 191], [24, 190], [24, 192], [100, 50]]) {
        const changed = fixture();
        put(changed, x, y, [255, 0, 255, 255]);
        assert.notDeepEqual(biorhythmsInputPixels(changed, 'line'),
            biorhythmsInputPixels(original, 'line'), `Changed content at ${x},${y} must fail equality`);
    }
});

test('BIORHYTHMS does not normalize any pixels at its INKEY game checkpoints', () => {
    const frame = fixture(true);
    assert.deepEqual(biorhythmsInputPixels(frame, 'inkey'), frame.data);
    assert.notDeepEqual(biorhythmsInputPixels(frame, 'inkey'), fixture().data);
});

test('BIORHYTHMS rejects a partial cursor instead of hiding a rendering defect', () => {
    for (const x of [24, 27, 31]) {
        const frame = fixture(true);
        put(frame, x, 191, black);
        assert.throws(() => biorhythmsInputPixels(frame, 'line'), /complete eight-pixel cursor/);
    }
});

test('BIORHYTHMS rejects wrong cursor colors and alpha', () => {
    for (const color of [[255, 0, 0, 255], [255, 255, 255, 255], [1, 1, 0, 255], [0, 0, 0, 0]]) {
        const frame = fixture();
        for (let x = 24; x <= 31; x++) put(frame, x, 191, color);
        assert.throws(() => biorhythmsInputPixels(frame, 'line'), /opaque black or yellow cursor/);
    }
});

test('BIORHYTHMS refuses a different frame layout or an unknown observation point', () => {
    const frame = fixture();
    assert.throws(() => biorhythmsInputPixels({...frame, width: 640}, 'line'), /MODE 1 frame/);
    assert.throws(() => biorhythmsInputPixels({...frame, height: 250}, 'line'), /MODE 1 frame/);
    assert.throws(() => biorhythmsInputPixels({...frame, data: frame.data.subarray(4)}, 'line'), /complete RGBA/);
    assert.throws(() => biorhythmsInputPixels(frame, 'get'), /input checkpoint/);
});
