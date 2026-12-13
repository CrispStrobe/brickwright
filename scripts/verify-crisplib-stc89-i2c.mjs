#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createEmu8051Adapter} from 'bw-board/emu8051-adapter.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import create8051 from '../packages/scratch-gui/static/emu8052/core.mjs';
import {load8051Hex, validate8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';

const [profile, path] = process.argv.slice(2);
const profiles = ['pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780'];
assert.ok(path && profiles.includes(profile), 'Usage: node scripts/verify-crisplib-stc89-i2c.mjs DEVICE FIRMWARE.ihx');
const firmware = await readFile(path, 'utf8');
validate8051Hex(firmware, 8192);
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${profile}/circuit.json`, import.meta.url), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

const sclPin = 'P1.6', sdaPin = 'P1.7';
async function replay(held) {
    const data = structuredClone(fixture);
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, terminals: ['a', 'b'], params: {closed: true}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'MCU', terminal: held}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: {part: 'GND', terminal: 'gnd'}, to: {part: 'hold', terminal: 'b'}}
        );
    }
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
    for (let ms = 0; ms < (profile === 'hd44780' ? 1600 : 650); ++ms) {
        adapter.runNs(1_000_000);
        advance();
        if (ring) {
            const end = wasm._emu_serial_read_idx();
            while (cursor !== end) {
                receive(wasm.HEAPU8[ring + cursor]);
                cursor = (cursor + 1) % 18;
            }
        }
        if (/^BUS[ -](OK|ERROR)\r?\n/m.test(output) || output.endsWith('\x10\xed')) break;
    }
    const frames = clockFrames(trace, true);
    const receipt = {output, frames};
    assert.equal(pins.get(sclPin), true, JSON.stringify(receipt));
    assert.equal(pins.get(sdaPin), true, JSON.stringify(receipt));
    if (held) {
        assert.match(output, /^BUS[ -]ERROR\r?\n/m, JSON.stringify(receipt));
        assert.equal(board.readPin(held), 0);
        return receipt;
    }
    assert.match(output, /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
    assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9);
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
    const framesAt = address => frames.filter(({values}) => values[0] === address);
    const writes = address => framesAt(address).map(frame => frame.values);
    if (profile === 'pcf8574') {
        assert.deepEqual(writes(0x40), [[0x40, 251]]);
        assert.deepEqual(writes(0x41), [[0x41, 250]]);
        assert.deepEqual(framesAt(0x43)[0].ack, [1]);
        assert.ok(board.ledCurrents.get('expLed') > 0.0005);
    }
    if (profile === 'mcp4725') {
        assert.deepEqual(writes(0xc2), [[0xc2, 8, 0]]);
        assert.deepEqual(framesAt(0xc1)[0].ack, [1]);
        assert.equal(board.getDeviceState('dac').dacCode, 2048);
        const net = board.nets.find(item => item.terminals.some(pin => pin.part === 'dac' && pin.terminal === 'out'));
        assert.ok(Math.abs(board.nodeVoltage(net.id) - 2.5) < 0.01);
    }
    if (profile === 'at24c02') {
        assert.deepEqual(writes(0xa0), [[0xa0, 7, 91], [0xa0, 7]]);
        assert.deepEqual(writes(0xa1), [[0xa1, 91]]);
        const [write, read] = framesAt(0xa0);
        assert.ok(read.start - write.stop >= 5000);
        assert.ok(framesAt(0xa1)[0].repeated);
        assert.deepEqual(framesAt(0xa2)[0].ack, [1]);
        assert.equal(board.getDeviceState('eeprom').mem[7], 91);
    }
    if (profile === 'ds3231') {
        assert.deepEqual(writes(0xd0), [[0xd0, 0, 0x12], [0xd0, 0]]);
        const [read] = framesAt(0xd1);
        assert.equal(read.values[1], 0x12);
        assert.equal(read.values.length, 8);
        assert.ok(read.repeated);
    }
    if (profile === 'hd44780') {
        assert.deepEqual(framesAt(0x4c)[0].ack, [1]);
        assert.equal(board.getDeviceState('lcd').displayOn, true);
        assert.deepEqual(board.getDeviceState('lcd').text.map(row => row.trimEnd()), ['HI', '  OK']);
    }
    return receipt;
}

const coldBoot = await replay();
assert.deepEqual(await replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, sclHeld: await replay(sclPin), sdaHeld: await replay(sdaPin)}));
