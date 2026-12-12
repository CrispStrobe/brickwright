// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import test from 'node:test';

import {basicCompilerTarget, prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import * as compiler from '../packages/crisp-basic/src/compiler/index.mjs';
import {buildCompiledC} from '../packages/crisp-basic/src/compiler-targets.mjs';
import {packageSourceRoot} from './helpers/package-source.mjs';
import {sketchBoardCircuit} from '../overlay/scratch-gui/src/lib/circuit-machine-switch.js';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';

const examples = examplesForCode.filter(example => example.id.startsWith('basic-uno-c99-'));
const target = 'arduino-uno';
const expected = new Map([
    ['serial-banner', ['UNO READY', 'SERIAL 9600']],
    ['fahrenheit', ['0 C = 32 F', '10 C = 50 F', '20 C = 68 F', '30 C = 86 F']],
    ['probe-average', ['Average 21.5']],
    ['batch-id', ['UNO', '042', 'A']],
    ['voltage-alert', ['3000 mV LOW', '3500 mV OK', '4000 mV OK']],
    ['barcode', ['|.||.|']],
    ['pulse', ['Pulse complete']],
    ['double-flash', ['Two flashes complete']],
    ['alternating-leds', ['Alternation complete']],
    ['read-output', ['After write: 1', 'After toggle: 0']],
    ['button', Array(5).fill('OPEN')],
    ['elapsed', ['Elapsed ms: 120']]
]);
const expectedSignal = {
    pulse: [[0, 13, 1], [250, 13, 0]],
    'double-flash': [[0, 13, 1], [80, 13, 0], [200, 13, 1], [400, 13, 0]],
    'alternating-leds': [
        [0, 12, 0], [0, 13, 1], [150, 12, 1], [150, 13, 0], [300, 12, 0],
        [300, 13, 1], [450, 12, 1], [450, 13, 0], [600, 12, 0], [600, 13, 0]
    ],
    'read-output': [[0, 13, 1], [0, 13, 0]],
    elapsed: [[0, 13, 1], [120, 13, 0]]
};
const idOf = example => example.id.slice('basic-uno-c99-'.length);
const prepare = (example, device) => prepareCompiledBasic({
    source: example.source, device, filename: `${example.id}.bas`,
    baseURL: 'https://brickwright.invalid/static/crispbasic-compiler/', loadCompiler: async () => compiler
});

test('the compiled BASIC catalogue offers twelve distinct programs for Uno and bare ATmega328P', () => {
    assert.equal(examples.length, 12);
    assert.deepEqual(new Set(examples.map(idOf)), new Set(expected.keys()));
    assert.equal(new Set(examples.map(({source}) => source)).size, 12);
    for (const example of examples) {
        for (const machine of ['arduino-uno', 'atmega328p']) {
            assert.equal(basicCompilerTarget(machine), target);
            assert.ok(matchesCodeExampleScope(example, {machine, language: 'basic', basicProfile: 'bbc-c99'}));
            assert.ok(!matchesCodeExampleScope(example, {machine, language: 'basic', basicProfile: 'crispbasic'}));
        }
        for (const machine of ['pico', 'stage', 'arduino-mega', 'z80']) {
            assert.ok(!matchesCodeExampleScope(example, {machine, language: 'basic'}));
        }
    }
});

test('all Uno BASIC catalogue sources generate the real board target through the Code compiler adapter', async () => {
    for (const example of examples) {
        const compiled = await prepare(example, 'arduino-uno');
        const viaBareChip = await prepare(example, 'atmega328p');
        assert.equal(compiled.target, target);
        assert.equal(compiled.standard, 'C99');
        assert.match(compiled.c, /^\/\* CrispBASIC C99 target: arduino-uno \*\//);
        assert.match(compiled.c, /Uno resources: UART0 at 9600 baud, Timer0 CTC at 1 kHz, digital GPIO only/);
        assert.equal(compiled.c, viaBareChip.c);
    }
});

const nativeCC = process.env.CC || 'cc';
const nativeAvailable = spawnSync(nativeCC, ['--version'], {stdio: 'ignore'}).status === 0;
const avrCC = process.env.AVR_CC || 'avr-gcc';
const avrAvailable = spawnSync(avrCC, ['-mmcu=atmega328p', '-mdouble=64', '-mlong-double=64', '-x', 'c', '-fsyntax-only', '-'],
    {input: '#include <avr/io.h>\n', stdio: ['pipe', 'ignore', 'ignore']}).status === 0;

async function workspace (t) {
    const work = await mkdtemp(join(tmpdir(), 'bw-uno-basic-examples-'));
    t.after(() => rm(work, {recursive: true, force: true}));
    return work;
}

test('the BASIC programs produce the expected output and logical pin traces in compiled native execution',
    {skip: nativeAvailable ? false : 'native C compiler unavailable'}, async t => {
        const work = await workspace(t);
        for (const example of examples) {
            const id = idOf(example);
            const c = join(work, `${id}.c`);
            const executable = join(work, process.platform === 'win32' ? `${id}.exe` : id);
            const trace = join(work, `${id}.jsonl`);
            await writeFile(c, (await prepare(example, null)).c);
            const build = spawnSync(nativeCC, ['-std=c99', '-Os', c, '-lm', '-o', executable],
                {encoding: 'utf8', timeout: 15_000});
            assert.ifError(build.error);
            assert.equal(build.status, 0, `${id}: ${build.stderr}`);
            const run = spawnSync(executable, [], {encoding: 'utf8', timeout: 2000, input: '',
                env: {...process.env, CRISPBASIC_TRACE: trace}});
            assert.ifError(run.error);
            assert.equal(run.status, 0, `${id}: ${run.stderr}`);
            assert.equal(run.stdout, expected.get(id).join('\r\n') + '\r\n', id);
            const events = (await readFile(trace, 'utf8')).split('\n').filter(Boolean).map(line => JSON.parse(line));
            const signal = events.filter(event => ['digital-write', 'digital-toggle'].includes(event.type))
                .map(({atMs, pin, value}) => [atMs, pin, value]);
            assert.deepEqual(signal, expectedSignal[id] || [], id);
            if (id === 'button') {
                assert.equal(events[0].mode, 'input-pullup');
                assert.deepEqual(events.filter(event => event.type === 'digital-read')
                    .map(({atMs, pin, value}) => [atMs, pin, value]), [0, 200, 400, 600, 800].map(ms => [ms, 2, 1]));
            }
        }
    });

test('all Uno BASIC examples build within AVR flash and SRAM budgets',
    {skip: avrAvailable ? false : 'binary64 AVR GCC toolchain unavailable'}, async t => {
        const work = await workspace(t);
        for (const example of examples) {
            const id = idOf(example);
            const sourcePath = join(work, `${id}.c`);
            await writeFile(sourcePath, (await prepare(example, 'arduino-uno')).c);
            const built = await buildCompiledC({sourcePath, target, cc: avrCC, output: join(work, `${id}.hex`)});
            assert.ok(built.resources.flashBytes <= 32256, id);
            assert.ok(built.resources.staticRamBytes <= 1536, id);
            assert.match(await readFile(join(work, `${id}.hex`), 'utf8'), /:00000001FF\s*$/);
        }
    });

test('Nano and Mega each expose and compile twelve BASIC lessons for the selected board profile', async () => {
    for (const machine of ['arduino-nano', 'arduino-mega']) {
        const scope = {machine, language: 'basic', basicProfile: `source:${machine}`};
        const lessons = examplesForCode.filter(example => example.id.startsWith(`basic-${machine}-c99-`));
        assert.equal(lessons.length, 12);
        assert.equal(new Set(lessons.map(({source}) => source)).size, 12);
        for (const lesson of lessons) {
            assert.ok(matchesCodeExampleScope(lesson, scope));
            assert.ok(!matchesCodeExampleScope(lesson, {...scope, basicProfile: 'crispbasic'}));
            const compiled = await prepare(lesson, machine);
            assert.equal(compiled.target, machine);
            assert.equal(compiled.standard, 'C99');
        }
    }
});

const atmega168pLessons = examplesForCode.filter(example => example.id.startsWith('basic-atmega168p-c99-'));

test('ATmega168P has twelve unique lessons scoped to its own BASIC profile', async () => {
    const machine = 'atmega168p';
    const scope = {machine, language: 'basic', basicProfile: 'source:atmega168p'};
    const lessons = atmega168pLessons;
    assert.equal(lessons.length, 12);
    assert.equal(new Set(lessons.map(({source}) => source)).size, 12);
    for (const lesson of lessons) {
        assert.ok(matchesCodeExampleScope(lesson, scope));
        assert.ok(!matchesCodeExampleScope(lesson, {...scope, basicProfile: 'crispbasic'}));
        const compiled = await prepare(lesson, machine);
        assert.equal(compiled.target, machine);
        assert.equal(compiled.standard, 'C99');
    }
});

test('all ATmega168P BASIC examples execute within the target flash and SRAM budgets',
    {skip: avrAvailable ? false : 'binary64 AVR GCC toolchain unavailable'}, async t => {
        const {BoardImpl, createDebugTarget} = await import(pathToFileURL(join(packageSourceRoot('bw-board'), 'index.js')).href);
        const {Circuit} = await loadCircuitModel(fileURLToPath(new URL('..', import.meta.url)));
        const work = await workspace(t);
        const expectedSerial = {
            ready: ['ATMEGA168P READY', 'UART 9600'],
            integer: ['42'],
            fraction: ['4.25'],
            'join-output': ['STATUS READY'],
            classify: ['LOW'],
            'skip-line': ['ARRIVED'],
            procedure: ['IN PROCEDURE'],
            delay: ['BEGIN', 'FINISH'],
            'serial-bytes': ['AVR'],
            hex: ['HEX         2A']
        };

        for (const lesson of atmega168pLessons) {
            const id = lesson.id.slice('basic-atmega168p-c99-'.length);
            const sourcePath = join(work, `${id}.c`);
            const output = join(work, `${id}.hex`);
            await writeFile(sourcePath, (await prepare(lesson, 'atmega168p')).c);
            const {resources} = await buildCompiledC({sourcePath, target: 'atmega168p', output, cc: avrCC});
            assert.ok(resources.flashBytes <= 16_384 && resources.staticRamBytes <= 512, id);

            const drawing = lesson.sketchBoardOutput && sketchBoardCircuit('atmega168p', lesson.outputLed);
            const board = drawing ? Circuit.fromJSON(drawing).board : new BoardImpl();
            if (!drawing) board.setNetlist([], []);
            board.setPower(true);
            const {adapter} = await createDebugTarget('avr8js', {
                board, chip: 'atmega168p', hex: await readFile(output, 'utf8'), clockHz: 16_000_000
            });
            assert.equal(adapter.chip.flashWords, 8192);
            assert.equal(adapter.chip.sramBytes, 1024);
            let serial = '';
            adapter.onSerial(byte => { serial += String.fromCharCode(byte); });

            adapter.advanceNs(120_000_000);
            const pb5 = () => Boolean(adapter.cpu.data[adapter.chip.ports.B.PORT] & 0x20);
            if (lesson.kind === 'circuit') {
                assert.ok(adapter.cpu.data[adapter.chip.ports.B.DDR] & 0x20, id);
                assert.equal(pb5(), true, id);
                assert.ok(board.ledBrightnessNow('output-led') > 0.02, id);
            }
            if (id === 'delay') assert.equal(serial.trim(), 'BEGIN');
            adapter.advanceNs(280_000_000);
            if (lesson.kind === 'circuit') {
                assert.equal(pb5(), id === 'output-high', id);
                assert.equal(board.ledBrightnessNow('output-led') > 0.02, id === 'output-high', id);
            }
            assert.deepEqual(serial.split(/\r?\n/).map(line => line.trim()).filter(Boolean), expectedSerial[id] || [], id);
        }
    });
