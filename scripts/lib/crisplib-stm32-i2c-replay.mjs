// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {clockFrames} from './crisplib-i2c-trace.mjs';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const pins = ['PA0', 'PA1'];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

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
    const g030 = platform === 'stm32g030';
    assert.ok(program.length > 8 && program.length <= (g030 ? 32 : 16) * 1024);
    const createAdapter = g030 ? createStm32G0Adapter : createStm32F0Adapter;
    return (data, {complete, configure, held, deadlineMs = 500}) => {
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
        const adapter = createAdapter({program});
        board.setPower(true);
        configure?.(board);
        if (held) board.setControl('hold', 1);
        const trace = [];
        let output = '';
        function sample() {
            const [scl, sda] = pins.map(pin => board.readPin(pin));
            const last = trace.at(-1);
            const time = Number(board.getTime()) / 1000;
            if (time === 0 && last?.time === 0) trace[0] = {scl, sda, time};
            else if (!last || scl !== last.scl || sda !== last.sda) trace.push({scl, sda, time});
        }
        sample();
        adapter.onSerial(byte => {output += String.fromCharCode(byte);});
        adapter.attachBoard({
            advanceTo: time => board.advanceTo(time),
            dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => pins.includes(name) ? board.readPin(name) : 0,
            setPin(name, mode, high) {
                if (!pins.includes(name)) return;
                assert.ok(mode !== 'pushpull' || !high, 'Firmware drove I²C ' + name + ' high');
                board.setPin(name, mode, high);
                sample();
            }
        });
        for (let ms = 0; ms < deadlineMs && !complete.test(output); ms += 2) adapter.advanceNs(2_000_000);
        const frames = clockFrames(trace, true);
        const states = board.getPinStates().filter(({pin}) => pins.includes(pin.toUpperCase()));
        assert.equal(states.length, 2);
        assert.ok(states.every(({mode}) => mode === 'input'), JSON.stringify(states));
        return {board, output, frames, trace};
    };
}
