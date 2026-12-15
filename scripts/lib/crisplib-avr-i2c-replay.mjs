// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {avrWiredReplayFactory} from './crisplib-avr-wired-replay.mjs';
import {clockFrames} from './crisplib-i2c-trace.mjs';

export const pins = ['A5', 'A4'];

export function holdAvrI2cLine(data, pin) {
    data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
    data.wires.push(
        {id: 'hold-line', from: {part: 'avr', terminal: pin.toLowerCase()}, to: {part: 'hold', terminal: 'a'}},
        {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
    );
}

export function assertAvrI2cIdle(board) {
    for (const pin of pins) {
        const net = board.nets.find(({terminals}) => terminals.some(({part, terminal}) =>
            part === 'avr' && terminal === pin.toLowerCase()));
        assert.ok(net && Math.abs(board.nodeVoltage(net.id) - 5) < 0.02, pin);
    }
}

export function avrI2cReplayFactory(hex) {
    const replay = avrWiredReplayFactory(hex);
    return (data, {complete, configure, held, deadlineMs = 500}) => {
        const trace = [];
        function sample(board) {
            const [scl, sda] = pins.map(pin => board.readPin(pin));
            const last = trace.at(-1);
            const time = Number(board.getTime()) / 1000;
            if (time === 0 && last?.time === 0) trace[0] = {scl, sda, time};
            else if (!last || scl !== last.scl || sda !== last.sda) trace.push({scl, sda, time});
        }
        const {board, output} = replay(data, {complete, deadlineMs, wiredPins: pins,
            configure: board => {
                configure?.(board);
                if (held) board.setControl('hold', 1);
            },
            observe: board => {
                sample(board);
                return (name, mode, high) => {
                    assert.ok(mode !== 'pushpull' || !high, 'Firmware drove I²C ' + name + ' high');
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
