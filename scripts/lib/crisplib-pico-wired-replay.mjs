// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseUF2, FLASH_BASE} from 'bw-board/uf2.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {labwiredReplayFactory} from './crisplib-labwired-replay.mjs';

function picoReplayFactory(bytes) {
    const {image, base} = parseUF2(bytes);
    assert.equal(base, FLASH_BASE);
    return (_board, pins, serial) => {
        const adapter = createRp2040jsAdapter();
        adapter.onSerial(serial);
        adapter.bootFromFlash(image);
        adapter.attachBoard(pins);
        return {...adapter, free() {}};
    };
}
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export async function picoWiredReplayFactory(firmware, platform) {
    const attach = platform === 'pico' ? picoReplayFactory(firmware) : await labwiredReplayFactory(firmware, platform);
    return async (data, {configure = () => {}, complete, deadlineMs, observe, onSerialLine, runToDeadline = false}) => {
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
        board.setPower(true);
        configure(board);
        const onPin = observe(board);
        let output = '';
        let lineStart = 0;
        const adapter = await attach(board, {
            advanceTo: time => board.advanceTo(time),
            dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => board.readPin(name),
            setPin(name, mode, high) {
                board.setPin(name, mode, high);
                onPin(name, mode, high);
            }
        }, byte => {
            output += String.fromCharCode(byte);
            if (onSerialLine && byte === 10) {
                onSerialLine(board, output.slice(lineStart).trim());
                lineStart = output.length;
            }
        });
        try {
            for (let ms = 0; ms < deadlineMs; ms += 2) {
                const halted = adapter.advanceNs(2_000_000);
                if (!runToDeadline && complete.test(output)) break;
                if (halted) assert.fail(halted);
            }
        } finally {
            adapter.free();
        }
        assert.match(output, complete);
        return {board, output};
    };
}
