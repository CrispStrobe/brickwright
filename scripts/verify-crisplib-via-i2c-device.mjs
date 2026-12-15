#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {assertStandardMode, clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {assertI2cDevice, i2cDevices} from './lib/crisplib-i2c-device-receipt.mjs';

const [machine, profile, path, ...requested] = process.argv.slice(2);
const scenarios = ['cold-boot-1', 'cold-boot-2', 'address-nack', 'held-scl', 'held-sda'];
const config = {eater: EATER6502, gpascal: GPASCAL}[machine];
assert.ok(config && path && Object.hasOwn(i2cDevices, profile) && requested.every(name => scenarios.includes(name)),
    'Usage: node scripts/verify-crisplib-via-i2c-device.mjs eater|gpascal DEVICE FIRMWARE.rom [CASE ...]');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-via-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const rom = await readFile(path);
assert.equal(rom.length, 32768);
const pins = ['via1.PB6', 'via1.PB7'];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replayWired(fixture, {complete, configure, held}) {
    const data = structuredClone(fixture);
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'via1', terminal: held.split('.')[1].toLowerCase()},
                to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'gnd1', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const {board, netlistError} = Circuit.fromJSON(data);
    assert.equal(netlistError, null);
    const adapter = createM6502Adapter({config, rom});
    const trace = [];
    let output = '';
    board.setPower(true);
    if (held) board.setControl('hold', 1);
    configure?.(board);
    function sample() {
        const [scl, sda] = pins.map(pin => board.readPin(pin));
        const last = trace.at(-1);
        if (!last || scl !== last.scl || sda !== last.sda)
            trace.push({scl, sda, time: Number(board.getTime()) / 1000});
    }
    sample();
    adapter.onSerial(byte => {output += String.fromCharCode(byte);});
    adapter.attachBoard({
        advanceTo: time => board.advanceTo(time),
        dueDeviceDeadline: time => board.dueDeviceDeadline(time),
        readPin: name => pins.includes(name) ? board.readPin(name) : 1,
        setPin(name, mode, high) {
            if (!pins.includes(name)) return;
            assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            board.setPin(name, mode, high);
            sample();
        }
    });
    for (let ms = 0; ms < 5000 && !complete.test(output) && !output.includes('\x04'); ms += 5)
        adapter.advanceNs(5_000_000);
    assert.equal(adapter.machine.chips.via1.ddrb & 0xc0, 0, 'VIA left an I²C line driven');
    return {board, output, frames: clockFrames(trace, true), trace};
}

const complete = /^I2C[ -](OK|ERROR)\r?\n/m;

function replay(scenario) {
    const held = {'held-scl': pins[0], 'held-sda': pins[1]}[scenario];
    const nack = scenario === 'address-nack';
    const configure = nack ? board => {
        board.getDeviceState(i2cDevices[profile])._i2c.handlers.onAddress = () => false;
    } : undefined;
    const {board, output, frames, trace} = replayWired(fixture, {complete, configure, held});
    assert.match(output, held || nack ? /^I2C[ -]ERROR\r?\n/m : /^I2C[ -]OK\r?\n/m,
        JSON.stringify({output, last: frames.slice(-4)}));
    if (held) {
        assert.equal(board.readPin(held), 0);
        assert.ok(frames.every(frame => frame.ack[0] !== 0), 'A device acknowledged the held bus');
    } else {
        for (const pin of pins) assert.ok(Math.abs(board.readAnalog(pin) - 5) < 0.02, pin);
        assertStandardMode(trace);
        if (nack) {
            const address = {pcf8574: 0x40, hd44780: 0x4e, ds3231: 0xd0, mcp4725: 0xc2, at24c02: 0xa0}[profile];
            assert.ok(frames.some(frame => frame.values[0] === address), 'The program did not try the device address');
            assert.ok(frames.every(frame => frame.ack.length === 1 && frame.ack[0] === 1));
        } else {
            assertI2cDevice(profile, board, frames);
        }
    }
    return {output: output.trim(), frameCount: frames.length, repeatedStarts: frames.filter(frame => frame.repeated).length};
}

const results = {};
for (const scenario of requested.length ? requested : scenarios) results[scenario] = replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({machine, profile, results}));
