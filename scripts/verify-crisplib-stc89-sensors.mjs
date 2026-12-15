#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';
import {assertSensorReceipt, sensorCases, sensorComplete, sensorFault, sensorProfiles} from './lib/crisplib-i2c-sensor-receipt.mjs';

const [device, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(sensorProfiles, device), 'Usage: node scripts/verify-crisplib-stc89-sensors.mjs DEVICE FIRMWARE.ihx [CASE ...]');
const allCases = sensorCases(device);
assert.ok(requested.every(name => allCases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${device}/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path, 'utf8');

async function replay(scenario) {
    const {configure, injected} = sensorFault(device, scenario);
    const receipt = await replayStc89I2c(fixture, firmware, {configure, complete: sensorComplete, deadlineMs: 1200});
    const {board, output, frames} = receipt;
    assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9, JSON.stringify({output, frames}));
    return assertSensorReceipt(device, scenario, receipt, injected);
}

const results = {};
for (const scenario of requested.length ? requested : allCases) results[scenario] = await replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile: device, results}));
