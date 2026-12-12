// SPDX-License-Identifier: BSD-3-Clause
// Read only the external replay. No display bytes or glyphs are distributed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const dir = process.argv[2];
assert.ok(dir, 'Usage: node check.mjs <directory produced by observe.cjs>');
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const [cases, expected, recorded] = await Promise.all([
    json(new URL('cases.json', import.meta.url)), json(new URL('frames.json', import.meta.url)),
    json(join(dir, 'frames.json'))
]);
const names = cases.flatMap(([id, ...steps]) =>
    steps.filter(step => step === '!').map((_, i) => id + '-' + (i + 1)));
assert.equal(names.length, 280);
assert.deepEqual(names.slice().sort(), Object.keys(expected.hashes).sort(), 'Trial checkpoints');
assert.deepEqual(recorded, expected, 'Replay manifest including emulator and tape digests');

// The BUGZAP trials have one aligned pair of dense red cells before firing.
// Sample alternate pixels in each 16 x 16 cell to locate the target and base.
function occupied(frame) {
    const counts = new Uint8Array(40 * 32);
    for (let y = 0; y < 512; y += 2) {
        for (let x = 0; x < 640; x += 2) {
            if (frame[4 * (y * 640 + x)]) counts[(y >> 4) * 40 + (x >> 4)]++;
        }
    }
    return [...counts.keys()].filter(i => counts[i] >= 28).map(i => [i % 40, Math.floor(i / 40)]);
}

// Compare the score cells directly with manually labelled cells of the same
// replay. The alphabet is derived solely from the supplied final screens.
function scoreCells(frame) {
    return [13,14,15,16].map(col => {
        const cell = Buffer.alloc(16 * 16 * 4);
        for (let j = 0; j < 16; j++) {
            const offset = 4 * ((192 + j) * 640 + 16 * col);
            frame.copy(cell, 64 * j, offset, offset + 64);
        }
        return cell;
    });
}

// Rounded centroids on the sampled road area. Exclude the red component
// near the purple vehicle. A missing colour is an unobserved position.
function centres(frame) {
    function mean(test) {
        let sx = 0, sy = 0, count = 0;
        for (let y = 36; y < 492; y += 2) {
            for (let x = 24; x < 588; x += 4) {
                const k = 4 * (640 * y + x);
                if (test(frame[k], frame[k+1], frame[k+2], x, y)) {
                    sx += x;
                    sy += y;
                    count++;
                }
            }
        }
        return count ? [Math.round(sx / count), Math.round(sy / count)] : null;
    }
    const purple = mean((r,g,b) => r > 50 && g <= 50 && b > 50);
    const red = mean((r,g,b,x,y) => r > 50 && g < 50 && b < 50 &&
        (!purple || Math.abs(x - purple[0]) > 17 || Math.abs(y - purple[1]) > 12));
    return [red, purple];
}

const rows = new Map(), coasts = [];
// Bound peak memory even for the full set of 640 x 512 RGBA buffers.
for (const name of names) {
    const frame = await readFile(join(dir, name + '.rgba'));
    assert.equal(frame.length, 640 * 512 * 4, name + ' size');
    assert.equal(createHash('sha256').update(frame).digest('hex'), expected.hashes[name], name);
    const row = /^row-(\d\d)-([1-4])$/.exec(name);
    if (row) {
        const r = Number(row[1]);
        if (!rows.has(r)) rows.set(r, {});
        rows.get(r)[row[2]] = row[2] === '4' ? scoreCells(frame) : occupied(frame);
    }
    if (/^b[1-4]-coast-/.test(name)) coasts.push([name, ...centres(frame)]);
}
console.log(cases.length, 'trials,', names.length, 'RGBA hashes verified');

assert.equal(rows.size, 29);
// Column 13 is blank. Two-digit scores leave column 16 blank too. The middle cell of
// 100, 110, 120, 130, 140, 150, 160, 170, 180, 190 labels digits 0 to 9.
const digits = [11,13,14,15,16,17,19,20,21,22].map(r => rows.get(r)[4][2]);
const blank = rows.get(2)[4][0];
assert.equal(new Set([...digits, blank].map(cell => cell.toString('hex'))).size, 11);
const scores = [];
for (let r = 2; r <= 30; r++) {
    const trial = rows.get(r), label = 'row ' + r;
    const x = trial[1][0][0];
    assert.deepEqual(trial[1], [[x,r], [x,31]], label + ' before');
    // At row 30 the next cell coincides with the base.
    assert.deepEqual(trial[2], r === 30 ? [[x,31]] : [[x,r+1], [x,31]], label + ' contact');
    assert.deepEqual(trial[3], r === 30 ? [] : [[x,31]], label + ' after');
    const score = trial[4].map(cell => {
        if (cell.equals(blank)) return ' ';
        const digit = digits.findIndex(sample => sample.equals(cell));
        assert.ok(digit >= 0, label + ' unrecognised digit');
        return String(digit);
    }).join('');
    assert.match(score, /^ (?:[0-9]{2} |[0-9]{3})$/, label);
    assert.equal(Number(score), 10 * (r - Math.floor(r / 6)), label + ' score');
    scores.push(Number(score));
}
console.log('BUGZAP scores, starting rows 02-30:', scores.join(' '));

// Each tuple lists measured red and purple positions in pixels. These
// observations alone do not distinguish a turn from a missed redraw.
const observations = [
    [[[44,395],[560,443]], [[44,345],[560,403]], [[44,155],[560,251]], [[45,51],[560,163]], [[397,51],[431,51]]],
    [[[44,445],[560,403]], [[44,395],null], [[44,245],[560,163]], [[44,155],[560,55]], [[173,51],[223,51]]],
    [[[47,471],[560,395]], [[44,395],null], [[44,335],[560,155]], [[44,155],[287,51]], [[44,55],null]],
    [[[95,471],[560,395]], [[44,395],null], [[44,395],[560,155]], [[44,155],null], [[44,145],[44,75]]]
];
assert.deepEqual(coasts, observations.flatMap((series, board) =>
    series.map((pair, i) => ['b' + (board + 1) + '-coast-' + (i + 1), ...pair])));
console.log('DODGEMS coast trials:', coasts.length, 'colour-centroid pairs verified');
