#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';
import {octets, recordSpi} from './lib/crisplib-spi-trace.mjs';

const parts = {max7219: 'matrix', mcp3008: 'adc', bh1750: 'light', as5600: 'angle', ssd1306: 'oled'};
const [profile, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(parts, profile), 'Usage: node scripts/verify-crisplib-stc89-spi-sensors.mjs DEVICE FIRMWARE.ihx [CASE ...]');
const isSpi = profile === 'max7219' || profile === 'mcp3008';
const cases = ['cold-boot-1', 'cold-boot-2', ...(isSpi ?
    profile === 'mcp3008' ? ['missing-miso'] : ['missing-select'] : ['missing', 'held-scl', 'held-sda'])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${profile}/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path, 'utf8');
const complete = /^BUS(?:[ -](?:OK|ERROR)| +[-]?\d+ *)\r?\n/m;
const ground = {part: 'GND', terminal: 'gnd'};

function voltage(board, terminal) {
    const net = board.nets.find(net => net.terminals.some(pin => pin.part === parts[profile] && pin.terminal === terminal));
    assert.ok(net, `${parts[profile]}.${terminal} needs a net`);
    return board.nodeVoltage(net.id);
}

function checkOutput(output, expected, details) {
    const match = /^BUS +(-?\d+) *\r?\n/m.exec(output);
    if (match) assert.equal(Number(match[1]), expected, details);
    else assert.match(output, expected ? /^BUS[ -]ERROR\r?\n/m : /^BUS[ -]OK\r?\n/m, details);
}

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
            voltage(board, pin)) > 2.5), select);
        spi.sample(Number(board.getTime()) / 1000);
    };
    const {board, output, pins} = await replayStc89Wired(data, firmware, {
        wiredPins: Object.values(signals), sample, complete, deadlineMs: 1200
    });
    const details = JSON.stringify({output, frames: spi.frames.map(frame => ({
        out: frame.bits.length % 8 ? frame.bits : octets(frame.bits),
        in: frame.read.length % 8 ? frame.read : octets(frame.read)
    }))});
    checkOutput(output, missing ? -99 : 0, details);
    assert.ok(Math.abs(voltage(board, 'vcc') - 5) < 0.02);
    assert.equal(pins.get(signals.cs), true, details);
    assert.equal(pins.get(signals.clk), false, details);
    for (const frame of spi.frames) {
        assert.equal(frame.clockAtStart, 0);
        assert.equal(frame.clockAtStop, 0);
        assert.equal(frame.edges.length, 2 * frame.bits.length);
        for (const [i, edge] of frame.edges.entries())
            assert.ok(edge > (frame.edges[i - 1] ?? frame.start));
    }
    const transmitted = spi.frames.map(frame => octets(frame.bits));
    if (adc) {
        const commands = missing ? [128] : [128, 176, 0];
        assert.deepEqual(transmitted, commands.map(command => [1, command, 0]), details);
        const codes = spi.frames.map(frame => {
            const bytes = octets(frame.read);
            return (bytes[1] & 3) * 256 + bytes[2];
        });
        assert.deepEqual(codes, missing ? [0] : [512, 767, 512], details);
        const longestConversionUs = Math.max(...spi.frames.map(frame => frame.edges.at(-1) - frame.edges[21]));
        assert.ok(longestConversionUs <= 1200, `MCP3008 conversion took ${longestConversionUs} µs`);
        assert.ok(Math.abs(voltage(board, 'vref') - 5) < 0.02);
        return {output: output.trim(), codes, longestConversionUs};
    }
    if (missingSelect) {
        assert.deepEqual(transmitted, [], details);
        assert.equal(board.getDeviceState('matrix').shutdown, true);
        return {fault: 'NO SELECT'};
    }
    const rows = [129, 66, 36, 24, 24, 36, 66, 129];
    assert.deepEqual(transmitted, [[12, 0], [15, 0], [9, 0], [11, 7], [10, 7],
        ...rows.map((_, i) => [i + 1, 0]), [12, 1], ...rows.map((value, i) => [i + 1, value])], details);
    const display = board.getDeviceState('matrix');
    assert.deepEqual(display.digits, rows);
    assert.equal(display.shutdown, false);
    assert.equal(display.decodeMode, 0);
    assert.equal(display.scanLimit, 7);
    assert.equal(display.intensity, 7);
    return {output: output.trim(), rows, frames: transmitted.length};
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
        configure, complete, deadlineMs: 1800
    });
    const details = JSON.stringify({output, frames: frames.slice(-7)});
    checkOutput(output, held ? -2 : missing ? -3 : 0, details);
    if (held) {
        assert.equal(board.readPin(held), 0);
        return {fault: held};
    }
    assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9, details);
    assertStandardMode(trace);
    if (missing) {
        assert.deepEqual(frames.map(frame => frame.ack), [[1]], details);
        return {fault: 'address NACK'};
    }
    for (const terminal of ['vcc', 'scl', 'sda'])
        assert.ok(Math.abs(voltage(board, terminal) - 3.3) < 0.05, terminal);
    for (const [i, frame] of frames.entries()) {
        assert.ok(frame.stop !== undefined || frames[i + 1]?.repeated, details);
        const ack = frame.values.map(() => 0);
        if (frame.values[0] & 1) ack[ack.length - 1] = 1;
        assert.deepEqual(frame.ack, ack, details);
    }
    let result;
    if (profile === 'bh1750') {
        assert.deepEqual(frames.map(frame => frame.values), [[184, 16], [185, 187, 128]], details);
        assert.ok(frames[1].start - frames[0].stop >= 180000, details);
        result = {lux: 40000};
    } else if (profile === 'as5600') {
        assert.deepEqual(frames.map(frame => frame.values),
            [[108, 12], [109, 12, 0], [108, 14], [109, 12, 0], [108, 27], [109, 11, 184]], details);
        assert.deepEqual(frames.map(frame => frame.repeated), [false, true, false, true, false, true], details);
        result = {angle: 3072, magnitude: 3000};
    } else {
        const oled = board.getDeviceState('oled');
        assert.equal(oled.displayOn, true, details);
        const glyph = [126, 9, 9, 9, 126];
        assert.deepEqual(Array.from(oled.fb.slice(10, 15)), glyph, details);
        assert.equal(oled.fb[1023], 165, details);
        assert.deepEqual(frames.filter(frame => frame.values[1] === 64).map(frame => frame.values),
            [...glyph, 165].map(byte => [120, 64, byte]), details);
        const commands = frames.filter(frame => frame.values[1] === 0);
        assert.deepEqual(commands.slice(-3).map(frame => frame.values[2]), [0xb7, 0x0f, 0x17], details);
        result = {glyph, lastByte: 165};
    }
    return {output: output.trim(), frames: frames.length, ...result};
}

const results = {};
for (const scenario of requested.length ? requested : cases)
    results[scenario] = await (isSpi ? replaySpi(scenario) : replayI2c(scenario));
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile, results}));
