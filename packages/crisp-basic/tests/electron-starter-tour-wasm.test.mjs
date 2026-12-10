// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createWasmSession} from '../browser.mjs';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {openTour, prepareTour, nextStop, tourSource, clockValue} from '../examples/electron-starter/web/tour.mjs';

const base = new URL('../examples/electron-starter/', import.meta.url);
const load = name => readFile(new URL(name, base), 'utf8');
const [{programs}, cards, intro] = await Promise.all([
    load('manifest.json').then(JSON.parse), load('de/activities.json').then(JSON.parse), load('intro.bas')
]);
const slots = prepareTour(intro, programs);
function trip(route, german = false) {
    let state = openTour(route, new Set(), slots);
    return async (id, input, expected) => {
        assert.equal(state?.id, id);
        const [source, messages] = await Promise.all([load(id + '.bas'), load('de/' + id + '.json')]);
        const listing = german ? germanStarterSource(source, id, JSON.parse(messages), programs, cards) : source;
        const session = createWasmSession({timeoutMs: 10000, sound:false});
        try {
            const result = await session.run(tourSource(listing, state), {input, filename:id + '.bas'});
            assert.equal(result.status, 'completed', id + ' ' + JSON.stringify(result.error));
            if (expected) assert.match(result.text, expected);
            state = nextStop(state, slots, result.output);
            if (state?.resume) german = !german;
            return state;
        } finally { await session.dispose(); }
    };
}

for (const de of [false, true]) {
    test('browser BASIC launcher carries a full cassette through BYE · ' + (de ? 'DE' : 'EN'), async () => {
        const go = trip('tape', de);
        const keys = ['Q','Q','CVBNM1\x89Q','Q','Q\r','2L0915\rLQ','Q','  ','34FFDG UQ','Q','Q','Q','V4EEEEEAFQ',' Q'];
        const ids = programs.filter(p => p.id !== 'intro' && p.group === 'main').map(p => p.id);
        assert.equal(keys.length, ids.length);
        for (const [i, id] of ids.entries()) {
            const state = await go('intro', i === 0 ? 'T12:34:20\r  ' : ' ');
            assert.equal(state.stop, i + 1);
            const marker = {
                piano: /P I A N O     Electron/,
                clock: de ? /12:34:\d\d[\s\S]*Richtig!/ : /12:34:\d\d[\s\S]*Correct!/,
                message: de ? /Weiter geht es mit PATTERNS/ : /Next on your tour is PATTERNS/,
                bye: de ? /Programme besucht\s+13 \/ 17/ : /Activities visited\s+13 \/ 17/
            }[id];
            await go(id, keys[i], marker);
        }
        assert.equal(await go('intro', 'Q\r', de ? /Tour beendet/ : /Tour complete/), null);
    });
    test('browser book runs all four guided entries · ' + (de ? 'DE' : 'EN'), async () => {
        const go = trip('book', de);
        for (const [id, input, marker] of [
            ['greeter','2Maya\rWelcome!\rN1Maya\rQ', /Welcome!/],
            ['rivergame','C   Q', de ? /Fahrten 1/ : /Crossings 1/],
            ['turtle','F 3; R 90; F 5\rQ\r', /\(6,4\)/],
            ['solver','3TWHQ', /TURTLE/]
        ]) {
            await go('intro', id === 'greeter' ? '  ' : ' ');
            await go(id, input, marker);
        }
        assert.equal(await go('intro', 'Q\r', de ? /Tour beendet/ : /Tour complete/), null);
    });
}

test('switching language on a card preserves replay, clock reset and the visited mask', async () => {
    const go = trip('intro');
    await go('intro', 'GH1SQT08:30:00\rP', /Press S/);
    await go('keyboard', 'Q');
    const switched = await go('intro','L',/R replay KEYBOARD/);
    assert.equal(switched.screen, 2);
    assert.equal(switched.mask, 1 << slots.indexOf('keyboard'));
    await go('intro','R',/R wiederholt KEYBOARD/);
    await go('keyboard','Q');
    await go('intro','nnnn ');
    const state = await go('clock','409\r20\r00\rQ', /08:30:[\s\S]*09:20:/);
    assert.equal(Math.floor(state.clock.stamp / 6000), 560);
    await go('intro','R');
    await go('clock','Q', /09:20:/);
    assert.equal(await go('intro','QQ\r'), null);
});

test('side B shortcut, midnight fractions and malformed destinations', async () => {
    const go = trip('sideB');
    await go('intro',' ', /SIDE B[\s\S]*PATTERNS/);
    await go('patterns','Q');
    assert.equal(clockValue({stamp:8639999,at:500}, 530), 2);
    const state = openTour('book', new Set(), slots);
    assert.throws(() => nextStop(state, slots, Uint8Array.of(1,1,1,200,1,0,1,3,1,0,1,0,1,0)), /Invalid/);
    assert.throws(() => nextStop({...state, id:'piano'},slots, new Uint8Array()), /Missing/);
    assert.throws(() => openTour('other',new Set(),slots), /Unknown/);
});

test('workshop files round-trip all 96 slots and 512 gestures through the actual interpreter', async () => {
    const {captureWork, workshopSource, saveKey, validateWork} = await import('../examples/electron-starter/web/projects.mjs');
    for (const id of ['piano','sketch']) {
        const source = await load(id + '.bas');
        const items = id === 'piano' ? Array.from({length:96}, (_, i) => [i%14-1,4,[1,2,4][i%3]]) :
            Array.from({length:512}, (_, i) => [64+i,160,65+i,161,i%8,0,i%4,0]);
        const data = {format:'CrispBASIC Electron Starter 1', activity:id, items,
            ...(id === 'piano' ? {tempo:240, wide:1} : {})};
        const session = createWasmSession({sound:false});
        try {
            const result = await session.run(workshopSource(source, id, data), {input:saveKey + 'Q'});
            assert.equal(result.status, 'completed', JSON.stringify(result.error));
            // Find the complete printer transfer, separated from display bytes.
            const packet = result.text.match(/(?:\x01[\s\S]){100,}/g);
            assert.equal(packet?.length, 1);
            const receive = captureWork(id);
            let saved;
            for (let i = 1; i < packet[0].length; i += 2) saved = receive(packet[0].charCodeAt(i));
            assert.deepEqual(saved, data);
        } finally { await session.dispose(); }
        assert.throws(() => validateWork(id, {...data,items:[...items,items[0]]}));
        for (const bad of [null, 1.1, 65536, '1:END', ['1']]) {
            const changed = structuredClone(data);
            changed.items[0][0] = bad;
            assert.throws(() => workshopSource(source, id, changed), /Invalid workshop file/);
        }
    }
});

test('empty workshop files preserve settings and read no DATA rows', async () => {
    const {workshopSource, saveKey} = await import('../examples/electron-starter/web/projects.mjs');
    for (const id of ['piano', 'sketch']) {
        const source = await load(id + '.bas');
        const data = {format:'CrispBASIC Electron Starter 1', activity:id, items:[],
            ...(id === 'piano' ? {tempo:130, wide:1} : {})};
        const session = createWasmSession({sound:false});
        try {
            const result = await session.run(workshopSource(source, id, data), {input:saveKey + 'Q'});
            assert.equal(result.status, 'completed', JSON.stringify(result.error));
            const packet = id === 'piano' ? [0,0,130,0,1,0] : [0,0];
            const bytes = packet.flatMap(byte => [1,byte]);
            const offset = Buffer.from(result.output).indexOf(Buffer.from(bytes));
            assert.ok(offset >= 0);
            assert.notEqual(result.output[offset + bytes.length], 1);
        } finally { await session.dispose(); }
    }
});
