#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {assertI2cDevice} from './lib/crisplib-i2c-device-receipt.mjs';
import {assertStandardMode} from './lib/crisplib-i2c-trace.mjs';

const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const catalog = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
const [device, language, firmwarePath] = process.argv.slice(2);
const boardPrefixes = new Map([
    ['arduino-uno', 'avr'], ['arduino-nano', 'avr'], ['microbit', 'microbit-v2'],
    ['pico', 'pico'], ['pico2', 'pico2'], ['stm32f030', 'stm32'], ['stm32g030', 'stm32g030'],
    ['stc89c52rc', 'stc89'], ['eater6502', 'via'], ['z80', 'z80']
]);
const languages = ['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal'];
assert.ok(boardPrefixes.has(device) && languages.includes(language),
    'Usage: node scripts/verify-crisplib-i2c-recovery.mjs CHIP ack-basic|crispbasic|logo|cowgol|pascal [FIRMWARE]');
const prefix = boardPrefixes.get(device);
const id = `crisplib-${prefix}-i2c-recovery-${language}`;
const entry = catalog.find(row => row.id === id);
assert.ok(entry, id);
const original = catalog.find(row => row.id === id.replace('-i2c-recovery-', '-pcf8574-'));
assert.equal(entry.files.rom, original.files.rom);
assert.equal(entry.machinePreset, original.machinePreset);
const circuit = entry.benches?.[device] ?? entry.files.circuit;
const fixture = JSON.parse(await readFile(new URL(circuit, root), 'utf8'));
const firmware = await readFile(firmwarePath || new URL(entry.files.rom, root));

async function replayFactory() {
    switch (prefix) {
    case 'avr': {
        const {avrI2cReplayFactory} = await import('./lib/crisplib-avr-i2c-replay.mjs');
        return avrI2cReplayFactory(firmware.toString('utf8'));
    }
    case 'microbit-v2': {
        const {microbitI2cReplayFactory} = await import('./lib/crisplib-microbit-i2c-replay.mjs');
        return microbitI2cReplayFactory(firmware);
    }
    case 'pico':
    case 'pico2': {
        const {picoI2cReplayFactory} = await import('./lib/crisplib-pico-i2c-replay.mjs');
        return picoI2cReplayFactory(firmware, device);
    }
    case 'stm32':
    case 'stm32g030': {
        const {stm32I2cReplayFactory} = await import('./lib/crisplib-stm32-i2c-replay.mjs');
        return stm32I2cReplayFactory(device, firmware);
    }
    case 'stc89': {
        const {replayStc89I2c} = await import('./lib/crisplib-stc89-i2c.mjs');
        const hex = firmware.toString('utf8');
        return (data, options) => replayStc89I2c(data, hex, {...options, deadlineMs: 650});
    }
    case 'via': {
        const {viaI2cReplayFactory} = await import('./lib/crisplib-via-i2c-replay.mjs');
        const machine = entry.machinePreset === 'ack-eater65c02' ? 'gpascal' : 'eater';
        return viaI2cReplayFactory(machine, firmware);
    }
    case 'z80': {
        const {z80I2cReplayFactory} = await import('./lib/crisplib-z80-i2c-replay.mjs');
        return z80I2cReplayFactory(firmware);
    }
    }
}

const replay = await replayFactory();
const complete = /^(I2C|BUS)[ -](OK|ERROR)\r?\n/m;
const lines = ['scl', 'sda'];

function voltage(board, line) {
    const net = board.nets.find(({terminals}) => terminals.some(pin => pin.part === 'expander' && pin.terminal === line));
    assert.ok(net, `PCF8574 ${line} is unconnected`);
    return board.nodeVoltage(net.id);
}

async function run(line, recover) {
    const other = lines.find(pin => pin !== line);
    const {board, output, frames, trace} = await replay(structuredClone(fixture), {
        complete,
        configure(board) {
            for (const pin of lines) assert.ok(voltage(board, pin) > 4.9, `Expected an open ${pin} switch`);
            board.setControl(`hold-${line}`, 1);
            assert.ok(voltage(board, line) < 0.1, `Closing the ${line} switch did not ground the line`);
            assert.ok(voltage(board, other) > 4.9, `The ${line} switch affected ${other}`);
            if (recover) board.setControl(`hold-${line}`, 0);
            board.reset();
            const volts = voltage(board, line);
            assert.ok(recover ? volts > 4.9 : volts < 0.1, `Restart changed the ${line} switch`);
        }
    });
    const status = output.match(complete)?.[2];
    const details = JSON.stringify({device, language, line, recover, output, frames});
    if (recover) {
        assert.equal(status, 'OK', details);
        for (const pin of lines) assert.ok(voltage(board, pin) > 4.9, `Expected released ${pin}`);
        assertStandardMode(trace);
        assertI2cDevice('pcf8574', board, frames);
    } else {
        assert.equal(status, 'ERROR', details);
        assert.ok(voltage(board, line) < 0.1, details);
        assert.ok(frames.every(frame => frame.ack[0] !== 0), details);
        assert.equal(board.ledCurrents.get('expLed') || 0, 0, details);
    }
    return {status, frames: frames.length};
}

const results = {};
for (const line of lines) {
    results[`held-${line}`] = await run(line, false);
    results[`release-${line}`] = await run(line, true);
}
console.log(JSON.stringify({device, language, circuit, results}));
