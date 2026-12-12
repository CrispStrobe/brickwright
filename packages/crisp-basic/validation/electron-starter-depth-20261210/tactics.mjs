// SPDX-License-Identifier: BSD-3-Clause
// Generate the inputs to the shared optional observer. No guest state, media
// or code is needed here. "!" only samples the display, at zero time cost.
import {writeFileSync} from 'node:fs';

function play(id, coordinates) {
    const steps = [id, 350, 'Y', 745, [32], 830, '\r', 300, 'A', 80, '\r', 300,
        'AA', 140, '\r', 300, 'N', 640, '!'];
    let x = 0, y = 18; // A19, top row numbered 1.
    for (const cell of coordinates.split(' ')) {
        const toX = cell.charCodeAt(0) - 65, toY = Number(cell.slice(1)) - 1;
        const keys = (toX < x ? 'Z' : 'X').repeat(Math.abs(toX - x)) +
            (toY < y ? ':' : '/').repeat(Math.abs(toY - y));
        for (const key of keys) steps.push(key, 9);
        // Capture the two-axis fork before the computer has replied.
        if (cell === 'E7') steps.push(10, '\r', 100, '!', 750, '!');
        else steps.push(10, '\r', 850, '!');
        x = toX;
        y = toY;
    }
    steps.push(500, '!');
    return steps;
}

const start = [738, 'Y', 745, [32]];
function fire(wait, duration, samples) {
    const result = ['pulse-' + wait, ...start, wait, {keys: [88], frames: 45}, '!', {down: [32]}];
    // The hold above also consumes four release callbacks.
    const begin = wait + 49;
    let time = begin;
    for (const tick of samples) {
        result.push(tick - time, '!');
        time = tick;
    }
    result.push(begin + duration - time, {up: [32]}, 4, '!', 70, '!', 7000, '!');
    return result;
}

const cases = [
    play('centre-gap', 'J10 M10 I10 L10 A1'),
    play('side-gap', 'J10 M10 I10 K10'),
    play('both-open', 'J10 M10 I10 H10 G10'),
    play('fork-now', 'J10 M10 K10 E5 C7 E9 G7 L7 G12 D7 E6 E7'),
    play('fork-after-block', 'J10 M10 K10 E5 C7 E9 G7 L7 G12 D7 E6 P3 E7 E8'),
    ['idle', ...start, 3, '!', 59, '!', 62, '!', 62, '!', 63, '!', 59, '!', 3, '!', 126, '!'],
    fire(10, 160, [62, 64, 70, 76, 82, 88, 94, 100, 105, 111, 117, 122, 129, 135, 140, 145,
        151, 156, 161, 166, 171, 176, 180, 185, 191, 196, 200, 205, 209, 213]),
    fire(20, 5, [72, 73]),
    fire(35, 46, [88, 94, 100, 106, 112, 118, 123, 125, 127, 129]),
    fire(55, 28, [107, 113, 119, 125, 127, 129, 131])
];
if (!process.argv[2]) throw Error('Usage: node tactics.mjs /scratch/tactics.json');
writeFileSync(process.argv[2], JSON.stringify(cases) + '\n');
