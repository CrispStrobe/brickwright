// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createZ80Adapter} from 'bw-board/z80-adapter.js';
import {CPM64K} from 'bw-board/z80-machine.js';
import {extractZ80Machine} from 'bw-board/z80-extract.js';
import {extractMachine} from 'bw-circuit-ui/model/machine-extract.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './crisplib-i2c-trace.mjs';

export const z80I2cPins = ['buffer.1a1', 'buffer.1a0'];
const pins = z80I2cPins;
const drivers = ['latch.Q5', 'latch.Q4'];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export function z80WiredReplayFactory(program) {
    assert.ok(program.length > 8 && program.length <= 0xfeff);
    return function replayWired(data, {complete, configure, observe, outputs, inputs,
        deadlineMs = 5000, runToDeadline = false, onSerialLine, requireInitialization = true}) {
        const extracted = extractMachine(data, {extractZ80Machine});
        assert.ok(extracted.ok, extracted.reasons.join('\n'));
        assert.deepEqual(extracted.ports, [{kind: 'latch', name: 'latch', at: 0x40}, {kind: 'buffer', name: 'buffer', at: 0x41}]);
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
        const config = {...CPM64K, regions: extracted.regions, ports: extracted.ports};
        const adapter = createZ80Adapter({config, cpm: {com: new Uint8Array(program)}});
        let output = '';
        let initialized = false;
        board.setPower(true);
        configure?.(board);
        const onPin = observe?.(board);
        let lineStart = 0;
        adapter.onSerial(byte => {
            output += String.fromCharCode(byte);
            if (onSerialLine && byte === 10) {
                onSerialLine(board, output.slice(lineStart).trim());
                lineStart = output.length;
            }
        });
        adapter.attachBoard({
            advanceTo: time => board.advanceTo(time),
            dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => inputs.includes(name) ? board.readPin(name) : 0,
            setPin(name, mode, high) {
                if (name === 'latch.Q2' && high) initialized = true;
                if (!outputs.includes(name)) return;
                board.setPin(name, mode, high);
                onPin?.(name, mode, high);
            }
        });
        for (let ms = 0; ms < deadlineMs && (runToDeadline || !complete.test(output)) && !adapter.machine.cpu.halted; ms += 2)
            adapter.advanceNs(2_000_000);
        if (requireInitialization) assert.ok(initialized, 'Firmware did not initialize the latch');
        return {board, output};
    };
}

export function z80I2cReplayFactory(program) {
    const replayWired = z80WiredReplayFactory(program);
    return function replayI2c(fixture, {complete, configure, held}) {
        const data = structuredClone(fixture);
        if (held) {
            data.parts.push({id: 'hold', kind: 'switch', x: 200, y: 120, params: {}});
            data.wires.push(
                {id: 'hold-line', from: {part: 'buffer', terminal: held.split('.')[1]}, to: {part: 'hold', terminal: 'a'}},
                {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
            );
        }
        const trace = [];
        const {board, output} = replayWired(data, {
            complete, outputs: drivers, inputs: pins,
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
                return sample;
            }
        });
        assert.ok(drivers.every(pin => board.readPin(pin) === 0), 'The latch left a bus sink enabled');
        const frames = clockFrames(trace, true);
        return {board, output, frames, trace};
    };
}
