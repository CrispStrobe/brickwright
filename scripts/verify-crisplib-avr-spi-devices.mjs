#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertAvrI2cIdle, avrI2cReplayFactory, holdAvrI2cLine} from './lib/crisplib-avr-i2c-replay.mjs';
import {avrWiredReplayFactory} from './lib/crisplib-avr-wired-replay.mjs';
import {assertMixedI2cDeviceReceipt, assertSpiDeviceReceipt, busComplete, deviceVoltage,
    spiDeviceParts as parts} from './lib/crisplib-spi-device-receipt.mjs';
import {recordSpi} from './lib/crisplib-spi-trace.mjs';

const [platform, profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && ['uno', 'nano'].includes(platform) && Object.hasOwn(parts, profile),
    'Usage: node scripts/verify-crisplib-avr-spi-devices.mjs uno|nano DEVICE FIRMWARE.hex [CASE ...]');
const adc = profile === 'mcp3008';
const isSpi = adc || profile === 'max7219';
const cases = ['cold-boot-1', 'cold-boot-2', ...(isSpi ?
    adc ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-avr-' +
    profile + '/' + platform + '.json', import.meta.url), 'utf8'));
const firmware = await readFile(path, 'utf8');
const replay = (isSpi ? avrWiredReplayFactory : avrI2cReplayFactory)(firmware);
const ground = {part: 'GND', terminal: 'gnd'};

async function replaySpi(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const missingSelect = scenario === 'missing-select';
    if (missing) {
        const misoWire = data.wires.find(({from, to}) => from.part === 'avr' && from.terminal === 'd12' &&
            to.part === parts[profile] && to.terminal === 'dout');
        assert.ok(misoWire);
        data.parts.push({id: 'doutProbe', kind: 'resistor', x: 10, y: 120, params: {ohms: 100000}});
        misoWire.from = {part: 'doutProbe', terminal: 'a'};
        data.wires.push(
            {id: 'dout-probe-ground', from: {part: 'doutProbe', terminal: 'b'}, to: ground},
            {id: 'detached-input-ground', from: {part: 'avr', terminal: 'd12'}, to: ground}
        );
    }
    if (missingSelect)
        data.wires = data.wires.filter(({from}) => from.part !== 'avr' || from.terminal !== 'd10');
    const select = adc ? 'csb' : 'cs';
    const volts = 5;
    const controllerSelect = adc ? 'D9' : 'D10';
    const spiPins = [controllerSelect, 'D13', 'D11', ...(adc ? ['D12'] : [])];
    let spi;
    const {board, output} = await replay(data, {complete: busComplete, deadlineMs: 300, wiredPins: spiPins, observe: board => {
        const logicHighVolts = adc ? volts / 2 : 3.5;
        spi = recordSpi(pin => Number((missing && pin === 'dout' ? board.readAnalog('D12') :
            deviceVoltage(board, profile, pin)) > logicHighVolts), select);
        spi.sample(0);
        return () => spi.sample(Number(board.getTime()) / 1000);
    }});
    if (!missingSelect) assert.equal(board.readPin(controllerSelect), 1);
    assert.equal(board.readPin('D13'), 0);
    return assertSpiDeviceReceipt(profile, {board, output, frames: spi.frames}, {missing, missingSelect, volts});
}

async function replayI2c(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'A5', 'held-sda': 'A4'}[scenario];
    if (held) holdAvrI2cLine(data, held);
    const missing = scenario === 'missing';
    const receipt = await replay(data, {held, complete: busComplete, deadlineMs: 500, configure: board => {
        if (missing) board.getDeviceState(parts[profile])._i2c.handlers.onAddress = () => false;
    }});
    if (!held) assertAvrI2cIdle(receipt.board);
    return assertMixedI2cDeviceReceipt(profile, receipt, {held, missing});
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = await (isSpi ? replaySpi(scenario) : replayI2c(scenario));
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, platform, results}));
