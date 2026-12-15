#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertMixedI2cDeviceReceipt, assertSpiDeviceReceipt, busComplete, deviceVoltage,
    spiDeviceParts as parts} from './lib/crisplib-spi-device-receipt.mjs';
import {recordSpi} from './lib/crisplib-spi-trace.mjs';
import {viaI2cPins, viaI2cReplayFactory, viaWiredReplayFactory} from './lib/crisplib-via-i2c-replay.mjs';

const [machine, profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(parts, profile),
    'Usage: node scripts/verify-crisplib-via-spi-devices.mjs eater|gpascal DEVICE FIRMWARE.rom [CASE ...]');
const adc = profile === 'mcp3008';
const isSpi = adc || profile === 'max7219';
const cases = ['cold-boot-1', 'cold-boot-2', ...(isSpi ?
    adc ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-via-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const replay = (isSpi ? viaWiredReplayFactory : viaI2cReplayFactory)(machine, await readFile(path));
const ground = {part: 'gnd1', terminal: 'gnd'};

function replaySpi(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const missingSelect = scenario === 'missing-select';
    if (missing) {
        const misoWire = data.wires.find(wire => wire.from === 'via1' && wire.fromTerminal === 'pb4' &&
            wire.to === parts[profile] && wire.toTerminal === 'dout');
        assert.ok(misoWire);
        data.parts.push({id: 'doutProbe', kind: 'resistor', x: 10, y: 120, params: {ohms: 100000}});
        misoWire.from = 'doutProbe';
        misoWire.fromTerminal = 'a';
        data.wires.push(
            {id: 'dout-probe-ground', from: {part: 'doutProbe', terminal: 'b'}, to: ground},
            {id: 'detached-input-ground', from: {part: 'via1', terminal: 'pb4'}, to: ground}
        );
    }
    if (missingSelect) {
        const link = data.wires.findIndex(wire => wire.from === 'level' && wire.fromTerminal === 'b2' &&
            wire.to === 'matrix' && wire.toTerminal === 'cs');
        assert.ok(link >= 0);
        data.wires.splice(link, 1);
        data.parts.push({id: 'isolatedLoadPull', kind: 'resistor', x: 100, y: 120, params: {ohms: 10000}});
        data.wires.push(
            {id: 'isolated-load-rail', from: {part: 'fiveVolt', terminal: 'pos'}, to: {part: 'isolatedLoadPull', terminal: 'a'}},
            {id: 'isolated-load-signal', from: {part: 'isolatedLoadPull', terminal: 'b'}, to: {part: 'matrix', terminal: 'cs'}}
        );
    }
    const select = adc ? 'csb' : 'cs';
    const volts = adc ? 3.3 : 5;
    const controllerSelect = adc ? 'via1.PB3' : 'via1.PB2';
    const outputs = [controllerSelect, 'via1.PB0', 'via1.PB1'];
    const miso = 'via1.PB4';
    let spi;
    const {board, output} = replay(data, {complete: busComplete, outputs, inputs: adc ? [miso] : [], observe: board => {
        const logicHighVolts = adc ? volts / 2 : 3.5;
        spi = recordSpi(pin => Number((missing && pin === 'dout' ? board.readAnalog(miso) :
            deviceVoltage(board, profile, pin)) > logicHighVolts), select);
        spi.sample(0);
        return () => spi.sample(Number(board.getTime()) / 1000);
    }});
    if (!missingSelect) assert.equal(board.readPin(controllerSelect), 1);
    assert.ok(deviceVoltage(board, profile, select) > (adc ? volts / 2 : 3.5));
    assert.equal(board.readPin('via1.PB0'), 0);
    return assertSpiDeviceReceipt(profile, {board, output, frames: spi.frames}, {missing, missingSelect, volts});
}

function replayI2c(scenario) {
    const held = {'held-scl': viaI2cPins[0], 'held-sda': viaI2cPins[1]}[scenario];
    const missing = scenario === 'missing';
    const receipt = replay(fixture, {held, complete: busComplete, configure: board => {
        if (missing) board.getDeviceState(parts[profile])._i2c.handlers.onAddress = () => false;
    }});
    if (held) assert.ok(receipt.frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    else for (const pin of viaI2cPins)
        assert.ok(Math.abs(receipt.board.readAnalog(pin) - 3.3) < 0.02, pin);
    return assertMixedI2cDeviceReceipt(profile, receipt, {held, missing});
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = isSpi ? replaySpi(scenario) : replayI2c(scenario);
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({machine, profile, results}));
