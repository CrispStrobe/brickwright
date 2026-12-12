// SPDX-License-Identifier: BSD-3-Clause
// Run with Node 22+ and a standalone WASM toolchain (emcc on PATH,
// EMCC, WASI_CC or WASI_SDK_PATH). No game edits or interpreter fallback.
// This tests byte output and graphics ABI events, not pixels or speakers.
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compileSource, GRAPHICS_OPERATIONS as op, runCompiledWasmInWorker} from '../../browser.mjs';
import {buildCompiledC} from '../../src/compiler-targets.mjs';
import {starterSource} from '../../scripts/electron-starter-locale.mjs';

const target = 'wasm32-brickwright';
const root = new URL('../../examples/electron-starter/', import.meta.url);
const load = file => readFile(new URL(file, root), 'utf8');
const manifest = JSON.parse(await load('manifest.json'));
// Inputs use the program's actual entry point. Each marker proves a change
// reached the output stream, including the bytes of German display text.
const trials = {
    piano: ['A?xQ', 'Note C4   Pitch 53', 'Ton C4   Tonhöhe 53', [17, -12, 53, 4]],
    bugzap: ['BHH Q', 'STORM Best', 'STURM Rekord', [1, -9, 176, 2]],
    gomoku: ['TVH Q', 'Solved 1/6', 'Gelöst 1/6', [1, -9, 140, 2]],
    marslander: ['BHHQ', 'FULL BURN!', 'VOLLSCHUB!'],
    dodgems: ['TI4Q', 'SPEED 4  RING 1 -> 3', 'TEMPO 4  RING 1 -> 3'],
    message: [' Q', 'Five more demonstrations', 'Fünf Programme auf Seite B'],
    bye: ['N Q', 'See you at the keys!', 'Bis zum nächsten Mal!', [17, -7, 81, 3]],
    patterns: ['34Q', 'Fans 34', 'Fächer 34'],
    greeter: ['CHRIS\rQ', 'Hello, CHRIS!', 'Hallo, CHRIS!'],
    keyboard: ['LLQ', 'L layout   DE QWERTZ', 'L Belegung  DE QWERTZ'],
    rivergame: ['CQ', 'Crossings 1', 'Fahrten 1'],
    sketch: ['WQ', 'MARKS 1/512', 'ZÜGE 1/512'],
    // The eight slots form a chain of nested user procedures. Exercise
    // string evaluation and the generated stack with all eight active.
    turtle: ['GRID\rTO A F N\rTO B DO A N\rTO C DO B N\rTO D DO C N\r' +
        'TO E DO D N\rTO H DO E N\rTO I DO H N\rTO J DO I N\rDO J 3\rQ\r', 'At (1,4) North', 'Bei (1,4) Nord'],
    solver: ['2NQ', 'Explored 1', 'Besucht 1'],
    island: ['3BQ', 'Boat: on', 'Boot: an'],
    planets: ['PQ', 'Speed 1x   PAUSED', 'Tempo 1x   PAUSE'],
    clock: ['2Q', 'MINUTES', 'MINUTEN'],
    biorhythms: ['Q', 'Day 59', 'Tag 59']
};
assert.deepEqual(Object.keys(trials).sort(), manifest.programs.map(p => p.id).filter(id => id !== 'intro').sort());

async function check(directory, id, language) {
    const tag = language + '-' + id;
    const [keys, en, de, note] = trials[id];
    const listing = starterSource(await load(id + '.bas'), id, language);
    const sourcePath = join(directory, tag + '.c'), output = join(directory, tag + '.wasm');
    await writeFile(sourcePath, compileSource(listing, {target, filename: id + '.bas'}).c);
    await buildCompiledC({target, sourcePath, output});
    const bytes = await readFile(output);
    assert.ok(WebAssembly.validate(bytes), tag);
    let index = 0, muted = false;
    const sounds = [];
    const result = await runCompiledWasmInWorker(bytes, {
        input: Buffer.from(id === 'clock' ? '12\n34\n56\n' : '\n'),
        timeoutMs: 10000, maxGraphicsRequests: Math.max(100, keys.length),
        onGraphics(operation, args) {
            switch (operation) {
            case op.GET:
            case op.INKEY:
                assert.ok(index < keys.length, tag + ' requested extra input');
                return [keys.charCodeAt(index++)];
            case op.SOUND: sounds.push(args); return [];
            case op.SOUND_OFF: muted = true; return [];
            default: throw Error(tag + ' unexpected graphics operation ' + operation);
            }
        }
    });
    assert.equal(result.exitCode, 0, tag + ' ' + Buffer.from(result.stderr).toString('latin1'));
    assert.equal(result.stderr.length, 0, tag);
    assert.equal(index, keys.length, tag + ' skipped input');
    const text = Buffer.from(result.stdout).toString('latin1');
    assert.ok(text.includes(language === 'de' ? de : en), tag + ' missing display marker');
    if (id === 'clock') assert.ok(text.includes('12:34:56'), tag);
    if (note) assert.deepEqual(sounds[0], note, tag);
    if (['piano', 'bugzap', 'marslander'].includes(id)) assert.ok(muted, tag);
    console.log(tag, bytes.length, 'WASM bytes,', index, 'keys,', sounds.length, 'SOUND calls');
}

const directory = await mkdtemp(join(tmpdir(), 'crisp-starter-wasm-'));
try {
    const jobs = Object.keys(trials).flatMap(id => ['en', 'de'].map(lang => [id, lang]));
    // Await every build even on failure before removing its temporary files.
    const checks = await Promise.allSettled(Array.from({length: 3}, async () => {
        while (jobs.length) await check(directory, ...jobs.shift());
    }));
    for (const check of checks) if (check.status === 'rejected') throw check.reason;
    console.log('Passed', 2 * Object.keys(trials).length, target, 'compiled starter runs.');
} finally {
    await rm(directory, {recursive: true, force: true});
}
