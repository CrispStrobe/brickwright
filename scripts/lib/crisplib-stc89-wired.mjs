// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createEmu8051Adapter} from 'bw-board/emu8051-adapter.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import create8051 from '../../packages/scratch-gui/static/emu8052/core.mjs';
import {load8051Hex, validate8051Hex} from '../../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export async function replayStc89Wired(data, firmware, {configure, complete, deadlineMs, wiredPins,
    sample = () => {}, observe, onSerialLine, onTimeSlice, runToDeadline = false, postCompleteMs = 0}) {
    validate8051Hex(firmware, 8192);
    const model = Circuit.fromJSON(data);
    assert.equal(model.netlistError, null);
    const {board} = model;
    const wasm = await create8051();
    const adapter = createEmu8051Adapter(wasm, {fosc: 22118400, part: 'stc89c52rc', mode: 'poll', ports: [1]});
    let output = '';
    let lineStart = 0;
    const receive = byte => {
        output += String.fromCharCode(byte);
        if (onSerialLine && byte === 10) {
            advance();
            onSerialLine(board, output.slice(lineStart).trim());
            lineStart = output.length;
        }
    };
    const usesCallback = adapter.onSerial(receive);
    const ring = !usesCallback ? wasm._emu_serial_read_buf() : 0;
    let cursor = 0;
    const wired = pin => wiredPins.includes(pin);
    const pins = new Map();
    board.setPower(true);
    configure?.(board);
    sample(board, pins);
    const onPin = observe?.(board);
    let time = 0n;
    // The lines change only at GPIO edges. Advance the circuit before
    // delivering an edge or reading a pin, and once per UART polling slice.
    const advance = () => board.advanceTo(time);
    adapter.attachBoard({
        advanceTo: ns => { time = ns; },
        dueDeviceDeadline: ns => board.dueDeviceDeadline(ns),
        readPin(pin) {
            if (!wired(pin)) return 1;
            advance();
            return board.readPin(pin);
        },
        readAnalog: pin => board.readAnalog(pin),
        setPin(pin, mode, high) {
            if (!wired(pin)) return;
            advance();
            assert.equal(mode, 'quasi');
            pins.set(pin, high);
            board.setPin(pin, mode, high);
            sample(board, pins);
            onPin?.(pin, mode, high);
        }
    });
    assert.equal(load8051Hex(wasm, firmware), 0);
    let finishedAt;
    for (let ms = 0; ms < deadlineMs; ++ms) {
        adapter.runNs(1_000_000);
        advance();
        if (ring) {
            const end = wasm._emu_serial_read_idx();
            while (cursor !== end) {
                receive(wasm.HEAPU8[ring + cursor]);
                cursor = (cursor + 1) % 18;
            }
        }
        if (onTimeSlice) {
            onTimeSlice(board, ms + 1);
            sample(board, pins);
        }
        if (!runToDeadline && complete.test(output)) {
            finishedAt ??= ms;
            if (ms - finishedAt >= postCompleteMs) break;
        } else if (output.endsWith('\x10\xed')) break;
    }
    return {board, output, pins};
}
