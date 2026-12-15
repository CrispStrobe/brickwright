// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './crisplib-i2c-trace.mjs';

export const viaI2cPins = ['via1.PB6', 'via1.PB7'];
const pins = viaI2cPins;
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export function viaWiredReplayFactory(machine, rom) {
    const config = {eater: EATER6502, gpascal: GPASCAL}[machine];
    assert.ok(config, 'Unknown 65C02 machine preset');
    assert.equal(rom.length, 32768);
    return function replayWired(data, {complete, configure, observe, outputs, inputs}) {
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
        const adapter = createM6502Adapter({config, rom});
        let output = '';
        board.setPower(true);
        configure?.(board);
        const onPin = observe?.(board);
        adapter.onSerial(byte => {output += String.fromCharCode(byte);});
        adapter.attachBoard({
            advanceTo: time => board.advanceTo(time),
            dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => inputs.includes(name) ? board.readPin(name) : 1,
            setPin(name, mode, high) {
                if (!outputs.includes(name)) return;
                board.setPin(name, mode, high);
                onPin?.(name, mode, high);
            }
        });
        for (let ms = 0; ms < 5000 && !complete.test(output) && !output.includes('\x04'); ms += 5)
            adapter.advanceNs(5_000_000);
        return {board, output, ddrb: adapter.machine.chips.via1.ddrb};
    };
}

export function viaI2cReplayFactory(machine, rom) {
    const replayWired = viaWiredReplayFactory(machine, rom);
    return function replayI2c(fixture, {complete, configure, held}) {
        const data = structuredClone(fixture);
        if (held) {
            data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
            data.wires.push(
                {id: 'hold-line', from: {part: 'via1', terminal: held.split('.')[1].toLowerCase()},
                    to: {part: 'hold', terminal: 'a'}},
                {id: 'hold-low', from: {part: 'gnd1', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
            );
        }
        const trace = [];
        const {board, output, ddrb} = replayWired(data, {
            complete, outputs: pins, inputs: pins,
            configure(board) {
                if (held) board.setControl('hold', 1);
                configure?.(board);
            },
            observe(board) {
                function sample() {
                    const [scl, sda] = pins.map(pin => board.readPin(pin));
                    const last = trace.at(-1);
                    if (!last || scl !== last.scl || sda !== last.sda)
                        trace.push({scl, sda, time: Number(board.getTime()) / 1000});
                }
                sample();
                return (name, mode, high) => {
                    assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
                    sample();
                };
            }
        });
        assert.equal(ddrb & 0xc0, 0, 'VIA left an I²C line driven');
        return {board, output, frames: clockFrames(trace, true), trace};
    };
}
