// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import examples, {runtimeExampleFixtures} from '../overlay/scratch-gui/src/lib/code-example-runtime-gaps.js';
import {codeExampleMachines, examplesForCode, matchesCodeExampleScope, resolveCodeExampleTarget}
    from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {runDosToolchain} from '../overlay/scratch-gui/src/lib/bw-debug/dos-toolchain-routes.js';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {prepareCompiledBasic, crispBasicAvrAvailable, crispBasicCpmAvailable} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {cowgolCompilerAvailable, cowgolTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {rejectSource} from '../overlay/scratch-gui/src/lib/cowgol-wasm/pipeline.js';
import {isSpike3Program} from '../overlay/scratch-gui/src/lib/spike3-python-run.js';
import {readPython} from '../overlay/scratch-gui/src/lib/robot-lab-pseudocode.js';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {MICROBIT_BASIC_RUN_ACTION, MICROBIT_BASIC_SOURCE_PROFILE}
    from '../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';
import {PYBADGE_TFT_RUN_ACTION} from '../overlay/scratch-gui/src/lib/bw-debug/pybadge-compile.js';


const outputLines = text => text.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean);

test('the run defaults keep the in-app and machine examples on their own profiles', () => {
    assert.ok(examples.length > 0);
    for (const row of examples) assert.ok(examplesForCode.includes(row), row.id);
    for (const device of ['arduino-uno', 'atmega328p']) {
        const avrRows = examples.filter(row => row.machine === device && row.runProfile === 'bw-basic-compiled-run');
        assert.equal(avrRows.length, Number(crispBasicAvrAvailable(device)), device);
        assert.ok(avrRows.every(row => matchesCodeExampleScope(row, {machine: device, language: 'basic', basicProfile: 'bbc-c99'})));
    }
    for (const language of ['fe', 'forth', 'tcl']) {
        const sample = examples.find(row => row.language === language);
        assert.equal(matchesCodeExampleScope(sample, {language, machine: 'stage'}), true);
        assert.equal(matchesCodeExampleScope(sample, {language, machine: 'i8086'}), false);
        assert.equal(resolveCodeExampleTarget(sample, undefined, 'i8086'), null);
        assert.equal(sample.runProfile, `bw-${language}-run`);
    }
    const cpmRows = examples.filter(row => row.runProfile === 'bw-basic-cpm-compiled-run');
    const targets = [null, 'z80'].filter(crispBasicCpmAvailable);
    assert.equal(cpmRows.length, 3 * targets.length);
    for (const target of targets) {
        const scoped = cpmRows.filter(row => matchesCodeExampleScope(row, {
            language: 'basic', machine: target || 'stage', basicProfile: 'crispbasic'
        }));
        assert.equal(scoped.length, 3);
        assert.ok(scoped.every(row => resolveCodeExampleTarget(row) === target));
    }
    const dos = runtimeExampleFixtures.find(row => row.id === 'cowgol-dos-stock-difference');
    assert.deepEqual(codeExampleMachines(dos), ['i8086', 'i80386']);
    assert.equal(resolveCodeExampleTarget(dos, undefined, 'i80386'), 'i80386');
});

test('each board graphics route offers twelve distinct lessons that compile with its own SDK', () => {
    const routes = [
        {machine: 'microbit', target: 'microbit-v2', basicProfile: MICROBIT_BASIC_SOURCE_PROFILE,
            runProfile: MICROBIT_BASIC_RUN_ACTION},
        {machine: 'pybadge', target: 'pybadge', basicProfile: 'source:pybadge', runProfile: PYBADGE_TFT_RUN_ACTION}
    ];
    for (const {target, ...scope} of routes) {
        const lessons = examplesForCode.filter(example => example.runProfile === scope.runProfile &&
            matchesCodeExampleScope(example, {...scope, language: 'basic', tags: ['simulator']}));
        assert.ok(lessons.length >= 12, scope.machine);
        assert.equal(new Set(lessons.map(lesson => lesson.source)).size, lessons.length, scope.machine);
        for (const lesson of lessons) {
            assert.equal(resolveCodeExampleTarget(lesson), scope.machine, lesson.id);
            assert.match(compileSource(lesson.source, {target, filename: lesson.id + '.bas'}).c,
                /crispbasic_sdk_init/, lesson.id);
        }
    }
});

const compilerBase = new URL('../packages/crisp-basic/', import.meta.url);

test('CrispBASIC compiles the CP/M lessons through packaged ACK and executes them on the CP/M machine',
    {timeout: 90000}, async () => {
        const answers = {'cpm-stock-total': /STOCK\s*30/, 'cpm-power-table': ['1', '2', '4', '8', '16'],
            'cpm-array-count': /OVER LIMIT\s*3/};
        const route = ackRouteFor('c', 'z80', 'cpm');
        for (const lesson of runtimeExampleFixtures.filter(row => row.id.startsWith('cpm-'))) {
            const built = await prepareCompiledBasic({source: lesson.source, device: 'cpm8080', baseURL: compilerBase});
            assert.equal(built.standard, 'C89');
            const bytes = await compileAck(built.c, route, {
                loadCompiler: () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs'),
                fetcher: () => assert.fail('expected packaged ACK')
            });
            const result = await runCpmProgram({bytes, maxSteps: 8_000_000});
            assert.equal(result.terminated, true, lesson.id);
            assert.equal(result.exitCode, 0, lesson.id);
            const expected = answers[lesson.id];
            if (Array.isArray(expected)) assert.deepEqual(outputLines(result.screen), expected, lesson.id);
            else assert.match(result.screen, expected, lesson.id);
        }
    });

test('CrispBASIC lowers the conditional AVR serial lesson to the Uno C99 profile', async () => {
    const lesson = runtimeExampleFixtures.find(row => row.id === 'avr-serial-average');
    for (const device of ['arduino-uno', 'atmega328p']) {
        const built = await prepareCompiledBasic({source: lesson.source, device, baseURL: compilerBase});
        assert.equal(built.target, 'arduino-uno');
        assert.equal(built.standard, 'C99');
        assert.ok(built.c.includes('static int cb_avr_stdio_put'), 'generated C includes the AVR UART writer');
    }
});

const dosRoms = new URL('../overlay/scratch-gui/static/roms/', import.meta.url);
const dos = {
    fe: {image: 'fe.exe', route: 'fe', output: /\b40\b/},
    forth: {image: 'forth.exe', route: 'forth', output: /\b42\b/, maxSteps: 200_000_000},
    tcl: {image: 'jim.exe', route: 'jim', output: /Matches: 2/}
};

for (const [language, spec] of Object.entries(dos)) {
    test(`the in-app ${language} catalog example runs through its shipped DOS interpreter`,
        {timeout: 60000}, async () => {
            const example = examples.find(row => row.language === language);
            const result = await runDosToolchain(spec.route, example.source, {
                maxSteps: spec.maxSteps || 60_000_000,
                fetchToolchain: async () => ({
                    compiler: await readFile(new URL(spec.image, dosRoms)),
                    support: language === 'tcl' ? {'JIMLIB.TCL': await readFile(new URL('jimlib.tcl', dosRoms))} : {}
                })
            });
            const stage = result.run || result.compile;
            assert.equal(stage.terminated, true);
            assert.equal(stage.exitCode, 0);
            assert.match(stage.screen, spec.output);
        });
}

test('the SPIKE Python examples pass the same reader as the Run on SPIKE button', () => {
    const examplesForSpike = examples.filter(row => row.machine === 'spike');
    assert.equal(examplesForSpike.length, 2);
    for (const example of examplesForSpike) {
        assert.equal(isSpike3Program(example.source), true, example.id);
        const result = readPython(example.source);
        assert.equal(result.dialect, 'spike3', example.id);
        assert.deepEqual(result.unsupported, [], example.id);
        assert.match(result.pseudocode, /^DEVICE SPIKE$/m, example.id);
        assert.match(result.pseudocode, /(?:display text "READY"|run motor A forward 90 degrees)/i, example.id);
        assert.equal(example.runProfile, 'bw-spike3-run');
    }
});

test('Cowgol fixtures resolve to the intended compiler and pass its source contract', () => {
    for (const [id, family, target] of [
        ['cowgol-dos-stock-difference', 'msdos', 'dos'],
        ['cowgol-riscv32-sum-squares', 'riscv32', 'riscv32'],
        ['cowgol-eater6502-countdown-rom', 'eater6502', 'eater6502']
    ]) {
        const example = runtimeExampleFixtures.find(row => row.id === id);
        assert.equal(cowgolTargetForDevice(example.machine, target), target);
        assert.equal(rejectSource(example.source, family), null);
        assert.ok(example.source.startsWith('include "cowgol.coh";\ninclude "brickwright.coh";\n'), id);
        assert.equal(examples.includes(example), cowgolCompilerAvailable(target), id);
        assert.equal(example.runProfile, 'bw-cowgol-native-run');
    }
});
