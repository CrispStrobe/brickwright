#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertSensorReceipt, sensorCases, sensorComplete, sensorFault, sensorProfiles} from './lib/crisplib-i2c-sensor-receipt.mjs';
import {picoI2cReplayFactory} from './lib/crisplib-pico-i2c-replay.mjs';

const [device, path, ...options] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(sensorProfiles, device),
    'Usage: node scripts/verify-crisplib-pico-i2c-sensors.mjs DEVICE FIRMWARE.elf [CASE ...] | DEVICE FIRMWARE.uf2 --pico [CASE ...]');
const platform = options.includes('--pico') ? 'pico' : 'pico2';
const requested = options.filter(option => option !== '--pico');
const cases = sensorCases(device);
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${platform}-${device}/circuit.json`, import.meta.url), 'utf8'));
const replay = await picoI2cReplayFactory(await readFile(path), platform);
const results = {};
for (const scenario of requested.length ? requested : cases) {
    const {configure, injected} = sensorFault(device, scenario);
    const receipt = await replay(fixture, {configure, complete: sensorComplete, deadlineMs: 1200});
    for (const pin of ['GP5', 'GP4']) assert.equal(receipt.board.readPin(pin), 1, pin);
    results[scenario] = assertSensorReceipt(device, scenario, receipt, injected);
}
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile: device, results}));
