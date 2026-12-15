#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {viaI2cPins as pins, viaI2cReplayFactory} from './lib/crisplib-via-i2c-replay.mjs';
import {assertStandardMode} from './lib/crisplib-i2c-trace.mjs';
import {assertI2cDevice, i2cDevices} from './lib/crisplib-i2c-device-receipt.mjs';

const [machine, profile, path, ...requested] = process.argv.slice(2);
const scenarios = ['cold-boot-1', 'cold-boot-2', 'address-nack', 'held-scl', 'held-sda'];
assert.ok(path && Object.hasOwn(i2cDevices, profile) && requested.every(name => scenarios.includes(name)),
    'Usage: node scripts/verify-crisplib-via-i2c-device.mjs eater|gpascal DEVICE FIRMWARE.rom [CASE ...]');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-via-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const replayWired = viaI2cReplayFactory(machine, await readFile(path));
const complete = /^I2C[ -](OK|ERROR)\r?\n/m;

function replay(scenario) {
    const held = {'held-scl': pins[0], 'held-sda': pins[1]}[scenario];
    const nack = scenario === 'address-nack';
    const configure = nack ? board => {
        board.getDeviceState(i2cDevices[profile])._i2c.handlers.onAddress = () => false;
    } : undefined;
    const {board, output, frames, trace} = replayWired(fixture, {complete, configure, held});
    assert.match(output, held || nack ? /^I2C[ -]ERROR\r?\n/m : /^I2C[ -]OK\r?\n/m,
        JSON.stringify({output, last: frames.slice(-4)}));
    if (held) {
        assert.equal(board.readPin(held), 0);
        assert.ok(frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    } else {
        for (const pin of pins) assert.ok(Math.abs(board.readAnalog(pin) - 5) < 0.02, pin);
        assertStandardMode(trace);
        if (nack) {
            const address = {pcf8574: 0x40, hd44780: 0x4e, ds3231: 0xd0, mcp4725: 0xc2, at24c02: 0xa0}[profile];
            assert.ok(frames.some(frame => frame.values[0] === address), 'The program did not try the device address');
            assert.ok(frames.every(frame => frame.ack.length === 1 && frame.ack[0] === 1));
        } else {
            assertI2cDevice(profile, board, frames);
        }
    }
    return {output: output.trim(), frameCount: frames.length, repeatedStarts: frames.filter(frame => frame.repeated).length};
}

const results = {};
for (const scenario of requested.length ? requested : scenarios) results[scenario] = replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({machine, profile, results}));
