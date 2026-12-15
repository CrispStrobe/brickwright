#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertStandardMode, replayStc89I2c, sclPin, sdaPin} from './lib/crisplib-stc89-i2c.mjs';

const profiles = {
    tcs34725: {
        part: 'color', address: 0x29, idRegister: 0x12, faults: ['id', 'ready'], volts: 3.3,
        writes: [[0x80, 1], [0x81, 0xc0], [0x8f, 0], [0x80, 3]],
        between: [3, 0, 0, 180],
        reads: [[0x92, [0x44]], [0x93, [1]], [0xb4, [80, 195, 0, 1, 11, 118, 255, 255]]]
    },
    ina219: {
        part: 'current', address: 0x40, faults: [], volts: 3.3,
        reads: [[1, [0xfb, 0x1e]], [2, [0x25, 0x82]]]
    },
    mpu6050: {
        part: 'motion', address: 0x68, idRegister: 0x75, faults: ['id'], volts: 3.3,
        writes: [[0x6b, 1], [0x1b, 0], [0x1c, 0]], between: [0, 0, 100],
        reads: [[0x75, [0x68]], [0x3b, [0x10, 0, 0xe0, 0, 0x40, 0, 0x4f, 0xb0, 0xf5, 0xc4, 0x19, 0x96, 0, 0]]]
    },
    veml7700: {
        part: 'light', address: 0x10, faults: [], volts: 3.3,
        writes: [[0, 0, 0]], between: [110], reads: [[4, [0x40, 0x9c]], [5, [0, 0x64]]]
    },
    sgp30: {
        part: 'gas', address: 0x58, faults: ['crc-first', 'crc-second'], volts: 1.8,
        writes: [[0x20, 0x50]], between: [25], reads: []
    }
};
const [device, path, ...requested] = process.argv.slice(2);
assert.ok(path && Object.hasOwn(profiles, device), 'Usage: node scripts/verify-crisplib-stc89-sensors.mjs DEVICE FIRMWARE.ihx [CASE ...]');
const profile = profiles[device];
const allCases = ['cold-boot-1', 'cold-boot-2', 'missing', ...profile.faults];
assert.ok(requested.every(name => allCases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${device}/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path, 'utf8');

function measure(board, part, terminal) {
    const net = board.nets.find(net => net.terminals.some(pin => pin.part === part && pin.terminal === terminal));
    assert.ok(net, `${part}.${terminal} needs a net`);
    return board.nodeVoltage(net.id);
}

async function replay(scenario) {
    let injected = false;
    const configure = board => {
        if (scenario !== 'missing' && !profile.faults.includes(scenario)) return;
        const sensor = board.getDeviceState(profile.part);
        const handler = sensor._i2c.handlers;
        if (scenario === 'missing') {
            handler.onAddress = () => false;
            return;
        }
        const read = handler.onReadByte;
        handler.onReadByte = () => {
            const register = sensor.ptr;
            const index = sensor._respIdx;
            const value = read();
            if ((scenario === 'id' && register === profile.idRegister) ||
                (scenario === 'ready' && register === 0x13) ||
                (scenario === 'crc-first' && index === 2) ||
                (scenario === 'crc-second' && index === 5)) {
                injected = true;
                return scenario.startsWith('crc-') ? value ^ 1 : 0;
            }
            return value;
        };
    };
    const {board, output, frames, trace} = await replayStc89I2c(fixture, firmware, {
        configure, complete: /^SENSOR(?:[ -](?:OK|ERROR|ID|READY|CRC)| +[-]?\d+ *)\r?\n/m, deadlineMs: 1200
    });
    const details = JSON.stringify({output, frames});
    assert.ok(board.readAnalog(sclPin) > 4.9 && board.readAnalog(sdaPin) > 4.9, details);
    assertStandardMode(trace);
    const numericStatus = /^SENSOR +(-?\d+) *\r?\n/m.exec(output);
    const fault = {id: 'ID', ready: 'READY', 'crc-first': 'CRC', 'crc-second': 'CRC', missing: 'ERROR'}[scenario];
    if (fault) {
        if (numericStatus) assert.equal(Number(numericStatus[1]), {ERROR: -3, ID: -7, READY: -8, CRC: -9}[fault], details);
        else assert.match(output, new RegExp(`^SENSOR[ -]${fault}\\r?\\n`, 'm'), details);
        assert.equal(injected, scenario !== 'missing', details);
        assert.notEqual(frames.at(-1)?.stop, undefined, details);
        if (scenario === 'missing') assert.deepEqual(frames[0].ack, [1], details);
        return {fault, frames: frames.length};
    }

    if (numericStatus) assert.equal(Number(numericStatus[1]), 0, details);
    else assert.match(output, /^SENSOR[ -]OK\r?\n/m, details);
    for (const terminal of ['vcc', 'scl', 'sda'])
        assert.ok(Math.abs(measure(board, profile.part, terminal) - profile.volts) < 0.05, terminal);

    const writeAddress = profile.address * 2;
    const readAddress = writeAddress + 1;
    const find = (address, bytes) => frames.findIndex(frame =>
        frame.values.length === bytes.length + 1 && frame.values[0] === address &&
        bytes.every((byte, i) => byte === frame.values[i + 1]));
    for (const [reg, bytes] of profile.reads) {
        const index = find(writeAddress, [reg]);
        assert.ok(index >= 0, details);
        assert.deepEqual(frames[index + 1].values, [readAddress, ...bytes], details);
        assert.equal(frames[index + 1].repeated, true);
    }
    const writes = (profile.writes || []).map(bytes => find(writeAddress, bytes));
    assert.ok(writes.every(index => index >= 0), details);
    for (const [i, wait] of (profile.between || []).entries()) {
        if (!wait) continue;
        const write = writes[i];
        assert.ok(frames[write + 1].start - frames[write].stop >= wait * 1000, details);
    }
    if (device === 'sgp30')
        assert.deepEqual(frames[writes[0] + 1].values, [readAddress, 0x26, 0, 7, 0x1a, 0, 1], details);
    for (const [i, frame] of frames.entries()) {
        assert.ok(frame.stop !== undefined || frames[i + 1]?.repeated, details);
        const ack = frame.values.map(() => 0);
        if (frame.values[0] & 1) ack[ack.length - 1] = 1;
        assert.deepEqual(frame.ack, ack, details);
    }
    const periods = [];
    for (const [i, frame] of frames.entries()) {
        const end = frame.stop ?? frames[i + 1].start;
        const rises = trace.filter((edge, index) => edge.scl && !trace[index - 1]?.scl &&
            edge.time > frame.start && edge.time < end).slice(0, frame.values.length * 9);
        assert.equal(rises.length, frame.values.length * 9);
        periods.push(...rises.slice(1).map((edge, j) => edge.time - rises[j].time));
    }
    const longestClockUs = Math.max(...periods);
    if (device === 'veml7700')
        assert.ok(longestClockUs <= 100, `VEML7700 clock period ${longestClockUs} µs exceeds 100 µs`);
    return {output: output.trim(), frames: frames.length, longestClockUs};
}

const results = {};
for (const scenario of requested.length ? requested : allCases) results[scenario] = await replay(scenario);
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({profile: device, results}));
