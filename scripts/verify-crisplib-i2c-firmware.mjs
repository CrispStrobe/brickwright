#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseUF2} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [path, ...requestedCases] = process.argv.slice(2);
assert.ok(path, 'Usage: node scripts/verify-crisplib-i2c-firmware.mjs FIRMWARE.uf2 [SCENARIO ...]');
const {image, base} = parseUF2(await readFile(path));
assert.equal(base, 0x10000000);
const fixtureRoot = '../overlay/scratch-gui/static/code-examples/';
const [display, mixed] = await Promise.all(['crisplib-i2c-bench.json', 'crisplib-i2c-peripherals-bench.json']
    .map(file => readFile(new URL(fixtureRoot + file, import.meta.url), 'utf8')));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function fixture(scenario) {
    const data = JSON.parse(display);
    const extra = JSON.parse(mixed);
    const shared = new Set(['VCC', 'GND', 'uno', 'pullScl', 'pullSda']);
    data.parts.push(...extra.parts.filter(part => !shared.has(part.id)));
    data.wires.push(...extra.wires.filter(wire =>
        !shared.has(wire.from.part) || !shared.has(wire.to.part)).map(wire => ({...wire, id: 'extra-' + wire.id})));
    const controller = data.parts.find(part => part.id === 'uno');
    const pins = {a4: 'gp4', a5: 'gp5', '5v': '3v3', gnd2: 'gnd_1'};
    controller.kind = 'pi_pico';
    controller.terminals = Object.values(pins);
    data.vcc = 3.3;
    for (const wire of data.wires) {
        for (const pin of [wire.from, wire.to]) {
            if (pin.part === controller.id) pin.terminal = pins[pin.terminal];
        }
    }
    if (!scenario.startsWith('cold-boot-')) {
        // Fault cases only run the expander preflight and its address probe.
        const required = new Set(['VCC', 'GND', 'uno', 'sclR', 'sdaR', 'expander', 'expButton',
            'expLed', 'expLedR', 'probeR1', 'probeR3', 'probeR4', 'probeR5', 'probeR6', 'probeR7']);
        data.parts = data.parts.filter(part => required.has(part.id));
        data.wires = data.wires.filter(wire => required.has(wire.from.part) && required.has(wire.to.part));
    }
    if (scenario === 'no-pullups') {
        const pullups = new Set(['sclR', 'sdaR']);
        data.parts = data.parts.filter(part => !pullups.has(part.id));
        data.wires = data.wires.filter(wire => !pullups.has(wire.from.part) && !pullups.has(wire.to.part));
    }
    if (scenario === 'stretch' || scenario.startsWith('held-')) {
        for (const [part, pin] of [['hold-scl', 'gp5'], ['hold-sda', 'gp4']]) {
            data.parts.push({id: part, kind: 'switch', x: pin === 'gp5' ? 350 : 450,
                y: 120, terminals: ['a', 'b'], params: {}});
            data.wires.push(
                {id: part + '-low', from: {part: 'GND', terminal: 'gnd'}, to: {part, terminal: 'a'}},
                {id: part + '-line', from: {part: 'uno', terminal: pin}, to: {part, terminal: 'b'}}
            );
        }
    }
    return data;
}

function clockFrames(trace, completedOnly = false) {
    const transactions = [];
    let frame;
    let previous;
    for (const edge of trace) {
        if (previous?.scl && edge.scl && previous.sda !== edge.sda) {
            if (!edge.sda) {
                frame = {start: edge.time, repeated: Boolean(frame), bits: []};
                transactions.push(frame);
            } else if (frame) {
                frame.stop = edge.time;
                frame = undefined;
            }
        } else if (frame && previous && !previous.scl && edge.scl) {
            frame.bits.push(edge.sda);
        }
        previous = edge;
    }
    if (completedOnly && frame) transactions.pop();
    // Pad setup can pulse SDA before the first transaction is clocked.
    while (transactions[0]?.stop !== undefined && transactions[0].bits.length === 0)
        transactions.shift();
    return transactions.map(({bits, ...record}) => {
        assert.ok(bits.length % 9 <= 1, JSON.stringify(record));
        const values = [];
        const ack = [];
        for (let i = 0; i + 8 < bits.length; i += 9) {
            values.push(bits.slice(i, i + 8).reduce((byte, bit) => byte * 2 + bit, 0));
            ack.push(bits[i + 8]);
        }
        return {...record, values, ack};
    });
}

function replay(scenario) {
    const model = Circuit.fromJSON(fixture(scenario));
    assert.equal(model.netlistError, null);
    const {board} = model;
    const adapter = createRp2040jsAdapter();
    let output = '';
    let timeoutUs;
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
    adapter.bootFromFlash(image);
    board.setPower(true);
    if (held) board.setControl(holdPart, 1);

    function sample() {
        const scl = board.readPin('GP5'), sda = board.readPin('GP4');
        const prior = trace.at(-1);
        if (!prior || scl !== prior.scl || sda !== prior.sda)
            trace.push({scl, sda, time: Number(board.getTime()) / 1000});
    }
    adapter.attachBoard({
        advanceTo(t) {
            if (releaseStretchAt !== undefined && t >= releaseStretchAt) {
                board.advanceTo(releaseStretchAt);
                board.setControl(holdPart, 0);
                sample();
                releaseStretchAt = undefined;
            }
            board.advanceTo(t);
        },
        dueDeviceDeadline(t) {
            return (releaseStretchAt !== undefined && t >= releaseStretchAt) || board.dueDeviceDeadline(t);
        },
        readPin(pin) { return pin === 'GP4' || pin === 'GP5' ? board.readPin(pin) : 0; },
        setPin(pin, mode, high) {
            if (pin !== 'GP4' && pin !== 'GP5') return;
            assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C line high');
            board.setPin(pin, mode, high);
            sample();
            if (scenario === 'stretch' && pin === 'GP5' && mode === 'pushpull' && stretchStart === undefined) {
                stretchStart = board.getTime();
                releaseStretchAt = stretchStart + 300_000n;
                board.setControl(holdPart, 1);
            }
        }
    });
    const partial = scenario === 'stretch' || scenario.startsWith('held-');
    for (let ms = 0; ms < 300; ms++) {
        adapter.advanceNs(1_000_000);
        if (held && timeoutUs !== undefined) {
            board.setControl(holdPart, 0);
            sample();
            held = false;
        }
        if (/I2C[ -](OK|HELD|ERROR|INIT ERROR).*\n/.test(output)) break;
        // The three preflight transactions precede the LCD power-up delay.
        // On fault benches, use them to prove the bus can transfer again.
        if (partial && trace.length > 30 && clockFrames(trace, true).some(frame =>
            frame.values[0] === 0x43 && frame.stop !== undefined)) break;
    }

    const lines = output.trim().split(/\r?\n/)
        .filter(line => line && line !== 'exit 0' && line !== '\x04')
        .map(line => line.replaceAll('-', ' '));
    if (scenario === 'no-pullups' || scenario.startsWith('held-')) {
        assert.ok(timeoutUs > 1000 && timeoutUs < 10_000, `First timeout at ${timeoutUs} µs`);
        assert.equal(lines.shift(), 'I2C TIMEOUT', output);
    }
    const pins = board.getPinStates().filter(({pin}) => pin === 'GP4' || pin === 'GP5');
    assert.equal(pins.length, 2);
    assert.ok(pins.every(({mode}) => mode === 'input'), JSON.stringify(pins));
    if (scenario === 'no-pullups') {
        assert.deepEqual(lines, ['I2C HELD']);
        assert.deepEqual(clockFrames(trace), []);
        return {scenario, timeoutUs};
    }
    if (JSON.stringify(lines) !== JSON.stringify(partial ? [] : ['I2C OK']))
        assert.fail(JSON.stringify({scenario, output, frames: clockFrames(trace, true).slice(0, 5)}));
    assert.ok(Math.abs(board.readAnalog('GP5') - 3.3) < 0.02);
    assert.ok(Math.abs(board.readAnalog('GP4') - 3.3) < 0.02);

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
        return {scenario, frames: frames.length, timeoutUs, stretchUs};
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
    const rtc = board.getDeviceState('rtc');
    assert.equal(rtc.sec, 12);
    const dac = board.getDeviceState('dac');
    assert.equal(dac.dacCode, 3072);
    const dacNet = board.nets.find(net => net.terminals.some(pin => pin.part === 'dac' && pin.terminal === 'out'));
    const dacVolts = board.nodeVoltage(dacNet.id);
    assert.ok(Math.abs(dacVolts - 2.475) < 0.01, `DAC output ${dacVolts} V`);
    assert.equal(board.getDeviceState('eeprom').mem[255], 195);
    assert.equal(board.getDeviceState('protected').mem[255], 255);

    return {scenario, frames: frames.length, repeatedStarts: repeated.length, dacVolts};
}

const cases = ['cold-boot-1', 'cold-boot-2', 'no-pullups', 'held-scl', 'held-sda', 'stretch'];
assert.ok(requestedCases.every(scenario => cases.includes(scenario)), 'Unknown replay scenario');
console.log(JSON.stringify((requestedCases.length ? requestedCases : cases).map(replay), null, 2));
