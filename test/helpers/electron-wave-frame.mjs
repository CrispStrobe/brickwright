// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

// BIORHYTHMS asks INPUT LINE at text column 3, row 23 in MODE 1.
// MOS flashes its eight-pixel underline while servicing its real IRQs. The
// BASIC and accelerated plots reach that prompt at different cycle counts.
// Admit only those two cursor phases; every other frame byte stays exact.
export const biorhythmsInputPixels = ({width, height, data}, type) => {
    assert.equal(width, 320, 'BIORHYTHMS uses a MODE 1 frame');
    assert.equal(height, 256, 'BIORHYTHMS uses a MODE 1 frame');
    assert.ok(data instanceof Uint8ClampedArray && data.length === width * height * 4,
        'Expected the complete RGBA frame');
    assert.ok(type === 'line' || type === 'inkey', 'Expected a BIORHYTHMS input checkpoint');
    const pixels = Uint8ClampedArray.from(data);
    if (type !== 'line') return pixels;

    const start = ((23 * 8 + 7) * width + 3 * 8) * 4;
    const phase = [...pixels.subarray(start, start + 4)];
    assert.ok(phase[2] === 0 && phase[3] === 255 && phase[0] === phase[1] &&
        (phase[0] === 0 || phase[0] === 255), 'Expected an opaque black or yellow cursor');
    for (let x = 0; x < 8; x++) {
        const offset = start + x * 4;
        assert.deepEqual([...pixels.subarray(offset, offset + 4)], phase,
            'Expected the complete eight-pixel cursor underline');
        pixels.set([0, 0, 0, 255], offset);
    }
    return pixels;
};
