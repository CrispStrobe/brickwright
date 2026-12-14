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
import {clockFrames} from './crisplib-i2c-trace.mjs';
import {pico2ReplayFactory} from './crisplib-pico2-replay.mjs';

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
const pins = ['GP5', 'GP4'];
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export async function picoI2cReplayFactory(firmware, platform) {
    const attach = platform === 'pico' ? picoReplayFactory(firmware) : await pico2ReplayFactory(firmware);
    return async (data, {configure = () => {}, complete, deadlineMs = 300, held}) => {
        const {board, netlistError} = Circuit.fromJSON(data);
        assert.equal(netlistError, null);
        board.setPower(true);
        configure(board);
        if (held) board.setControl('hold', 1);
        const trace = [];
        let output = '';
        function sample() {
            const [scl, sda] = pins.map(pin => board.readPin(pin));
            const last = trace.at(-1);
            const time = Number(board.getTime()) / 1000;
            // The simulator attaches the initial GPIO states at time zero. Keep the
            // settled levels so attaching pads does not count as a clock pulse.
            if (last?.time === 0 && time === 0) trace[0] = {scl, sda, time};
            else if (!last || scl !== last.scl || sda !== last.sda) trace.push({scl, sda, time});
        }
        sample();
        const adapter = await attach(board, {
            advanceTo: time => board.advanceTo(time),
            dueDeviceDeadline: time => board.dueDeviceDeadline(time),
            readPin: name => board.readPin(name),
            setPin(name, mode, high) {
                assert.ok(!pins.includes(name) || mode !== 'pushpull' || !high, `Drove I²C ${name} high`);
                board.setPin(name, mode, high);
                if (pins.includes(name)) sample();
            }
        }, byte => {output += String.fromCharCode(byte);});
        try {
            for (let ms = 0; ms < deadlineMs; ms += 2) {
                const halted = adapter.advanceNs(2_000_000);
                if (complete.test(output)) break;
                if (halted) assert.fail(halted);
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
