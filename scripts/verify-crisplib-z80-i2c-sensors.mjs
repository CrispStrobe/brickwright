#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {z80I2cPins, z80I2cReplayFactory} from './lib/crisplib-z80-i2c-replay.mjs';
import {assertSensorReceipt, sensorCases, sensorComplete, sensorFault, sensorProfiles} from './lib/crisplib-i2c-sensor-receipt.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(sensorProfiles, profile),
    'Usage: node scripts/verify-crisplib-z80-i2c-sensors.mjs SENSOR FIRMWARE.com [CASE ...]');
const heldPins = {'held-scl': z80I2cPins[0], 'held-sda': z80I2cPins[1]};
const scenarios = [...sensorCases(profile), ...Object.keys(heldPins)];
assert.ok(requested.every(name => scenarios.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-z80-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const replayWired = z80I2cReplayFactory(await readFile(path));

const results = {};
for (const scenario of requested.length ? requested : scenarios) {
    const {configure, injected} = sensorFault(profile, scenario);
    const held = heldPins[scenario];
    const receipt = replayWired(fixture, {complete: sensorComplete, configure, held});
    if (held) {
        assert.match(receipt.output, /^SENSOR(?:[ -]ERROR|(?: FAULT)? +-2 *)\r?\n/m);
        assert.equal(receipt.board.readPin(held), 0);
        assert.ok(receipt.frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
        results[scenario] = {held};
    } else {
        for (const pin of z80I2cPins)
            assert.ok(Math.abs(receipt.board.readAnalog(pin) - 3.3) < 0.02, pin);
        results[scenario] = assertSensorReceipt(profile, scenario, receipt, injected);
    }
}
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
