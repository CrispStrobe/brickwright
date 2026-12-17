// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {BoardImpl} from 'bw-board/board.js';
import {getDevice} from 'bw-board/devices.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {resolvePortableGpioController} from 'bw-board/portable-gpio.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {CIRCUIT_BASIC_DEVICES, CRISPBASIC_CIRCUIT_PROFILE, basicProfileFor, codeLanguageRoutes}
    from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {codeExampleStage} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {examplesForCode, matchesCodeExampleScope}
    from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {reseatCrispLibCircuit} from '../overlay/scratch-gui/src/lib/code-example-crisplib-board.js';
import {crispBasicBenchSource} from '../overlay/scratch-gui/src/lib/code-example-crisplib-bench.js';
import {createCrispBasicRunner} from '../overlay/scratch-gui/src/lib/crispbasic-runner.js';

registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

const profile = CRISPBASIC_CIRCUIT_PROFILE;
const assets = new URL('../packages/scratch-gui/static/crispbasic/', import.meta.url);
const buildRequired = existsSync(new URL('manifest.json', assets)) ? false : 'Build and package the CrispBASIC runtime first';
const finiteLessons = codeExampleStage.filter(example =>
    example.crispLibCircuit && example.language === 'basic' && !example.crispLibCircuitRepeat);
const fixtureRoot = new URL('../overlay/scratch-gui/', import.meta.url);

test('the simulated-board BASIC profile and Code gallery share the supported targets', () => {
    for (const lesson of finiteLessons) {
        assert.deepEqual([...lesson.machines].sort(), [...CIRCUIT_BASIC_DEVICES].sort(), lesson.id);
    }
    for (const machine of CIRCUIT_BASIC_DEVICES) {
        const route = codeLanguageRoutes('basic', machine, {remoteToolchains: false, remoteImages: false})
            .find(candidate => candidate.id === profile);
        assert.equal(route?.kind, 'simulator', machine);
        assert.equal(route.available, true, machine);
        const entries = examplesForCode.filter(example =>
            matchesCodeExampleScope(example, {machine, language: 'basic', basicProfile: profile}));
        assert.ok(new Set(entries.map(example => example.title.en)).size >= 12, machine);
        for (const lesson of finiteLessons) {
            assert.ok(entries.includes(lesson), `${machine} / ${lesson.id}`);
            assert.equal(lesson.connectCircuit, true);
            assert.equal(matchesCodeExampleScope(lesson, {machine, language: 'basic', basicProfile: 'crispbasic'}), false);
        }
    }
});

for (const machine of CIRCUIT_BASIC_DEVICES) {
    test(`CrispBASIC runs all finite Circuit lessons on ${machine}`, {skip: buildRequired, timeout: 240_000}, async t => {
        for (const lesson of finiteLessons) {
            const bench = lesson.crispLibCircuitBench;
            await t.test(bench, async () => {
                const fixture = lesson.circuitPath.startsWith('examples/') ?
                    lesson.circuitPath.replace(/^examples\//, 'native-examples/') :
                    `static/code-examples/${lesson.circuitPath}`;
                const data = JSON.parse(await readFile(new URL(fixture, fixtureRoot), 'utf8'));
                const model = Circuit.fromJSON(reseatCrispLibCircuit(data, bench, machine));
                assert.equal(model.netlistError, null);
                const board = model.board;
                const controllerId = bench === 'max7219-chain' ? 'avr' : 'uno';
                assert.equal(resolvePortableGpioController(board).controller.id, controllerId);
                board.setPower(false);
                if (bench === 'pcf8574') board.setControl('expButton', 1);
                if (bench === 'gpio') board.onChange(event => {
                    if (event.type === 'time' && board.getTime() === 5000000n) board.setControl('button', 1);
                });
                const runtime = Object.assign(new EventEmitter(), {circuitModel: model, circuitBoard: board, threads: []});
                const eventTarget = new EventTarget();
                eventTarget.addEventListener('bw-circuit-clock-owner', event => event.detail.ready?.());
                const expectedController = basicProfileFor(machine, profile);
                const runner = createCrispBasicRunner({assetBaseURL: assets,
                    circuit: {runtime, eventTarget, expectedController}});
                try {
                    const source = machine === lesson.machine ? lesson.source :
                        crispBasicBenchSource(bench, false, false, machine);
                    const result = await runner.run(source);
                    assert.equal(result.status, 'completed', JSON.stringify(result.error));
                    assert.match(result.text, /CIRCUIT OK/);
                    if (bench === 'mcp4725') {
                        assert.match(source, /FNCircuitDacWriteMillivolts\(scl%, sda%, address%, targetMv%, referenceMv%\)/);
                        assert.match(source, /address% = &61/);
                        assert.match(result.text, /DAC code read back:\s*2048/);
                        assert.match(result.text, /DAC code read back:\s*3072/);
                    }
                    if (bench === 'mcp3008') assert.match(result.text, /ADC input mV:\s*(2500|1650)/);
                    if (bench === 'tmp36') assert.match(result.text, /Temperature in tenths of a degree C:\s*(247|251)/);
                    if (bench === 'bh1750') {
                        assert.match(result.text, /Thousands of lux:\s*40/);
                        assert.match(result.text, /Remaining lux:\s*0/);
                    }
                    if (bench === 'ina219') {
                        assert.match(result.text, /Bus voltage mV:\s*4800/);
                        assert.match(result.text, /Current mA:\s*-125/);
                        assert.match(result.text, /Bus power mW:\s*-600/);
                    }
                    if (bench === 'as5600') {
                        assert.match(result.text, /Magnet present:\s*1/);
                        assert.match(result.text, /Angle from software zero in tenths:\s*1800/);
                    }
                    if (bench === 'bmp280') {
                        assert.match(result.text, /Temperature in tenths of a degree C:\s*-125/);
                        assert.match(result.text, /Pressure in tenths of a hPa:\s*9876/);
                    }
                    if (bench === 'tcs34725') assert.match(result.text, /Blue thousands:\s*65\s+Blue remainder:\s*535/);
                    if (bench === 'veml7700') assert.match(result.text, /Ambient light lux:\s*2688/);
                    if (bench === 'mpu6050') {
                        assert.match(result.text, /Y acceleration mg:\s*-500/);
                        assert.match(result.text, /X gyro in tenths of a degree per second:\s*-200/);
                    }
                    assert.equal(board.powered, false);
                    assert.ok(board.getPinStates().every(pin => pin.mode === 'input'));
                } finally {
                    await runner.dispose();
                }
            });
        }
    });
}
