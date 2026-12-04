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
        blobs: inputs, clockHz: 120_000_000, displays: []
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

// Use the editor's frame budget and reset path for the timed serial lesson.
const runConsoleLesson = async (firmware, expectedLines, input) => {
    const {target, adapter} = await createDebugTarget('labwired', {wasm, firmware, softwareProfile: {
        name: 'pybadge-crispbasic-qualification', kind: profile.kind, physicalCapture: profile.physical_capture,
        ...consoleProfile, blobs: inputs, clockHz: 120_000_000, displays: []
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
        enablePybadgeIdleSkipping(adapter.sim);
        const start = performance.now();
        if (input) {
            for (let frame = 0; frame < 5; frame++) session.pump();
            for (const byte of Buffer.from(input)) adapter.feedSerial(byte);
        }
        while (lines.length < expectedLines.length && performance.now() - start < 15_000) session.pump();
        assert.deepEqual(lines.map(entry => entry.text), expectedLines);
        assert.equal(adapter.sim.fault_verdict(), undefined);
        return {wallMs: performance.now() - start, lines,
            skippedCycles: Number(adapter.sim.idle_fast_forward_cycles_skipped())};
    } finally {
        session.destroy();
        if (initial !== adapter.sim) initial.free();
        adapter.sim.free();
    }
};

const stock = await build('usb-greeting', false);
const greeting = await build('usb-greeting', true);
const pulse = await build('led', true);
const countdown = await build('countdown', true);
const consoleInput = await buildPybadgeFirmware({source: 'INPUT A$\nPRINT A$\nEND', work, name: 'console-input'});
const timed = await runConsoleLesson(countdown, ['5', '4', '3', '2', '1', 'GO!']);
assert.ok(timed.skippedCycles > 100_000_000);
assert.ok(Math.abs(timed.lines.at(-1).simulatedMs - timed.lines[0].simulatedMs - 1000) <= 1);
const input = await runConsoleLesson(consoleInput, ['?', 'READY'], 'READY\r');
const receipt = {engineSource: SAMD_ENGINE_SOURCE, engineSha256: hash(engineBytes), profileSha256: SAMD_PROFILE_SHA256,
    stock: {elfSha256: hash(stock), ...await observe({firmware: stock, stock: true})},
    greeting: {elfSha256: hash(greeting), ...await observe({firmware: greeting, expected: 'HELLO, PYBADGE!\r\n'})},
    led: {elfSha256: hash(pulse), ...await observe({firmware: pulse, pulse: true, expected: 'Done\r\n'})},
    countdown: {elfSha256: hash(countdown), ...timed},
    consoleInput: {elfSha256: hash(consoleInput), ...input}};
await writeFile(join(work, 'qualification.json'), `${JSON.stringify(receipt, null, 2)}\n`);
console.log(receipt);
