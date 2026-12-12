// SPDX-License-Identifier: BSD-3-Clause
// Payloads written and read by the independent BASIC II implementations in
// scripts/lib/electron-basic-ii-projects.mjs. The learner book checks all
// modern field ranges. Check tape-only fields before projecting them away.
import {decodeBbcNumber} from './z80-projects.js';

function check (condition) {
    if (!condition) throw Error('Unsupported Electron project data');
}

const view = bytes => new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
const flag = byte => {
    check(byte <= 1);
    return byte ? -1 : 0;
};

// Positive BBC reals with a 32-bit significand. Integral values have a
// canonical representation with exponent zero in the shared book.
function bbcNumber (n) {
    if (Number.isInteger(n)) return n;
    const power = Math.floor(Math.log2(n));
    return (power + 128) * 0x100000000 + Math.round((n / 2 ** power - 1) * 0x80000000);
}

const piano = {
    id: 'score', type: 257,
    notice: ['Notes, rests, lengths, tempo, octave and layout. The next note starts at 1/8.',
        'Töne, Pausen, Längen, Tempo, Oktave und Tastatur. Die nächste Note startet mit 1/8.'],
    pack (v) {
        const out = new Uint8Array(3 + v['pianoTotal%'] * 2);
        const words = view(out);
        const wide = Math.abs(v['pianoWide%']);
        out.set([v['pianoTempo%'], Math.max(3 + wide, v['pianoOctave%']), wide]);
        v['pianoScore%'].forEach((note, i) => words.setUint16(3 + 2 * i, note, true));
        return out;
    },
    unpack (p) {
        check(p.length >= 3 && p.length <= 195 && p.length % 2 === 1 && p[1] >= 3 + p[2]);
        const words = view(p);
        const count = (p.length - 3) / 2;
        return {'pianoTotal%': count, 'pianoTempo%': p[0], 'pianoOctave%': p[1], 'pianoWide%': flag(p[2]),
            'pianoLength%': 1, 'pianoScore%': Array.from({length: count}, (_, i) => words.getUint16(3 + 2 * i, true))};
    }
};

// MODE 5 programmable inks from PROCpal in sketch.bas, in BBC RGB order.
// Pick the palette with the fewest changed bits over all committed marks.
// Never substitute an eraser for an ink, especially for fill operations.
const palettes = [[0, 1, 2, 7], [0, 6, 3, 7], [0, 4, 5, 7], [0, 1, 6, 7]];
const distance = (a, b) => [0, 1, 1, 2, 1, 2, 2, 3][a ^ b];
function palette (lines) {
    function choose (colours, index) {
        const inks = Array.from({length: 8}, (_, n) => n ? [1, 2, 3].reduce((i, j) =>
            distance(n, colours[i]) <= distance(n, colours[j]) ? i : j) : 0);
        let error = 0;
        for (let i = 4; i < lines.length; i += 8) error += distance(lines[i], colours[inks[lines[i]]]);
        return {inks, index, error};
    }
    return palettes.map(choose).reduce((a, b) => a.error <= b.error ? a : b);
}

function validMark (shape, ink, y, endY) {
    check(shape <= 9 && (!(shape === 3 || shape === 5) || y !== endY) &&
        (!(shape === 6 || shape === 7) || ink > 0));
}

const sketch = {
    id: 'picture', type: 258,
    notice: ['Visible marks only. MODE 5 uses three inks and an 8 × 4 grid. Colours and fills may change. Redo and tool settings reset.',
        'Nur sichtbare Striche. MODE 5 nutzt drei Farben und ein 8 × 4-Raster. Farben und Füllungen können abweichen. Werkzeuge und Wiederholen werden zurückgesetzt.'],
    pack (v) {
        const lines = v['sketchLines%'].slice(0, 8 * v['sketchCount%']);
        const {inks, index} = palette(lines);
        const out = [index];
        for (let i = 0; i < lines.length; i += 8) {
            const [x, y, u, w, colour, shape, mirror, brush] = lines.slice(i, i + 8);
            const start = Math.round(y / 4);
            const end = Math.round(w / 4);
            validMark(shape, colour, start, end);
            out.push(Math.round(x / 8), start, Math.round(u / 8), end, inks[colour] + 4 * shape, mirror + 4 * brush);
        }
        return Uint8Array.from(out);
    },
    unpack (p) {
        check(p.length % 6 === 1 && p.length <= 3073 && p[0] <= 3);
        const lines = [];
        const count = (p.length - 1) / 6;
        for (let i = 1; i < p.length; i += 6) {
            const shape = p[i + 4] >> 2;
            const colour = palettes[p[0]][p[i + 4] & 3];
            validMark(shape, colour, p[i + 1], p[i + 3]);
            lines.push(p[i] * 8, p[i + 1] * 4, p[i + 2] * 8, p[i + 3] * 4, colour, shape,
                p[i + 5] & 3, p[i + 5] >> 2);
        }
        return {'sketchCount%': count, 'sketchStored%': count, 'sketchCleared%': 0,
            'sketchX%': count ? lines.at(-6) : 640, 'sketchY%': count ? lines.at(-5) : 480,
            'sketchPen%': -1, 'sketchColour%': 1, 'sketchMirror%': 0, 'sketchBrush%': 0,
            'sketchStep%': 16, 'sketchLines%': lines};
    }
};

// The Electron stores one byte per cell at offset y * 32 + x, with row 0
// omitted from the file. The shared book stores one bit per y per column.
const solver = {
    id: 'maze', type: 259,
    notice: ['Walls, start and finish only. Robot, trail, search and undo reset.',
        'Nur Wände, Start und Ziel. Roboter, Spur, Suche und Rückgängig werden zurückgesetzt.'],
    pack (v) {
        const height = v['mazeWide%'] ? 20 : 9;
        const out = new Uint8Array(6 + height * 32);
        const words = view(out);
        out[0] = height;
        words.setUint16(1, v['mazeStartY%'] * 32 + v['mazeStartX%'], true);
        words.setUint16(3, v['mazeEndY%'] * 32 + v['mazeEndX%'], true);
        out.fill(128, 6);
        v['maze%'].forEach((column, x) => {
            for (let y = 1; y <= height; y++) out[6 + 32 * (y - 1) + x] = (column >> y & 1) * 128;
        });
        return out;
    },
    unpack (p) {
        const height = p[0];
        check((height === 20 || height === 9) && p.length === 6 + 32 * height && p[5] === 0);
        const wide = height === 20;
        const width = wide ? 30 : 15;
        const start = view(p).getUint16(1, true);
        const end = view(p).getUint16(3, true);
        const walls = Array(width + 2).fill(1 | (1 << (height + 1)));
        for (let i = 6; i < p.length; i++) {
            const x = (i - 6) % 32;
            const y = 1 + Math.floor((i - 6) / 32);
            check(p[i] === 128 || (p[i] === 0 && x > 0 && x <= width));
            if (x <= width + 1 && p[i]) walls[x] |= 1 << y;
        }
        return {'mazeWide%': wide ? -1 : 0, 'mazePreset%': wide ? 10 : 2, 'maze%': walls,
            'mazeStartX%': start % 32, 'mazeStartY%': start >> 5, 'mazeEndX%': end % 32, 'mazeEndY%': end >> 5,
            'mazeCursorX%': start % 32, 'mazeCursorY%': start >> 5, 'robotRule$': 'BEST',
            'mazeWalking%': 0, 'walkReady%': 0, 'walkPrompt%': 0, 'walkX%': 0, 'walkY%': 0, 'walkHeading%': 0,
            'walkFree%': 0, 'walkPen%': 0, 'walkMark%': 0, 'walkSteps%': 0, 'walkBest%': 0, 'walkTop%': 0,
            'walkCount%': 0, 'walkHistory%': [], 'memory%': [], 'walkPaint%': []};
    }
};

const patterns = {
    id: 'design', type: 260,
    notice: ['Two recipes, including the bookmark. Angles round to eight decimals.',
        'Zwei Muster einschließlich Lesezeichen. Winkel werden auf acht Nachkommastellen gerundet.'],
    pack (v) {
        const out = new Uint8Array(26);
        const recipe = (base, stem, pair) => {
            const get = key => v[stem + key];
            out.set([get('Family%'), get('Turn%'), get('Ripple%'), get('Palette%'), Math.abs(get('Mirror%')),
                get('Groups%'), pair], base);
            view(out).setUint16(base + 7, get('Outer'), true);
            const phase = Math.round(decodeBbcNumber(get('Phase')) * 1e8);
            check(phase <= 628318531);
            view(out).setUint32(base + 9, phase, true);
        };
        recipe(0, 'pattern', v['livePair%']);
        recipe(13, 'saved', v['liveBookmark%']);
        return out;
    },
    unpack (p) {
        check(p.length === 26);
        const recipe = (base, stem) => {
            const phase = view(p).getUint32(base + 9, true);
            check(phase <= 628318531);
            return {[stem + 'Family%']: p[base], [stem + 'Turn%']: p[base + 1], [stem + 'Ripple%']: p[base + 2],
                [stem + 'Palette%']: p[base + 3], [stem + 'Mirror%']: flag(p[base + 4]), [stem + 'Groups%']: p[base + 5],
                [stem + 'Outer']: view(p).getUint16(base + 7, true), [stem + 'Phase']: bbcNumber(phase / 1e8)};
        };
        return {'patternSaved%': -1, 'livePair%': p[6], 'liveBookmark%': p[19],
            ...recipe(0, 'pattern'), ...recipe(13, 'saved')};
    }
};

const dodgems = {
    id: 'best', type: 263,
    notice: ['Both best scores, track and speed.', 'Beide Bestwerte, Strecke und Tempo.'],
    pack (v) {
        const out = new Uint8Array(10);
        out.set([Math.abs(v['rings%']), v['speed%']]);
        view(out).setUint32(2, v['best%'], true);
        view(out).setUint32(6, v['otherBest%'], true);
        return out;
    },
    unpack (p) {
        check(p.length === 10);
        return {'rings%': flag(p[0]), 'speed%': p[1], 'best%': view(p).getUint32(2, true),
            'otherBest%': view(p).getUint32(6, true)};
    }
};

// Modern pages each have 512 slots. The Electron shares 512 between the
// pages. Refuse oversized drawings instead of clipping or dropping a page.
const mark = n => n === 0 || (n >= 32 && n <= 126);
const path = (a, b) => {
    const dx = Math.abs((a & 31) - (b & 31));
    const dy = Math.abs((a >> 5) - (b >> 5));
    check((dx || dy) && (!dx || !dy || dx === dy));
};

function packStroke (from, to, grid) {
    const ink = from >>> 21;
    if (grid) {
        const cell = point => (point & 2047) + 32 * (point >> 11 & 1023);
        const stamp = to >>> 21;
        check(mark(stamp));
        path(cell(from), cell(to));
        return cell(from) + 1024 * stamp + 131072 * (cell(to) + 1024 * ink);
    }
    const pixel = point => (point & 2047) >> 3;
    const index = point => pixel(point) + 160 * Math.max(0, ((point >> 13) & 255) - 56);
    const stroke = index(from) + 32768 * index(to);
    return ink === 3 ? ~stroke : stroke + (ink - 1) * 0x40000000;
}

function unpackStroke (stroke, grid) {
    if (grid) {
        const stamp = stroke >> 10 & 127;
        check(stroke >= 0x8000000 && stroke < 0x20000000 && mark(stamp));
        const from = stroke & 1023;
        const to = stroke >> 17 & 1023;
        path(from, to);
        const cell = (point, style) => (point & 31) + 2048 * (point >> 5) + (style << 21);
        return [cell(from, stroke >>> 27), cell(to, stamp)];
    }
    const ink = stroke < 0 ? 3 : 1 + (stroke >>> 30);
    const bits = stroke < 0 ? ~stroke : stroke & 0x3fffffff;
    check(bits < 0x40000000);
    const point = position => {
        const x = position % 160;
        const y = Math.floor(position / 160);
        check(x >= 3 && x <= 156 && y <= 176);
        return Math.max(31, x * 8) + ((224 + 4 * y) << 11);
    };
    return [point(bits & 32767) + (ink << 21), point(bits >> 15)];
}

const turtle = {
    id: 'paths', type: 261,
    notice: ['Both pages, up to 512 strokes in total. FREE uses an 8 × 4 grid. No undo history or procedures.',
        'Beide Seiten, zusammen bis zu 512 Striche. FREE nutzt ein 8 × 4-Raster. Ohne Verlauf und Prozeduren.'],
    pack (v) {
        const count = v['turtleLines%'] + v['otherLines%'];
        check(count <= 512);
        const out = new Uint8Array(36 + 4 * count);
        const words = view(out);
        out.set([Math.abs(v['turtleGrid%']), v['turtleTarget%']]);
        let offset = 36;
        for (const grid of [false, true]) {
            const stem = grid === Boolean(out[0]) ? 'turtle' : 'other';
            const get = field => v[stem + field];
            const base = grid ? 19 : 2;
            words.setUint16(base, get('Lines%'), true);
            check(mark(get('Mark%')));
            out.set([Math.abs(get('Pen%')), get('Colour%'), get('Mark%')], base + 2);
            for (const [i, key] of ['X', 'Y', 'Angle'].entries()) {
                const n = decodeBbcNumber(get(key));
                const bounded = Math.max([32, 224, 0][i], Math.min([1248, 928, 360][i], n));
                words.setUint32(base + 5 + 4 * i, grid ? n : Math.round(bounded * 1e6), true);
            }
            for (let i = 0; i < get('Lines%'); i++) {
                words.setInt32(offset, packStroke(get('From%')[i], get('To%')[i], grid), true);
                offset += 4;
            }
        }
        return out;
    },
    unpack (p) {
        check(p.length >= 36 && p.length <= 2084);
        const words = view(p);
        check(p.length === 36 + 4 * (words.getUint16(2, true) + words.getUint16(19, true)));
        const result = {'turtleGrid%': flag(p[0]), 'turtleTarget%': p[1]};
        let offset = 36;
        for (const grid of [false, true]) {
            const stem = grid === Boolean(p[0]) ? 'turtle' : 'other';
            const base = grid ? 19 : 2;
            const count = words.getUint16(base, true);
            check(mark(p[base + 4]));
            result[stem + 'Lines%'] = count;
            result[stem + 'Pen%'] = flag(p[base + 2]);
            result[stem + 'Colour%'] = p[base + 3];
            result[stem + 'Mark%'] = p[base + 4];
            for (const [i, key] of ['X', 'Y', 'Angle'].entries()) {
                const n = words.getUint32(base + 5 + i * 4, true) / (grid ? 1 : 1e6);
                if (!grid) check(n >= [32, 224, 0][i] && n <= [1248, 928, 360][i]);
                result[stem + key] = bbcNumber(n);
            }
            result[stem + 'HistoryCount%'] = 0;
            result[stem + 'History'] = [];
            const from = [];
            const to = [];
            for (let i = 0; i < count; i++) {
                const [a, b] = unpackStroke(words.getInt32(offset, true), grid);
                from.push(a);
                to.push(b);
                offset += 4;
            }
            result[stem + 'From%'] = from;
            result[stem + 'To%'] = to;
        }
        return result;
    }
};

const keyboard = {
    id: 'typing', type: 262,
    notice: ['Practice plan, totals and up to 28 days. The tape clock restarts on the last practice day. Import replaces the longer calendar. Save a JSON backup first.',
        'Übungsplan, Gesamtwerte und bis zu 28 Tage. Die Banduhr startet am letzten Übungstag. Der Import ersetzt den längeren Kalender. Vorher als JSON sichern.'],
    pack ({scores}) {
        const out = new Uint8Array(2332);
        const words = view(out);
        // Older learner books predate the review schedule and daily goal.
        const values = Array(575).fill(0).concat([1, 3, 7, 14, 30, 60, 2]);
        scores.forEach((n, i) => { values[i] = n; });
        // The browser clock is independent of the simulated day set by D.
        // Resume on the last day actually practised or the Electron default.
        words.setUint32(0, values[435] || 2, true);
        values.forEach((n, i) => words.setUint32(4 + i * 4, n, true));
        return out;
    },
    unpack (p) {
        check(p.length === 2332);
        const words = view(p);
        const day = words.getUint32(0, true);
        check(day > 0 && day <= 999999);
        const scores = Array.from({length: 582}, (_, i) => words.getUint32(i * 4 + 4, true));
        check(scores[435] <= day);
        const days = [];
        for (let i = 435; i < 575 && scores[i]; i += 5) {
            if (scores[435] - scores[i] < 730) days.push(scores.slice(i, i + 5));
        }
        return {scores, days};
    }
};

export const formats = Object.freeze({piano, sketch, solver, patterns, turtle, keyboard, dodgems});
