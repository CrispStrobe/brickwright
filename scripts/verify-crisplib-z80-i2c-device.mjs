#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createZ80Adapter} from 'bw-board/z80-adapter.js';
import {CPM64K} from 'bw-board/z80-machine.js';
import {extractZ80Machine} from 'bw-board/z80-extract.js';
import {extractMachine} from 'bw-circuit-ui/model/machine-extract.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {assertStandardMode, clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {assertI2cDevice, i2cDevices} from './lib/crisplib-i2c-device-receipt.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
const scenarios = ['cold-boot-1', 'cold-boot-2', 'address-nack', 'held-scl', 'held-sda'];
assert.ok(path && Object.hasOwn(i2cDevices, profile) && requested.every(name => scenarios.includes(name)),
    'Usage: node scripts/verify-crisplib-z80-i2c-device.mjs DEVICE FIRMWARE.com [CASE ...]');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-z80-' +
    profile + '/circuit.json', import.meta.url), 'utf8'));
const program = await readFile(path);
assert.ok(program.length > 8 && program.length <= 0xfeff);
const pins = ['buffer.1a1', 'buffer.1a0'];
const drivers = ['latch.Q5', 'latch.Q4'];
const complete = /^I2C[ -](OK|ERROR)\r?\n/m;
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay(scenario) {
    const held = {'held-scl': pins[0], 'held-sda': pins[1]}[scenario];
    const nack = scenario === 'address-nack';
    const data = structuredClone(fixture);
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'buffer', terminal: held.split('.')[1]}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const extracted = extractMachine(data, {extractZ80Machine});
    assert.ok(extracted.ok, extracted.reasons.join('\n'));
    assert.deepEqual(extracted.ports, [{kind: 'latch', name: 'latch', at: 0x40}, {kind: 'buffer', name: 'buffer', at: 0x41}]);
    const {board, netlistError} = Circuit.fromJSON(data);
    assert.equal(netlistError, null);
    const config = {...CPM64K, regions: extracted.regions, ports: extracted.ports};
    const adapter = createZ80Adapter({config, cpm: {com: new Uint8Array(program)}});
    const trace = [];
    let output = '';
    let initialized = false;
    board.setPower(true);
    if (held) board.setControl('hold', 1);
    if (nack) board.getDeviceState(i2cDevices[profile])._i2c.handlers.onAddress = () => false;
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
        readPin: name => pins.includes(name) ? board.readPin(name) : 0,
        setPin(name, mode, high) {
            if (name === 'latch.Q2' && high) initialized = true;
            if (!drivers.includes(name)) return;
            board.setPin(name, mode, high);
            sample();
        }
    });
    for (let ms = 0; ms < 5000 && !complete.test(output) && !adapter.machine.cpu.halted; ms += 2)
        adapter.advanceNs(2_000_000);
    assert.ok(initialized, 'Firmware did not initialize the latch');
    assert.ok(drivers.every(pin => board.readPin(pin) === 0), 'The latch left a bus sink enabled');
    const frames = clockFrames(trace, true);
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
console.log(JSON.stringify({profile, results}));
