#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {viaI2cPins, viaI2cReplayFactory} from './lib/crisplib-via-i2c-replay.mjs';
import {assertSensorReceipt, sensorCases, sensorComplete, sensorFault, sensorProfiles} from './lib/crisplib-i2c-sensor-receipt.mjs';

const [machine, profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(sensorProfiles, profile),
    'Usage: node scripts/verify-crisplib-via-i2c-sensors.mjs eater|gpascal SENSOR FIRMWARE.rom [CASE ...]');
const heldPins = {'held-scl': viaI2cPins[0], 'held-sda': viaI2cPins[1]};
const scenarios = [...sensorCases(profile), ...Object.keys(heldPins)];
assert.ok(requested.every(name => scenarios.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-via-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const replayWired = viaI2cReplayFactory(machine, await readFile(path));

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
        for (const pin of viaI2cPins)
            assert.ok(Math.abs(receipt.board.readAnalog(pin) - 5) < 0.02, pin);
        results[scenario] = assertSensorReceipt(profile, scenario, receipt, injected);
    }
}
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({machine, profile, results}));
