#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Distinguish a compiler accepting a listing from a linked program running it.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {slimStarterSource} from '../packages/crisp-basic/scripts/electron-starter-slim.mjs';
import {CompileError, compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {buildCompiledC, listCompilerTargets} from '../packages/crisp-basic/src/compiler-targets.mjs';
import {runCompiledNativeGraphics} from '../packages/crisp-basic/src/compiled-native-graphics-host.mjs';
import {runCompiledWasmInWorker} from '../packages/crisp-basic/src/compiled-wasm-session.mjs';
import {createNativeSDLGraphics} from '../packages/crisp-basic/src/native-sdl-graphics.mjs';
import {GRAPHICS_OPERATIONS as op} from '../packages/crisp-basic/src/graphics-protocol.mjs';

const starter = new URL('../packages/crisp-basic/examples/electron-starter/', import.meta.url);
const read = path => readFile(new URL(path, starter), 'utf8');
const routes = [...listCompilerTargets().map(({id, backend}) => ({name: id, target: id, backend})),
    {name: 'native-sdl', target: 'native', backend: 'crispbasic-c99', allowNativeGraphics: true}];
const runnable = ['native-sdl', 'wasm32-brickwright', 'wasm32-wasi'];

// Keys, expected result in each language, optional SOUND pitch. INPUT LINE
// consumes stdin separately from the GET/INKEY graphics callbacks.
export const journeys = {
    intro: [' Q\r', 'CHOOSE AN ACTIVITY', 'PROGRAMM WÄHLEN', 53],
    keyboard: ['1xa\t9Q', 'Hits 1   Misses 1', 'Treffer 1   Fehler 1'],
    sketch: ['\rUQ', 'MARKS 1/512', 'ZÜGE 1/512'],
    piano: ['AS3ASQ', 'Phrase complete!', 'Geschafft!', 53],
    dodgems: ['JWJUQ', 'SCORE 6  BEST 10', 'PUNKTE 6  REKORD 10'],
    biorhythms: ['\x89Q', 'Day 60', 'Tag 60'],
    clock: ['L0915\rQ', 'Correct! Enter next', 'Richtig! Enter weiter'],
    gomoku: ['TDWE Q', 'You win!', 'Du gewinnst!', 140],
    message: [' LPSQ', 'On cue!', 'Genau richtig!'],
    patterns: ['12SQ', 'Saved. B to compare', 'Gespeichert. B Tausch'],
    marslander: ['MXXXMRBLQ', 'Crash! Check all three limits.', 'Absturz! Prüfe alle drei Grenzen.'],
    bugzap: ['T3 JJQ', 'Base 125   Drop +45', 'Basis 125   Fall +45', 176],
    island: ['2WQ', 'Amplitude 48   Period ', 'Amplitude 48   Periode '],
    planets: ['2Q', 'Overlap 100%', 'Deckung 100%'],
    bye: ['LSRQ', 'Loop complete.', 'Schleife beendet.', 81],
    greeter: ['Maya\rNMaya\rQ', 'I remember you!', 'Ich kenne dich schon!'],
    rivergame: ['C0FCG0CQ', 'SAFE ACROSS! A shortest solution.', 'GESCHAFFT! Das war der kürzeste Weg.'],
    turtle: ['square\rgrid\rf 3;r 90;f 5\rq\r', 'On target!', 'Im Ziel!'],
    solver: ['8NPQ', 'Explored 1   Frontier 4', 'Besucht 1   Offen 4']
};

export async function editions(activity) {
    const {programs} = JSON.parse(await read('manifest.json'));
    assert.deepEqual(programs.map(p => p.id).sort(), Object.keys(journeys).sort());
    const selected = programs.filter(p => !activity || activity === p.id);
    if (!selected.length) throw Error('Unknown Electron activity ' + activity);
    const sources = await Promise.all(selected.map(p => read(p.file)));
    return selected.flatMap(({id}, i) => ['en', 'de'].map(language => ({
        id, language, filename: id + '-' + language + '.bas',
        raw: sources[i], source: slimStarterSource(sources[i], id, language)
    })));
}

function emit({source, filename}, {target, allowNativeGraphics}) {
    return compileSource(source, {filename, target, allowNativeGraphics}).c;
}

export function probeCompilers(listings) {
    return routes.map(route => {
        const results = listings.map(listing => {
            const {filename} = listing;
            try {
                return {filename, cBytes: Buffer.byteLength(emit(listing, route))};
            } catch (error) {
                if (!(error instanceof CompileError)) throw error;
                const {line, column, code, message} = error.diagnostics[0];
                return {filename, line, column, code, message};
            }
        });
        return {...route, results};
    });
}

// Only keystrokes are scripted. Forward all VDU bytes and other requests,
// including real sound commands, to the full native SDL renderer.
export async function exercise({id, language}, target, executable) {
    const [keys, en, de, pitch] = journeys[id];
    const input = ['biorhythms', 'clock'].includes(id) ? '\n' : '';
    const binary = await readFile(executable);
    const renderer = await createNativeSDLGraphics({
        runtimePack: process.env.CRISP_BASIC_SDL_RUNTIME_PACK,
        env: {
            SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
            ...(process.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})
        }
    });
    let position = 0;
    const pitches = [];
    function request(operation, args, context) {
        if (operation === op.GET || operation === op.INKEY) {
            assert.ok(position < keys.length, 'Unexpected extra input request');
            return [keys.charCodeAt(position++)];
        }
        if (operation === op.SOUND) pitches.push(args[2]);
        return renderer.request(operation, args, context);
    }
    try {
        const result = target === 'native' ?
            await runCompiledNativeGraphics(executable, {input, provider: {...renderer, request}}) :
            await runCompiledWasmInWorker(binary, {input, timeoutMs: 15000, onGraphics: request, onStdout: renderer.onOutput});
        await renderer.close();
        const stderr = Buffer.from(result.stderr).toString();
        assert.equal(result.exitCode, 0, stderr);
        assert.equal(stderr, '');
        assert.equal(position, keys.length);
        const expected = language === 'de' ? de : en;
        assert.ok(Buffer.from(result.stdout).includes(expected, 'latin1'), 'Missing ' + expected);
        assert.equal(renderer.stats.outputBytes, result.stdout.length);
        if (pitch !== undefined) assert.ok(pitches.includes(pitch), 'Missing SOUND pitch ' + pitch);
        return {bytes: binary.length, sha256: createHash('sha256').update(binary).digest('hex'),
            keys: position, vduBytes: result.stdout.length, sounds: pitches.length};
    } finally {
        await renderer.dispose();
    }
}

async function run(listings, name, destination) {
    if (!runnable.includes(name)) throw Error('Choose --run ' + runnable.join(' | '));
    const route = routes.find(r => r.name === name);
    const native = route.target === 'native';
    if (!native && listings.every(l => l.id === 'intro')) throw Error('The WASM probe does not supply the program workspace that INTRO needs for CHAIN');
    const directory = destination ? resolve(destination) : await mkdtemp(join(tmpdir(), 'electron-compiled-'));
    if (destination) await mkdir(directory);
    try {
        for (const listing of listings) {
            if (listing.id === 'intro' && !native) continue;
            const base = join(directory, listing.filename.slice(0, -4));
            const sourcePath = base + '.c';
            const output = base + (native ? process.platform === 'win32' ? '.exe' : '' : '.wasm');
            if (destination) await writeFile(join(directory, listing.filename), listing.source);
            await writeFile(sourcePath, emit(listing, route));
            await buildCompiledC({sourcePath, target: route.target, output});
            const result = await exercise(listing, route.target, output);
            console.log(JSON.stringify({name, filename: listing.filename, ...result}));
        }
    } finally {
        if (!destination) await rm(directory, {recursive: true, force: true});
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {
        run: {type: 'string'}, activity: {type: 'string'}, out: {type: 'string'}, json: {type: 'boolean'}
    }});
    const listings = await editions(values.activity);
    if (values.run) await run(listings, values.run, values.out);
    else {
        if (values.out) throw Error('Use --out with --run to retain executables');
        const matrix = probeCompilers(listings);
        if (values.json) console.log(JSON.stringify(matrix, null, 2));
        else for (const {name, results} of matrix) {
            const counts = {};
            for (const {code = 'emitted'} of results) counts[code] = (counts[code] || 0) + 1;
            console.log(name, JSON.stringify(counts));
        }
    }
}
