// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {run, compiled} from './helpers/electron-starter.mjs';
import {validStarterState} from '../overlay/scratch-gui/src/lib/basic-electron-starter-state.js';

const course = 'fj jf ff jj fjfj jfjf';
const learn = 'LL8' + course + '\t9S\x89\x8b\x89\nQ'; // DE layout, course, first interval and goal.
const play = 'A4S 2K++1R6Q';
const draw = '34SFVGQ';

test('PIANO keeps lengths, rests, editor, selection, undo and redo across INTRO', () => {
    const first = run('piano-en-expanded', play);
    const score = first.state.piano;
    assert.deepEqual(score['pianoScore%'].slice(0, 4), [321, 579, 576, 1101]);
    const intro = run('intro-en-expanded', 'L\n3\n', {...first, visits: 4});
    const {stop, state} = run('piano-de-expanded', 'Q', intro);
    assert.deepEqual(state.piano, score);
    assert.equal(stop.variables['pianoCount%'], 4);
    assert.equal(stop.variables['pianoCursor%'], 0);
    assert.equal(stop.variables['pianoMark%'], 0);
    assert.equal(stop.variables['pianoTempo%'], 170);
    assert.equal(stop.variables['pianoInsert%'], -1);
    assert.deepEqual(stop.arrays['pianoNotes%'].values.slice(0, 4), [0, 2, -1, 12]);
    assert.deepEqual(stop.arrays['pianoLengths%'].values.slice(0, 4), [1, 2, 2, 4]);
    const undo = run('piano-de-expanded', '5Q', {state});
    assert.equal(undo.state.piano['pianoTotal%'], 3);
    assert.equal(undo.state.piano['pianoScore%'][3], 0);
    assert.deepEqual(run('piano-en-expanded', '5Q', undo).state.piano, score);
    const empty = run('piano-de-expanded', '0Q', undo);
    assert.equal(empty.state.piano['pianoTotal%'], 0);
    assert.equal(run('piano-en-expanded', '5Q', empty).state.piano['pianoTotal%'], 3);
});

test('PIANO resumes an ear exercise silently and checks the next pitch', () => {
    const first = run('piano-en-expanded', 'A S3WA \bQ');
    const next = run('piano-de-expanded', 'SQ', first);
    assert.equal(next.state.piano['pianoBlind%'], -1);
    assert.equal(next.state.piano['pianoMiss%'], 1);
    assert.equal(next.state.piano['pianoHints%'], 1);
    assert.equal(next.state.piano['pianoTry%'], 3);
    assert.equal(next.stop.variables['pianoPlaying%'], 0);
    assert.equal(next.stop.variables['pianoTotal%'], 3);
});

test('PATTERNS restores both recipes at their saved steps and swaps them on B', () => {
    const first = run('patterns-en-expanded', draw);
    const original = first.state.patterns;
    assert.equal(original['patternFamily%'], 5);
    assert.equal(original['savedPair$'], '34');
    assert.equal(original['savedGroups%'], 4);
    const again = run('patterns-de-expanded', 'BQ', first);
    const pattern = again.state.patterns;
    assert.equal(pattern['patternFull%'], -1);
    assert.equal(pattern['patternGuide%'], -1);
    for (const field of ['Pair$', 'Family%', 'Turn%', 'Ripple%', 'Outer', 'Palette%', 'Groups%', 'Phase', 'PhaseTail%', 'Mirror%']) {
        assert.equal(pattern['pattern' + field], original['saved' + field]);
        assert.equal(pattern['saved' + field], original['pattern' + field]);
    }
    assert.deepEqual(run('patterns-en-expanded', 'BQ', again).state.patterns, original);
    const one = run('patterns-en-expanded', '0Q');
    assert.equal(run('patterns-de-expanded', '7Q', one).state.patterns['patternPair$'], '07');
});

test('PATTERNS restores the full 160-group preset without shifting its endpoints', () => {
    const first = run('patterns-en-expanded', 'DQ');
    const restored = run('patterns-en-expanded', 'Q', first);
    assert.equal(restored.stop.variables['patternGroups%'], 160);
    assert.deepEqual(restored.stop.electron.pixels, first.stop.electron.pixels);
});

test('KEYBOARD carries course, layout, timing book, chart and plan, respecting its reset and private lines', () => {
    const first = run('keyboard-en-expanded', learn);
    const book = first.state.keyboard['learn%'];
    assert.equal(book[0], 1);
    assert.equal(book[1], course.length);
    assert.deepEqual(book.slice(5, 8), [1, 1, 2]);
    assert.deepEqual(book.slice(575), [2, 3, 7, 14, 30, 60, 3]);
    const next = run('keyboard-de-expanded', '1xas\tQ', first);
    const hits = next.state.keyboard['learn%'];
    assert.equal(hits[1], course.length + 2);
    assert.equal(hits[2], 1);
    assert.equal(hits[408], 1); // Left little finger, one hit and one miss.
    assert.equal(hits[409], 1);
    assert.equal(hits[436], hits[1]);
    assert.equal(hits[437], hits[2]);
    assert.equal(hits[439], 1);
    const own = run('keyboard-en-expanded', '0secret\nsecretQ', next);
    assert.equal(own.state.keyboard['learn%'][0], 2);
    assert.deepEqual(Object.keys(own.state.keyboard), ['learn%']);
    assert.equal(JSON.stringify(own.state).includes('secret'), false);
    const erased = run('keyboard-de-expanded', '9XYQ', own).state.keyboard['learn%'];
    assert.equal(erased[7], 2);
    assert.deepEqual(erased.slice(575), book.slice(575));
    assert.equal(erased.slice(0, 575).some((v, i) => i !== 7 && v !== 0), false);
});

test('malformed scores, incomplete recipes and invalid progress are refused as a whole', () => {
    const first = run('piano-en-expanded', play);
    const drawing = run('patterns-de-expanded', draw, first);
    const {state} = run('keyboard-en-expanded', learn, drawing);
    assert.ok(validStarterState(state));
    for (const corrupt of [
        s => { s.piano['pianoCursor%'] = 5; },
        s => { s.piano['pianoScore%'][2] = 0; },
        s => { s.piano['pianoBackup%'][0] = 335; }, // Invalid low nibble 15.
        s => { s.patterns['savedPair$'] = '7:'; },
        s => { s.patterns['savedPalette%'] = 0; },
        s => { s.keyboard['learn%'][6] = 10; },
        s => { s.keyboard['learn%'][575] = 4; },
        s => { s.keyboard['learn%'].pop(); }
    ]) {
        const copy = structuredClone(state);
        corrupt(copy);
        assert.equal(validStarterState(copy), false);
    }
});

test('both compiled targets restore and update all three practice activities in either language', {
    skip: !process.env.WASI_SDK_PATH && !process.env.WASI_CC && !process.env.EMCC,
    timeout: 120000
}, async () => {
    const first = run('piano-en-expanded', play);
    const second = run('patterns-en-expanded', draw, first);
    let seed = run('keyboard-en-expanded', learn, second);
    for (const [name, input] of [['piano', '5Q'], ['patterns', 'BQ'], ['keyboard', '1xas\tQ']]) {
        const again = await compiled(name + '-de-expanded', 'Q', 'wasm32-wasi', seed);
        assert.deepEqual(again.state[name], seed.state[name]);
        const updated = await compiled(name + '-en-expanded', input, 'wasm32-brickwright', again);
        const expected = run(name + '-en-expanded', input, seed);
        assert.deepEqual(updated.state[name], expected.state[name]);
        seed = updated;
    }
    assert.equal(seed.state.piano['pianoTotal%'], 3);
    assert.equal(seed.state.patterns['patternPair$'], '34');
    assert.equal(seed.state.keyboard['learn%'][2], 1);
});
