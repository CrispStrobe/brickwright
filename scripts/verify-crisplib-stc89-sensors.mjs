#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';
import {assertSensorReceipt, sensorCases, sensorComplete, sensorFault, sensorProfiles} from './lib/crisplib-i2c-sensor-receipt.mjs';

const [device, path, ...requested] = process.argv.slice(2);
assert.ok(path && (Object.hasOwn(sensorProfiles, device) || device === 'sensor-snapshots'), 'Usage: node scripts/verify-crisplib-stc89-sensors.mjs DEVICE FIRMWARE.ihx [CASE ...]');
const workbench = device === 'sensor-snapshots';
const mixedFaults = {
    'color-id': ['tcs34725', 'id'],
    'color-ready': ['tcs34725', 'ready'],
    'motion-id': ['mpu6050', 'id'],
    'crc-first': ['sgp30', 'crc-first'],
    'crc-second': ['sgp30', 'crc-second'],
    'missing-gas': ['sgp30', 'missing']
};
const allCases = workbench ? ['cold-boot-1', 'cold-boot-2', ...Object.keys(mixedFaults)] : sensorCases(device);
assert.ok(requested.every(name => allCases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${device}/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path, 'utf8');

async function replay(scenario) {
    const [target, testCase] = workbench ? mixedFaults[scenario] || [null, scenario] : [device, scenario];
    const {configure, injected} = target ? sensorFault(target, testCase) : {};
    const receipt = await replayStc89I2c(fixture, firmware, {
        configure, complete: sensorComplete, deadlineMs: 1200, postCompleteMs: workbench ? 12 : 0
    });
    const {board, output, frames} = receipt;
    assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9, JSON.stringify({output, frames}));
    if (!workbench) return assertSensorReceipt(target, testCase, receipt, injected);

    const sensorFrames = name => frames.filter(frame => (frame.values[0] >> 1) === sensorProfiles[name].address);
    if (target) {
        const failure = frames.at(-1);
        assert.equal(failure.values[0] >> 1, sensorProfiles[target].address, JSON.stringify({output, frames}));
        return assertSensorReceipt(target, testCase, {...receipt, frames: sensorFrames(target)}, injected);
    }
    const last = frames.at(-1);
    assert.deepEqual([last.values, last.ack], [[0xd2], [1]], JSON.stringify({output, frames}));
    return Object.fromEntries(Object.keys(sensorProfiles).map(name => [
        name, assertSensorReceipt(name, scenario, {...receipt, frames: sensorFrames(name)})
    ]));
}

const results = {};
for (const scenario of requested.length ? requested : allCases) results[scenario] = await replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile: device, results}));
