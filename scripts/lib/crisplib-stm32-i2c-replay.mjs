// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {clockFrames} from './crisplib-i2c-trace.mjs';
import {stm32WiredReplayFactory} from './crisplib-stm32-wired-replay.mjs';

const pins = ['PA0', 'PA1'];

export function holdStm32I2cLine(data, pin) {
    data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
    data.wires.push(
        {id: 'hold-line', from: {part: 'stm32', terminal: pin.toLowerCase()}, to: {part: 'hold', terminal: 'a'}},
        {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
    );
}

export function assertStm32I2cIdle(board) {
    for (const pin of pins) {
        const net = board.nets.find(({terminals}) => terminals.some(term =>
            term.part === 'stm32' && term.terminal === pin.toLowerCase()));
        assert.ok(net && Math.abs(board.nodeVoltage(net.id) - 3.3) < 0.02, pin);
    }
}

export function stm32I2cReplayFactory(platform, program) {
    const replayWired = stm32WiredReplayFactory(platform, program);
    return function replayI2c(data, {complete, configure, held, deadlineMs}) {
        const trace = [];
        const {board, output} = replayWired(data, {
            complete, deadlineMs, wiredPins: pins,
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
