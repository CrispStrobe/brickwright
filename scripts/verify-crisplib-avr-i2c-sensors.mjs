#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertAvrI2cIdle, avrI2cReplayFactory, holdAvrI2cLine} from './lib/crisplib-avr-i2c-replay.mjs';
import {assertSensorReceipt, sensorCases, sensorComplete, sensorFault, sensorProfiles} from './lib/crisplib-i2c-sensor-receipt.mjs';

const [platform, profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && ['uno', 'nano'].includes(platform) && Object.hasOwn(sensorProfiles, profile),
    'Usage: node scripts/verify-crisplib-avr-i2c-sensors.mjs uno|nano SENSOR FIRMWARE.hex [CASE ...]');
const heldPins = {'held-scl': 'A5', 'held-sda': 'A4'};
const scenarios = [...sensorCases(profile), ...Object.keys(heldPins)];
assert.ok(requested.every(name => scenarios.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-avr-' +
    profile + '/' + platform + '.json', import.meta.url), 'utf8'));
const replayWired = avrI2cReplayFactory(await readFile(path, 'utf8'));

const results = {};
for (const scenario of requested.length ? requested : scenarios) {
    const {configure, injected} = sensorFault(profile, scenario);
    const held = heldPins[scenario];
    const data = structuredClone(fixture);
    if (held) holdAvrI2cLine(data, held);
    const receipt = replayWired(data, {complete: sensorComplete, configure, held});
    if (held) {
        assert.match(receipt.output, /^SENSOR(?:[ -]ERROR|(?: FAULT)? +-2 *)\r?\n/m);
        assert.equal(receipt.board.readPin(held), 0);
        assert.ok(receipt.frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
        results[scenario] = {held};
    } else {
        assertAvrI2cIdle(receipt.board);
        results[scenario] = assertSensorReceipt(profile, scenario, receipt, injected);
    }
}
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, platform, results}));
