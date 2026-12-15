#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {picoI2cReplayFactory} from './lib/crisplib-pico-i2c-replay.mjs';
import {picoWiredReplayFactory} from './lib/crisplib-pico-wired-replay.mjs';
import {assertMixedI2cDeviceReceipt, assertSpiDeviceReceipt, busComplete, deviceVoltage,
    spiDeviceParts as parts} from './lib/crisplib-spi-device-receipt.mjs';
import {recordSpi} from './lib/crisplib-spi-trace.mjs';

const [profile, path, ...options] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(parts, profile),
    'Usage: node scripts/verify-crisplib-pico-spi-devices.mjs DEVICE FIRMWARE.elf [CASE ...] | DEVICE FIRMWARE.uf2 --pico [CASE ...]');
const platform = options.includes('--pico') ? 'pico' : 'pico2';
const requested = options.filter(option => option !== '--pico');
const adc = profile === 'mcp3008';
const isSpi = adc || profile === 'max7219';
const cases = ['cold-boot-1', 'cold-boot-2', ...(isSpi ?
    adc ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-' +
    platform + '-' + profile + '/circuit.json', import.meta.url), 'utf8'));
const firmware = await readFile(path);
const replay = await (isSpi ? picoWiredReplayFactory : picoI2cReplayFactory)(firmware, platform);
const ground = {part: 'GND', terminal: 'gnd'};

async function replaySpi(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const missingSelect = scenario === 'missing-select';
    if (missing) {
        const misoWire = data.wires.find(({from, to}) => from.part === 'pico' && from.terminal === 'gp16' &&
            to.part === parts[profile] && to.terminal === 'dout');
        assert.ok(misoWire);
        data.parts.push({id: 'doutProbe', kind: 'resistor', x: 10, y: 120, params: {ohms: 100000}});
        misoWire.from = {part: 'doutProbe', terminal: 'a'};
        data.wires.push(
            {id: 'dout-probe-ground', from: {part: 'doutProbe', terminal: 'b'}, to: ground},
            {id: 'detached-input-ground', from: {part: 'pico', terminal: 'gp16'}, to: ground}
        );
    }
    if (missingSelect)
        data.wires = data.wires.filter(({from}) => from.part !== 'pico' || from.terminal !== 'gp17');
    const select = adc ? 'csb' : 'cs';
    const volts = adc ? 3.3 : 5;
    const controllerSelect = adc ? 'GP20' : 'GP17';
    const spiPins = [controllerSelect, 'GP18', 'GP19', ...(adc ? ['GP16'] : [])];
    let spi;
    const {board, output} = await replay(data, {complete: busComplete, deadlineMs: 300, observe: board => {
        const logicHighVolts = adc ? volts / 2 : 3.5;
        spi = recordSpi(pin => Number((missing && pin === 'dout' ? board.readAnalog('GP16') :
            deviceVoltage(board, profile, pin)) > logicHighVolts), select);
        spi.sample(0);
        return name => {
            if (spiPins.includes(name)) spi.sample(Number(board.getTime()) / 1000);
        };
    }});
    if (!missingSelect) assert.equal(board.readPin(controllerSelect), 1);
    assert.equal(board.readPin('GP18'), 0);
    return assertSpiDeviceReceipt(profile, {board, output, frames: spi.frames}, {missing, missingSelect, volts});
}

async function replayI2c(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'GP5', 'held-sda': 'GP4'}[scenario];
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, params: {}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'pico', terminal: held.toLowerCase()}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: ground, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const missing = scenario === 'missing';
    const receipt = await replay(data, {held, complete: busComplete, deadlineMs: 500, configure: board => {
        if (missing) board.getDeviceState(parts[profile])._i2c.handlers.onAddress = () => false;
    }});
    if (!held) for (const pin of ['GP5', 'GP4']) assert.equal(receipt.board.readPin(pin), 1, pin);
    return assertMixedI2cDeviceReceipt(profile, receipt, {held, missing});
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = await (isSpi ? replaySpi(scenario) : replayI2c(scenario));
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
