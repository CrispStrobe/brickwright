// SPDX-License-Identifier: BSD-3-Clause
import {projects} from './z80-records.js';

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
                // The wide keyboard's last key is C#8 (index 1, stored as 2).
                // Retain low nibble 1 for previously accepted C8 records.
                (octave !== 8 || [1, 2].includes(n & 15)) && [1, 2, 4].includes(n >> 8);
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

export {number as decodeBbcNumber};

const score = n => between(n, 0, 99999999);
const real = (low, high) => bits => number(bits) >= low && number(bits) <= high;

function dodgems (v) {
    return flag(v['rings%']) && score(v['best%']) && score(v['otherBest%']) && between(v['speed%'], 1, 9);
}

function history (v, capacity, columns) {
    const count = v['historyCount%'];
    return score(count) && between(v['historyRun%'], 1, 99999999) && score(v['best%']) &&
        Object.entries(columns).every(([name, check]) => array(v[name], Math.min(count, capacity), check));
}

function marslander (v) {
    return history(v, 12, {
        'flightRun%': n => between(n, 1, v['historyRun%']),
        'flightSite%': n => between(n, 0, 4),
        'flightCourse%': n => between(n, 0, 3),
        'flightStatus%': n => between(n, 1, 3),
        'flightPractice%': flag,
        flightDown: real(-2048, 2048),
        flightDrift: real(-2048, 2048),
        flightTilt: real(-65, 65),
        flightFuel: real(0, 100),
        flightGain: real(0, 60.001),
        flightRange: real(-1, 1280),
        flightMin: real(0, 500),
        'flightGross%': n => between(n, 0, 60),
        'flightAward%': n => between(n, 0, 5500),
        'flightTotal%': score,
        'flightReason%': (n, i) => v['flightStatus%'][i] === 2 ? between(n, 1, 7) : n === 0
    });
}

function bugzap (v) {
    return array(v['record%'], 4, score) && array(v['recordHits%'], 4, n => between(n, 0, 10)) &&
        array(v['stormBest%'], 4, score) && score(v['relayBest%']) &&
        array(v['relayGuide%'], 7, n => between(n, -1, 90)) && history(v, 24, {
            'tryRun%': n => between(n, 1, v['historyRun%']),
            'tryMode%': n => between(n, 0, 2),
            'tryLevel%': n => between(n, 1, 3),
            'tryNumber%': n => between(n, 1, 99999999),
            'tryRound%': n => between(n, 1, 1000000),
            'tryResult%': n => between(n, 0, 2),
            'tryDrop%': n => between(n, 0, 100),
            'tryRunBonus%': n => between(n, 0, 20),
            'tryDodge%': n => between(n, 0, 30),
            'tryTotal%': score
        });
}

function patterns (v) {
    function design (stem, pair) {
        const get = key => v[stem + key];
        return between(get('Family%'), 1, 8) && between(get('Turn%'), 1, 30) && between(get('Ripple%'), 1, 30) &&
            between(get('Palette%'), 1, 4) && flag(get('Mirror%')) && between(get('Groups%'), 0, 160) &&
            real(0, 6.284)(get('Phase')) && between(get('Outer'), 281, 336) &&
            between(pair, 0, get('Family%') === 4 ? 100 : 0);
    }
    return v['patternSaved%'] === -1 && design('pattern', v['livePair%']) && design('saved', v['liveBookmark%']);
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

// The packed SOLVER uses fixed 32 × 22 arrays even on the 15 × 9 board.
// Keep the visible walls and stamps, never the last search, an abandoned
// board, discarded undo entries, or the contents of the command editor.
const poseFields = ['walkX%', 'walkY%', 'walkHeading%', 'walkFree%', 'walkPen%', 'walkMark%', 'walkSteps%', 'walkBest%'];
const board = v => v['mazeWide%'] ? [30, 20] : [15, 9];

function trimSolver (v) {
    const [width, height] = board(v);
    v['maze%'].length = width + 2;
    for (let x = 0; x <= width + 1; x++) v['maze%'][x] &= (1 << (height + 2)) - 1;
    if (!v['walkReady%']) {
        for (const field of poseFields) v[field] = 0;
        v['walkTop%'] = v['walkCount%'] = 0;
        v['memory%'] = v['walkPaint%'] = [];
    }
    // BBCZ80 stores the last subscript in adjacent words. The lower
    // thirteen bits belong exclusively to the current route search.
    for (let i = 0; i < v['memory%'].length; i++) {
        if (Math.floor(i / 22) > width + 1 || i % 22 > height + 1) {
            v['memory%'][i] = v['walkPaint%'][i] = 0;
        } else v['memory%'][i] &= -8192;
    }
    // Rotate the live portion of the ring into a prefix. A subsequent
    // undo still pops the newest action when the old ring had wrapped.
    const count = v['walkCount%'];
    if (!between(count, 0, 512) || !between(v['walkTop%'], 0, 511)) throw Error('Invalid Electron undo history');
    const first = (v['walkTop%'] - count + 512) % 512;
    v['walkHistory%'] = Array.from({length: count}, (_, i) => v['walkHistory%'][(first + i) % 512]);
    v['walkTop%'] = count % 512;
}

function solver (v) {
    const [width, height] = board(v);
    const walls = v['maze%'];
    const inside = (x, y) => between(x, 1, width) && between(y, 1, height);
    const clear = (x, y) => inside(x, y) && !(walls[x] & (1 << y));
    const edge = 1 | (1 << (height + 1));
    const full = (1 << (height + 2)) - 1;
    const rule = v['robotRule$'];
    if (!flag(v['mazeWide%']) || !(v['mazeWide%'] ? between(v['mazePreset%'], 10, 13) : between(v['mazePreset%'], 1, 7)) ||
        !array(walls, width + 2, (n, i) => i && i <= width ? between(n, 0, full) && (n & edge) === edge : n === full) ||
        !clear(v['mazeStartX%'], v['mazeStartY%']) || !clear(v['mazeEndX%'], v['mazeEndY%']) ||
        (v['mazeStartX%'] === v['mazeEndX%'] && v['mazeStartY%'] === v['mazeEndY%']) ||
        !inside(v['mazeCursorX%'], v['mazeCursorY%']) || !flag(v['walkReady%']) || !flag(v['mazeWalking%']) ||
        !flag(v['walkPrompt%']) || (v['walkPrompt%'] && !v['mazeWalking%']) ||
        (rule !== 'BEST' && !(typeof rule === 'string' && rule.length === 4 && [...rule].sort().join('') === 'BFLR'))) return false;
    if (!v['walkReady%']) {
        return !v['mazeWalking%'] && poseFields.every(k => v[k] === 0) && v['walkTop%'] === 0 && v['walkCount%'] === 0 &&
            ['memory%', 'walkPaint%', 'walkHistory%'].every(k => Array.isArray(v[k]) && !v[k].length);
    }
    const free = v['walkFree%'];
    const pose = (x, y, dir) => (free ? inside(x, y) : clear(x, y)) && between(dir, 0, free ? 7 : 3);
    const mark = n => n === 0 || (between(n, 32, 126) && n !== 34);
    const glyph = n => n === -1 || mark(n);
    const count = v['walkCount%'];
    if (!flag(free) || !pose(v['walkX%'], v['walkY%'], v['walkHeading%']) || !flag(v['walkPen%']) ||
        !mark(v['walkMark%']) || !score(v['walkSteps%']) || !between(v['walkBest%'], -1, width * height - 1) ||
        !array(v['memory%'], 704, n => Number.isInteger(n) && glyph(n / 8192 - 1)) ||
        !array(v['walkPaint%'], 704, n => between(n, 0, v['walkSteps%'] + 1)) ||
        !between(count, 0, 512) || v['walkTop%'] !== count % 512) return false;
    // Validate every packed position before BASIC can use it as an index.
    return array(v['walkHistory%'], count, entry => {
        if (!between(entry, 0, 0x7fffffff)) return false;
        const cell = (entry % 8192) >> 3;
        const state = entry >> 13;
        return pose(cell % (width + 2), Math.floor(cell / (width + 2)), entry & 7) &&
            glyph(state % 257 - 1) && mark(Math.floor(state / 514));
    });
}

export function trimProject (id, v) {
    if (id === 'solver') trimSolver(v);
    if (id === 'marslander' || id === 'bugzap') {
        const prefix = id === 'marslander' ? 'flight' : 'try';
        for (const [key, value] of Object.entries(v)) {
            if (key.startsWith(prefix)) value.length = Math.min(value.length, v['historyCount%']);
        }
    }
    if (id === 'sketch') v['sketchLines%'].length = (v['sketchStored%'] || v['sketchCleared%']) * 8;
    if (id === 'piano') v['pianoScore%'].length = v['pianoTotal%'];
    if (id === 'turtle') {
        for (const stem of ['turtle', 'other']) {
            v[stem + 'From%'].length = v[stem + 'To%'].length = v[stem + 'Lines%'];
            v[stem + 'History'].length = 4 * v[stem + 'HistoryCount%'];
        }
    }
}

const checks = {sketch, piano, gomoku, greeter, turtle, dodgems, marslander, bugzap, patterns, solver};
export function validProject (id, v) {
    if (!v || !Object.hasOwn(checks, id)) return false;
    const fields = projects[id].flat();
    return Object.keys(v).length === fields.length && fields.every(({key}) => Object.hasOwn(v, key)) && checks[id](v);
}
