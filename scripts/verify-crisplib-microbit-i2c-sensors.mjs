#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {holdMicrobitI2cLine, microbitI2cReplayFactory} from './lib/crisplib-microbit-i2c-replay.mjs';
import {assertSensorReceipt, sensorCases, sensorComplete, sensorFault, sensorProfiles} from './lib/crisplib-i2c-sensor-receipt.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(sensorProfiles, profile),
    'Usage: node scripts/verify-crisplib-microbit-i2c-sensors.mjs SENSOR FIRMWARE.hex [CASE ...]');
const heldPins = {'held-scl': 'P0', 'held-sda': 'P1'};
const scenarios = [...sensorCases(profile), ...Object.keys(heldPins)];
assert.ok(requested.every(name => scenarios.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-microbit-v2-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const replayWired = await microbitI2cReplayFactory(await readFile(path));

const results = {};
for (const scenario of requested.length ? requested : scenarios) {
    const {configure, injected} = sensorFault(profile, scenario);
    const held = heldPins[scenario];
    const data = structuredClone(fixture);
    if (held) holdMicrobitI2cLine(data, held);
    const receipt = await replayWired(data, {complete: sensorComplete, configure, held});
    if (held) {
        assert.match(receipt.output, /^SENSOR(?:[ -]ERROR|(?: FAULT)? +-2 *)\r?\n/m);
        assert.equal(receipt.board.readPin(held), 0);
        assert.ok(receipt.frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
        results[scenario] = {held};
    } else {
        for (const pin of ['p0', 'p1']) {
            const net = receipt.board.nets.find(({terminals}) =>
                terminals.some(terminal => terminal.part === 'mcu' && terminal.terminal === pin));
            assert.ok(net, `Missing bus pin ${pin}`);
            const volts = receipt.board.nodeVoltage(net.id);
            assert.ok(Math.abs(volts - 3.3) < 0.02, `${pin} idle voltage ${volts} V`);
        }
        results[scenario] = assertSensorReceipt(profile, scenario, receipt, injected);
    }
}
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
