#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertMixedI2cDeviceReceipt, assertSpiDeviceReceipt, busComplete, deviceVoltage,
    spiDeviceParts as parts} from './lib/crisplib-spi-device-receipt.mjs';
import {recordSpi} from './lib/crisplib-spi-trace.mjs';
import {assertStm32I2cIdle, holdStm32I2cLine, stm32I2cReplayFactory} from './lib/crisplib-stm32-i2c-replay.mjs';
import {stm32WiredReplayFactory} from './lib/crisplib-stm32-wired-replay.mjs';

const [platform, profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && ['stm32f030', 'stm32g030'].includes(platform) && Object.hasOwn(parts, profile),
    'Usage: node scripts/verify-crisplib-stm32-spi-devices.mjs stm32f030|stm32g030 DEVICE FIRMWARE.bin [CASE ...]');
const adc = profile === 'mcp3008';
const isSpi = adc || profile === 'max7219';
const cases = ['cold-boot-1', 'cold-boot-2', ...(isSpi ?
    adc ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const stem = platform === 'stm32f030' ? 'stm32' : platform;
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-' +
    stem + '-' + profile + '/circuit.json', import.meta.url), 'utf8'));
const replay = (isSpi ? stm32WiredReplayFactory : stm32I2cReplayFactory)(platform, await readFile(path));
const ground = {part: 'GND', terminal: 'gnd'};

function replaySpi(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const missingSelect = scenario === 'missing-select';
    if (missing) {
        const misoWire = data.wires.find(({from, to}) => from.part === 'stm32' && from.terminal === 'pa4' &&
            to.part === parts[profile] && to.terminal === 'dout');
        assert.ok(misoWire);
        data.parts.push({id: 'doutProbe', kind: 'resistor', x: 10, y: 120, params: {ohms: 100000}});
        misoWire.from = {part: 'doutProbe', terminal: 'a'};
        data.wires.push(
            {id: 'dout-probe-ground', from: {part: 'doutProbe', terminal: 'b'}, to: ground},
            {id: 'detached-input-ground', from: {part: 'stm32', terminal: 'pa4'}, to: ground}
        );
    }
    if (missingSelect)
        data.wires = data.wires.filter(({from}) => from.part !== 'stm32' || from.terminal !== 'pa5');
    const select = adc ? 'csb' : 'cs';
    const volts = adc ? 3.3 : 5;
    const controllerSelect = adc ? 'PA6' : 'PA5';
    const spiPins = [controllerSelect, 'PA2', 'PA3', ...(adc ? ['PA4'] : [])];
    let spi;
    const {board, output} = replay(data, {complete: busComplete, deadlineMs: 300, wiredPins: spiPins, observe: board => {
        const logicHighVolts = adc ? volts / 2 : 3.5;
        spi = recordSpi(pin => Number((missing && pin === 'dout' ? board.readAnalog('PA4') :
            deviceVoltage(board, profile, pin)) > logicHighVolts), select);
        spi.sample(0);
        return () => spi.sample(Number(board.getTime()) / 1000);
    }});
    if (!missingSelect) assert.equal(board.readPin(controllerSelect), 1);
    assert.equal(board.readPin('PA2'), 0);
    return assertSpiDeviceReceipt(profile, {board, output, frames: spi.frames}, {missing, missingSelect, volts});
}

function replayI2c(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'PA0', 'held-sda': 'PA1'}[scenario];
    if (held) holdStm32I2cLine(data, held);
    const missing = scenario === 'missing';
    const receipt = replay(data, {held, complete: busComplete, configure: board => {
        if (missing) board.getDeviceState(parts[profile])._i2c.handlers.onAddress = () => false;
    }});
    if (held) assert.ok(receipt.frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    else assertStm32I2cIdle(receipt.board);
    return assertMixedI2cDeviceReceipt(profile, receipt, {held, missing});
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = isSpi ? replaySpi(scenario) : replayI2c(scenario);
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({platform, profile, results}));
