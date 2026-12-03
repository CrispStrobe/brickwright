// SPDX-License-Identifier: BSD-3-Clause
import {FUNSCII} from 'bw-board/funscii-font.js';

export const textPattern = (text, scale, bold = false) => Array.from({length: 8 * scale}, (_, y) => {
    const width = 8 * scale;
    return [...text].flatMap(char => {
        const bits = FUNSCII[char.charCodeAt(0) * 8 + Math.floor(y / scale)];
        const ink = x => x >= 0 && x < width && (bits & (1 << Math.floor(x / scale))) !== 0;
        return Array.from({length: width + Number(bold)}, (_, x) =>
            ink(x) || (bold && x % 8 !== 0 && ink(x - 1)) ||
            (bold && x === 8 && ink(x - 1)));
    });
});
// The CGA display shortens the GIF vertically. Three consecutive middle
// scanlines preserve all three original blocks and both sides of the frame.
export const mapPattern = Array.from({length: 3}, () => Array.from({length: 48}, (_, x) =>
    x < 2 || x >= 46 || (x >= 6 && x < 15) || (x >= 21 && x < 27) || (x >= 33 && x < 42)));
