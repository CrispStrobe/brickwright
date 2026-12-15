#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';

const [device, path, ...requested] = process.argv.slice(2);
assert.ok(path && ['bmp280', 'servo'].includes(device),
    'Usage: node scripts/verify-crisplib-stc89-sensor-servo.mjs DEVICE FIRMWARE.ihx [CASE ...]');
const firmware = await readFile(path, 'utf8');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${device}/circuit.json`, import.meta.url), 'utf8'));
const complete = /^(?:SENSOR|SERVO)[ -](OK|ERROR)\r?\n/m;
const cases = ['cold-boot-1', 'cold-boot-2', ...(device === 'bmp280' ?
    ['missing', 'bad-id', 'held-scl', 'held-sda'] : ['missing-signal'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');

async function replayBmp(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': sclPin, 'held-sda': sdaPin}[scenario];
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, params: {closed: true}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'MCU', terminal: held}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const configure = board => {
        const bmp = board.getDeviceState('bmp');
        const handlers = bmp._i2c?.handlers || bmp.i2cHandlers;
        if (scenario === 'missing') handlers.onAddress = () => false;
        if (scenario === 'bad-id') {
            const read = handlers.onReadByte;
            handlers.onReadByte = () => bmp.ptr === 0xd0 ? 0 : read();
        }
    };
    const {board, output, frames, trace} = await replayStc89I2c(data, firmware, {configure, complete, deadlineMs: 2000});
    const details = JSON.stringify({output, frameCount: frames.length, last: frames.at(-1)?.values});
    const fault = !scenario.startsWith('cold-boot');
    assert.match(output, fault ? /[ -]ERROR\r?\n/m : /[ -]OK\r?\n/m, details);
    if (held) {
        assert.equal(board.readPin(held), 0);
        board.setControl('hold', 0);
    }
    assert.deepEqual([board.readPin(sclPin), board.readPin(sdaPin)], [1, 1], details);
    if (held) return {fault: scenario, released: true};
    if (scenario === 'missing') {
        assert.deepEqual(frames.map(frame => frame.ack), [[1]], details);
        return {fault: 'address NACK'};
    }
    if (scenario === 'bad-id') {
        assert.deepEqual(frames.map(frame => frame.values), [[238, 208], [239, 0]], details);
        return {fault: 'wrong chip ID'};
    }
    assertStandardMode(trace);
    const supply = board.nets.find(net => net.terminals.some(pin => pin.part === 'bmp' && pin.terminal === 'vcc'));
    assert.ok(supply && Math.abs(board.nodeVoltage(supply.id) - 3.3) < 0.05, details);
    assert.deepEqual(frames.filter(frame => frame.values[0] === 238).map(frame => frame.values.slice(1)),
        [[208], [244, 39], [136], [144], [152], [247]], details);
    const reads = frames.filter(frame => frame.repeated);
    assert.deepEqual(reads.map(frame => frame.values.length - 1), [1, 8, 8, 8, 6], details);
    assert.equal(reads[0].values[1], 0x58);
    assert.deepEqual(frames.at(-1).values, [236]);
    assert.deepEqual(frames.at(-1).ack, [1]);
    assert.ok(frames[3].start - frames[2].stop >= 10000, details);
    return {output: output.trim(), temperature: -12.5, pressure: 98760, transactions: frames.length};
}

async function replayServo(scenario) {
    const pin = 'P1.0';
    const data = structuredClone(fixture);
    if (scenario === 'missing-signal') data.wires = data.wires.filter(wire => wire.to.terminal !== 'signal');
    const pulses = [];
    let last = 0, rise, minAngle = 90;
    const sample = (board, pins) => {
        if (!pins.has(pin)) return;
        const level = scenario === 'missing-signal' ? Number(pins.get(pin)) : board.readPin(pin);
        const time = Number(board.getTime()) / 1000;
        minAngle = Math.min(minAngle, board.getDeviceState('servo').actualAngle);
        if (last !== level) {
            // P1 resets released high. The first low starts the servo lesson.
            if (level && time > 0) rise = time;
            else if (rise !== undefined) {
                pulses.push({start: rise, width: time - rise});
                rise = undefined;
            }
        }
        last = level;
    };
    const {board, output, pins} = await replayStc89Wired(data, firmware, {
        complete, deadlineMs: 1000, wiredPins: [pin], sample
    });
    const details = JSON.stringify({output, pins: Array.from(pins), pulses});
    assert.match(output, /[ -]OK\r?\n/m, details);
    assert.equal(pins.get(pin), false);
    assert.equal(rise, undefined);
    assert.equal(pulses.length, 24, details);
    for (const [i, pulse] of pulses.entries()) {
        assert.ok(Math.abs(pulse.width - (i < 12 ? 1000 : 2000)) < 15, details);
        if (i !== 0 && i !== 12) assert.ok(Math.abs(pulse.start - pulses[i - 1].start - 20000) < 15, details);
    }
    const state = board.getDeviceState('servo');
    if (scenario === 'missing-signal') assert.equal(state.targetAngle, 90);
    else {
        assert.ok(Math.abs(state.targetAngle - 180) <= 4, details);
        assert.ok(minAngle < 60 && state.actualAngle - minAngle > 25, details);
    }
    return {output: output.trim(), pulses, minAngle};
}

const results = {};
const replay = device === 'bmp280' ? replayBmp : replayServo;
for (const scenario of requested.length ? requested : cases) results[scenario] = await replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile: device, results}));
