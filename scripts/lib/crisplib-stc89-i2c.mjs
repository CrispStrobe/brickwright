// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {clockFrames} from './crisplib-i2c-trace.mjs';
import {replayStc89Wired} from './crisplib-stc89-wired.mjs';

export const sclPin = 'P1.6', sdaPin = 'P1.7';

export async function replayStc89I2c(data, firmware, options) {
    const trace = [];
    const wiredPins = [sclPin, sdaPin];
    const sample = board => {
        const scl = board.readPin(sclPin), sda = board.readPin(sdaPin);
        const prior = trace.at(-1);
        if (!prior || scl !== prior.scl || sda !== prior.sda)
            trace.push({scl, sda, time: Number(board.getTime()) / 1000});
    };
    const {board, output, pins} = await replayStc89Wired(data, firmware, {...options, wiredPins, sample});
    const frames = clockFrames(trace, true);
    assert.equal(pins.get(sclPin), true, JSON.stringify({output, pins: Object.fromEntries(pins), frames: frames.slice(-4)}));
    assert.equal(pins.get(sdaPin), true, JSON.stringify({output, pins: Object.fromEntries(pins), frames: frames.slice(-4)}));
    return {board, output, frames, trace};
}

export {assertStandardMode} from './crisplib-i2c-trace.mjs';
