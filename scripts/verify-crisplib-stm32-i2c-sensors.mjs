#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStm32I2cIdle, holdStm32I2cLine, stm32I2cReplayFactory} from './lib/crisplib-stm32-i2c-replay.mjs';
import {assertSensorReceipt, sensorCases, sensorComplete, sensorFault, sensorProfiles} from './lib/crisplib-i2c-sensor-receipt.mjs';
import {assertMixedI2cDeviceReceipt, busComplete} from './lib/crisplib-spi-device-receipt.mjs';

const [platform, profile, path, ...requested] = process.argv.slice(2);
const light = profile === 'bh1750';
assert.ok(path && ['stm32f030', 'stm32g030'].includes(platform) &&
    (light || Object.hasOwn(sensorProfiles, profile)),
    'Usage: node scripts/verify-crisplib-stm32-i2c-sensors.mjs stm32f030|stm32g030 SENSOR FIRMWARE.bin [CASE ...]');
const heldPins = {'held-scl': 'PA0', 'held-sda': 'PA1'};
const cases = light ? ['cold-boot-1', 'cold-boot-2', 'missing'] : sensorCases(profile);
const scenarios = [...cases, ...Object.keys(heldPins)];
assert.ok(requested.every(name => scenarios.includes(name)), 'Unknown replay case');
const prefix = platform === 'stm32g030' ? 'stm32g030' : 'stm32';
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-' +
    prefix + '-' + profile + '/circuit.json', import.meta.url), 'utf8'));
const replayWired = stm32I2cReplayFactory(platform, await readFile(path));
const complete = light ? busComplete : sensorComplete;

const results = {};
for (const scenario of requested.length ? requested : scenarios) {
    const held = heldPins[scenario];
    const missing = scenario === 'missing';
    const data = structuredClone(fixture);
    if (held) holdStm32I2cLine(data, held);
    const fault = light ? {configure: board => {
        if (missing) board.getDeviceState('light')._i2c.handlers.onAddress = () => false;
    }} : sensorFault(profile, scenario);
    const receipt = replayWired(data, {complete, configure: fault.configure, held});
    if (held) {
        assert.equal(receipt.board.readPin(held), 0);
        assert.ok(receipt.frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    } else assertStm32I2cIdle(receipt.board);
    if (light) results[scenario] = assertMixedI2cDeviceReceipt(profile, receipt, {held, missing});
    else if (held) {
        assert.match(receipt.output, /^SENSOR(?:[ -]ERROR|(?: FAULT)? +-2 *)\r?\n/m);
        results[scenario] = {held};
    } else results[scenario] = assertSensorReceipt(profile, scenario, receipt, fault.injected);
}
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, platform, results}));
