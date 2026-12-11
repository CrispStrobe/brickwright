// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {progressBook} from '../packages/crisp-basic/examples/electron-starter/web/learning.mjs';
import {runCompiledWasmInWorker} from '../packages/crisp-basic/src/compiled-wasm-session.mjs';
import {GRAPHICS_OPERATIONS as op} from '../packages/crisp-basic/src/graphics-protocol.mjs';
import {loadElectronWasm} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.js';
import catalogue from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.json' with {type: 'json'};
import {menuWorkspace, nextMenuActivity} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm-intro.js';
import {decodeBbcIntegers, encodeBbcIntegers} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm-records.js';
import {createElectronSession} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm-session.js';
import {z80Book} from '../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';

const base = new URL('../overlay/scratch-gui/', import.meta.url);
const load = entry => loadElectronWasm(entry, {base, fetcher: async url => new Response(await readFile(url))});
const find = (id, language) => catalogue.editions.find(item => item.id === id && item.language === language);

async function play({application, workspace}, keys) {
    let position = 0;
    const result = await runCompiledWasmInWorker(application, {
        workspace, timeoutMs: 10000,
        onGraphics(operation) {
            if (operation !== op.GET && operation !== op.INKEY) return [];
            assert.ok(position < keys.length, 'Unexpected input after ' + JSON.stringify(keys));
            return [keys.charCodeAt(position++)];
        }
    });
    assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
    assert.equal(position, keys.length);
    return {workspace: result.workspace, text: Buffer.from(result.stdout).toString('latin1')};
}

const itinerary = ['keyboard', 'sketch', 'piano', 'dodgems', 'biorhythms', 'clock', 'gomoku', 'message',
    'patterns', 'marslander', 'bugzap', 'island', 'planets', 'bye', 'greeter', 'rivergame', 'turtle', 'solver'];

for (const language of ['en', 'de']) {
    test(language + ' compiled INTRO plays every cassette and book stop, preserves learner and counts visits', async () => {
        const book = z80Book(() => null, progressBook(() => null));
        const signal = new AbortController().signal;
        let entry = find('intro', language);
        const session = createElectronSession({catalogue, entry, book, slot: '3', load(item) {
            entry = item;
            return load(item);
        }});
        const {source, application} = await load(entry);
        assert.doesNotMatch(source, /\b(?:OPENIN|OPENOUT|CHAIN|INPUT LINE)\b|\.bbc/);
        let run = await session.begin(application, signal);
        async function step(id, keys) {
            assert.equal(entry, find(id, language));
            const result = await play(run, keys);
            run = await session.advance(result.workspace, signal);
            return result.text;
        }
        const complete = language === 'de' ? 'Tour beendet' : 'Tour complete';
        const visited = language === 'de' ? 'Programme besucht' : 'Activities visited';
        for (const [index, id] of itinerary.entries()) {
            const page = await step('intro', index === 0 ? 'g  ' : index === 14 ? 'b\r  ' : ' ');
            assert.ok(page.includes(id + '-' + language + '.bas'), id);
            if (index === 14) assert.ok(page.includes(complete));
            const keys = {keyboard: '1xa\t9Q', biorhythms: 'q\r', clock: 'q\r', turtle: 'q\r'};
            const screen = await step(id, keys[id] || 'q');
            if (id === 'bye') assert.ok(screen.includes(visited + '   13 / 17'));
        }
        assert.ok((await step('intro', '19\r')).includes(complete));
        assert.ok((await step('bye', 'q')).includes(visited + '   17 / 17'));
        await step('intro', 'q\r');
        assert.equal(run, null);
        assert.deepEqual(book.progress.read('keyboard', '3').slice(1, 3), [1, 1]);
        assert.equal(book.results('intro', '1'), null);
    });
}

test('the clock crosses midnight, keeps fractional time through a language switch and can be reset', async () => {
    let activity = {id: 'intro', language: 'en'};
    async function step(id, language, keys, now) {
        assert.equal(activity.id, id);
        assert.equal(activity.language, language);
        const {application} = await load(find(id, language));
        const result = await play({application, workspace: menuWorkspace(activity, now)}, keys);
        activity = nextMenuActivity(activity, result.workspace, now);
        return result.text;
    }
    const page = await step('intro', 'en', ' \txt\r25:00:00\r23:59:5x\b9\rclock\r', 100000);
    assert.match(page, /CONTROLS.*Use 00-23/s);
    const midnight = activity.epoch + 86400000;
    assert.match(await step('clock', 'en', 'q', midnight + 1010), /00:00:01/);
    await step('intro', 'en', 'l\r', midnight + 1321);
    await step('intro', 'de', '1\r', midnight + 2399);
    assert.deepEqual(decodeBbcIntegers(menuWorkspace(activity, midnight + 7999)['menu.in'], 8).slice(4, 6), [-99, 7]);
    const display = await step('clock', 'de', 'r18\r30\r0\rq', midnight + 8010);
    assert.match(display, /00:00:08.*18:30:00/s);
    await step('intro', 'de', 'l\r', midnight + 9120);
    assert.equal(decodeBbcIntegers(menuWorkspace(activity, midnight + 13010)['menu.in'], 8)[5], 66605);
    await step('intro', 'en', 'q\r', midnight + 13500);
    assert.equal(activity, null);
});

test('language switches resume the guided card and replay stays on the preceding child', async () => {
    let activity = {id: 'intro', language: 'de'};
    for (const [id, language, keys, expected] of [
        ['intro', 'de', 'l', 'WILLKOMMEN'],
        ['intro', 'en', 'gl', 'CASSETTE TOUR'],
        ['intro', 'de', '  ', 'KASSETTEN-TOUR'],
        ['keyboard', 'de', 'q', 'KEYBOARD'],
        ['intro', 'de', 'l', '2 von 14'],
        ['intro', 'en', 'r', '2 of 14'],
        ['keyboard', 'en', 'q', 'KEYBOARD'],
        ['intro', 'en', 'qb\rl', '2 of 14'],
        ['intro', 'de', 'qq\r', 'BUCH-TOUR']
    ]) {
        assert.equal(activity.id, id);
        assert.equal(activity.language, language);
        const {application} = await load(find(id, language));
        const result = await play({application, workspace: menuWorkspace(activity)}, keys);
        assert.ok(result.text.includes(expected), expected);
        activity = nextMenuActivity(activity, result.workspace);
    }
    assert.equal(activity, null);
});

test('standalone children cannot launch a menu and invalid transfers cannot redirect a tour', () => {
    const intro = {id: 'intro', language: 'de'};
    const outgoing = values => ({'menu.out': encodeBbcIntegers(values)});
    const values = [0, 0, 0, 0, 0, 0, 0, 0x454c53, 0];
    const clock = nextMenuActivity(intro, outgoing(values));
    assert.equal(nextMenuActivity({id: 'clock', language: 'en'}, outgoing(values)), null);
    assert.equal(nextMenuActivity(intro, menuWorkspace(clock)), null);
    assert.throws(() => nextMenuActivity(clock, outgoing(values.with(2, 1))), /CLOCK/);
    assert.throws(() => nextMenuActivity(intro, outgoing(values.slice(1))), /length/);
    for (const [index, value] of [[0, -1], [1, 19], [2, 17], [2, 19], [3, 1], [4, 1], [5, 86400], [6, 2], [7, 0]]) {
        assert.throws(() => nextMenuActivity(intro, outgoing(values.with(index, value))), /Invalid Electron/);
    }
});
