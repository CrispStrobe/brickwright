#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';
import {octets, recordSpi} from './lib/crisplib-spi-trace.mjs';

import {clockFrames} from './lib/crisplib-i2c-trace.mjs';

import {assertMixedI2cDeviceReceipt, assertSpiDeviceReceipt, busComplete, deviceVoltage,
    spiDeviceParts as parts} from './lib/crisplib-spi-device-receipt.mjs';

const [profile, path, ...requested] = process.argv.slice(2);
const workbench = profile === 'spi-sensors';
assert.ok(path && (workbench || Object.hasOwn(parts, profile)), 'Usage: node scripts/verify-crisplib-stc89-spi-sensors.mjs DEVICE FIRMWARE.ihx [CASE ...]');
const isSpi = profile === 'max7219' || profile === 'mcp3008';
const cases = ['cold-boot-1', 'cold-boot-2', ...(workbench ? ['missing-miso', 'oled-nack', 'held-scl', 'held-sda'] : isSpi ?
    profile === 'mcp3008' ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${profile}/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path, 'utf8');
const ground = {part: 'GND', terminal: 'gnd'};

async function replaySpi(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const signals = {cs: 'P1.6', clk: 'P1.2', din: 'P1.3', dout: 'P1.4'};
    const adc = profile === 'mcp3008';
    const select = adc ? 'csb' : 'cs';
    if (missing) {
        const miso = data.wires.find(wire => wire.from.terminal === signals.dout);
        assert.equal(miso.to.terminal, 'dout');
        miso.to = ground;
    }
    const missingSelect = scenario === 'missing-select';
    if (missingSelect)
        data.wires = data.wires.filter(wire => wire.from.part !== 'MCU' || wire.from.terminal !== signals.cs);
    let spi;
    const sample = board => {
        spi ??= recordSpi(pin => Number((pin === 'dout' ? board.readAnalog(signals.dout) :
            deviceVoltage(board, profile, pin)) > 2.5), select);
        spi.sample(Number(board.getTime()) / 1000);
    };
    const {board, output, pins} = await replayStc89Wired(data, firmware, {
        wiredPins: Object.values(signals), sample, complete: busComplete, deadlineMs: 1200
    });
    assert.equal(pins.get(signals.cs), true);
    assert.equal(pins.get(signals.clk), false);
    return assertSpiDeviceReceipt(profile, {board, output, frames: spi.frames}, {missing, missingSelect, volts: 5});
}

async function replayI2c(scenario) {
    const data = structuredClone(fixture);
    const held = {'held-scl': sclPin, 'held-sda': sdaPin}[scenario];
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, params: {closed: true}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'MCU', terminal: held}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: ground, to: {part: 'hold', terminal: 'b'}}
        );
    }
    const missing = scenario === 'missing';
    const configure = board => {
        if (missing) board.getDeviceState(parts[profile])._i2c.handlers.onAddress = () => false;
    };
    const {board, output, frames, trace} = await replayStc89I2c(data, firmware, {
        configure, complete: busComplete, deadlineMs: 1800
    });
    if (!held) assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9);
    return assertMixedI2cDeviceReceipt(profile, {board, output, frames, trace}, {held, missing});
}

async function replayWorkbench(scenario) {
    const data = structuredClone(fixture);
    const missing = scenario === 'missing-miso';
    const held = {'held-scl': sclPin, 'held-sda': sdaPin}[scenario];
    if (missing) {
        const wire = data.wires.find(wire => wire.from.part === 'MCU' && wire.from.terminal === 'P1.4');
        assert.equal(wire.to.terminal, 'dout');
        wire.to = ground;
    }
    if (held) {
        data.parts.push({id: 'hold', kind: 'switch', x: 150, y: 120, params: {closed: true}});
        data.wires.push(
            {id: 'hold-line', from: {part: 'MCU', terminal: held}, to: {part: 'hold', terminal: 'a'}},
            {id: 'hold-low', from: ground, to: {part: 'hold', terminal: 'b'}}
        );
    }

    const trace = [];
    let matrix, adc;
    const record = (board, profile, select) =>
        recordSpi(pin => Number((pin === 'dout' ? board.readAnalog('P1.4') : deviceVoltage(board, profile, pin)) > 2.5), select);
    const {board, output, pins} = await replayStc89Wired(data, firmware, {
        wiredPins: ['P1.0', 'P1.2', 'P1.3', 'P1.4', 'P1.5', sclPin, sdaPin],
        complete: busComplete, deadlineMs: 1800, postCompleteMs: 12,
        configure(board) {
            if (scenario === 'oled-nack')
                board.getDeviceState('oled')._i2c.handlers.onAddress = () => false;
        },
        sample(board) {
            matrix ??= record(board, 'max7219', 'cs');
            adc ??= record(board, 'mcp3008', 'csb');
            const time = Number(board.getTime()) / 1000;
            matrix.sample(time);
            adc.sample(time);
            const scl = board.readPin(sclPin), sda = board.readPin(sdaPin);
            const last = trace.at(-1);
            if (!last || last.scl !== scl || last.sda !== sda) {
                if (last)
                    assert.ok(board.readPin('P1.0') && board.readPin('P1.5'), 'SPI selected during I²C activity');
                trace.push({scl, sda, time});
            }
        }
    });
    const frames = clockFrames(trace, true);
    const details = JSON.stringify({scenario, output, pins: Object.fromEntries(pins), frames, matrix: matrix.frames.map(frame => octets(frame.bits)),
        adc: adc.frames.map(frame => [octets(frame.bits), octets(frame.read)])});
    const cold = scenario.startsWith('cold-boot-');
    assert.match(output, cold ? /^BUS[ -]OK\r?\n/m : /^BUS[ -]ERROR\r?\n/m, details);
    assert.ok(pins.get('P1.0') && pins.get('P1.5') && !pins.get('P1.2'), details);
    assert.ok(pins.get(sclPin) && pins.get(sdaPin), details);
    const rows = [129, 0, 0, 0, 0, 0, 0, 129];
    assert.deepEqual(matrix.frames.map(frame => octets(frame.bits)), [
        [12, 0], [15, 0], [9, 0], [11, 7], [10, 7], ...rows.map((_, i) => [i + 1, 0]),
        [12, 1], [1, 129], [8, 129]
    ]);
    assert.deepEqual(board.getDeviceState('matrix').digits, rows);
    assert.deepEqual(adc.frames.map(frame => octets(frame.bits)), [[1, 128, 0]]);
    const [frame] = adc.frames;
    const bytes = octets(frame.read);
    const code = (bytes[1] & 3) * 256 + bytes[2];
    assert.equal(code, missing ? 0 : 512);
    assert.ok(frame.edges.at(-1) - frame.edges[21] <= 1200);
    for (const spi of [...matrix.frames, ...adc.frames]) {
        assert.equal(spi.clockAtStart, 0);
        assert.equal(spi.clockAtStop, 0);
        assert.equal(spi.edges.length, 2 * spi.bits.length);
    }
    if (held || missing) {
        assert.deepEqual(frames, [], details);
        if (held) assert.equal(board.readPin(held), 0);
        return {fault: scenario};
    }
    assertStandardMode(trace);
    const [lightCommand, lightRead, anglePointer, angleRead] = frames;
    assert.deepEqual([lightCommand, lightRead, anglePointer, angleRead].map(item => item.values),
        [[0xb8, 0x10], [0xb9, 0xbb, 0x80], [0x6c, 0x0c], [0x6d, 0x0c, 0]]);
    assert.ok(lightRead.start - lightCommand.stop >= 180000);
    assert.ok(angleRead.repeated);
    for (const name of ['bh1750', 'as5600', 'ssd1306']) {
        for (const terminal of ['vcc', 'scl', 'sda'])
            assert.ok(Math.abs(deviceVoltage(board, name, terminal) - 3.3) < 0.05, name + '.' + terminal);
    }
    const oled = board.getDeviceState('oled');
    if (scenario === 'oled-nack') {
        assert.deepEqual(frames.at(-1).values, [0x78], details);
        assert.deepEqual(frames.at(-1).ack, [1]);
        assert.equal(oled.displayOn, false);
        return {fault: scenario};
    }
    assert.equal(oled.displayOn, true);
    assert.equal(oled.fb[1023], 165);
    for (const [i, transfer] of frames.entries()) {
        assert.ok(transfer.stop !== undefined || frames[i + 1]?.repeated);
        assert.deepEqual(transfer.ack, transfer.values.map((byte, offset) =>
            Number(Boolean(transfer.values[0] & 1) && offset === transfer.values.length - 1)));
    }
    return {matrixFrames: matrix.frames.length, code, i2cFrames: frames.length, oledLastByte: oled.fb[1023]};
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = await (workbench ? replayWorkbench(scenario) : isSpi ? replaySpi(scenario) : replayI2c(scenario));
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
