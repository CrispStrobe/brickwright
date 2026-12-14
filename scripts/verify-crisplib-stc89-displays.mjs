#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';
import {expectedOledFrame} from './lib/crisplib-oled-frame.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && ['lcd20', 'oled-text', 'sh1106-text'].includes(profile),
    'Usage: node scripts/verify-crisplib-stc89-displays.mjs DEVICE FIRMWARE.ihx [CASE ...]');
const firmware = await readFile(path, 'utf8');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${profile}/circuit.json`, import.meta.url), 'utf8'));
const lcd = profile === 'lcd20';
const sh1106 = profile === 'sh1106-text';
const cases = ['cold-boot-1', 'cold-boot-2', 'missing', 'held-scl', 'held-sda', ...(lcd ? [] : ['page-nack'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const complete = /^(?:LCD|OLED)[ -](OK|ERROR)\r?\n/m;
const target = lcd ? 'backpack' : 'oled';

async function replay(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': sclPin, 'held-sda': sdaPin}[scenario];
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, params: {closed: true}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'MCU', terminal: held}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    let injected = false;
    const configure = board => {
        if (held) return;
        const state = board.getDeviceState(target);
        const handlers = state._i2c?.handlers || state.i2cHandlers;
        if (scenario === 'missing') handlers.onAddress = () => false;
        if (scenario === 'page-nack') {
            const write = handlers.onWriteByte;
            handlers.onWriteByte = value => {
                if (!injected && state._dataStream) {
                    injected = true;
                    return false;
                }
                return write(value);
            };
        }
    };
    const {board, output, frames, trace} = await replayStc89I2c(data, firmware, {
        configure, complete, deadlineMs: lcd ? 4000 : 8000
    });
    const details = JSON.stringify({output, frameCount: frames.length, last: frames.at(-1)?.values});
    const fault = !scenario.startsWith('cold-boot-');
    assert.match(output, fault ? /[ -]ERROR\r?\n/m : /[ -]OK\r?\n/m, details);
    if (held) board.setControl('hold', 0);
    assert.deepEqual([board.readPin(sclPin), board.readPin(sdaPin)], [1, 1], details);
    if (held) return {fault: scenario, released: true};
    if (scenario === 'missing') {
        assert.deepEqual(frames.map(frame => frame.ack), [[1]], details);
        return {fault: 'address NACK'};
    }
    if (scenario === 'page-nack') {
        assert.ok(injected);
        const payloads = frames.filter(frame => frame.values[1] === 0x40);
        assert.equal(payloads.length, 1, details);
        assert.equal(payloads[0].ack.at(-1), 1);
        assert.ok(board.getDeviceState('oled').fb.every(octet => octet === 0), details);
        return {fault: 'page data NACK'};
    }
    assertStandardMode(trace);
    const display = board.getDeviceState(lcd ? 'lcd' : 'oled');
    assert.equal(display.displayOn, true, details);
    if (lcd) {
        const rows = display.text.map(row => row.trimEnd());
        assert.deepEqual(rows, ['CRISPLIB', '  READY', 'ROW-THREE', '               EDGE!'], details);
        return {output: output.trim(), rows};
    }
    const supply = board.nets.find(net => net.terminals.some(pin => pin.part === 'oled' && pin.terminal === 'vcc'));
    assert.ok(supply && Math.abs(board.nodeVoltage(supply.id) - 3.3) < 0.05, details);
    assert.deepEqual(Array.from(display.fb), expectedOledFrame(sh1106, {pageAligned: true}), details);

    const dataFrames = frames.map((frame, index) => ({...frame, index})).filter(frame => frame.values[1] === 0x40);
    assert.ok(dataFrames.length > 512, details);
    for (let page = 0; page < 8; page++) {
        const offset = sh1106 ? 2 : 0;
        const start = dataFrames[page * 64].index;
        assert.deepEqual(frames.slice(start - 3, start).map(frame => frame.values), [
            [0x78, 0, 0xb0 + page], [0x78, 0, offset], [0x78, 0, 0x10]
        ], details);
        for (const frame of dataFrames.slice(page * 64, (page + 1) * 64))
            assert.deepEqual(frame.values, [0x78, 0x40, 0, 0], details);
    }
    assert.ok(frames.every(frame => frame.ack.every(bit => bit === 0)), details);
    return {output: output.trim(), bytesCleared: 1024, frameCount: frames.length};
}

const results = {};
for (const scenario of requested.length ? requested : cases) results[scenario] = await replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2']) assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
