#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode} from './lib/crisplib-i2c-trace.mjs';
import {i2cDevices, assertI2cDevice} from './lib/crisplib-i2c-device-receipt.mjs';
import {picoI2cReplayFactory} from './lib/crisplib-pico-i2c-replay.mjs';

const [profile, path, ...options] = process.argv.slice(2);
const pico = options.includes('--pico');
const platform = pico ? 'pico' : 'pico2';
const requested = options.filter(option => option !== '--pico');
const scenarios = ['cold-boot-1', 'cold-boot-2', 'held-scl', 'held-sda', 'missing-device'];
assert.ok(path && Object.hasOwn(i2cDevices, profile) && requested.every(name => scenarios.includes(name)),
    'Usage: node scripts/verify-crisplib-pico-i2c-device.mjs DEVICE FIRMWARE.elf [SCENARIO ...] | DEVICE FIRMWARE.uf2 --pico [SCENARIO ...]');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${platform}-${profile}/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path);
const replayWired = await picoI2cReplayFactory(firmware, platform);
const complete = /^BUS[ -](OK|ERROR)\r?\n/m;

async function replay(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'GP5', 'held-sda': 'GP4'}[scenario];
    const missing = scenario === 'missing-device';
    if (missing) {
        const part = i2cDevices[profile];
        data.parts = data.parts.filter(device => device.id !== part);
        data.wires = data.wires.filter(({from, to}) => from.part !== part && to.part !== part);
    }
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'pico', terminal: held.toLowerCase()}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const {board, output, frames, trace} = await replayWired(data, {complete, held});
    assert.match(output, held || missing ? /^BUS[ -]ERROR\r?\n/m : /^BUS[ -]OK\r?\n/m,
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
for (const scenario of requested.length ? requested : scenarios) results[scenario] = await replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
