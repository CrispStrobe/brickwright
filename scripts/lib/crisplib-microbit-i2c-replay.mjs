// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {clockFrames} from './crisplib-i2c-trace.mjs';
import {microbitWiredReplayFactory} from './crisplib-microbit-wired-replay.mjs';

const pins = ['P0', 'P1'];

export async function microbitI2cReplayFactory(firmware) {
    const replayWired = await microbitWiredReplayFactory(firmware);
    return async function replayI2c(data, {complete, configure, held}) {
        const trace = [];
        const {board, output} = await replayWired(data, {
            complete,
            configure(board) {
                configure?.(board);
                if (held) board.setControl('hold', 1);
            },
            observe(board) {
                function sample() {
                    const [scl, sda] = pins.map(pin => board.readPin(pin));
                    const last = trace.at(-1);
                    const time = Number(board.getTime()) / 1000;
                    if (time === 0 && last?.time === 0) trace[0] = {scl, sda, time};
                    else if (!last || scl !== last.scl || sda !== last.sda) trace.push({scl, sda, time});
                }
                sample();
                return (name, mode, high) => {
                    if (!pins.includes(name)) return;
                    assert.ok(mode !== 'pushpull' || !high, 'Firmware drove I²C ' + name + ' high');
                    sample();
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

export function holdMicrobitI2cLine(data, held) {
    data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
    data.wires.push(
        {id: 'hold-line', from: {part: 'mcu', terminal: held.toLowerCase()}, to: {part: 'hold', terminal: 'a'}},
        {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
    );
}
