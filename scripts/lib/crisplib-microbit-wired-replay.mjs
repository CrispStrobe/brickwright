// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {labwiredReplayFactory} from './crisplib-labwired-replay.mjs';

registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export async function microbitWiredReplayFactory(firmware) {
    const attach = await labwiredReplayFactory(firmware, 'microbit_v2', {firmwareAddress: 0, clockHz: 64_000_000});
    return async function replayWired(data, {complete, configure, observe, deadlineMs = 500, onSerialLine, onTimeSlice, runToDeadline = false}) {
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
        board.setPower(true);
        configure?.(board);
        const onPin = observe?.(board);
        let output = '';
        let lineStart = 0;
        const adapter = await attach(board, {
            advanceTo: time => board.advanceTo(time),
            dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => board.readPin(name),
            setPin(name, mode, high) {
                board.setPin(name, mode, high);
                onPin?.(name, mode, high);
            }
        }, byte => {
            output += String.fromCharCode(byte);
            if (onSerialLine && byte === 10) {
                onSerialLine(board, output.slice(lineStart).trim());
                lineStart = output.length;
            }
        });
        try {
            for (let ms = 0; ms < deadlineMs && (runToDeadline || !complete?.test(output)); ms += 2) {
                const halted = adapter.advanceNs(2_000_000);
                if (halted && !complete?.test(output)) assert.fail(halted);
                onTimeSlice?.(board, ms + 2);
            }
        } finally {
            adapter.free();
        }
        return {board, output};
    };
}
