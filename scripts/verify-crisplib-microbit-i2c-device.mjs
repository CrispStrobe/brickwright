#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode} from './lib/crisplib-i2c-trace.mjs';
import {i2cDevices, assertI2cDevice} from './lib/crisplib-i2c-device-receipt.mjs';
import {holdMicrobitI2cLine, microbitI2cReplayFactory} from './lib/crisplib-microbit-i2c-replay.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
const scenarios = ['cold-boot-1', 'cold-boot-2', 'held-scl', 'held-sda', 'address-nack'];
assert.ok(path && Object.hasOwn(i2cDevices, profile) && requested.every(name => scenarios.includes(name)),
    'Usage: node scripts/verify-crisplib-microbit-i2c-device.mjs DEVICE FIRMWARE.hex [CASE ...]');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-microbit-v2-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const replayWired = await microbitI2cReplayFactory(await readFile(path));
const complete = /^I2C[ -](OK|ERROR)\r?\n/m;
async function replay(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'P0', 'held-sda': 'P1'}[scenario];
    const nack = scenario === 'address-nack';
    if (held) holdMicrobitI2cLine(data, held);
    // Keep the I²C wiring seated so LabWired still supplies open-drain feedback.
    const configure = nack ? board => {
        board.getDeviceState(i2cDevices[profile])._i2c.handlers.onAddress = () => false;
    } : undefined;
    const {board, output, frames, trace} = await replayWired(data, {complete, configure, held});
    assert.match(output, held || nack ? /^I2C[ -]ERROR\r?\n/m : /^I2C[ -]OK\r?\n/m,
        JSON.stringify({output, lastFrames: frames.slice(-4)}));
    if (held) {
        assert.equal(board.readPin(held), 0);
        assert.ok(frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    } else {
        for (const [prefix, supply] of [['lv', 3.3], ['hv', 5]]) {
            for (const channel of [1, 2]) {
                const terminal = prefix + channel;
                const net = board.nets.find(({terminals}) => terminals.some(pin =>
                    pin.part === 'level' && pin.terminal === terminal));
                assert.ok(net, `Missing level shifter terminal ${terminal}`);
                const volts = board.nodeVoltage(net.id);
                assert.ok(Math.abs(volts - supply) < 0.02, `${terminal} idle voltage ${volts} V`);
            }
        }
        assertStandardMode(trace);
        if (nack) {
            assert.ok(frames.length > 0);
            assert.ok(frames.every(frame => frame.ack[0] === 1), 'The device acknowledged an injected NACK');
        } else {
            assertI2cDevice(profile, board, frames);
        }
    }
    return {output: output.trim(), frameCount: frames.length, repeatedStarts: frames.filter(frame => frame.repeated).length};
}

const results = {};
for (const scenario of requested.length ? requested : scenarios) results[scenario] = await replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
