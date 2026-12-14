#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertAvrI2cIdle, avrI2cReplayFactory, holdAvrI2cLine} from './lib/crisplib-avr-i2c-replay.mjs';
import {assertStandardMode} from './lib/crisplib-i2c-trace.mjs';
import {assertI2cDevice, i2cDevices} from './lib/crisplib-i2c-device-receipt.mjs';

const [platform, profile, path, ...requested] = process.argv.slice(2);
const scenarios = ['cold-boot-1', 'cold-boot-2', 'held-scl', 'held-sda', 'missing-device'];
assert.ok(path && ['uno', 'nano'].includes(platform) && Object.hasOwn(i2cDevices, profile) &&
    requested.every(name => scenarios.includes(name)),
    'Usage: node scripts/verify-crisplib-avr-i2c-device.mjs uno|nano DEVICE FIRMWARE.hex [CASE ...]');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-avr-' +
    profile + '/' + platform + '.json', import.meta.url), 'utf8'));
const replayWired = avrI2cReplayFactory(await readFile(path, 'utf8'));
const complete = /^I2C[ -](OK|ERROR)\r?\n/m;

function replay(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'A5', 'held-sda': 'A4'}[scenario];
    const missing = scenario === 'missing-device';
    if (missing) {
        const part = i2cDevices[profile];
        data.parts = data.parts.filter(device => device.id !== part);
        data.wires = data.wires.filter(({from, to}) => from.part !== part && to.part !== part);
    }
    if (held) holdAvrI2cLine(data, held);
    const {board, output, frames, trace} = replayWired(data, {complete, held});
    const details = JSON.stringify({output, lastFrames: frames.slice(-4)});
    assert.match(output, held || missing ? /^I2C[ -]ERROR\r?\n/m : /^I2C[ -]OK\r?\n/m, details);
    if (held) {
        assert.equal(board.readPin(held), 0);
        assert.ok(frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    } else {
        assertAvrI2cIdle(board);
        assertStandardMode(trace);
        if (missing) {
            assert.ok(frames.length > 0, details);
            assert.ok(frames.every(frame => frame.ack[0] === 1), 'An absent device acknowledged');
        } else {
            assertI2cDevice(profile, board, frames);
        }
    }
    return {output: complete.exec(output)[0].trim(), frameCount: frames.length,
        repeatedStarts: frames.filter(frame => frame.repeated).length};
}

const results = {};
for (const scenario of requested.length ? requested : scenarios) results[scenario] = replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, platform, results}));
