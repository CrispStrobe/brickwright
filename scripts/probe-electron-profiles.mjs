#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Keep admission to a route, a booted firmware transcript and a rendered
// browser program separate. Each observation belongs to one specific edition.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {starterSource} from '../packages/crisp-basic/scripts/electron-starter-locale.mjs';
import {slimStarterSource} from '../packages/crisp-basic/scripts/electron-starter-slim.mjs';
import {picoBasicProfileCommands} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-source.js';
import {basicLines, RETRO_PROFILES} from '../overlay/scratch-gui/src/lib/retro-chips.js';
import {probeController} from './lib/electron-profile-sdl.mjs';

const starter = new URL('../packages/crisp-basic/examples/electron-starter/', import.meta.url);
const read = file => readFile(new URL(file, starter), 'utf8');
const picoSoundBlocked = new Set(['intro', 'piano']);
const picoProfiles = {'pico-bbcbasic': {dialect: 'bbc'}, 'pico-crispbasic': {dialect: 'bbc', library: 'crispbasic'}};

// Require a result of the action, not just a non-empty screen.
const actions = {
    intro: [' Q\r', 'CHOOSE AN ACTIVITY', 'PROGRAMM WÄHLEN'],
    keyboard: ['9Q', 'MY PROGRESS', 'FORTSCHRITT'],
    sketch: ['\rQ', 'Dot placed.', 'Punkt gesetzt.'],
    piano: ['AQ', 'Note C4   Pitch 53', 'Ton C4   Tonhöhe 53'],
    dodgems: ['JQ', 'SCORE 6  BEST 6', 'PUNKTE 6  REKORD 6'],
    biorhythms: ['\rQ', 'Day 59', 'Tag 59'],
    clock: ['\rQ', 'follow the hands', 'Folge den Zeigern'],
    gomoku: ['TQ', 'Tactics 1/6', 'Taktik 1/6'],
    message: [' Q', 'Five more demonstrations', 'Fünf Programme auf Seite B'],
    patterns: ['12SQ', 'Saved. B to compare', 'Gespeichert. B Tausch'],
    marslander: ['MQ', 'LANDING LAB', 'LANDELABOR'],
    bugzap: ['TQ', 'TIMING LAB 1', 'ZEITLABOR 1'],
    island: ['2Q', 'Dusk', 'Abend'],
    planets: ['2Q', 'Hidden behind', 'Ganz verdeckt'],
    bye: ['NQ', 'In clock.bas, shorten', 'In de-clock.bas roten'],
    greeter: ['Alex\rQ', 'Hello, Alex!', 'Hallo, Alex!'],
    rivergame: ['CQ', 'Crossings 1', 'Fahrten 1'],
    turtle: ['F 3\rQ\r', 'Lines 1/512', 'Striche 1/512'],
    solver: ['8Q', 'Weirs - find', 'Wehre - finde']
};

export function asciiText (source) {
    const replacements = {ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue', ß: 'ss'};
    return source.replace(/[äöüÄÖÜß]/g, char => replacements[char]);
}

export async function starterEditions () {
    const {programs} = JSON.parse(await read('manifest.json'));
    const sources = await Promise.all(programs.map(({file}) => read(file)));
    return programs.flatMap(({id}, index) => ['en', 'de'].map(language => {
        const [input, en, de] = actions[id];
        const source = sources[index];
        const readable = starterSource(source, id, language);
        const slim = slimStarterSource(source, id, language);
        const numbered = slim.trimEnd().split('\n').map((line, n) => (n + 1) + ' ' + line).join('\n');
        return {id, language, input, anchor: language === 'en' ? en : de, readable, slim, numbered};
    }));
}

function admission (run) {
    try {
        const lines = run();
        return {status: 'admitted', lines: lines.length, maxLine: Math.max(...lines.map(line => line.length))};
    } catch (error) {
        if (error instanceof TypeError) throw error;
        return {status: 'refused', reason: error.message};
    }
}

export function admissions ({readable, slim, numbered}) {
    const results = {};
    for (const [id, profile] of Object.entries(picoProfiles)) {
        results[id] = {
            readable: admission(() => picoBasicProfileCommands(readable, profile)),
            slim: admission(() => picoBasicProfileCommands(slim, profile)),
            asciiNumbered: admission(() => picoBasicProfileCommands(asciiText(numbered), profile))
        };
    }
    for (const [id, spec] of Object.entries(RETRO_PROFILES)) {
        const options = {keyboard: Boolean(spec.open), keepCase: Boolean(spec.compact)};
        results[id] = {asciiNumbered: admission(() => basicLines(asciiText(numbered), spec.machine, options))};
    }
    return results;
}

async function probePico (editions, record) {
    if (!process.env.PICOBB_UF2) throw new Error('--pico requires PICOBB_UF2. See docs/ELECTRON-PROFILES.md');
    const [uf2, lock, {runCrispBasicOnEmulatedPico}] = await Promise.all([
        readFile(process.env.PICOBB_UF2),
        readFile(new URL('picobb/picobb.lock.json', import.meta.url), 'utf8').then(JSON.parse),
        import('./lib/crispbasic-picobb-rp2040.mjs')
    ]);
    assert.equal(createHash('sha256').update(uf2).digest('hex'), lock.firmware.flash.sha256, 'PicoBB firmware digest');
    for (const {id, language, anchor, input, numbered} of editions) {
        const source = asciiText(numbered);
        // Both Code profiles emit exactly the same UART bytes for an explicitly
        // numbered program with no GPIO calls. Boot that stream once.
        const [plain, library] = Object.values(picoProfiles);
        assert.deepEqual(picoBasicProfileCommands(source, plain), picoBasicProfileCommands(source, library));
        const run = runCrispBasicOnEmulatedPico({uf2, source, profile: plain, input, maxRunMs: 2000});
        assert.match(run.banner, /BBC BASIC for Pico Console v0\.50/);
        const error = run.programOutput.match(/[^\r\n]* at line \d+/)?.[0];
        const observed = run.programOutput.includes(asciiText(anchor));
        const status = error ? 'interpreter-error' : run.finished && run.inputSent && observed ? 'uart-action' : 'inconclusive';
        record({id, language, status, error, observed, finished: run.finished,
            runMs: Math.round(run.runMachineMs), bytes: run.programOutput.length});
    }
}

export async function exportPico (directory, editions) {
    // Write only the exact UART probes that reached their checked result.
    // An existing directory is never reused. No ROM or firmware is copied.
    const files = editions.filter(({id}) => !picoSoundBlocked.has(id)).map(({language, id, numbered}) => {
        assert.match(id, /^[a-z]+$/);
        const name = (language === 'de' ? 'de-' : '') + id + '.bas';
        const source = asciiText(numbered);
        for (const profile of Object.values(picoProfiles)) picoBasicProfileCommands(source, profile);
        return {name, source};
    });
    if (!files.length) throw new Error('INTRO and PIANO need SOUND on the tested path');
    await mkdir(directory);
    await Promise.all(files.map(({name, source}) => writeFile(join(directory, name), source + '\n', {flag: 'wx'})));
    console.error('Wrote ' + files.length + ' PicoBB console probes. Graphics and SOUND are unavailable on this firmware.');
}

export async function probeProfiles ({sdl, pico, cpc, activity, 'pico-out': directory} = {}) {
    const editions = (await starterEditions()).filter(({id}) => !activity || id === activity);
    if (!editions.length) throw new Error('Unknown activity ' + activity);
    const report = editions.map(edition => ({
        id: edition.id, language: edition.language, input: edition.input, anchor: edition.anchor,
        admission: admissions(edition)
    }));
    const save = key => ({id, language, ...result}) => {
        report.find(row => row.id === id && row.language === language)[key] = result;
    };
    if (directory) await exportPico(directory, editions);
    if (sdl) {
        await probeController(editions, ({id, language, status, exitCode, error, text}) => {
            const observed = text.includes(actions[id][language === 'en' ? 1 : 2]);
            save('sdl')({id, language, exitCode, error, observed, bytes: text.length,
                status: status === 'completed' && exitCode === 0 && observed ? 'sdl-action' : 'failed'});
        });
    }
    if (pico) await probePico(editions, save('pico'));
    if (cpc) {
        const {probeCpc} = await import('./lib/electron-profile-cpc.mjs');
        await probeCpc(editions, save('cpc'));
    }
    return report;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {
        sdl: {type: 'boolean'}, pico: {type: 'boolean'}, cpc: {type: 'boolean'},
        activity: {type: 'string'}, 'pico-out': {type: 'string'}
    }});
    const report = await probeProfiles(values);
    console.log(JSON.stringify(report, null, 2));
    if (report.some(row =>
        (values.sdl && row.sdl?.status !== 'sdl-action') ||
        (values.pico && row.pico?.status !== 'uart-action' &&
            !(picoSoundBlocked.has(row.id) && /SOUND not implemented/.test(row.pico?.error))))) process.exitCode = 1;
}
