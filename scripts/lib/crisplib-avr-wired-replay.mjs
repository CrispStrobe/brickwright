// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {getDevice} from 'bw-board/devices.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export function avrWiredReplayFactory(hex) {
    const program = parseIntelHex(hex);
    assert.ok(program.length > 8 && program.length <= 32 * 1024);
    return (data, {complete, configure, observe, wiredPins, deadlineMs = 500}) => {
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
        board.setPower(true);
        configure?.(board);
        const onPin = observe(board);
        const adapter = createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program});
        let output = '';
        adapter.onSerial(byte => {output += String.fromCharCode(byte);});
        adapter.attachBoard({
            advanceTo: time => board.advanceTo(time),
            dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => wiredPins.includes(name) ? board.readPin(name) : 0,
            setPin(name, mode, high) {
                if (!wiredPins.includes(name)) return;
                board.setPin(name, mode, high);
                onPin(name, mode, high);
            }
        });
        for (let ms = 0; ms < deadlineMs && !complete.test(output); ms += 2) adapter.advanceNs(2_000_000);
        assert.match(output, complete);
        return {board, output};
    };
}
