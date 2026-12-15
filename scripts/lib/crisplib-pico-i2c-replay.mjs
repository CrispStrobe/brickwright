// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {clockFrames} from './crisplib-i2c-trace.mjs';
import {picoWiredReplayFactory} from './crisplib-pico-wired-replay.mjs';

const pins = ['GP5', 'GP4'];

export async function picoI2cReplayFactory(firmware, platform) {
    const replay = await picoWiredReplayFactory(firmware, platform);
    return async (data, {configure, complete, deadlineMs = 300, held}) => {
        const trace = [];
        function sample(board) {
            const [scl, sda] = pins.map(pin => board.readPin(pin));
            const last = trace.at(-1);
            const time = Number(board.getTime()) / 1000;
            // The simulator attaches the initial GPIO states at time zero. Keep the
            // settled levels so attaching pads does not count as a clock pulse.
            if (last?.time === 0 && time === 0) trace[0] = {scl, sda, time};
            else if (!last || scl !== last.scl || sda !== last.sda) trace.push({scl, sda, time});
        }
        const {board, output} = await replay(data, {complete, deadlineMs,
            configure: board => {
                configure?.(board);
                if (held) board.setControl('hold', 1);
            },
            observe: board => {
                sample(board);
                return (name, mode, high) => {
                    if (!pins.includes(name)) return;
                    assert.ok(mode !== 'pushpull' || !high, 'Drove I²C ' + name + ' high');
                    sample(board);
                };
            }
        });
        const frames = clockFrames(trace, true);
        const states = board.getPinStates().filter(({pin}) => pins.includes(pin.toUpperCase()));
        assert.equal(states.length, 2);
        assert.ok(states.every(({mode}) => mode === 'input'), JSON.stringify(states));
        return {board, output, frames, trace};
    };
}
