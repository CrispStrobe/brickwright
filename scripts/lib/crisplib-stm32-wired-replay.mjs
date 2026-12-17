// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export function stm32WiredReplayFactory(platform, program) {
    const g030 = platform === 'stm32g030';
    assert.ok(program.length > 8 && program.length <= (g030 ? 32 : 16) * 1024);
    const createAdapter = g030 ? createStm32G0Adapter : createStm32F0Adapter;
    return (data, {complete, configure, observe, wiredPins, deadlineMs = 500, onSerialLine, runToDeadline = false}) => {
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
        const adapter = createAdapter({program});
        board.setPower(true);
        configure?.(board);
        const onPin = observe?.(board);
        let output = '';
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
            readPin: name => wiredPins.includes(name) ? board.readPin(name) : 0,
            setPin(name, mode, high) {
                if (!wiredPins.includes(name)) return;
                board.setPin(name, mode, high);
                onPin?.(name, mode, high);
            }
        });
        for (let ms = 0; ms < deadlineMs && (runToDeadline || !complete.test(output)); ms += 2) adapter.advanceNs(2_000_000);
        return {board, output};
    };
}
