// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {clockFrames} from './crisplib-i2c-trace.mjs';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {labwiredReplayFactory} from './crisplib-labwired-replay.mjs';

const pins = ['P0', 'P1'];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export async function microbitI2cReplayFactory(firmware) {
    const attach = await labwiredReplayFactory(firmware, 'microbit_v2', {firmwareAddress: 0, clockHz: 64_000_000});
    return async function replayWired(data, {complete, configure, held}) {
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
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
        const adapter = await attach(board, {
            advanceTo: time => board.advanceTo(time),
            dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => board.readPin(name),
            setPin(name, mode, high) {
                assert.ok(!pins.includes(name) || mode !== 'pushpull' || !high, 'Firmware drove I²C ' + name + ' high');
                board.setPin(name, mode, high);
                if (pins.includes(name)) sample();
            }
        }, byte => {output += String.fromCharCode(byte);});
        try {
            for (let ms = 0; ms < 500 && !complete.test(output); ms += 2) {
                const halted = adapter.advanceNs(2_000_000);
                if (halted && !complete.test(output)) assert.fail(halted);
            }
        } finally {
            adapter.free();
        }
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
