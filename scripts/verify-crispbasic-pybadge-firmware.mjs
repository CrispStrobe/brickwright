#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile, copyFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {buildSdkC} from '../packages/crisp-basic/src/compiler-sdk-targets.mjs';
import examples from '../overlay/scratch-gui/src/lib/code-example-pybadge-basic.js';
import {admitSamdProfile} from '../overlay/scratch-gui/src/lib/bw-debug/samd-software-profile.js';
import {SAMD_ENGINE_SOURCE, SAMD_PROFILE_SHA256} from '../overlay/scratch-gui/src/lib/bw-debug/samd-release-pins.js';

const output = process.argv[2];
assert.ok(output, 'Pass a new directory for the qualification outputs');
const work = resolve(output);
await mkdir(work);
const platformio = process.env.PLATFORMIO || 'pio';
const repo = fileURLToPath(new URL('../', import.meta.url));
const gui = join(repo, 'packages/scratch-gui');
execFileSync(process.execPath, [join(repo, 'scripts/sync-labwired-wasm.mjs'), '--check'], {stdio: 'inherit'});
const sdkFixture = join(repo, 'test/fixtures/pybadge-crispbasic-startup.cpp');
const {createDebugTarget} = await import(pathToFileURL(join(gui, 'node_modules/bw-board/src/debug-target-factory.js')).href);
const staticPath = join(gui, 'static/labwired');
const wasm = await import(pathToFileURL(join(staticPath, 'labwired_wasm.js')).href);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const engineBytes = await readFile(join(staticPath, 'labwired_wasm_bg.wasm'));
await wasm.default({module_or_path: engineBytes});
const {profile, inputs} = await admitSamdProfile({bytes: await readFile(join(staticPath, 'samd-no-asf-profile.json')),
    expectedSha256: SAMD_PROFILE_SHA256, engineSource: SAMD_ENGINE_SOURCE});
assert.equal(profile.chip_yaml.match(/^reset_vector_offset: 0$/gm)?.length, 1);
const chipYaml = profile.chip_yaml.replace(/^reset_vector_offset: 0$/m, 'reset_vector_offset: 0x4000');

async function build (id, uart) {
    const example = examples.find(candidate => candidate.id === `basic-pybadge-${id}`);
    assert.ok(example, id);
    const name = uart ? id : `${id}-stock`;
    const sourcePath = join(work, `${name}.c`);
    await writeFile(sourcePath, compileSource(example.source, {target: 'pybadge', filename: `${name}.bas`}).c);
    const archive = join(work, `${name}.zip`);
    await buildSdkC({sourcePath, target: 'pybadge', output: archive, emitProject: true});
    const project = join(work, name);
    await mkdir(project);
    execFileSync('unzip', ['-q', archive, '-d', project]);
    if (uart) {
        const hostPath = join(project, 'src/host.cpp');
        const host = await readFile(hostPath, 'utf8');
        const usbWait = /#if CRISPBASIC_USB_CONSOLE\n[\s\S]*?^#endif\n/m;
        assert.match(host, usbWait);
        assert.match(host, /\bSerial\.begin\(115200\)/);
        const delay = 'extern "C" void crispbasic_sdk_delay(unsigned long ms) { delay(ms); }';
        assert.ok(host.includes(delay));
        const simulatedHost = host.replace(usbWait, '').replace(/\bSerial\b/g, 'Serial1').replace(delay, `extern "C" void crispbasic_sdk_delay(unsigned long ms) {
    const unsigned long start = millis();
    while (millis() - start < ms) __WFI();
}`);
        await writeFile(hostPath, simulatedHost);
        await copyFile(sdkFixture, join(project, 'src/simulation-startup.cpp'));
    }
    execFileSync(platformio, ['run', '--project-dir', project, '-j', '2'], {stdio: 'inherit', timeout: 600_000});
    return readFile(join(project, '.pio/build/crispbasic/firmware.elf'));
}

const plain = value => value instanceof Map ? Object.fromEntries(value) : value;
const observe = async ({firmware, stock = false, pulse = false, expected = ''}) => {
    const {adapter} = await createDebugTarget('labwired', {wasm, firmware, softwareProfile: {
        name: 'pybadge-crispbasic-qualification', kind: profile.kind, physicalCapture: profile.physical_capture,
        chipYaml, systemYaml: profile.system_yaml, blobs: inputs, clockHz: 120_000_000, displays: []
    }});
    const {sim} = adapter;
    const serial = [];
    adapter.onSerial(byte => serial.push(byte));
    try {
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

const stock = await build('usb-greeting', false);
const greeting = await build('usb-greeting', true);
const pulse = await build('led', true);
const receipt = {engineSource: SAMD_ENGINE_SOURCE, engineSha256: hash(engineBytes), profileSha256: SAMD_PROFILE_SHA256,
    stock: {elfSha256: hash(stock), ...await observe({firmware: stock, stock: true})},
    greeting: {elfSha256: hash(greeting), ...await observe({firmware: greeting, expected: 'HELLO, PYBADGE!\r\n'})},
    led: {elfSha256: hash(pulse), ...await observe({firmware: pulse, pulse: true, expected: 'Done\r\n'})}};
await writeFile(join(work, 'qualification.json'), `${JSON.stringify(receipt, null, 2)}\n`);
console.log(receipt);
