#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {i2cDevices, assertI2cDevice} from './lib/crisplib-i2c-device-receipt.mjs';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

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
assert.ok(program.length > 8 && program.length <= (g030 ? 32 : 16) * 1024);
const complete = /^I2C[ -](OK|ERROR)\r?\n/m;
const pins = ['PA0', 'PA1'];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replayWired(data, {held}) {
    const {board, netlistError} = Circuit.fromJSON(data);
    assert.equal(netlistError, null);
    const createAdapter = g030 ? createStm32G0Adapter : createStm32F0Adapter;
    const adapter = createAdapter({program});
    board.setPower(true);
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
    adapter.onSerial(byte => {output += String.fromCharCode(byte);});
    adapter.attachBoard({
        advanceTo: time => board.advanceTo(time),
        dueDeviceDeadline: time => board.dueDeviceDeadline(time),
        readPin: name => pins.includes(name) ? board.readPin(name) : 0,
        setPin(name, mode, high) {
            if (!pins.includes(name)) return;
            assert.ok(mode !== 'pushpull' || !high, 'Firmware drove I²C ' + name + ' high');
            board.setPin(name, mode, high);
            sample();
        }
    });
    for (let ms = 0; ms < 500 && !complete.test(output); ms += 2) adapter.advanceNs(2_000_000);
    const frames = clockFrames(trace, true);
    const states = board.getPinStates().filter(({pin}) => pins.includes(pin.toUpperCase()));
    assert.equal(states.length, 2);
    assert.ok(states.every(({mode}) => mode === 'input'), JSON.stringify(states));
    return {board, output, frames, trace};
}

function replay(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': 'PA0', 'held-sda': 'PA1'}[scenario];
    const missing = scenario === 'missing-device';
    if (missing) {
        const part = i2cDevices[profile];
        data.parts = data.parts.filter(device => device.id !== part);
        data.wires = data.wires.filter(({from, to}) => from.part !== part && to.part !== part);
    }
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'stm32', terminal: held.toLowerCase()}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const {board, output, frames, trace} = replayWired(data, {held});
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
