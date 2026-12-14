#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {i2cDevices, assertI2cDevice} from './lib/crisplib-i2c-device-receipt.mjs';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {labwiredReplayFactory} from './lib/crisplib-labwired-replay.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
const scenarios = ['cold-boot-1', 'cold-boot-2', 'held-scl', 'held-sda', 'address-nack'];
assert.ok(path && Object.hasOwn(i2cDevices, profile) && requested.every(name => scenarios.includes(name)),
    'Usage: node scripts/verify-crisplib-microbit-i2c-device.mjs DEVICE FIRMWARE.hex [CASE ...]');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-microbit-v2-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const attach = await labwiredReplayFactory(await readFile(path), 'microbit_v2', {firmwareAddress: 0, clockHz: 64_000_000});
const complete = /^I2C[ -](OK|ERROR)\r?\n/m;
const pins = ['P0', 'P1'];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

async function replayWired(data, held, nack) {
    const {board, netlistError} = Circuit.fromJSON(data);
    assert.equal(netlistError, null);
    board.setPower(true);
    // Keep the I²C wiring seated so LabWired still supplies open-drain feedback.
    if (nack) board.getDeviceState(i2cDevices[profile])._i2c.handlers.onAddress = () => false;
    if (held) board.setControl('hold', 1);
    const trace = [];
    let output = '';
    function sample() {
        const [scl, sda] = pins.map(pin => board.readPin(pin));
        const last = trace.at(-1);
        const time = Number(board.getTime()) / 1000;
        if (time === 0 && last?.time === 0) trace[0] = {scl, sda, time};
        else if (!last || scl !== last.scl || sda !== last.sda) trace.push({scl, sda, time});
    }
    sample();
    const adapter = await attach(board, {
        advanceTo: time => board.advanceTo(time),
        dueDeviceDeadline: time => board.dueDeviceDeadline(time),
        readPin: name => board.readPin(name),
        setPin(name, mode, high) {
            assert.ok(!pins.includes(name) || mode !== 'pushpull' || !high, 'Firmware drove I²C ' + name + ' high');
            board.setPin(name, mode, high);
            if (pins.includes(name)) sample();
        }
    }, byte => {output += String.fromCharCode(byte);});
    try {
        for (let ms = 0; ms < 500 && !complete.test(output); ms += 2) {
            const halted = adapter.advanceNs(2_000_000);
            if (halted && !complete.test(output)) assert.fail(halted);
        }
    } finally {
        adapter.free();
    }
    const frames = clockFrames(trace, true);
    const states = board.getPinStates().filter(({pin}) => pins.includes(pin.toUpperCase()));
    assert.equal(states.length, 2);
    assert.ok(states.every(({mode}) => mode === 'input'), JSON.stringify(states));
    return {board, output, frames, trace};
}

async function replay(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'P0', 'held-sda': 'P1'}[scenario];
    const nack = scenario === 'address-nack';
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'mcu', terminal: held.toLowerCase()}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const {board, output, frames, trace} = await replayWired(data, held, nack);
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
