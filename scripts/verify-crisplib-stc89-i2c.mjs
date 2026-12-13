#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';

const [profile, path] = process.argv.slice(2);
const profiles = ['pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780'];
assert.ok(path && profiles.includes(profile), 'Usage: node scripts/verify-crisplib-stc89-i2c.mjs DEVICE FIRMWARE.ihx');
const firmware = await readFile(path, 'utf8');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${profile}/circuit.json`, import.meta.url), 'utf8'));
async function replay(held) {
    const data = structuredClone(fixture);
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, terminals: ['a', 'b'], params: {closed: true}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'MCU', terminal: held}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const {board, output, frames, trace} = await replayStc89I2c(data, firmware, {
        complete: /^BUS[ -](OK|ERROR)\r?\n/m, deadlineMs: profile === 'hd44780' ? 1600 : 650
    });
    const receipt = {output, frames};
    if (held) {
        assert.match(output, /^BUS[ -]ERROR\r?\n/m, JSON.stringify(receipt));
        assert.equal(board.readPin(held), 0);
        return receipt;
    }
    assert.match(output, /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
    assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9);
    assertStandardMode(trace);
    const framesAt = address => frames.filter(({values}) => values[0] === address);
    const writes = address => framesAt(address).map(frame => frame.values);
    if (profile === 'pcf8574') {
        assert.deepEqual(writes(0x40), [[0x40, 251]]);
        assert.deepEqual(writes(0x41), [[0x41, 250]]);
        assert.deepEqual(framesAt(0x43)[0].ack, [1]);
        assert.ok(board.ledCurrents.get('expLed') > 0.0005);
    }
    if (profile === 'mcp4725') {
        assert.deepEqual(writes(0xc2), [[0xc2, 8, 0]]);
        assert.deepEqual(framesAt(0xc1)[0].ack, [1]);
        assert.equal(board.getDeviceState('dac').dacCode, 2048);
        const net = board.nets.find(item => item.terminals.some(pin => pin.part === 'dac' && pin.terminal === 'out'));
        assert.ok(Math.abs(board.nodeVoltage(net.id) - 2.5) < 0.01);
    }
    if (profile === 'at24c02') {
        assert.deepEqual(writes(0xa0), [[0xa0, 7, 91], [0xa0, 7]]);
        assert.deepEqual(writes(0xa1), [[0xa1, 91]]);
        const [write, read] = framesAt(0xa0);
        assert.ok(read.start - write.stop >= 5000);
        assert.ok(framesAt(0xa1)[0].repeated);
        assert.deepEqual(framesAt(0xa2)[0].ack, [1]);
        assert.equal(board.getDeviceState('eeprom').mem[7], 91);
    }
    if (profile === 'ds3231') {
        assert.deepEqual(writes(0xd0), [[0xd0, 0, 0x12], [0xd0, 0]]);
        const [read] = framesAt(0xd1);
        assert.equal(read.values[1], 0x12);
        assert.equal(read.values.length, 8);
        assert.ok(read.repeated);
    }
    if (profile === 'hd44780') {
        assert.deepEqual(framesAt(0x4c)[0].ack, [1]);
        assert.equal(board.getDeviceState('lcd').displayOn, true);
        assert.deepEqual(board.getDeviceState('lcd').text.map(row => row.trimEnd()), ['HI', '  OK']);
    }
    return receipt;
}

const coldBoot = await replay();
assert.deepEqual(await replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, sclHeld: await replay(sclPin), sdaHeld: await replay(sdaPin)}));
