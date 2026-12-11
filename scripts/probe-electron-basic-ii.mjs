#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Generate readable listings without external dependencies. The optional
// emulator run also exports the exact tokenized programs from PAGE to TOP.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {asciiText, starterEditions} from './probe-electron-profiles.mjs';
import {runPrompts} from './probe-electron-memory.mjs';
import {basicTape} from './lib/electron-basic-ii-tape.mjs';
import {basicII} from './lib/electron-basic-ii.mjs';

// The original four ports retain their short Controller journeys. The
// 10 KiB display ports exercise their own controls and localized output.
// In PIANO, X is unbound. Allow time for the final note and silence before 3.
const trials = {
    sketch: ['BKK\r8N2G\rUYCUQ', ['Shape drawn.', 'Picture restored.'], ['Fertig.', 'Bild wieder da.']],
    turtle: ['GRID\rF 3;R 90;F 5\rZ\rQ\r', ['On target!', 'Undone'], ['Im Ziel!', 'Zurueck']],
    keyboard: ['6aAAAa\tD9HF9S\r7\tQ',
        ['Lesson complete.', 'Due now 2', 'Lessons 1   Clean 1', 'Yesterday', 'FINGERS', 'Daily goal', 'Review a'],
        ['Geschafft!', 'Faellig 2', 'Uebungen 1   Perfekt 1', 'Gestern', 'FINGER', 'Tagesziel', 'Wiederhole a']],
    dodgems: ['JUTJ4INQ',
        ['SCORE 6  BEST 6', 'SCORE 0  BEST 6', 'RING 1 -> 3', 'Locked 3'],
        ['PUNKTE 6  REKORD 6', 'PUNKTE 0  REKORD 6', 'RING 1 -> 3', 'Fest 3']],
    solver: ['NXTWHT4\rR 90:F 9:L 90:F 6:L 90:F 7\rZ\rQ\r',
        ['Explored 1', 'Wall ahead.', 'Hint E', 'Finished! A shortest route.', 'Action undone.'],
        ['Besucht 1', 'Wand voraus.', 'Tipp O', 'Ziel! Ein kuerzester Weg.', 'Aktion zurueckgenommen.']],
    piano: ['ASP' + 'X'.repeat(12) + '3ASQ', ['Playing 2/2', 'Phrase complete!'], ['Spiele 2/2', 'Geschafft!']],
    patterns: ['12SQ', ['Saved. B to compare'], ['Gespeichert']],
    planets: ['2JQ', ['Hidden behind', 'Partly hidden'], ['Ganz verdeckt', 'Teils verdeckt']],
    island: ['2WKK\rSGLUQ', ['Amplitude 48', '2 Keep length 480', 'Try right.', 'Rewound one move.'],
        ['Amplitude 48', '2 Laenge 480 halten', 'Versuche rechts.', 'Ein Zug zurueck.']],
    greeter: ['Ada\rTTest\rNada\rD1400Hello\r PT Q',
        ['I remember you!', 'Rule 1', 'Correct 1/1'], ['Ich kenne dich schon!', 'Regel 1', 'Richtig 1/1']],
    rivergame: ['HFUC0FCG0CQ',
        ['Hint: C chicken', 'Chicken and grain alone!', 'Crossing undone.', 'SAFE ACROSS! A shortest solution.'],
        ['Tipp: C Huhn', 'Huhn und Korn allein!', 'Zurueck am Ufer.', 'GESCHAFFT! Das war der kuerzeste Weg.']],
    bugzap: ['T3 JJMQ',
        ['Hit +170 in 360 ms', 'Result   Hit +170', 'RELAY 1/6'],
        ['Treffer +170 in 360 ms', 'Ergebnis   Treffer +170', 'STAFFEL 1/6']],
    marslander: ['MZZZR2Q',
        ['Points 3000 + 0 = 3000', 'Crash! Check all three limits.', 'Safe. No delivery or fuel here.'],
        ['Punkte 3000 + 0 = 3000', 'Absturz! Pruefe alle drei Grenzen.', 'Sicher. Kein Auftrag, kein Tanken.']],
    gomoku: ['TDW Q', ['You win!'], ['Du gewinnst!']]
};

export async function ports (activity) {
    const listings = (await starterEditions()).filter(({id}) =>
        ['bye', 'message', 'clock', 'biorhythms'].includes(id) || Object.hasOwn(trials, id));
    assert.equal(listings.length, 36);
    return listings.filter(({id}) => !activity || id === activity).map(({id, language, input, anchor, slim}) => {
        const lines = basicII({id, language, slim: asciiText(slim)});
        const header = /^2MODE ([1456]):/.exec(lines[1]);
        assert.ok(header, 'Missing startup display mode in ' + id);
        const mode = Number(header[1]);
        const trial = trials[id];
        const anchors = trial ? trial[language === 'de' ? 2 : 1] : [anchor];
        return {id, language, input: trial ? trial[0] : input, anchor: anchors.at(-1), anchors, mode,
            name: (language === 'de' ? 'de-' : '') + id, lines};
    });
}

export async function check (checkout, {id, language, input, anchors, mode, lines}, tape) {
    const himem = mode === 1 ? 12288 : mode === 6 ? 24576 : 22528;
    const sounds = [];
    let page;
    let tokenized;
    const screens = [];
    // The existing CLOCK and BIORHYTHMS journeys start with a blank INPUT.
    const keys = input.replace(/^\r/, '');
    function* commands () {
        yield 'MODE 6';
        const start = yield 'PRINT PAGE';
        page = Number(start.output.match(/\d+/)[0]);
        assert.equal(page, 3584);
        if (tape) {
            yield 'NEW';
            const loaded = yield 'LOAD""';
            assert.match(loaded.output, new RegExp(id.toUpperCase() + '\\s+00'));
            assert.ok(!/error|bad |failed/i.test(loaded.output), loaded.output.slice(-100));
        } else {
            for (const line of lines) assert.equal((yield line).output, '>', line);
        }
        let state = yield 'RUN';
        let output = state.output;
        if (input.startsWith('\r')) {
            state = yield '';
            output += state.output;
        }
        assert.match(output, />$/);
        assert.ok(!/ at line \d+/.test(output), output.slice(-100));
        for (const anchor of anchors) {
            assert.ok(output.includes(asciiText(anchor)), id + ' ' + language + ' missing ' + anchor);
        }
        assert.equal(state.himem, himem);
        assert.equal(screens.length, keys.length, id);
        // The probe boots with the default MOS cursor-editing setting.
        const cursor = yield 'A%=4:X%=0:Y%=0:PRINT (USR(&FFF4) AND &FF00) DIV 256';
        assert.equal(cursor.output.trim().replace(/\s*>$/, ''), '0', 'Cursor keys left redefined by ' + id);
        // OSWORD 7 sends four signed words to the Electron sound service.
        // Check the played notes and their replay independently of the text.
        if (id === 'piano') {
            assert.deepEqual(sounds.slice(0, 4), [53, 61, 53, 61].map(pitch => [17, -12, pitch, 4]));
        }
        if (id === 'bugzap') assert.deepEqual(sounds, [[1, -9, 176, 2], [17, 0, 0, 1]]);
        if (id === 'gomoku') assert.ok(sounds.some(([channel, volume, pitch, duration]) =>
            channel === 1 && volume === -9 && pitch === 140 && duration === 2), 'Missing victory sound');
        return {page, himem, programBytes: tokenized.length,
            minimumFreeAtKey: Math.min(...screens.map(screen => screen.freeAtKey)), screens, sounds};
    }
    const report = await runPrompts(checkout, commands(), ({memory, top, stack, free, timed, frames}) => {
        assert.ok(screens.length < keys.length, id + ' requested an extra key');
        if (!tokenized) {
            assert.ok(page < top && top <= himem);
            tokenized = Uint8Array.from({length: top - page}, (_, i) => memory.readmem(page + i, true));
            assert.equal(tokenized.at(-2), 13);
            assert.equal(tokenized.at(-1), 255);
        }
        let nonzero = 0;
        for (let i = himem; i < 32768; i++) if (memory.readmem(i, true)) nonzero++;
        assert.ok(nonzero > 0 && top <= free && free < stack && stack <= himem);
        const key = keys[screens.length];
        screens.push({key, timed, frames, nonzero, freeAtKey: stack - free});
        return key.charCodeAt(0);
    }, sound => sounds.push(sound), tape);
    return {report, tokenized};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {
        out: {type: 'string'}, elkjs: {type: 'string'}, activity: {type: 'string'}, tape: {type: 'boolean'}
    }});
    if (values.tape && !values.elkjs) throw Error('--tape needs --elkjs for tokenization and LOAD');
    const selected = await ports(values.activity);
    if (!selected.length) throw Error('No BASIC II edition of ' + values.activity);
    if (values.out) await mkdir(values.out);
    const reports = [];
    for (const edition of selected) {
        const {name, lines} = edition;
        const {report, tokenized} = values.elkjs ? await check(values.elkjs, edition) : {};
        let tape;
        if (values.tape) {
            tape = basicTape(edition.id, tokenized);
            // Start a new machine. The only source of program bytes on
            // this boot is the mounted cassette, through the ROM loader.
            const replay = await check(values.elkjs, edition, tape);
            assert.deepEqual(replay.tokenized, tokenized, name + ' tape round trip');
            assert.deepEqual(replay.report.sounds, report.sounds, name + ' tape sound requests');
            report.tape = {bytes: tape.length, blocks: Math.ceil(tokenized.length / 256),
                identical: true, keys: replay.report.screens.length, minimumFreeAtKey: replay.report.minimumFreeAtKey};
        }
        if (values.out) {
            const write = (ext, bytes) => writeFile(join(values.out, name + ext), bytes, {flag: 'wx'});
            await write('.bas', lines.join('\n') + '\n');
            if (tokenized) await write('.bbc', tokenized);
            if (tape) await write('.uef', tape);
        }
        reports.push({name, mode: edition.mode, lines: lines.length, ...report});
    }
    console.log(JSON.stringify(reports, null, 2));
}
