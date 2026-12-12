#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// The supplier records describe the English Introductory Cassette. All
// BASIC II code run here comes from Brickwright's independent editions.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {runPrompts} from './probe-electron-memory.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const json = async path => JSON.parse(await readFile(path, 'utf8'));

// Select paired event logs and display digests, never guest code or images.
// Keep the order stable so one digest pins every selected event and hash.
export async function observations (supplier) {
    const rows = [];
    const hashes = {};
    const groups = [
        ['lab-20261210/', /^(hunt-|board-two$|block-|pulse-width-|river-first$|greeter-return$)/],
        ['followup-20261210/driving/', /^b[56]-/],
        ['followup-20261210/flights/', /^(coast-\d|range-|burn-|ten-)/],
        ['depth-20261210/book-', /^book-/],
        ['studio-20261210/piano-', /^piano-/],
        ['studio-20261210/workshop-', /^(sketch-fill$|design-|intro-|digital$)/],
        ['studio-20261210/transport-', /^load-/]
    ];
    const reports = await Promise.all(groups.map(async ([group, selected]) => {
        const prefix = join(supplier, 'validation', 'electron-starter-' + group);
        const [cases, frames] = await Promise.all([json(prefix + 'cases.json'), json(prefix + 'frames.json')]);
        return {cases, frames, selected};
    }));
    for (const {cases, frames, selected} of reports) {
        assert.equal(frames.emulator, '31160f93e4d4bb5a4a0ea4fbfa362cec5e6a8069da1d963048b43d1a2217f107');
        assert.equal(frames.image, 'f935988b2c30a87c6bb57d5e35f2e4bd71d816a3986e78c89fdaeebeef1cccf6');
        for (const trial of cases) {
            const [id, , ...events] = trial;
            if (!selected.test(id)) continue;
            rows.push(trial);
            let index = 0;
            for (const event of events) {
                if (event !== '!') continue;
                const name = id + '-' + (++index);
                assert.ok(!Object.hasOwn(hashes, name), 'Duplicate display ' + name);
                assert.match(frames.hashes[name], /^[a-f0-9]{64}$/, name);
                hashes[name] = frames.hashes[name];
            }
        }
    }
    assert.equal(sha(JSON.stringify({rows, hashes})), '8fed446689c5b535edecf5ed651a3404a4f81e1126253ce7bf583c50c374cf8b',
        'Expected the 76 input sequences and 280 screen digests from the pinned English cassette reports');
    return {rows, hashes};
}

// The first report keeps 33 input sequences in its observer rather than
// cases.json. Pin the driver as text and inspect only the recorded hashes.
// Never import or execute a supplied observer to collect an inventory.
export async function workflowObservations (supplier, previous) {
    const root = join(supplier, 'validation', 'electron-starter-workflows-20261210');
    const [driver, frames] = await Promise.all(['observe.cjs', 'frames.json'].map(async file =>
        (await readFile(join(root, file), 'utf8')).replaceAll('\r\n', '\n')));
    assert.equal(sha(driver), 'd748144273cd95f950473fab7f2a98f0569a47e4d38c5406e5e5c9605bd516a1');
    assert.equal(sha(frames), '92a11021b2b4c338fe55b0549c345a0d273f8e4322c3f5cf16613fbd313c5a9e');
    const {hashes} = JSON.parse(frames);
    const counts = new Map();
    for (const [key, digest] of Object.entries(hashes)) {
        const [, name, index] = key.match(/^([a-z0-9-]+)-(\d+)$/);
        assert.equal(Number(index), (counts.get(name) || 0) + 1);
        assert.match(digest, /^[0-9a-f]{64}$/);
        assert.ok(!Object.hasOwn(previous, key));
        counts.set(name, Number(index));
    }
    // Match checkpoints across the two reports. Sampling the same screen
    // at a different step is common when a lesson has multiple entry paths.
    const alignments = [
        ['intro-1', 'intro-clock-1'], ['intro-2', 'load-motor-1'], ['intro-3', 'load-motor-2'],
        ['intro-4', 'load-motor-3'], ['keyboard-3', 'hunt-error-1'], ['greeter-2', 'greeter-return-1'],
        ['rivergame-2', 'river-first-1'], ['sketch-1', 'sketch-fill-1'], ['sketch-2', 'sketch-fill-2'],
        ['solver-2', 'book-solver-2'], ['turtle-1', 'book-checks-1'], ['patterns-3', 'design-34-5'],
        ['drive-fast-1', 'board-two-1'], ['player-first-1', 'block-eleven-1'], ['fire-20-1', 'pulse-width-1-1']
    ];
    for (const [a, b] of alignments) assert.equal(hashes[a], previous[b], a + ' and ' + b);
    for (const name of ['message', 'island', 'planets', 'bye']) {
        assert.notEqual(hashes[name + '-1'], hashes[name + '-2']);
    }
    assert.equal(hashes['bye-2'], hashes['bye-3']);
    assert.equal(new Set([1, 2, 3].map(i => hashes['biorhythms-' + i])).size, 3);
    return {trials: counts.size, checkpoints: Object.keys(hashes).length,
        distinct: new Set(Object.values(hashes)).size, alignments: alignments.length,
        combinedDistinct: new Set([...Object.values(previous), ...Object.values(hashes)]).size};
}

// Repeat the supplier's SKETCH crop measurement only on a local replay.
// The cursor interrupts the horizontal line between x=311 and x=316.
function greenSamples (pixels) {
    const samples = [];
    for (let y = 220; y <= 279; y++) {
        for (let x = 290; x <= 354; x++) {
            const i = 4 * (640 * y + x);
            if (pixels[i] === 0 && pixels[i + 1] === 255 && pixels[i + 2] === 0) samples.push([x, y]);
        }
    }
    return samples;
}

export async function compareFrames (hashes, directory) {
    for (const [name, digest] of Object.entries(hashes)) {
        const pixels = await readFile(join(directory, name + '.rgba'));
        assert.equal(pixels.length, 640 * 512 * 4, name);
        assert.equal(sha(pixels), digest, name);
        if (name === 'sketch-fill-5') assert.deepEqual(greenSamples(pixels), []);
        if (name === 'sketch-fill-6') {
            const row = [304, 305, 306, 307, 308, 309, 310, 311, 316, 317, 318, 319];
            assert.deepEqual(greenSamples(pixels), row.map(x => [x, 246]));
        }
    }
}

export function displayGroups (hashes) {
    // A matching frame only establishes what was visible at the checkpoint.
    const count = names => new Set(names.map(name => {
        assert.ok(hashes[name], name);
        return hashes[name];
    })).size;
    const hunt = [1, 2, 3].map(i => count(['hunt-correct-' + i, 'hunt-error-' + i]));
    const burn = [[16, 16], [17, 27], [28, 38], [39, 49]].map(([lo, hi]) =>
        count(Array.from({length: hi - lo + 1}, (_, i) => 'burn-' + (lo + i) + '-1')));
    assert.deepEqual(hunt, [1, 2, 1]);
    assert.equal(count(['board-two-6', 'board-two-7', 'board-two-8']), 1);
    assert.equal(count(['board-two-9', 'board-two-10']), 1);
    assert.equal(count(['board-two-8', 'board-two-9', 'board-two-12']), 3);
    // Compare matched offsets after releasing Space, including the
    // two different sample indices at 412 callbacks.
    const drive = [[5, 1], [6, 2], [7, 3], [8, 5]].map(([coast, pulse]) =>
        count(['b6-coast-' + coast, 'b6-pulse-' + pulse]));
    assert.deepEqual(drive, [1, 2, 2, 2]);
    assert.deepEqual(burn, [1, 2, 1, 1]);
    // Aligned displays can say more than the number of different frames.
    // Both GOMOKU trials share four exchanges. The fifth move differs.
    const blocks = Array.from({length: 8}, (_, i) => count(['block-six-' + (i + 1), 'block-eleven-' + (i + 1)]));
    assert.deepEqual(blocks, [1, 1, 1, 1, 1, 2, 2, 2]);
    for (const id of ['block-six', 'block-eleven']) assert.equal(count([id + '-6', id + '-7']), 1);
    const pulses = [1, 2, 3].map(i => count([0, 1, 5, 12].map(width => 'pulse-width-' + width + '-' + i)));
    assert.deepEqual(pulses, [1, 3, 3]);
    for (const i of [2, 3]) assert.equal(count(['pulse-width-1-' + i, 'pulse-width-5-' + i]), 1);
    for (const id of ['river-first', 'greeter-return']) {
        assert.equal(count([1, 2, 3, 4].map(i => id + '-' + i)), 4);
    }

    // Both TURTLE prompts and SOLVER share their first display. The first
    // commands produce three different frames, even the rejected input.
    for (const [i, expected] of [[1, 1], [2, 3]]) {
        assert.equal(count(['book-turtle-', 'book-checks-', 'book-solver-'].map(prefix => prefix + i)), expected);
    }
    assert.equal(count(['sketch-fill-5', 'sketch-fill-6']), 2);
    assert.equal(count([3, 4, 5, 6].map(i => 'piano-visibility-' + i)), 1);
    assert.equal(count(['piano-visibility-6', 'piano-visibility-7']), 2);
    // Rapid taps 24 and 25 match the displays after paced taps 19 and 24.
    for (const [rapid, paced] of [[1, 5], [2, 10]]) {
        assert.equal(count(['piano-scroll-' + rapid, 'piano-pace-' + paced]), 1);
    }
    assert.equal(count(['piano-pace-1', 'piano-pace-14']), 1);

    assert.equal(count(['design-gate-1', 'design-gate-2']), 1);
    for (const pair of ['00', '34', '99']) {
        const frame = i => 'design-' + pair + '-' + i;
        assert.equal(count([frame(1), frame(2)]), 1);
        assert.equal(count([frame(3), frame(4), frame(5)]), 1);
        assert.equal(count([frame(2), frame(3), frame(6)]), 3);
    }
    assert.equal(count(['design-00-3', 'design-34-3', 'design-99-3']), 3);
    assert.equal(count(['digital-2', 'digital-3', 'digital-4']), 3);
    // Manual tape transport adds two prompts. Align the welcome through
    // the advance question, then compare the KEYBOARD opening.
    for (const i of [1, 2, 3, 4, 5, 6, 7]) {
        assert.equal(count(['load-by-hand-' + (i === 7 ? 9 : i + 1), 'load-motor-' + i]), 1);
    }
    return {checkpoints: Object.keys(hashes).length, distinct: new Set(Object.values(hashes)).size,
        huntDistinctByCheckpoint: hunt, burnDistinctByBand: burn,
        blockDistinctByCheckpoint: blocks, pulseDistinctByCheckpoint: pulses};
}

const expect = (screen, label) => assert.ok(screen.includes(label), 'Missing ' + label + ' in ' + screen.slice(-900));
const target = (screen, de) => {
    const match = screen.match(de ? /Suche +([A-Z0-9])\n/ : /Find +([A-Z0-9])\n/);
    assert.ok(match, 'Expected a visible hunt target');
    return match[1];
};

export function* keyboard (de) {
    const first = target(yield '5', de);
    const miss = first === 'W' ? 'E' : 'W';
    const feedback = yield miss;
    expect(feedback, miss + (de ? ' getippt. Versuche ' : ' typed. Try ') + first);
    assert.equal(target(yield ' ', de), first);
    const corrected = yield first;
    expect(corrected, de ? 'Richtig 1/12   Fehler 1' : 'Correct 1/12   Errors 1');
    const second = target(yield ' ', de);
    assert.notEqual(second, first);
    const next = yield second;
    expect(next, de ? 'Richtig 2/12   Fehler 1' : 'Correct 2/12   Errors 1');
    const times = screen => {
        const match = screen.match(de ? /Zuletzt (\d+\.\d\d)s +Mittel (\d+\.\d\d)s/ :
            /Last (\d+\.\d\d)s +Average (\d+\.\d\d)s/);
        assert.ok(match, 'Expected both search times');
        return match.slice(1).map(s => Math.round(Number(s) * 100));
    };
    const [a, average1] = times(corrected);
    const [b, average2] = times(next);
    assert.equal(average1, a);
    assert.equal(average2, Math.round((a + b) / 2));
    const key = first.toLowerCase();
    for (const hits of [2, 3]) {
        yield '\t';
        const progress = yield '9';
        expect(progress, de ? 'Treffer ' + hits + '   Fehler 1' : 'Hits ' + hits + '   Misses 1');
        // TAB(x,9) writes the first progress row. Match key, hit and
        // miss counts, measured time and review count on that same row.
        const row = progress.replace(/\x1f.\t/g, ' ').replace(/\n\r/g, '');
        assert.match(row, new RegExp(' ' + key + ' ' + (hits - 1) + ' 1 [0-9.]+s ' + (5 - hits)));
        if (hits === 2) {
            expect(yield '\r', (de ? 'Schwerpunkt ' : 'Focus on ') + key);
            expect(yield key, de ? 'Richtig 1/16   Fehler 0' : 'Correct 1/16   Errors 0');
        }
    }
    yield 'Q';
    return {first, miss, second, review: [3, 2]};
}

// Same steering inputs as the supplier's tests/electron-starter-courier.test.mjs.
// Here every speed change, turn and jump goes through the interactive loop.
export const rings = [...Array(3).fill('KioiOKKOioiOO'), ...Array(4).fill('KIIOIoIOIIoio'), 'KiOOIOiOIOOio'];
export const ringKeys = rings.map(route => [...route].map(turn => {
    const direction = turn.toUpperCase();
    return (turn === direction ? '5' : '4') + direction + 'J';
}).join(''));
export function* dodgems (de) {
    const scores = [];
    const read = (screen, board) => {
        const dots = screen.match(de ? /REST (\d+)  TEMPO/ : /DOTS (\d+)  SPEED/);
        assert.ok(dots, 'Expected a road display');
        const left = Number(dots[1]);
        assert.ok(left >= 1 && left <= 139);
        const points = 140 * (board - 1) + 139 - left;
        expect(screen, de ? `PUNKTE ${points}  REKORD ${points}  RUNDE ${board}\n` :
            `SCORE ${points}  BEST ${points}  BOARD ${board}\n`);
        expect(screen, de ? 'Turnier  ' : 'Campaign ');
        const rivals = de ? ['FOLGEN', 'JAGD', 'ABFANGEN'] : ['TAIL', 'CHASE', 'INTERCEPT'];
        expect(screen, rivals[board === 1 ? 0 : board < 4 ? 1 : 2]);
        expect(screen, de ? 'PAUSE    P' : 'PAUSED    P');
        return points;
    };
    let board = 1;
    let points = read(yield 'T', board);
    assert.equal(points, 0);
    for (const route of rings) {
        for (const [i, turn] of [...route].entries()) {
            const direction = turn.toUpperCase();
            assert.equal(read(yield turn === direction ? '5' : '4', board), points);
            assert.equal(read(yield direction, board), points);
            if (i === route.length - 1) board++;
            const after = read(yield 'J', board);
            assert.ok(after >= points);
            points = after;
        }
        assert.equal(points, (board - 1) * 140);
        scores.push(points);
    }
    yield 'Q';
    return {board, scores};
}

export function* marslander (de) {
    // Change one variable at a time in the simulator, including the tank cap.
    let lab = yield 'M';
    for (const kept of [0, 10, 20, 30]) {
        if (kept) lab = yield 'F';
        expect(lab, (de ? 'Tank bei Kontakt ' : 'Fuel at contact ') + (100 - kept));
        expect(lab, (de ? 'Angebot 30   Getankt ' : 'Fuel offered 30   Kept ') + kept);
        expect(lab, (de ? 'Verfallen ' : 'Overflow ') + (30 - kept) + '   Tank 100/100');
    }
    expect(yield '2', de ? 'Sicher. Kein Auftrag, kein Tanken.' : 'Safe. No delivery or fuel here.');
    lab = yield '1';
    for (let i = -4; i <= 9; i++) {
        const down = Math.abs(i) * 5;
        expect(lab, (de ? 'Ab ' : 'Down ') + down + '  Drift 0');
        const points = 5000 - 100 * down;
        expect(lab, (de ? 'Punkte ' : 'Points ') + points + ' + 0 = ' + points);
        lab = yield String.fromCharCode(i < 0 ? 139 : 138);
    }
    expect(lab, de ? 'Absturz!' : 'Crash!');
    yield 'M';
    expect(yield 'L', de ? 'Noch keine Eintraege.' : 'No flights recorded yet.');
    yield 'L';

    // Stay inside PROCmain through three practice flights. A fresh RUN
    // or a prompt-level call changes the live storage and misses failures.
    const awards = [3192, 2838, 753];
    const totals = [3192, 6030, 6783];
    let flight = yield 'T';
    for (const [i, award] of awards.entries()) {
        const label = (de ? 'Lieferung +' : 'Delivery +') + award + '.';
        for (let n = 0; n < 300 && !flight.includes(label); n++) flight = yield null;
        expect(flight, label);
        expect(flight, de ? `PUNKTE ${totals[i]}  REKORD 0` : `SCORE ${totals[i]}  BEST 0`);
    }
    for (const i of [2, 1, 0]) {
        const entry = yield i === 2 ? 'L' : String.fromCharCode(136);
        expect(entry, (i + 1) + '/3');
        expect(entry, de ? 'Geliefert' : 'Delivered');
        expect(entry, (de ? 'Punkte +' : 'Points +') + awards[i]);
        expect(entry, (de ? 'Gesamt ' : 'Total ') + totals[i]);
        expect(entry, de ? 'Angebot 30 ' : 'Offered 30 ');
        expect(entry, (de ? 'Tank ' : 'Fuel ') + ['71.4 + 28.6', '67.2 + 30', '65.2 + 30'][i]);
    }
    yield 'Q';
    return {awards, totals};
}

const activities = {keyboard, marslander, dodgems};
export async function runEdition (checkout, id, language, sourceLines) {
    const name = (language === 'de' ? 'de-' : '') + id;
    const path = new URL('../examples/electron-basic-ii/' + name + '.bas', import.meta.url);
    const lines = sourceLines ?? (await readFile(path, 'utf8')).trimEnd().split(/\r?\n/);
    const journey = activities[id](language === 'de');
    let previous = 0;
    let keys = 0;
    let minimumFreeAtKey = Infinity;
    function* commands () {
        yield 'MODE 6';
        for (const line of lines) assert.equal((yield line).output, '>', line);
        const {output} = yield 'RUN';
        assert.doesNotMatch(output.slice(-160), / at line \d+/);
        assert.match(output, />$/);
        const result = journey.next(output.slice(previous));
        assert.ok(result.done, name + ' exited before the last key');
        return {name, keys, minimumFreeAtKey, ...result.value};
    }
    return runPrompts(checkout, commands(), ({output, timed, stack, free}) => {
        const step = journey.next(output.slice(previous));
        assert.ok(!step.done, name + ' requested an extra key');
        previous = output.length;
        assert.ok(stack > free);
        minimumFreeAtKey = Math.min(minimumFreeAtKey, stack - free);
        if (step.value === null) {
            assert.ok(timed, 'Expected a timed poll during practice');
            return 0;
        }
        keys++;
        return step.value.charCodeAt(0);
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values: {supplier, cases, frames, elkjs}} = parseArgs({options: {
        supplier: {type: 'string'}, cases: {type: 'string'}, frames: {type: 'string'}, elkjs: {type: 'string'}
    }});
    if (!supplier && (!elkjs || cases || frames)) {
        throw Error('Use --supplier <crispbasic> [--cases <new file>] [--frames <directory>] or --elkjs <checkout>');
    }
    if (supplier) {
        const {rows, hashes} = await observations(supplier);
        if (cases) await writeFile(cases, JSON.stringify(rows) + '\n', {flag: 'wx'});
        if (frames) await compareFrames(hashes, frames);
        console.log(JSON.stringify({englishCassette: frames ? 'replayed frames checked' : 'supplier records only',
            trials: rows.length, ...displayGroups(hashes),
            additionalWorkflowReport: await workflowObservations(supplier, hashes)}));
    }
    if (elkjs) {
        for (const id of Object.keys(activities)) {
            for (const language of ['en', 'de']) {
                console.log(JSON.stringify({brickwright: await runEdition(elkjs, id, language)}));
            }
        }
    }
}
