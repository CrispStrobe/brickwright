// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {basicToAsm} from 'bw-board/basic-to-asm.js';
import {assemble} from 'bw-board/i8086-asm.js';
import {BasicMachineRunner} from 'bw-board/basic-machine-runner.js';
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';
import {requestBasicBuild} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {runDosToolchain} from '../overlay/scratch-gui/src/lib/bw-debug/dos-toolchain-routes.js';
import {PYBADGE_BASIC_RUN_ACTION, PYBADGE_TFT_RUN_ACTION} from '../overlay/scratch-gui/src/lib/bw-debug/pybadge-compile.js';
import {basicProfileChoices, basicProfileCompatible, codeLanguageRoutes,
    CRISPBASIC_SDL_ARCADE_ROUTE} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {codeExampleStage} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {examplesForCode, codeExampleMachines, groupCodeExamples, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const examples = (machine, basicProfile) => codeExampleStage.filter(example =>
    matchesCodeExampleScope(example, {machine, language: 'basic', basicProfile}));
const distinctTitles = entries => groupCodeExamples(entries, example => example.title.en).length;
const roms = new URL('../overlay/scratch-gui/static/roms/', import.meta.url);
const normalizedOutput = screen => screen.trim().replace(/\s+/g, ' ');

test('CrispBASIC in-app lessons have one gallery entry without advertised chip targets', () => {
    const hostLessons = examples('stage', 'crispbasic').filter(example => example.engine === 'crispbasic');
    assert.equal(distinctTitles(hostLessons), hostLessons.length);
    assert.ok(hostLessons.length >= 12);
    for (const lesson of hostLessons) assert.deepEqual(codeExampleMachines(lesson), []);
    assert.equal(examples('riscv32', 'crispbasic').length, 0);
    assert.equal(examples('pybadge', 'crispbasic').length, 0);
});

// A single source profile can serve multiple run actions. Count them independently:
// a duplicate in one collection must not compensate for a missing lesson in another.
function checkLessonRoutes (lessons, routes) {
    const expected = routes.length * 12;
    assert.equal(lessons.length, expected);
    assert.equal(distinctTitles(lessons), expected);
    assert.equal(new Set(lessons.map(lesson => lesson.id)).size, expected);
    assert.equal(new Set(lessons.map(lesson => lesson.source)).size, expected);
    for (const route of routes) {
        assert.equal(lessons.filter(lesson => lesson.runProfile === route).length, 12, route ?? 'plain SDL');
    }
}

test('PyBadge compiles twelve board lessons and twelve TFT lessons with the same pinned SDK target', () => {
    const profile = 'source:pybadge';
    assert.deepEqual(codeLanguageRoutes('basic', 'pybadge').filter(route => route.kind === 'export'), [{id: profile,
        label: 'CrispBASIC · PyBadge (C99 source)', kind: 'export', available: true, runnable: false}]);
    const host = basicProfileChoices('pybadge').find(candidate => candidate.id === 'crispbasic');
    assert.ok(host);
    assert.equal(basicProfileCompatible(host, 'pybadge'), false);
    assert.equal(basicProfileCompatible(host, null), true);
    const lessons = examplesForCode.filter(example => matchesCodeExampleScope(example,
        {machine: 'pybadge', language: 'basic', basicProfile: profile}));
    checkLessonRoutes(lessons, [PYBADGE_BASIC_RUN_ACTION, PYBADGE_TFT_RUN_ACTION]);
    for (const {source, id, runProfile} of lessons) {
        const {c} = compileSource(source, {target: 'pybadge', filename: `${id}.bas`});
        assert.match(c, /crispbasic_sdk_init/, id);
        if (runProfile === PYBADGE_TFT_RUN_ACTION) {
            assert.match(source, /\bMODE 1\b/, id);
            assert.match(c, /^\s*cb_plot\(/m, id);
        }
    }
});

test('each family with a console interpreter has twelve portable BASIC listings', () => {
    for (const [machine, profiles] of [
        ['z80', ['bbc']],
        ['eater6502', ['ms']],
        ['i8086', ['i8086', 'i8086-dos', 'i8086-ubasic', 'gwbasic-dos']],
        ['pico', ['pico-bbcbasic', 'pico-piccolo', 'pico-stefan', 'pico-crispbasic']]
    ]) {
        for (const profile of profiles) assert.equal(distinctTitles(examples(machine, profile)), 12, profile);
    }
});

test('micro:bit V2 source export has twelve compilable BASIC lessons and no in-app variants', () => {
    const lessons = examples('microbit', 'source:microbit-v2');
    assert.ok(distinctTitles(lessons) >= 12);
    for (const {source, id} of lessons) {
        assert.match(compileSource(source, {target: 'microbit-v2', filename: `${id}.bas`}).c, /crispbasic_sdk_init/, id);
    }
    // No in-app interpreter variant of a BASIC lesson. CrispLib Circuit lessons
    // carry the crispbasic profile too, but they build firmware for the wired
    // board (micro:bit among them), so they are not in-app variants.
    const inApp = machine => examples(machine, 'crispbasic').filter(example => !example.crispLibCircuit);
    assert.deepEqual(inApp('microbit').map(example => example.id), []);
    assert.deepEqual(inApp('calliopemini').map(example => example.id), []);
    assert.ok(examples('microbit', 'crispbasic').every(example => example.kind === 'circuit' && example.connectCircuit),
        'every micro:bit crispbasic entry is a wired Circuit lesson');
});

test('twelve Pico C99 examples compile for the Pico SDK target', () => {
    const pico = examples('pico', 'bbc-c99');
    assert.equal(distinctTitles(pico), 12);
    for (const {source, id} of pico) {
        assert.match(compileSource(source, {target: 'pico', filename: id + '.bas'}).c,
            /#include "pico\/stdlib\.h"/, id);
    }
});

const consoleOutput = {
    greeting: 'HELLO, BRICKWRIGHT!',
    'rectangle-area': '42',
    'count-up': '1 2 3 4 5',
    'count-down': '5 4 3 2 1 GO!',
    'choose-message': 'LEVEL COMPLETE',
    sum: '15',
    squares: '1 4 9 16 25',
    coordinates: '11 12 13 21 22 23',
    'powers-of-two': '1 2 4 8 16 32',
    swap: '2514',
    'reading-average': '24',
    'account-balance': '39 37 34 30'
};

test('all twelve BASIC examples produce the intended output on each of the pinned Z80 and 6502 ROMs', () => {
    const com = readFileSync(new URL('bbcbasic.com', roms));
    const rom = readFileSync(new URL('basic.rom', roms));
    for (const [machine, profile, createRunner, expected] of [
        ['z80', 'bbc', () => new BbcZ80Runner({com}), consoleOutput],
        ['eater6502', 'ms', () => new BasicMachineRunner({rom}), {...consoleOutput, swap: '25 14'}]
    ]) {
        const listings = examples(machine, profile);
        assert.equal(listings.length, Object.keys(expected).length, profile);
        for (const {source, id} of listings) {
            const {reason, output} = createRunner().start(source).runToCompletion();
            assert.equal(reason, 'ok', id);
            assert.equal(normalizedOutput(output), expected[id.slice(`basic-${machine}-${profile}-`.length)], id);
        }
    }
});

test('all twelve native 8086 BASIC examples execute and produce their intended DOS output', async () => {
    const expected = {...consoleOutput, greeting: '101', 'count-down': '5 4 3 2 1 109', 'choose-message': '111'};
    const native = examples('i8086', 'i8086');
    assert.equal(native.length, Object.keys(expected).length);
    for (const {source, id} of native) {
        const {bytes} = await requestBasicBuild({source, device: 'i8086'}, {basicToAsm, assemble});
        const {exitCode, terminated, screen} = await runDosProgram({bytes, maxSteps: 100_000});
        assert.ok(terminated, id);
        assert.equal(exitCode, 0, id);
        assert.equal(normalizedOutput(screen), expected[id.replace(/^basic-i8086-i8086-/, '')], id);
    }
});

test('all twelve uBASIC examples execute on the packaged DOS interpreter', async () => {
    const compiler = readFileSync(new URL('ubasic.exe', roms));
    const listings = examples('i8086', 'i8086-ubasic');
    assert.equal(listings.length, Object.keys(consoleOutput).length);
    for (const {source, id} of listings) {
        const {compile} = await runDosToolchain('ubasic', source, {fetchToolchain: async () => ({compiler})});
        assert.ok(compile.terminated, id);
        assert.equal(compile.exitCode, 0, id);
        assert.equal(normalizedOutput(compile.screen), consoleOutput[id.replace(/^basic-i8086-i8086-ubasic-/, '')], id);
    }
});

test('SDL compiles twelve drawings and twelve interactive Arcade programs', () => {
    const graphics = examples('stage', 'crispbasic-sdl');
    checkLessonRoutes(graphics, [undefined, CRISPBASIC_SDL_ARCADE_ROUTE.runAction]);
    for (const {source, id, runProfile, requires} of graphics) {
        const {c} = compileSource(source, {target: 'wasm32-wasi', filename: id + '.bas'});
        if (runProfile === CRISPBASIC_SDL_ARCADE_ROUTE.runAction) {
            assert.equal(requires, 'isolated-sdl', id);
            assert.match(source, /^10 VDU 23,22,160;120;8,8,16,128/, id);
            assert.match(source, /\bGET\b/, id);
            assert.match(c, /^\s*cb_platform_graphics_request\(4, NULL, 0,/m, id);
            assert.match(c, /^\s*cb_plot\(/m, id);
        } else {
            assert.match(source, /\bMODE 1\b/, id);
            assert.match(source, /\bDRAW\b/, id);
            assert.ok(c.includes('cb_plot((unsigned char)'), id);
        }
    }
});
