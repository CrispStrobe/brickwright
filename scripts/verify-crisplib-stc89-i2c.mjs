#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';

import {i2cDevices, assertI2cDevice} from './lib/crisplib-i2c-device-receipt.mjs';

const [profile, path, ...options] = process.argv.slice(2);
const compact = options.includes('--compact');
const requested = options.filter(option => option !== '--compact');
const profiles = [...Object.keys(i2cDevices), 'i2c-peripherals'];
const workbench = profile === 'i2c-peripherals';
assert.ok(path && profiles.includes(profile), 'Usage: node scripts/verify-crisplib-stc89-i2c.mjs DEVICE FIRMWARE.ihx [--compact] [CASE ...]');
const firmware = await readFile(path, 'utf8');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${profile}/circuit.json`, import.meta.url), 'utf8'));
async function replay(held, release = false) {
    const data = structuredClone(fixture);
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, terminals: ['a', 'b'], params: {closed: true}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'MCU', terminal: held}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const {board, output, frames, trace} = await replayStc89I2c(data, firmware, {
        complete: workbench ? /^I2C[ -](OK|ERROR|HELD)\r?\n/m : /^BUS[ -](OK|ERROR)\r?\n/m,
        deadlineMs: workbench ? 2000 : profile === 'hd44780' ? 1600 : 650,
        postCompleteMs: workbench ? 12 : 0,
        ...(release && {onTimeSlice(board, ms) { if (ms === 4) board.setControl('hold', 0); }})
    });
    const receipt = {output, frames};
    if (held && !release) {
        assert.match(output, workbench ? /^I2C[ -]HELD\r?\n/m : /^BUS[ -]ERROR\r?\n/m, JSON.stringify(receipt));
        assert.equal(board.readPin(held), 0);
        return receipt;
    }
    assert.match(output, workbench ? /^I2C[ -]OK\r?\n/m : /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
    assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9);
    assertStandardMode(trace);
    if (!workbench) assertI2cDevice(profile, board, frames);
    else {
        const at = address => frames.filter(frame => frame.values[0] === address);
        const bytes = address => at(address).map(frame => frame.values);
        const shown = board.getDeviceState('lcd');
        assert.equal(shown.displayOn, true);
        assert.deepEqual(shown.text.map(row => row.trimEnd()), ['HI', '  OK']);
        assert.deepEqual(bytes(0x40), [[0x40, 251]], JSON.stringify({held, release, frames: frames.slice(0, 5)}));
        assert.deepEqual(bytes(0x41), [[0x41, 251]]);
        assert.ok(board.ledCurrents.get('expLed') > 0.0005);
        assertI2cDevice('ds3231', board, frames);
        assert.deepEqual(bytes(0xc2), [[0xc2, 12, 0]]);
        assert.equal(board.getDeviceState('dac').dacCode, 3072);
        const dac = board.nets.find(net => net.terminals.some(pin => pin.part === 'dac' && pin.terminal === 'out'));
        assert.ok(Math.abs(board.nodeVoltage(dac.id) - 3.75) < 0.02);
        for (const [address, value, stored, part] of [[0xa0, 195, 195, 'eeprom'], [0xa2, 166, 255, 'protected']]) {
            assert.deepEqual(bytes(address), compact ? [[address, 255, value]] : [[address, 255, value], [address, 255]]);
            assert.deepEqual(bytes(address + 1), compact ? [] : [[address + 1, stored]]);
            assert.equal(board.getDeviceState(part).mem[255], stored);
            if (!compact) {
                const [write, read] = at(address);
                assert.ok(read.start - write.stop >= 5000);
            }
            // The final write is still committing when the ACK is clocked.
            assert.ok(Number(board.getTime()) / 1000 - at(address)[0].stop >= 5000);
        }
        for (const [index, frame] of frames.entries()) {
            assert.ok(frame.stop !== undefined || frames[index + 1]?.repeated);
            if (frame.values[0] === 0x43) assert.deepEqual(frame.ack, [1]);
            else assert.deepEqual(frame.ack, frame.values.map((byte, i) =>
                Number(Boolean(frame.values[0] & 1) && i === frame.values.length - 1)));
        }
        if (release) assert.ok(frames[0].start >= 5000, JSON.stringify(frames[0]));
    }
    return receipt;
}

if (workbench) {
    const cases = {
        'cold-boot-1': [], 'cold-boot-2': [], 'held-scl': [sclPin], 'held-sda': [sdaPin],
        'recover-scl': [sclPin, true], 'recover-sda': [sdaPin, true]
    };
    assert.ok(requested.every(name => Object.hasOwn(cases, name)), 'Unknown replay case');
    const results = {};
    for (const name of requested.length ? requested : Object.keys(cases))
        results[name] = await replay(...cases[name]);
    if (results['cold-boot-1'] && results['cold-boot-2'])
        assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
    console.log(JSON.stringify({profile, results}));
} else {
    const coldBoot = await replay();
    assert.deepEqual(await replay(), coldBoot);
    console.log(JSON.stringify({profile, coldBoot, sclHeld: await replay(sclPin), sdaHeld: await replay(sdaPin)}));
}
