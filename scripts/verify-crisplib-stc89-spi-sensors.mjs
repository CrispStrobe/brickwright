#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';
import {recordSpi} from './lib/crisplib-spi-trace.mjs';

import {assertMixedI2cDeviceReceipt, assertSpiDeviceReceipt, busComplete, deviceVoltage,
    spiDeviceParts as parts} from './lib/crisplib-spi-device-receipt.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(parts, profile), 'Usage: node scripts/verify-crisplib-stc89-spi-sensors.mjs DEVICE FIRMWARE.ihx [CASE ...]');
const isSpi = profile === 'max7219' || profile === 'mcp3008';
const cases = ['cold-boot-1', 'cold-boot-2', ...(isSpi ?
    profile === 'mcp3008' ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${profile}/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path, 'utf8');
const ground = {part: 'GND', terminal: 'gnd'};

async function replaySpi(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const signals = {cs: 'P1.6', clk: 'P1.2', din: 'P1.3', dout: 'P1.4'};
    const adc = profile === 'mcp3008';
    const select = adc ? 'csb' : 'cs';
    if (missing) {
        const miso = data.wires.find(wire => wire.from.terminal === signals.dout);
        assert.equal(miso.to.terminal, 'dout');
        miso.to = ground;
    }
    const missingSelect = scenario === 'missing-select';
    if (missingSelect)
        data.wires = data.wires.filter(wire => wire.from.part !== 'MCU' || wire.from.terminal !== signals.cs);
    let spi;
    const sample = board => {
        spi ??= recordSpi(pin => Number((pin === 'dout' ? board.readAnalog(signals.dout) :
            deviceVoltage(board, profile, pin)) > 2.5), select);
        spi.sample(Number(board.getTime()) / 1000);
    };
    const {board, output, pins} = await replayStc89Wired(data, firmware, {
        wiredPins: Object.values(signals), sample, complete: busComplete, deadlineMs: 1200
    });
    assert.equal(pins.get(signals.cs), true);
    assert.equal(pins.get(signals.clk), false);
    return assertSpiDeviceReceipt(profile, {board, output, frames: spi.frames}, {missing, missingSelect, volts: 5});
}

async function replayI2c(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': sclPin, 'held-sda': sdaPin}[scenario];
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, params: {closed: true}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'MCU', terminal: held}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: ground, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const missing = scenario === 'missing';
    const configure = board => {
        if (missing) board.getDeviceState(parts[profile])._i2c.handlers.onAddress = () => false;
    };
    const {board, output, frames, trace} = await replayStc89I2c(data, firmware, {
        configure, complete: busComplete, deadlineMs: 1800
    });
    if (!held) assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9);
    return assertMixedI2cDeviceReceipt(profile, {board, output, frames, trace}, {held, missing});
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = await (isSpi ? replaySpi(scenario) : replayI2c(scenario));
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
