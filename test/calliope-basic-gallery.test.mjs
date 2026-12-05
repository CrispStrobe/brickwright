// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtemp, mkdir, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import lessons from '../overlay/scratch-gui/src/lib/code-example-calliope-basic.js';
import {buildCalliopeMiniV1} from '../services/calliope-crispbasic/build.mjs';
import {runBoards} from '../scripts/lib/makecode-run-boards.mjs';

const idPrefix = 'basic-calliope-mini-v1-';
const ringPins = [0, 1, 2, 22];
const pulse = [true, false];
const expected = {
    banner: {serial: ['CALLIOPE MINI READY', 'Ring pads P0 to P3']},
    echo: {serial: ['Type a line?', 'Received', 'Hello Calliope', '14 characters'], input: 'Hello Calliope'},
    countdown: {serial: ['3', '2', '1', 'GO'], seconds: 1.1},
    command: {serial: ['Command?', 'P3 pulse complete'], input: 'PULSE', pinLevels: {22: pulse}},
    pulse: {serial: ['P0 pulse complete'], pinLevels: {0: pulse}, duration: [0, 500], seconds: 0.8},
    chase: {serial: ['P0', 'P1', 'P2', 'P3', 'Chase complete'], pinLevels: {0: pulse, 1: pulse, 2: pulse, 22: pulse},
        seconds: 0.9},
    alternate: {serial: ['Alternation complete'], pinLevels: {0: [...pulse, ...pulse], 22: [...pulse, ...pulse]},
        seconds: 0.9},
    binary: {serial: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'Count complete'], seconds: 1.7,
        pinLevels: {0: [...pulse, ...pulse, ...pulse, ...pulse, ...pulse], 1: [...pulse, ...pulse], 2: pulse, 22: pulse}},
    pullup: {serial: ['Plain input: 0', 'Pull-up: 1', 'Plain again: 0'], pinLevels: {1: pulse}},
    readback: {serial: ['P2 reads 1', 'P2 reads 0', 'P2 reads 1', 'P2 reads 0'], pinLevels: {2: [...pulse, ...pulse]},
        seconds: 0.9},
    elapsed: {serial: [/^Elapsed ms: 25[0-9]$/], pinLevels: {2: pulse}},
    'select-pad': {serial: ['Pad number (0 to 3)?', 'P2 pulse complete'], input: '2', pinLevels: {2: pulse}}
};

test('Calliope mini 1.x has twelve distinct simulator lessons scoped to its BASIC profile', () => {
    assert.equal(lessons.length, 12);
    assert.deepEqual(new Set(lessons.map(lesson => lesson.id)), new Set(Object.keys(expected).map(id => idPrefix + id)));
    for (const key of ['en', 'de']) assert.equal(new Set(lessons.map(lesson => lesson.title[key])).size, 12);
    assert.equal(new Set(lessons.map(lesson => lesson.source)).size, 12);
    for (const {language, machine, profile, kind, source} of lessons) {
        assert.deepEqual([language, machine, profile, kind], ['basic', 'calliopemini', 'source:calliope-mini-v1', 'simulator']);
        assert.match(source, /END\n$/);
    }
});


test('the Examples library assigns Calliope lessons to the Calliope BASIC profile only', async () => {
    const {examplesForCode, matchesCodeExampleScope} =
        await import('../overlay/scratch-gui/src/lib/code-example-library.js');
    const scope = {machine: 'calliopemini', language: 'basic', basicProfile: 'source:calliope-mini-v1'};
    const catalogLessons = examplesForCode.filter(example => example.id.startsWith(idPrefix));
    assert.deepEqual(catalogLessons, lessons);
    for (const lesson of catalogLessons) {
        assert.ok(matchesCodeExampleScope(lesson, scope), lesson.id);
        assert.ok(!matchesCodeExampleScope(lesson, {...scope, machine: 'microbit'}), lesson.id);
        assert.ok(!matchesCodeExampleScope(lesson, {...scope, basicProfile: 'crispbasic'}), lesson.id);
    }
});

const compilerEntry = process.env.BW_TEST_CALLIOPE_COMPILER_ENTRY;
const compilerUrl = process.env.BW_TEST_CALLIOPE_COMPILER_URL;
test('all twelve Calliope BASIC lessons execute with their expected UART and pad output',
    {skip: compilerEntry || compilerUrl ? false : 'requires a configured Calliope compiler and LabWired'}, async t => {
        const compiler = compilerUrl ? null : await import(pathToFileURL(resolve(compilerEntry)).href);
        const dir = await mkdtemp(join(tmpdir(), 'calliope-basic-lessons-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        for (const {id, source} of lessons) {
            await t.test(id, async () => {
                const work = join(dir, id);
                await mkdir(work);
                let hex;
                if (compiler) {
                    const c = compiler.compileSource(source, {target: 'calliope-mini-v1', filename: id + '.bas'}).c;
                    ({hex} = await buildCalliopeMiniV1({c, work}));
                } else {
                    const response = await fetch(compilerUrl, {method: 'POST', headers: {'Content-Type': 'application/json',
                        Origin: process.env.BW_TEST_CALLIOPE_EDITOR_ORIGIN || 'http://127.0.0.1:4197'},
                    body: JSON.stringify({source, contract: 1}), signal: AbortSignal.timeout(70_000)});
                    const result = await response.json();
                    assert.ok(response.ok, result.error);
                    assert.equal(result.contract, 1);
                    assert.equal(result.target, 'calliope-mini-v1');
                    ({hex} = result);
                }
                const {serial, seconds, pinLevels, input, duration} = expected[id.slice(idPrefix.length)];
                const serialInput = input && {fromMs: 100, bytes: new TextEncoder().encode(input + '\r')};
                const gpio = [];
                const {boards: [result]} = await runBoards({
                    boards: [{name: id, target: 'calliopemini', hex, samplePins: ringPins, serialInput}],
                    seconds: seconds || 0.65,
                    onEvent(event) { if (event.type === 'gpio') gpio.push(event); },
                    sliceMs: 5,
                    sharedAir: false
                });
                assert.equal(result.model, 'calliope-mini-v1');
                assert.equal(result.fault, null);
                const lines = result.serial.trim().split(/\r?\n/).map(line => line.trim());
                assert.equal(lines.length, serial.length, result.serial);
                serial.forEach((value, index) => {
                    if (value instanceof RegExp) assert.match(lines[index], value);
                    else assert.equal(lines[index], value);
                });
                for (const pin of ringPins) {
                    const edges = gpio.filter(event => event.pin === pin);
                    assert.deepEqual(edges.map(edge => edge.high), pinLevels?.[pin] || [], `GPIO ${pin}`);
                    if (duration?.[0] === pin) {
                        const elapsed = (edges[1].t - edges[0].t) * 1000;
                        assert.ok(Math.abs(elapsed - duration[1]) <= 10, `GPIO ${pin}: ${elapsed} ms`);
                    }
                }
            });
        }
    });
