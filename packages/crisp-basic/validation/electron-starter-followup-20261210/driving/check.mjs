// SPDX-License-Identifier: BSD-3-Clause
// Input and display only. The ROM, tape, emulator and rendered pixels stay external.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const out = process.argv[2];
assert.ok(out, 'Usage: node check.mjs <output directory from observe.cjs>');
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const [trials, expected, result] = await Promise.all([
    json(new URL('cases.json', import.meta.url)),
    json(new URL('frames.json', import.meta.url)),
    json(join(out, 'frames.json'))
]);
assert.deepEqual(result, expected, 'Emulator, tape and display digests');

// Same sampling grid as the field trials. Ignore red near the purple car.
// Return null for an absent colour, including during a redraw.
function vehicles(frame) {
    function centre(blue, exclude) {
        let sx = 0, sy = 0, n = 0;
        for (let y = 36; y < 492; y += 2) {
            for (let x = 24; x < 588; x += 4) {
                const k = (640 * y + x) * 4;
                if (frame[k] <= 50 || frame[k+1] >= 50 || (frame[k+2] > 50) !== blue) continue;
                if (exclude && Math.abs(x - exclude[0]) <= 17 && Math.abs(y - exclude[1]) <= 12) continue;
                sx += x;
                sy += y;
                n++;
            }
        }
        return n ? [Math.round(sx / n), Math.round(sy / n)] : null;
    }
    const purple = centre(true);
    return [centre(false, purple), purple];
}

const samples = new Map();
for (const [id, position, ...steps] of trials) {
    assert.equal(position, 238);
    const points = [];
    for (const step of steps) {
        if (step !== '!') continue;
        const name = id + '-' + (points.length + 1);
        const frame = await readFile(join(out, name + '.rgba'));
        assert.equal(frame.length, 640 * 512 * 4);
        assert.equal(createHash('sha256').update(frame).digest('hex'), result.hashes[name], name);
        points.push(vehicles(frame));
    }
    samples.set(id, points);
}
assert.equal(samples.size, 9);
assert.equal([...samples.values()].flat().length, 44);
assert.equal(Object.keys(expected.hashes).length, 44);
for (const start of [498, 510]) {
    const early = start === 498;
    for (const [choice, redExit] of [['hold', 560], ['release', 512], ['reverse', 464]]) {
        const id = 'b2-' + start + '-' + choice;
        const outside = early && choice === 'hold';
        for (const sample of [1, 2]) {
            const reference = 'b2-' + start + '-hold-' + sample;
            assert.equal(result.hashes[id + '-' + sample], result.hashes[reference], 'Matched approach ' + id);
        }
        assert.deepEqual(samples.get(id), [
            [[512, early ? 115 : 95], [447, 51]],
            [[512, early ? 255 : 235], [319, 51]],
            [[early ? redExit : 512, early ? 275 : 255], [303, outside ? 51 : 91]],
            [[redExit, early ? 315 : 295], outside ? [272, 51] : [271, 91]]
        ], id);
    }
}
assert.deepEqual(samples.get('b5-coast'), [
    [[365, 431], [397, 431]], [null, null],
    [[127, 471], [560, 403]], [[44, 475], [560, 235]],
    [[44, 445], [560, 163]], [[44, 235], [44, 79]]
]);
assert.deepEqual(samples.get('b6-coast'), [
    [[191, 471], [560, 475]], [[143, 471], [560, 391]], [[44, 455], [560, 111]],
    [[44, 435], [560, 55]], [[44, 345], [223, 51]], [[44, 245], [44, 195]],
    [[44, 225], [44, 251]], [[44, 155], [44, 447]], [[205, 51], [560, 279]]
]);
assert.equal(result.hashes['b6-coast-5'], result.hashes['b6-pulse-1'], 'Same approach to the pass');
assert.deepEqual(samples.get('b6-pulse'), [
    [[44, 345], [223, 51]], [[44, 245], [44, 167]], [[44, 234], [44, 218]],
    [[44, 234], [44, 218]], [[44, 234], [44, 218]]
]);
console.log(trials.length, 'drives,', Object.keys(expected.hashes).length, 'verified displays and colour positions');
