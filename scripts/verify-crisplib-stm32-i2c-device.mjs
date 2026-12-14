#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode} from './lib/crisplib-i2c-trace.mjs';
import {i2cDevices, assertI2cDevice} from './lib/crisplib-i2c-device-receipt.mjs';
import {holdStm32I2cLine, stm32I2cReplayFactory} from './lib/crisplib-stm32-i2c-replay.mjs';

const [platform, profile, path, ...requested] = process.argv.slice(2);
const scenarios = ['cold-boot-1', 'cold-boot-2', 'held-scl', 'held-sda', 'missing-device'];
assert.ok(path && ['stm32f030', 'stm32g030'].includes(platform) &&
    Object.hasOwn(i2cDevices, profile) && requested.every(name => scenarios.includes(name)),
    'Usage: node scripts/verify-crisplib-stm32-i2c-device.mjs stm32f030|stm32g030 DEVICE FIRMWARE.bin [CASE ...]');
const g030 = platform === 'stm32g030';
const prefix = g030 ? 'stm32g030' : 'stm32';
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-' +
    prefix + '-' + profile + '/circuit.json', import.meta.url), 'utf8'));
const program = await readFile(path);
const replayWired = stm32I2cReplayFactory(platform, program);
const complete = /^I2C[ -](OK|ERROR)\r?\n/m;

function replay(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'PA0', 'held-sda': 'PA1'}[scenario];
    const missing = scenario === 'missing-device';
    if (missing) {
        const part = i2cDevices[profile];
        data.parts = data.parts.filter(device => device.id !== part);
        data.wires = data.wires.filter(({from, to}) => from.part !== part && to.part !== part);
    }
    if (held) holdStm32I2cLine(data, held);
    const {board, output, frames, trace} = replayWired(data, {complete, held});
    assert.match(output, held || missing ? /^I2C[ -]ERROR\r?\n/m : /^I2C[ -]OK\r?\n/m,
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
        if (missing) {
            assert.ok(frames.length > 0);
            assert.ok(frames.every(frame => frame.ack[0] === 1), 'An absent device acknowledged');
        } else {
            assertI2cDevice(profile, board, frames);
        }
    }
    return {output: output.trim(), frameCount: frames.length, repeatedStarts: frames.filter(frame => frame.repeated).length};
}

const results = {};
for (const scenario of requested.length ? requested : scenarios) results[scenario] = replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, platform, results}));
