#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertMixedI2cDeviceReceipt, assertSpiDeviceReceipt, busComplete, deviceVoltage,
    spiDeviceParts as parts} from './lib/crisplib-spi-device-receipt.mjs';
import {recordSpi} from './lib/crisplib-spi-trace.mjs';
import {z80I2cPins, z80I2cReplayFactory, z80WiredReplayFactory} from './lib/crisplib-z80-i2c-replay.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(parts, profile),
    'Usage: node scripts/verify-crisplib-z80-spi-devices.mjs DEVICE FIRMWARE.com [CASE ...]');
const adc = profile === 'mcp3008';
const isSpi = adc || profile === 'max7219';
const cases = ['cold-boot-1', 'cold-boot-2', ...(isSpi ?
    adc ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-z80-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const replay = (isSpi ? z80WiredReplayFactory : z80I2cReplayFactory)(await readFile(path));
const ground = {part: 'GND', terminal: 'gnd'};

function replaySpi(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const missingSelect = scenario === 'missing-select';
    if (missing) {
        const misoWire = data.wires.find(({from, to}) => from.part === 'buffer' && from.terminal === '1a2' &&
            to.part === parts[profile] && to.terminal === 'dout');
        assert.ok(misoWire);
        data.parts.push({id: 'doutProbe', kind: 'resistor', x: 10, y: 120, params: {ohms: 100000}});
        misoWire.from = {part: 'doutProbe', terminal: 'a'};
        data.wires.push(
            {id: 'dout-probe-ground', from: {part: 'doutProbe', terminal: 'b'}, to: ground},
            {id: 'detached-input-ground', from: {part: 'buffer', terminal: '1a2'}, to: ground}
        );
    }
    if (missingSelect) {
        data.wires = data.wires.filter(({from, to}) => from.part !== 'latch' || from.terminal !== 'q2' || to.part !== 'matrix');
        const pullUp = data.wires.find(({from, to}) => from.part === 'latch' && from.terminal === 'q2' &&
            to.part === 'matrixCsPull' && to.terminal === 'b');
        assert.ok(pullUp);
        pullUp.from = {part: 'matrix', terminal: 'cs'};
    }
    const select = adc ? 'csb' : 'cs';
    const controllerSelect = adc ? 'latch.Q3' : 'latch.Q2';
    const outputs = [controllerSelect, 'latch.Q0', 'latch.Q1'];
    const miso = 'buffer.1a2';
    let spi;
    const {board, output} = replay(data, {complete: busComplete, outputs, inputs: adc ? [miso] : [], observe: board => {
        const logicHighVolts = adc ? 2.5 : 3.5;
        spi = recordSpi(pin => Number((missing && pin === 'dout' ? board.readAnalog(miso) :
            deviceVoltage(board, profile, pin)) > logicHighVolts), select);
        spi.sample(0);
        return () => spi.sample(Number(board.getTime()) / 1000);
    }});
    if (!missingSelect) assert.equal(board.readPin(controllerSelect), 1);
    assert.ok(deviceVoltage(board, profile, select) > 3.5);
    assert.equal(board.readPin('latch.Q0'), 0);
    return assertSpiDeviceReceipt(profile, {board, output, frames: spi.frames}, {missing, missingSelect, volts: 5});
}

function replayI2c(scenario) {
    const held = {'held-scl': z80I2cPins[0], 'held-sda': z80I2cPins[1]}[scenario];
    const missing = scenario === 'missing';
    const receipt = replay(fixture, {held, complete: busComplete, configure: board => {
        if (missing) board.getDeviceState(parts[profile])._i2c.handlers.onAddress = () => false;
    }});
    if (held) assert.ok(receipt.frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    else for (const pin of z80I2cPins)
        assert.ok(Math.abs(receipt.board.readAnalog(pin) - 3.3) < 0.02, pin);
    return assertMixedI2cDeviceReceipt(profile, receipt, {held, missing});
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = isSpi ? replaySpi(scenario) : replayI2c(scenario);
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
