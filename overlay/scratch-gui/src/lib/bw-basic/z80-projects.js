// SPDX-License-Identifier: BSD-3-Clause
// Only the used part of each drawing and score is retained. No machine
// snapshots, input history, command lines or executable text are saved.
const between = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
const flag = n => n === 0 || n === -1;
const array = (a, n, check) => Array.isArray(a) && a.length === n && a.every(check);
const point = (x, y) => between(x, 64, 1216) && between(y, 160, 800);

function sketch (v) {
    const count = v['sketchCount%'];
    const stored = v['sketchStored%'];
    const cleared = v['sketchCleared%'];
    const limits = [[64, 1216], [160, 800], [64, 1216], [160, 800], [0, 7], [0, 9], [0, 3], [0, 2]];
    return between(stored, 0, 512) && between(count, 0, stored) && between(cleared, 0, stored ? 0 : 512) &&
        point(v['sketchX%'], v['sketchY%']) && flag(v['sketchPen%']) && between(v['sketchColour%'], 0, 7) &&
        between(v['sketchMirror%'], 0, 3) && between(v['sketchBrush%'], 0, 2) &&
        [4, 8, 16, 32, 64].includes(v['sketchStep%']) &&
        array(v['sketchLines%'], 8 * (stored || cleared), (n, i) => between(n, ...limits[i % 8]));
}

function piano (v) {
    return between(v['pianoTotal%'], 0, 96) && between(v['pianoTempo%'], 40, 240) && flag(v['pianoWide%']) &&
        between(v['pianoOctave%'], 3, 7) && [1, 2, 4].includes(v['pianoLength%']) &&
        array(v['pianoScore%'], v['pianoTotal%'], n => {
            const octave = (n >> 4) & 15;
            return between(n, 0, 1279) && (n & 15) <= 13 && between(octave, 3, 8) &&
                (octave !== 8 || (n & 15) === 1) && [1, 2, 4].includes(n >> 8);
        });
}

function gomoku (v) {
    return array(v['results%'], 4, n => between(n, 0, 99999999)) &&
        array(v['solved%'], 7, flag) && v['solved%'][0] === 0 &&
        v['completed%'] === v['solved%'].filter(Boolean).length;
}

function greeter (v) {
    const text = limit => s => typeof s === 'string' && s.length <= limit && !/[^\x20-\x7eÄÖÜßäöü]/.test(s);
    return array(v['visitor$'], 8, text(24)) && v['greeterCount%'] === v['visitor$'].filter(Boolean).length &&
        array(v['visits%'], 8, (n, i) => v['visitor$'][i] ? between(n, 1, 99999999) : n === 0) &&
        array(v['style%'], 8, n => between(n, 1, 3)) && array(v['phrase$'], 8, text(34)) &&
        array(v['reply%'], 32, n => between(n, 0, 4)) && array(v['custom$'], 32, text(34)) &&
        array(v['ifMood%'], 24, n => between(n, 0, 4)) && array(v['ifVisit%'], 24, n => between(n, 0, 3)) &&
        array(v['ifVoice%'], 24, n => between(n, 0, 3)) && array(v['say$'], 24, text(34));
}

// BBCZ80 stores exact integers with exponent zero. Retain all five bytes
// for fractional positions, including undo. Decode only for bounds checks.
const word = 0x100000000;
function number (bits) {
    if (!between(bits, 0, 256 * word - 1)) return NaN;
    const exponent = Math.floor(bits / word);
    if (!exponent) return bits | 0;
    return (bits & 0x80000000 ? -1 : 1) * (1 + (bits & 0x7fffffff) / 0x80000000) * 2 ** (exponent - 128);
}

function page (v, stem, grid) {
    const get = key => v[stem + key];
    const lines = get('Lines%');
    const history = get('HistoryCount%');
    const pose = (x, y, a) => grid ?
        between(x, 1, 30) && between(y, 1, 20) && between(a, 0, 359) && a % 45 === 0 :
        x >= 31 && x <= 1249 && y >= 223 && y <= 929 && a >= 0 && a <= 360;
    const from = get('From%');
    const to = get('To%');
    if (!between(lines, 0, 512) || !between(history, 0, 32) || !flag(get('Pen%')) ||
        !between(get('Colour%'), 1, 3) || !between(get('Mark%'), 0, 255) ||
        !pose(number(get('X')), number(get('Y')), number(get('Angle'))) ||
        !array(from, lines, n => between(n, 1 << 21, (4 << 21) - 1)) ||
        !array(to, lines, n => between(n, 0, (256 << 21) - 1))) return false;
    for (let i = 0; i < lines; i++) {
        const x = from[i] & 2047;
        const y = (from[i] >> 11) & 1023;
        const u = to[i] & 2047;
        const w = (to[i] >> 11) & 1023;
        if (!pose(x, y, 0) || !pose(u, w, 0)) return false;
        // A stamped grid stroke must terminate on a horizontal, vertical
        // or diagonal cell. Never feed a malformed stride to the BASIC loop.
        if (grid && (to[i] >> 21) && ((x === u && y === w) ||
            (x !== u && y !== w && Math.abs(x - u) !== Math.abs(y - w)))) return false;
    }
    const undo = get('History');
    if (!Array.isArray(undo) || undo.length !== history * 4) return false;
    for (let i = 0; i < undo.length; i += 4) {
        const state = number(undo[i + 3]);
        if (!pose(number(undo[i]), number(undo[i + 1]), number(undo[i + 2])) ||
            !between(state, 0, (256 << 13) - 1) || !(state & 6144) || (state & 1023) > lines) return false;
    }
    return true;
}

function turtle (v) {
    const grid = v['turtleGrid%'];
    return flag(grid) && between(v['turtleTarget%'], 0, 4) && page(v, 'turtle', grid) && page(v, 'other', !grid);
}

export function trimProject (id, v) {
    if (id === 'sketch') v['sketchLines%'].length = (v['sketchStored%'] || v['sketchCleared%']) * 8;
    if (id === 'piano') v['pianoScore%'].length = v['pianoTotal%'];
    if (id === 'turtle') {
        for (const stem of ['turtle', 'other']) {
            v[stem + 'From%'].length = v[stem + 'To%'].length = v[stem + 'Lines%'];
            v[stem + 'History'].length = 4 * v[stem + 'HistoryCount%'];
        }
    }
}

const checks = {sketch, piano, gomoku, greeter, turtle};
export const validProject = (id, v) => Object.hasOwn(checks, id) && Boolean(v && checks[id](v));
