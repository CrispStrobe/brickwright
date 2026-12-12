// SPDX-License-Identifier: BSD-3-Clause
// Inspect display output only. All glyph samples come from the local replay.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';

const dir = process.argv[2];
assert.ok(dir, 'Usage: node check.mjs <output directory of observe.cjs>');
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const [cases, expected, observed] = await Promise.all([
    json(new URL('cases.json', import.meta.url)), json(new URL('frames.json', import.meta.url)),
    json(join(dir, 'frames.json'))
]);
assert.deepEqual(observed, expected, 'Check tape, emulator and frame digests');
const labels = cases.flatMap(([id, ...steps]) =>
    steps.filter(s => s === '!').map((_, i) => id + '-' + (i + 1)));
assert.equal(cases.length, 79);
assert.equal(labels.length, 575);
assert.deepEqual(labels.slice().sort(), Object.keys(expected.hashes).sort());
const traces = new Map(cases.map(([id, ...steps]) => [id, steps]));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function frame(name) {
    const path = join(dir, name + '.rgba');
    const pixels = await readFile(path).catch(async err => {
        if (err.code !== 'ENOENT') throw err;
        return gunzipSync(await readFile(path + '.gz'));
    });
    assert.equal(pixels.length, 640 * 512 * 4);
    assert.equal(sha(pixels), expected.hashes[name], name);
    return pixels;
}
function glyph(pixels, col, row) {
    let mask = 0n;
    for (let y = row * 16; y < (row + 1) * 16; y += 2) {
        for (let x = col * 16; x < (col + 1) * 16; x += 2) {
            mask = (mask << 1n) | BigInt(pixels[4 * (640 * y + x) + 2] > 0);
        }
    }
    return mask;
}

// The final screens of the chain trials show 20, 30, 40, 50, 70, 90,
// 110, ... 280, ... 360. Identify all ten digits from the indicated cells.
const digits = new Map([[0n, ' ']]);
for (const [digit, [n, col]] of [[1,15],[7,14],[1,14],[2,14],[3,14],
    [4,14],[16,15],[5,14],[14,15],[6,14]].entries()) {
    const id = 'chain-0-' + String(n).padStart(2, '0');
    const pixels = await frame(id + '-' + (n === 16 ? 33 : 3));
    digits.set(glyph(pixels, col, 12), String(digit));
}
assert.equal(digits.size, 11);
function number(pixels, col, row) {
    const text = [0,1,2].map(i => digits.get(glyph(pixels, col+i, row)) ?? '?').join('');
    assert.match(text, /^\d{2}(?:\d| )$/);
    return Number(text);
}
function yellowCentre(pixels) {
    let left = 640, right = -1;
    for (let y = 0; y < 512; y += 2) {
        for (let x = 0; x < 640; x += 2) {
            const k = 4 * (640 * y + x);
            if (pixels[k] && pixels[k+1] && !pixels[k+2]) {
                left = Math.min(left, x);
                right = Math.max(right, x);
            }
        }
    }
    assert.ok(left <= right);
    return (left + right) / 2;
}
const safe = glyph(await frame('coast-177-3'), 0, 6);
const bumpy = glyph(await frame('coast-100-3'), 0, 6);
assert.notEqual(safe, bumpy);
function landing(pixels, short, grade, x, bar, fuel, score) {
    assert.equal(glyph(pixels, 0, 6), grade);
    assert.equal(yellowCentre(pixels), x);
    const shift = short ? 2 : 0;
    let width = 0;
    while (width < 400 && pixels[4 * (640 * (190 + 16*shift) + 144 + width) + 2]) width++;
    assert.equal(width, bar);
    assert.equal(number(pixels, 18, 13 + shift), fuel);
    assert.equal(number(pixels, 14, 14 + shift), score);
}
function cells(pixels) {
    const counts = new Uint8Array(40 * 32);
    for (let y = 0; y < 512; y += 2) {
        for (let x = 0; x < 640; x += 2) {
            if (pixels[4 * (640 * y + x)]) counts[(y >> 4) * 40 + (x >> 4)]++;
        }
    }
    return [...counts.keys()].filter(k => counts[k] >= 28).map(k => [k % 40, Math.floor(k / 40), counts[k]]);
}

for (const [coast, grade, air, x, fuel, score] of [
    [100,bumpy,428,394,100,10], [107,bumpy,424,390,130,20],
    [170,safe,394,394,98,10], [177,safe,390,390,128,30]
]) {
    const id = 'coast-' + coast;
    landing(await frame(id + '-1'), false, bumpy, 528, 144, 112, 10);
    assert.equal(yellowCentre(await frame(id + '-2')), air);
    const short = x === 394;
    landing(await frame(id + '-3'), short, grade, x, short ? 144 : 48, fuel, score);
    const controls = traces.get(id);
    assert.deepEqual(controls.slice(controls.indexOf('!') + 1).filter(s => s.keys?.includes(32))
        .map(s => s.frames), [60,40,30,25]);
}
landing(await frame('range-136-1'), false, bumpy, 528, 144, 112, 10);
assert.equal(yellowCentre(await frame('range-136-2')), 420);
landing(await frame('range-136-3'), true, bumpy, 392, 144, 100, 10);
for (let hold = 16; hold <= 49; hold++) {
    const grade = hold === 16 ? bumpy : safe;
    const band = hold < 28 ? 0 : hold < 39 ? 1 : 2;
    const id = 'burn-' + hold;
    assert.deepEqual(traces.get(id).at(-3), {keys:[32], frames:hold, release:0});
    assert.equal(traces.get(id).at(-2), 280 - hold);
    landing(await frame(id + '-1'), false, grade, 390, 48, hold === 16 ? 130 : 129-band, 20+10*band);
}
for (const [controls, grade, fuel, score] of [
    ['0-25',safe,259,130], ['0-30',safe,258,140], ['0-40',safe,257,150],
    ['10-25',safe,258,150], ['15-30',safe,260,120], ['20-35',bumpy,261,120]
]) {
    landing(await frame('ten-' + controls + '-1'), false, bumpy, 186, 48, 242, 110);
    landing(await frame('ten-' + controls + '-2'), false, grade, 330, 160, fuel, score);
}
console.log('MARSLANDER: 45 approaches, positions, distance bars, grades, fuel and scores verified');

const totals = [20,30,40,50,70,90,110,130,150,170,190,220,250,280,320,360];
for (const [pulse, stops] of [[0, totals.map((_, i) => i+1)], [20, [5,6,8,10]]]) {
    const longest = stops.at(-1);
    const prefix = 'chain-' + pulse + '-';
    const full = traces.get(prefix + longest).filter(s => s !== '!');
    for (const n of stops) {
        const id = prefix + String(n).padStart(2, '0');
        // Every shorter case leaves the controls untouched after the same prefix.
        const played = traces.get(id).filter(s => s !== '!').slice(0, -1);
        assert.deepEqual(played, full.slice(0, played.length));
        assert.equal(played.filter(s => s.down?.includes(32)).length, n + Number(pulse > 0));
        const first = n === longest ? 1 : n;
        let k = 0;
        for (let shot = first; shot <= n; shot++) {
            const before = cells(await frame(id + '-' + ++k));
            const after = cells(await frame(id + '-' + ++k));
            const row = shot === 1 ? (pulse ? 5 : 2) : 1;
            const col = before[0][0];
            assert.deepEqual(before.map(([x,y]) => [x,y]), [[col,row], [col,31]], id + ' before ' + shot);
            assert.deepEqual(after.map(([x,y]) => [x,y]), [[col,31]], id + ' after ' + shot);
        }
        assert.equal(number(await frame(id + '-' + ++k), 14, 12), totals[n-1] + (pulse ? 30 : 0));
    }
}
console.log('BUGZAP: 20 prefix scores and both complete chains verified');

// Empirical timing fit. A switch after n transitions adjusts all remaining
// intervals by 1.15 callbacks. No switch is represented by n = 28.
const fast = 6.30, slow = 7.45;
let maxError = 0;
for (const [press, first, last, rate, change = 28] of [
    [1,6,153,fast], [45,48,196,fast], [98,101,248,fast], [160,164,310,fast],
    [180,184,332,fast], [215,219,374,fast,21], [230,234,401,fast,11],
    [245,250,429,slow], [250,254,434,slow], [268,272,441,slow,19],
    [310,314,484,fast,8], [430,433,581,fast], [555,559,735,fast,4], [900,905,1084,slow]
]) {
    const id = 'fall-' + press;
    const steps = traces.get(id);
    assert.deepEqual(steps.slice(0, 6), [738,'Y',745,[32],press,{down:[32]}]);
    let t = press;
    for (let n = 0; n <= 28; n++) {
        t += steps[6 + 2*n];
        const visible = cells(await frame(id + '-' + (n+1)));
        const targets = visible.filter(([, , count]) => count === 30 || count === 31);
        assert.deepEqual(targets.map(([,row]) => row), [n + 3], id + ' at ' + t);
        assert.notEqual(targets[0][0], 0);
        if (n === 0) assert.equal(t, first);
        if (n === 28) assert.equal(t, last);
        const adjustment = (rate === fast ? slow-fast : fast-slow) * Math.max(0, n-change);
        const predicted = rate*n - 0.038*n*n + adjustment;
        maxError = Math.max(maxError, Math.abs(t-first-predicted));
    }
}
assert.ok(maxError <= 2, 'Timing fit exceeded two callbacks');
console.log('BUGZAP: 14 descents, 406 row observations, max residual', maxError.toFixed(3), 'callbacks');
console.log(cases.length, 'trials,', labels.length, 'verified RGBA hashes');
