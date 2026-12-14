#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertMixedI2cDeviceReceipt, assertSpiDeviceReceipt, busComplete, deviceVoltage,
    spiDeviceParts as parts} from './lib/crisplib-spi-device-receipt.mjs';
import {recordSpi} from './lib/crisplib-spi-trace.mjs';

import {holdMicrobitI2cLine, microbitI2cReplayFactory} from './lib/crisplib-microbit-i2c-replay.mjs';
import {microbitWiredReplayFactory} from './lib/crisplib-microbit-wired-replay.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(parts, profile),
    'Usage: node scripts/verify-crisplib-microbit-spi-devices.mjs DEVICE FIRMWARE.hex [CASE ...]');
const adc = profile === 'mcp3008';
const isSpi = adc || profile === 'max7219';
const cases = ['cold-boot-1', 'cold-boot-2', ...(isSpi ?
    adc ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-microbit-v2-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const replay = await (isSpi ? microbitWiredReplayFactory : microbitI2cReplayFactory)(await readFile(path));
const ground = {part: 'GND', terminal: 'gnd'};

async function replaySpi(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const missingSelect = scenario === 'missing-select';
    if (missing) {
        const misoWire = data.wires.find(({from, to}) => from.part === 'mcu' && from.terminal === 'p14' &&
            to.part === parts[profile] && to.terminal === 'dout');
        assert.ok(misoWire);
        data.parts.push({id: 'doutProbe', kind: 'resistor', x: 10, y: 120, params: {ohms: 100000}});
        misoWire.from = {part: 'doutProbe', terminal: 'a'};
        data.wires.push(
            {id: 'dout-probe-ground', from: {part: 'doutProbe', terminal: 'b'}, to: ground},
            {id: 'detached-input-ground', from: {part: 'mcu', terminal: 'p14'}, to: ground}
        );
    }
    if (missingSelect)
        data.wires = data.wires.filter(({from}) => from.part !== 'mcu' || from.terminal !== 'p12');
    const select = adc ? 'csb' : 'cs';
    const volts = adc ? 3.3 : 5;
    const controllerSelect = adc ? 'P16' : 'P12';
    const spiPins = [controllerSelect, 'P13', 'P15', ...(adc ? ['P14'] : [])];
    let spi;
    const {board, output} = await replay(data, {complete: busComplete, deadlineMs: 300, observe: board => {
        const logicHighVolts = adc ? volts / 2 : 3.5;
        spi = recordSpi(pin => Number((missing && pin === 'dout' ? board.readAnalog('P14') :
            deviceVoltage(board, profile, pin)) > logicHighVolts), select);
        spi.sample(0);
        return name => {
            if (spiPins.includes(name)) spi.sample(Number(board.getTime()) / 1000);
        };
    }});
    if (!missingSelect) assert.equal(board.readPin(controllerSelect), 1);
    assert.equal(board.readPin('P13'), 0);
    return assertSpiDeviceReceipt(profile, {board, output, frames: spi.frames}, {missing, missingSelect, volts});
}

async function replayI2c(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'P0', 'held-sda': 'P1'}[scenario];
    if (held) holdMicrobitI2cLine(data, held);
    const missing = scenario === 'missing';
    const receipt = await replay(data, {held, complete: busComplete, configure: board => {
        if (missing) board.getDeviceState(parts[profile])._i2c.handlers.onAddress = () => false;
    }});
    if (held) assert.ok(receipt.frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    else for (const pin of ['P0', 'P1']) assert.equal(receipt.board.readPin(pin), 1, pin);
    return assertMixedI2cDeviceReceipt(profile, receipt, {held, missing});
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = await (isSpi ? replaySpi(scenario) : replayI2c(scenario));
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
