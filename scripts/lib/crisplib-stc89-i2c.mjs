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
import {clockFrames} from './crisplib-i2c-trace.mjs';

registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

export const sclPin = 'P1.6', sdaPin = 'P1.7';
export async function replayStc89I2c(data, firmware, {configure, complete, deadlineMs}) {
    validate8051Hex(firmware, 8192);
    const model = Circuit.fromJSON(data);
    assert.equal(model.netlistError, null);
    const {board} = model;
    const wasm = await create8051();
    const adapter = createEmu8051Adapter(wasm, {fosc: 22118400, part: 'stc89c52rc', mode: 'poll', ports: [1]});
    let output = '';
    const receive = byte => { output += String.fromCharCode(byte); };
    const usesCallback = adapter.onSerial(receive);
    const ring = !usesCallback ? wasm._emu_serial_read_buf() : 0;
    let cursor = 0;
    const trace = [];
    const wired = pin => pin === sclPin || pin === sdaPin;
    const pins = new Map();
    function sample() {
        const scl = board.readPin(sclPin), sda = board.readPin(sdaPin);
        const prior = trace.at(-1);
        if (!prior || scl !== prior.scl || sda !== prior.sda)
            trace.push({scl, sda, time: Number(board.getTime()) / 1000});
    }
    board.setPower(true);
    configure?.(board);
    sample();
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
            sample();
        }
    });
    assert.equal(load8051Hex(wasm, firmware), 0);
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
        if (complete.test(output) || output.endsWith('\x10\xed')) break;
    }
    const frames = clockFrames(trace, true);
    assert.equal(pins.get(sclPin), true, JSON.stringify({output, frames}));
    assert.equal(pins.get(sdaPin), true, JSON.stringify({output, frames}));
    return {board, output, frames, trace};
}

export function assertStandardMode(trace) {
    let lastClockEdge;
    for (const edge of trace) {
        if (lastClockEdge?.scl === edge.scl) continue;
        if (lastClockEdge) {
            const minimumUs = lastClockEdge.scl ? 4 : 4.7;
            assert.ok(edge.time - lastClockEdge.time >= minimumUs,
                `I²C clock changed too soon: ${JSON.stringify([lastClockEdge, edge])}`);
        }
        lastClockEdge = edge;
    }
}
