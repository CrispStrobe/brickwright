#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';

const [profile, path, ...requestedCases] = process.argv.slice(2);
const config = {eater: EATER6502, gpascal: GPASCAL}[profile];
assert.ok(config && path,
    'Usage: node scripts/verify-crisplib-via-i2c.mjs eater|gpascal FIRMWARE.rom [SCENARIO ...]');
const rom = await readFile(path);
assert.equal(rom.length, 32768);
const sclPin = 'via1.PB6', sdaPin = 'via1.PB7';
const fixtureRoot = '../overlay/scratch-gui/static/code-examples/';
const [display, mixed] = await Promise.all(['crisplib-i2c-bench.json', 'crisplib-i2c-peripherals-bench.json']
    .map(file => readFile(new URL(fixtureRoot + file, import.meta.url), 'utf8')));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function fixture(scenario) {
    const data = JSON.parse(display);
    const extra = JSON.parse(mixed);
    const shared = new Set(['VCC', 'GND', 'uno', 'pullScl', 'pullSda']);
    // Both benches sit on their own breadboard: the second keeps its board,
    // seats and rail jumpers under a separate id.
    const board = id => 'extra-' + id;
    data.parts.push(...extra.parts.filter(part => !shared.has(part.id)).map(part => part.kind === 'breadboard' ?
        {...part, id: board(part.id)} : part.seat ? {...part, seat: {...part.seat, boardId: board(part.seat.boardId)}} : part));
    const end = pin => pin.board ? {...pin, board: board(pin.board)} : pin;
    data.wires.push(...extra.wires.filter(wire =>
        !shared.has(wire.from.part) || !shared.has(wire.to.part))
        .map(wire => ({...wire, id: 'extra-' + wire.id, from: end(wire.from), to: end(wire.to)})));
    data.holeWires = [...data.holeWires || [], ...(extra.holeWires || [])
        .map(jumper => ({...jumper, ref: 'extra-' + jumper.ref, boardId: board(jumper.boardId)}))];
    const controller = data.parts.find(part => part.id === 'uno');
    const pins = {a4: 'pb7', a5: 'pb6', '5v': 'vdd', gnd2: 'vss'};
    controller.kind = 'w65c22';
    controller.id = 'via1';
    controller.terminals = Object.values(pins);
    data.vcc = 5;
    for (const wire of data.wires) {
        for (const pin of [wire.from, wire.to]) {
            if (pin.part === 'uno') {
                pin.part = controller.id;
                pin.terminal = pins[pin.terminal];
            }
        }
    }
    if (!scenario.startsWith('cold-boot-')) {
        // Fault cases only run the expander preflight and its address probe.
        const required = new Set(['VCC', 'GND', 'via1', 'sclR', 'sdaR', 'expander', 'expButton',
            'expLed', 'expLedR', 'probeR1', 'probeR3', 'probeR4', 'probeR5', 'probeR6', 'probeR7']);
        data.parts = data.parts.filter(part => required.has(part.id) || part.kind === 'breadboard');
        // Breadboard holes stay: seated parts and rail jumpers carry the bench's power and bus.
        data.wires = data.wires.filter(wire => [wire.from, wire.to].every(end => end.board || required.has(end.part)));
    }
    if (scenario === 'no-pullups') {
        const pullups = new Set(['sclR', 'sdaR']);
        data.parts = data.parts.filter(part => !pullups.has(part.id));
        data.wires = data.wires.filter(wire => !pullups.has(wire.from.part) && !pullups.has(wire.to.part));
    }
    if (scenario === 'stretch' || scenario.startsWith('held-')) {
        for (const [part, pin] of [['hold-scl', 'pb6'], ['hold-sda', 'pb7']]) {
            data.parts.push({id: part, kind: 'switch', x: pin === 'pb6' ? 350 : 450,
                y: 120, terminals: ['a', 'b'], params: {}});
            data.wires.push(
                {id: part + '-low', from: {part: 'GND', terminal: 'gnd'}, to: {part, terminal: 'a'}},
                {id: part + '-line', from: {part: 'via1', terminal: pin}, to: {part, terminal: 'b'}}
            );
        }
    }
    return data;
}

function replay(scenario) {
    const model = Circuit.fromJSON(fixture(scenario));
    assert.equal(model.netlistError, null);
    const {board} = model;
    const adapter = createM6502Adapter({config, rom});
    let output = '';
    let timeoutUs;
    let releasedAt;
    const trace = [];
    let releaseStretchAt;
    let stretchStart;
    let held = scenario.startsWith('held-');
    const holdPart = scenario === 'held-sda' ? 'hold-sda' : 'hold-scl';
    adapter.onSerial(byte => {
        output += String.fromCharCode(byte);
        if (byte === 10 && /I2C[ -]TIMEOUT/.test(output))
            timeoutUs ??= Number(adapter.timeNs()) / 1000;
    });
    board.setPower(true);
    if (held) board.setControl(holdPart, 1);

    function sample() {
        const scl = board.readPin(sclPin), sda = board.readPin(sdaPin);
        const prior = trace.at(-1);
        if (!prior || scl !== prior.scl || sda !== prior.sda)
            trace.push({scl, sda, time: Number(board.getTime()) / 1000});
    }
    sample();
    adapter.attachBoard({
        advanceTo(t) {
            if (releaseStretchAt !== undefined && t >= releaseStretchAt) {
                board.advanceTo(releaseStretchAt);
                board.setControl(holdPart, 0);
                sample();
                releaseStretchAt = undefined;
            }
            board.advanceTo(t);
            if (held && timeoutUs !== undefined) {
                releasedAt = t;
                board.setControl(holdPart, 0);
                sample();
                held = false;
            }
        },
        dueDeviceDeadline(t) {
            return (releaseStretchAt !== undefined && t >= releaseStretchAt) || board.dueDeviceDeadline(t);
        },
        readPin(pin) { return pin === sdaPin || pin === sclPin ? board.readPin(pin) : 1; },
        setPin(pin, mode, high) {
            if (pin !== sdaPin && pin !== sclPin) return;
            assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            board.setPin(pin, mode, high);
            sample();
            if (scenario === 'stretch' && pin === sclPin && stretchStart === undefined) {
                if (mode === 'pushpull') {
                    board.setControl('hold-scl', 1);
                } else {
                    stretchStart = board.getTime();
                    releaseStretchAt = stretchStart + 300_000n;
                }
            }
        }
    });
    const partial = scenario === 'stretch' || scenario.startsWith('held-');
    for (let ms = 0; ms < 120000; ms += 5) {
        adapter.advanceNs(5_000_000);
        if (/I2C[ -](OK|HELD|ERROR|INIT ERROR)[^\n]*\n|\x04/.test(output)) break;
        // The three preflight transactions precede the LCD power-up delay.
        // On fault benches, use them to prove the bus can transfer again.
        if (partial && trace.length > 30 && clockFrames(trace, true).some(frame =>
            frame.values[0] === 0x43 && frame.stop !== undefined)) break;
    }

    const lines = output.trim().split(/\r?\n/)
        .filter(line => line && line !== 'exit 0' && line !== '\x04')
        .map(line => line.replaceAll('-', ' '));
    if (scenario === 'no-pullups' || scenario.startsWith('held-')) {
        assert.ok(timeoutUs >= 1000, `First timeout at ${timeoutUs} µs`);
        assert.equal(lines.shift(), 'I2C TIMEOUT', output);
    }
    const pins = board.getPinStates().filter(({pin}) => pin === sdaPin || pin === sclPin);
    assert.equal(adapter.machine.chips.via1.ddrb & 0xc0, 0);
    assert.ok(pins.every(({mode}) => mode === 'input'), JSON.stringify(pins));
    if (scenario === 'no-pullups') {
        assert.deepEqual(lines, ['I2C HELD']);
        assert.deepEqual(clockFrames(trace), []);
        return {scenario, timeoutUs};
    }
    if (JSON.stringify(lines) !== JSON.stringify(partial ? [] : ['I2C OK']))
        assert.fail(JSON.stringify({scenario, output, frames: clockFrames(trace, true).slice(0, 5)}));
    assert.ok(Math.abs(board.readAnalog(sclPin) - 5) < 0.02);
    assert.ok(Math.abs(board.readAnalog(sdaPin) - 5) < 0.02);

    const frames = clockFrames(trace);
    assert.deepEqual(frames.slice(0, 3).map(({values, ack}) => [values, ack]),
        [[[0x40, 0xfb], [0, 0]], [[0x41, 0xfb], [0, 1]], [[0x43], [1]]]);
    let stretchUs;
    if (scenario === 'stretch') {
        const startUs = Number(stretchStart) / 1000;
        stretchUs = trace.find(edge => edge.scl && edge.time > startUs).time - startUs;
        assert.ok(stretchUs >= 300 && stretchUs < 305, `Clock remained low for ${stretchUs} µs`);
    }
    if (partial) {
        assert.equal(frames.length, 3);
        assert.ok(frames.every(frame => frame.stop !== undefined));
        return {scenario, frames: frames.length, timeoutUs, releaseMs: releasedAt === undefined ? undefined : Number(releasedAt) / 1e6, stretchUs};
    }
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
    const repeated = frames.filter(frame => frame.repeated);
    assert.deepEqual(repeated.map(frame => frame.values[0]), [0xd1, 0xd1, 0xa1, 0xa3]);
    for (const [index, frame] of frames.entries()) {
        const [address] = frame.values;
        assert.ok(frame.stop !== undefined || frames[index + 1]?.repeated, 'Transfer lacked STOP or repeated START');
        if (address === 0x43) continue;
        assert.equal(frame.ack[0], 0, `Target NACK: ${JSON.stringify(frame)}`);
        if (address & 1)
            assert.deepEqual(frame.ack.slice(1), [...Array(frame.values.length - 2).fill(0), 1]);
        else assert.ok(frame.ack.every(bit => bit === 0));
    }
    for (const address of [0xa0, 0xa2]) {
        const write = frames.find(frame => frame.values[0] === address && frame.values.length === 3);
        const pointer = frames.find(frame => frame.values[0] === address && frame.values.length === 2);
        assert.ok(pointer.start - write.stop >= 5000, 'EEPROM read started before write-cycle delay');
    }

    const expander = board.getDeviceState('expander');
    assert.equal(expander.outputReg, 0xfb);
    assert.equal(expander.port, 0xfb);
    assert.ok(board.ledCurrents.get('expLed') > 0.0005);
    const lcd = board.getDeviceState('lcd');
    assert.equal(lcd.displayOn, true);
    assert.deepEqual(lcd.text.map(row => row.trimEnd()), ['CRISP', 'OK']);
    const rtcWrite = frames.find(frame => frame.values[0] === 0xd0 && frame.values.length === 3);
    const rtcRead = repeated.find(frame => frame.values[0] === 0xd1 && frame.values.length === 8);
    assert.deepEqual(rtcWrite?.values, [0xd0, 1, 0x12]);
    assert.equal(rtcRead?.values[2], 0x12);
    assert.equal(board.getDeviceState('rtc').ptr, 0);
    const dac = board.getDeviceState('dac');
    assert.equal(dac.dacCode, 3072);
    const dacNet = board.nets.find(net => net.terminals.some(pin => pin.part === 'dac' && pin.terminal === 'out'));
    const dacVolts = board.nodeVoltage(dacNet.id);
    assert.ok(Math.abs(dacVolts - 3.75) < 0.01, `DAC output ${dacVolts} V`);
    assert.equal(board.getDeviceState('eeprom').mem[255], 195);
    assert.equal(board.getDeviceState('protected').mem[255], 255);

    return {scenario, frames: frames.length, repeatedStarts: repeated.length, dacVolts};
}

const cases = ['cold-boot-1', 'cold-boot-2', 'no-pullups', 'held-scl', 'held-sda', 'stretch'];
assert.ok(requestedCases.every(scenario => cases.includes(scenario)), 'Unknown replay scenario');
console.log(JSON.stringify((requestedCases.length ? requestedCases : cases).map(replay), null, 2));
