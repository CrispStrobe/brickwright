// SPDX-License-Identifier: BSD-3-Clause
// The expanded drawings are editable stroke lists. Restore them after DIM
// and before the first redraw, then let each lesson paint its own canvas.
const flag = [-1, 0];
const count = [0, 512];
const position = [0, 1280, 1000000];
const mark = [0, 126];
const column = type => ({shape: [512], type});
const printable = text => !/[^ -~]/.test(text);
const between = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const validMark = (n, grid) => n === 0 || (grid && n !== 34 && between(n, 32, 126));

function page (name) {
    return {
        [name + 'X']: position,
        [name + 'Y']: position,
        [name + 'Angle']: [0, 360, 1000000],
        [name + 'Colour%']: [1, 3],
        [name + 'Pen%']: flag,
        [name + 'Mark%']: mark,
        [name + 'Last$']: 120,
        [name + 'Lines%']: count,
        [name + 'HistoryCount%']: [0, 32],
        [name + 'FromX']: column(position),
        [name + 'FromY']: column(position),
        [name + 'ToX']: column(position),
        [name + 'ToY']: column(position),
        [name + 'Ink%']: column([0, 3]),
        [name + 'History']: {shape: [32, 7], type: [-1, 1280, 1000000]}
    };
}

function validPage (data, name, grid) {
    const get = key => data[name + key];
    const point = (x, y) => grid ?
        between(x, 1, 30) && between(y, 1, 20) : x >= 32 && x <= 1248 && y >= 224 && y <= 928;
    const direction = angle => angle >= 0 && angle < 360 && (!grid || angle % 45 === 0);
    if (!point(get('X'), get('Y')) || !direction(get('Angle')) ||
        !validMark(get('Mark%'), grid) || !printable(get('Last$'))) return false;
    const history = get('History');
    let previous = 0;
    for (let i = 0; i < get('HistoryCount%'); i++) {
        const [x, y, angle, pen, ink, lines, symbol] = history.slice(i * 7, i * 7 + 7);
        if (!point(x, y) || !direction(angle) || !between(pen, -1, 0) || !between(ink, 1, 3) ||
            !between(lines, previous, get('Lines%')) || !validMark(symbol, grid)) return false;
        previous = lines;
    }
    for (let i = 0; i < get('Lines%'); i++) {
        const x = get('FromX')[i], y = get('FromY')[i], ex = get('ToX')[i], ey = get('ToY')[i];
        if (!point(x, y) || !point(ex, ey)) return false;
        // PROCturtleStamp walks one cell per non-zero axis until it
        // reaches the endpoint. A slope other than 0, 1 or -1 cannot
        // reach it and would eventually walk off the array.
        if (grid && ((x !== ex && y !== ey && Math.abs(ex - x) !== Math.abs(ey - y)) ||
            !validMark(data['turtleMarks%'][i], true))) return false;
    }
    return true;
}

const turtle = {
    after: 'PROCturtleReset',
    fields: {
        'turtleGrid%': flag,
        'turtleTarget%': [0, 4],
        'turtleNames$': {shape: [8], type: 10},
        'turtleBodies$': {shape: [8], type: 115},
        'turtleMarks%': column(mark),
        ...page('turtle'),
        ...page('other')
    },
    adapt: text => text
        // Retain the useful command for Up, including after a page switch.
        .replace('turtleLast$=command$:turtleValid%=TRUE',
            'IF command$<>"Q" AND command$<>"QUIT" turtleLast$=command$:turtleValid%=TRUE')
        .replace('Saved until you quit. 8 shapes maximum.', 'Starter keeps up to 8 shapes.')
        .replace('Bis zum Ende bleiben bis zu 8 Figuren.', 'Starter merkt sich bis zu 8 Figuren.'),
    restored: 'PROCturtleTarget(turtleTarget%):PROCturtlePage(turtleGrid%)',
    clean (data) {
        // Erased marks and discarded undo entries remain in BASIC arrays.
        // They need not be exported with a learner's drawing.
        for (const name of ['turtle', 'other']) {
            for (const key of ['FromX', 'FromY', 'ToX', 'ToY', 'Ink%']) {
                data[name + key].fill(0, data[name + 'Lines%']);
            }
            const history = data[name + 'History'];
            history.fill(0, data[name + 'HistoryCount%'] * 7);
            // Fixed-point rounding can carry a heading from 359.9999999 to 360.
            data[name + 'Angle'] %= 360;
            for (let i = 2; i < history.length; i += 7) history[i] %= 360;
        }
        // Only GRID owns stamps. The BASIC page swap leaves this array in place.
        data['turtleMarks%'].fill(0, data['turtleGrid%'] ? data['turtleLines%'] : data['otherLines%']);
    },
    valid (data) {
        const names = data['turtleNames$'];
        return names.every((name, index) => {
            const body = data['turtleBodies$'][index];
            return name === '' ? body === '' :
                /^[A-Z]+$/.test(name) && names.indexOf(name) === index && body.length > 0 &&
                printable(body) && name.length + body.length + 4 <= 120;
        }) && validPage(data, 'turtle', Boolean(data['turtleGrid%'])) &&
            validPage(data, 'other', !data['turtleGrid%']);
    }
};

const sketch = {
    after: 'PROCsketchInit',
    fields: {
        'sketchX%': [64, 1216], 'sketchY%': [160, 800],
        'sketchColour%': [0, 7], 'sketchPen%': flag, 'sketchStep%': [4, 64],
        'sketchMirror%': [0, 3], 'sketchBrush%': [0, 2], 'sketchFilled%': flag,
        'sketchSpan%': flag, 'sketchTape%': flag, 'sketchTravel%': flag,
        'sketchCount%': count, 'sketchStored%': count, 'sketchCleared%': count,
        'sketchLines%': {shape: [512, 8], type: [0, 1216]}
    },
    clean (data) {
        // Keep redo and undo-clear rows. After the next new mark the
        // discarded tail of the previous picture is no longer reachable.
        data['sketchLines%'].fill(0, 8 * (data['sketchStored%'] + data['sketchCleared%']));
    },
    valid (data) {
        const stored = data['sketchStored%'], cleared = data['sketchCleared%'];
        if (data['sketchCount%'] > stored || (stored && cleared) ||
            ![4, 8, 16, 32, 64].includes(data['sketchStep%'])) return false;
        const rows = data['sketchLines%'];
        for (let i = 0; i < stored + cleared; i++) {
            const [x, y, ex, ey, ink, kind, mirror, brush] = rows.slice(i * 8, i * 8 + 8);
            if (!between(x, 64, 1216) || !between(y, 160, 800) || !between(ex, 64, 1216) ||
                !between(ey, 160, 800) || ink > 7 || kind > 9 || mirror > 3 || brush > 2) return false;
        }
        return true;
    }
};

export default {turtle, sketch};
