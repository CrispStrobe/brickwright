#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';

import {i2cDevices, assertI2cDevice} from './lib/crisplib-i2c-device-receipt.mjs';

const [profile, path] = process.argv.slice(2);
const profiles = Object.keys(i2cDevices);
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
    assertI2cDevice(profile, board, frames);
    return receipt;
}

const coldBoot = await replay();
assert.deepEqual(await replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, sclHeld: await replay(sclPin), sdaHeld: await replay(sdaPin)}));
