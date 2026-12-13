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
    assert.equal(pins.get(sclPin), true, JSON.stringify({output, frames}));
    assert.equal(pins.get(sdaPin), true, JSON.stringify({output, frames}));
    return {board, output, frames, trace};
}

export function assertStandardMode(trace) {
    let lastClockEdge;
    for (const edge of trace) {
        if (lastClockEdge?.scl === edge.scl) continue;
        if (lastClockEdge) {
            const minimumUs = lastClockEdge.scl ? 4 : 4.7;
            assert.ok(edge.time - lastClockEdge.time >= minimumUs,
                `I²C clock changed too soon: ${JSON.stringify([lastClockEdge, edge])}`);
        }
        lastClockEdge = edge;
    }
}
