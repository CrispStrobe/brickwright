#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {buildPybadgeFirmware} from '../services/pybadge-crispbasic/build.mjs';
import examples from '../overlay/scratch-gui/src/lib/code-example-pybadge-basic.js';
import {admitSamdProfile, pybadgeSdkChipYaml, pybadgeSdkSoftwareProfile, enablePybadgeIdleSkipping}
    from '../overlay/scratch-gui/src/lib/bw-debug/samd-software-profile.js';
import {SAMD_ENGINE_SOURCE, SAMD_PROFILE_SHA256} from '../overlay/scratch-gui/src/lib/bw-debug/samd-release-pins.js';

const output = process.argv[2];
assert.ok(output, 'Pass a new directory for the qualification outputs');
const work = resolve(output);
await mkdir(work);
const repo = fileURLToPath(new URL('../', import.meta.url));
const gui = join(repo, 'packages/scratch-gui');
execFileSync(process.execPath, [join(repo, 'scripts/sync-labwired-wasm.mjs'), '--check'], {stdio: 'inherit'});
const {createDebugTarget} = await import(pathToFileURL(join(gui, 'node_modules/bw-board/src/debug-target-factory.js')).href);
const {createDebugSession} = await import(pathToFileURL(join(gui, 'node_modules/bw-board/src/debug-session.js')).href);
const staticPath = join(gui, 'static/labwired');
const wasm = await import(pathToFileURL(join(staticPath, 'labwired_wasm.js')).href);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const engineBytes = await readFile(join(staticPath, 'labwired_wasm_bg.wasm'));
await wasm.default({module_or_path: engineBytes});
const {profile, inputs} = await admitSamdProfile({bytes: await readFile(join(staticPath, 'samd-no-asf-profile.json')),
    expectedSha256: SAMD_PROFILE_SHA256, engineSource: SAMD_ENGINE_SOURCE});
const chipYaml = pybadgeSdkChipYaml(profile);
const consoleProfile = pybadgeSdkSoftwareProfile(profile);
const clockHz = 120_000_000;

const serialLessons = {
    'usb-greeting': ['HELLO, PYBADGE!'],
    countdown: ['5', '4', '3', '2', '1', 'GO!'],
    multiplication: Array.from({length: 10}, (_, i) => `${i + 1} x 7 = ${(i + 1) * 7}`),
    average: ['Mean: 21.5'],
    'serial-fields': ['PYB', '042', 'A'],
    threshold: ['2800 mV LOW', '3000 mV LOW', '3200 mV OK', '3400 mV OK'],
    elapsed: ['Elapsed ms: 250'],
    'read-output': ['High: 1', 'Low: 0'],
    bar: ['##', '####', '######', '########']
};
// The TFT lesson has a separate pixel oracle in verify-crispbasic-pybadge-tft.mjs.
const tftLessons = ['tft-line-rectangle'];
const gpioLessons = ['led', 'gated-led', 'alternating'];
assert.deepEqual(examples.map(({id}) => id).sort(),
    [...Object.keys(serialLessons), ...gpioLessons, ...tftLessons].map(id => `basic-pybadge-${id}`).sort(),
    'every PyBadge BASIC example must have an execution oracle');

function build (id, uart) {
    const example = examples.find(candidate => candidate.id === `basic-pybadge-${id}`);
    assert.ok(example, id);
    return buildPybadgeFirmware({source: example.source, work, name: uart ? id : `${id}-stock`, uart});
}

const plain = value => value instanceof Map ? Object.fromEntries(value) : value;
const observe = async ({firmware, stock = false, pulse = false, expected = ''}) => {
    const {adapter} = await createDebugTarget('labwired', {wasm, firmware, softwareProfile: {
        name: 'pybadge-crispbasic-qualification', kind: profile.kind, physicalCapture: profile.physical_capture,
        ...(stock ? {chipYaml, systemYaml: profile.system_yaml} : consoleProfile),
        blobs: inputs, clockHz, displays: []
    }});
    const {sim} = adapter;
    const serial = [];
    adapter.onSerial(byte => serial.push(byte));
    try {
        if (!stock) enablePybadgeIdleSkipping(sim);
        if (pulse) sim.watch_logic_signals([{kind: 'gpio', peripheral: 'porta', pin: 23}]);
        let stepError;
        for (let batch = 0; batch < (pulse ? 1500 : 100); batch++) {
            try {
                sim.step_batch(100_000);
            } catch (error) {
                stepError = String(error);
                break;
            }
            // pump() acknowledges logic edges. Keep this observer's cursor
            // intact while still using the same debugger UART callback.
            adapter.pumpSerial();
            if (sim.fault_verdict() || (!stock && serial.length >= Buffer.byteLength(expected))) break;
        }
        const stdout = Buffer.from(serial).toString();
        if (stock) {
            assert.equal(stdout, '');
            const fault = sim.fault_verdict();
            assert.equal(fault, undefined, 'stock SDK must reach the OSCCTRL model, without an earlier CPU fault');
            assert.match(stepError || '', /OSCCTRL slice: unadmitted store/);
            return {stdout, fault: stepError};
        }
        assert.equal(stepError, undefined);
        assert.equal(sim.fault_verdict(), undefined);
        assert.equal(stdout, expected);
        if (!pulse) return {stdout};
        const batch = plain(sim.read_logic_edges(0));
        assert.ok(!batch.dropped, 'no dropped GPIO observations');
        const edges = batch.edges.map(plain);
        const high = edges.find(edge => edge.value === true);
        const low = high && edges.find(edge => edge.cycle > high.cycle && edge.value === false);
        assert.ok(high && low, 'D13 must go high and then low');
        const pulseCycles = Number(low.cycle) - Number(high.cycle);
        assert.ok(Math.abs(pulseCycles - 30_000_000) <= 120_000, `250 ms pulse took ${pulseCycles} cycles`);
        return {stdout, pulseCycles};
    } finally {
        sim.free();
    }
};

// Use the editor's frame budget and reset path for the serial and GPIO lessons.
const runLesson = async (firmware, check) => {
    const {target, adapter} = await createDebugTarget('labwired', {wasm, firmware, softwareProfile: {
        name: 'pybadge-crispbasic-qualification', kind: profile.kind, physicalCapture: profile.physical_capture,
        ...consoleProfile, blobs: inputs, clockHz, displays: []
    }});
    const initial = adapter.sim;
    const session = createDebugSession(target, {wallBudgetMs: 6, maxQuantumNs: 250_000});
    const lines = [];
    let line = '';
    adapter.onSerial(byte => {
        if (byte === 10) {
            lines.push({text: line.trim(), simulatedMs: Number(target.timeNs()) / 1e6});
            line = '';
        } else if (byte !== 13) line += String.fromCharCode(byte);
    });
    try {
        session.start();
        const sim = adapter.sim;
        enablePybadgeIdleSkipping(sim);
        const start = performance.now();
        const now = () => Number(target.timeNs()) / 1e6;
        const advanceUntil = (condition) => {
            while (!condition()) {
                assert.ok(performance.now() - start < 15_000, `lesson timed out at ${now()} simulated ms`);
                assert.equal(session.pump(), 'ran', 'the lesson stopped before reaching its expected result');
            }
        };
        const result = check({advanceUntil, lines, now, sim, send: text => {
            for (const byte of Buffer.from(text)) adapter.feedSerial(byte);
        }});
        assert.equal(sim.fault_verdict(), undefined);
        return {...result, wallMs: performance.now() - start, lines,
            skippedCycles: Number(sim.idle_fast_forward_cycles_skipped())};
    } finally {
        session.destroy();
        if (initial !== adapter.sim) initial.free();
        adapter.sim.free();
    }
};

const runConsoleLesson = (firmware, expectedLines, input) => runLesson(firmware, ({advanceUntil, lines, now, send}) => {
    if (input) {
        advanceUntil(() => now() >= 50);
        send(input);
    }
    advanceUntil(() => lines.length >= expectedLines.length);
    const finished = now();
    advanceUntil(() => now() >= finished + 35);
    assert.deepEqual(lines.map(entry => entry.text), expectedLines);
});

// The pinned Arduino variant maps D5 to PA16 and D13 to PA23. Read the
// PORTA output latch without arming logic capture or changing guest state.
const readOutputs = sim => {
    const bytes = sim.read_memory(0x41008010, 4);
    const latch = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true);
    return {d5: Number(Boolean(latch & (1 << 16))), d13: Number(Boolean(latch & (1 << 23)))};
};

const checkButton = ({advanceUntil, now, sim}) => {
    const samples = [];
    for (const [at, level, expected] of [[100, false, 1], [250, null, 0], [400, false, 1]]) {
        advanceUntil(() => now() >= at);
        assert.equal(readOutputs(sim).d13, 1 - expected, 'D13 before the button transition');
        sim.set_gpio_external('porta', 16, level);
        advanceUntil(() => now() >= at + 85);
        assert.equal(readOutputs(sim).d13, expected, 'D13 after the button transition');
        samples.push({atMs: now(), d5External: level, d13: expected});
    }
    advanceUntil(() => now() >= 2100);
    assert.equal(readOutputs(sim).d13, 0, 'D13 after the program exits with the button held');
    return {samples};
};

const checkAlternating = ({advanceUntil, now, sim}) => {
    const samples = [];
    for (let phase = 0; phase < 6; phase++) {
        advanceUntil(() => now() >= phase * 150 + 75);
        const pins = readOutputs(sim);
        assert.deepEqual(pins, {d5: phase % 2, d13: 1 - phase % 2});
        samples.push({atMs: now(), ...pins});
    }
    advanceUntil(() => now() >= 940);
    assert.deepEqual(readOutputs(sim), {d5: 0, d13: 0}, 'both outputs clear at the end');
    return {samples};
};

const stock = await build('usb-greeting', false);
const pulse = await build('led', true);
const lessons = {};
for (const [id, expected] of Object.entries(serialLessons)) {
    const firmware = await build(id, true);
    lessons[id] = {elfSha256: hash(firmware), ...await runConsoleLesson(firmware, expected)};
}
lessons.led = {elfSha256: hash(pulse), ...await observe({firmware: pulse, pulse: true, expected: 'Done\r\n'})};
for (const [id, check] of [['gated-led', checkButton], ['alternating', checkAlternating]]) {
    const firmware = await build(id, true);
    lessons[id] = {elfSha256: hash(firmware), ...await runLesson(firmware, check)};
}
const consoleInput = await buildPybadgeFirmware({source: 'INPUT A$\nPRINT A$\nEND', work, name: 'console-input'});
const timed = lessons.countdown;
assert.ok(timed.skippedCycles > 100_000_000);
assert.ok(Math.abs(timed.lines.at(-1).simulatedMs - timed.lines[0].simulatedMs - 1000) <= 1);
const input = await runConsoleLesson(consoleInput, ['?', 'READY'], 'READY\r');
const receipt = {engineSource: SAMD_ENGINE_SOURCE, engineSha256: hash(engineBytes), profileSha256: SAMD_PROFILE_SHA256,
    stock: {elfSha256: hash(stock), ...await observe({firmware: stock, stock: true})},
    lessons,
    consoleInput: {elfSha256: hash(consoleInput), ...input}};
await writeFile(join(work, 'qualification.json'), `${JSON.stringify(receipt, null, 2)}\n`);
console.log(receipt);
