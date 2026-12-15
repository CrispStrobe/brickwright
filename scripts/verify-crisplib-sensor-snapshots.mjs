#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {parseUF2} from 'bw-board/uf2.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {extract6502Machine} from 'bw-board/m6502-extract.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {createZ80Adapter} from 'bw-board/z80-adapter.js';
import {CPM64K} from 'bw-board/z80-machine.js';
import {extractZ80Machine} from 'bw-board/z80-extract.js';
import {extractMachine} from 'bw-circuit-ui/model/machine-extract.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {clockFrames} from './lib/crisplib-i2c-trace.mjs';
import {labwiredFirmwareImage} from '../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';

const [profile, path, ...requested] = process.argv.slice(2);
const config = {eater: EATER6502, gpascal: GPASCAL}[profile];
const pico2 = profile === 'pico2';
const pico = profile === 'pico';
const microbit = profile === 'microbit-v2';
const z80 = profile === 'z80';
const avr = profile === 'uno' || profile === 'nano';
const g030 = profile === 'stm32g030';
const stm32 = profile === 'stm32f030' || g030;
const cases = ['cold-boot-1', 'cold-boot-2', 'wrong-id', 'not-ready', 'crc-first', 'crc-second'];
assert.ok((config || stm32 || avr || microbit || z80 || pico || pico2) && path && requested.every(name => cases.includes(name) || (stm32 && name === 'color-quickstart')),
    'Usage: node scripts/verify-crisplib-sensor-snapshots.mjs eater|gpascal|stm32f030|stm32g030|uno|nano|microbit-v2|z80|pico|pico2 FIRMWARE [SCENARIO ...]');
const firmware = await readFile(path);
const picoImage = pico ? parseUF2(firmware) : null;
if (picoImage) assert.equal(picoImage.base, 0x10000000);
const rom = picoImage ? picoImage.image : microbit || pico2 ? labwiredFirmwareImage({bytes: firmware}, pico2 ? 'pico2' : 'microbit_v2').image :
    avr ? parseIntelHex(firmware.toString('utf8')) : firmware;
if (avr) {
    assert.ok(rom.length > 8 && rom.length <= 32768);
} else if (microbit || pico || pico2) {
    assert.ok(rom.length > 8 && rom.length < 512 * 1024);
} else if (stm32) {
    assert.ok(rom.length > 8 && rom.length <= (g030 ? 32 : 16) * 1024);
    assert.equal(rom.readUInt32LE(0), g030 ? 0x20002000 : 0x20001000);
} else if (z80) {
    assert.ok(rom.length > 8 && rom.length < 0xff00);
} else {
    assert.equal(rom.length, 32768);
}
const fixturePath = pico ? 'native-examples/crisplib-pico-sensor-snapshots/circuit.json' : pico2 ? 'native-examples/crisplib-pico2-sensor-snapshots/circuit.json' : microbit ? 'native-examples/crisplib-microbit-v2-sensor-snapshots/circuit.json' :
    avr ? `native-examples/crisplib-avr-sensor-snapshots/${profile}.json` : stm32
    ? `native-examples/crisplib-${g030 ? 'stm32g030' : 'stm32'}-sensor-snapshots/circuit.json`
    : z80 ? 'native-examples/crisplib-z80-sensor-snapshots/circuit.json'
        : 'native-examples/crisplib-via-sensor-snapshots/circuit.json';
const fixture = JSON.parse(await readFile(new URL(`../overlay/scratch-gui/${fixturePath}`, import.meta.url), 'utf8'));
const quickstart = requested.includes('color-quickstart') ? JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${g030 ? 'stm32g030' : 'stm32'}-tcs34725/circuit.json`,
    import.meta.url), 'utf8')) : null;
registerAllDevices();
let viaConfig;
if (config) {
    const {ok, reasons, chips, regions} = extract6502Machine(fixture);
    assert.ok(ok, reasons.join('; '));
    viaConfig = {...config, chips, regions};
}
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

const labwiredRoot = new URL('../packages/scratch-gui/static/labwired/', import.meta.url);
const wasm = microbit || pico2 ? await import(new URL('labwired_wasm.js', labwiredRoot)) : null;
if (wasm) wasm.initSync({module: await readFile(new URL('labwired_wasm_bg.wasm', labwiredRoot))});

let z80Config;
if (z80) {
    const extracted = extractMachine(fixture, {extractZ80Machine});
    assert.ok(extracted.ok, extracted.reasons.join('; '));
    assert.deepEqual(extracted.ports, [{kind: 'latch', name: 'latch', at: 0x40}, {kind: 'buffer', name: 'buffer', at: 0x41}]);
    z80Config = {...CPM64K, regions: extracted.regions, ports: extracted.ports};
}
const [sclPin, sdaPin] = pico ? ['GP5', 'GP4'] : pico2 ? ['gp5', 'gp4'] : microbit ? ['p0', 'p1'] : avr ? ['A5', 'A4'] : stm32 ? ['PA0', 'PA1'] :
    z80 ? ['buffer.1a1', 'buffer.1a0'] : ['via1.PB6', 'via1.PB7'];
const wired = new Set([sclPin, sdaPin]);
const drivers = z80 ? new Set(['latch.Q4', 'latch.Q5']) : wired;

async function replay(scenario) {
    const model = Circuit.fromJSON(structuredClone(scenario === 'color-quickstart' ? quickstart : fixture));
    assert.equal(model.netlistError, null);
    const {board} = model;
    const createStm32 = g030 ? createStm32G0Adapter : createStm32F0Adapter;
    const labwired = microbit || pico2 ? await createDebugTarget('labwired', {
        wasm, board, firmware: rom, ...(pico2 ? {chipKind: 'pico2'} : {firmwareAddress: 0, chipKind: 'microbit_v2', clockHz: 64_000_000})
    }) : null;
    if (labwired) assert.deepEqual(labwired.refusals, []);
    const adapter = labwired?.adapter ?? (avr ? createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program: rom}) :
        stm32 ? createStm32({program: rom}) :
            z80 ? createZ80Adapter({config: z80Config, cpm: {com: new Uint8Array(rom)}}) :
                pico ? createRp2040jsAdapter() : createM6502Adapter({config: viaConfig, rom}));
    const trace = [];
    let output = '';
    let injected = false;
    if (pico) adapter.bootFromFlash(rom);
    board.setPower(true);
    if (scenario === 'wrong-id' || scenario === 'not-ready') {
        const color = board.getDeviceState('color');
        const handlers = color._i2c.handlers;
        const read = handlers.onReadByte;
        handlers.onReadByte = () => {
            const register = color.ptr;
            const value = read();
            if (scenario === 'wrong-id' && register === 0x12) {
                injected = true;
                return 0;
            }
            if (scenario === 'not-ready' && register === 0x13) {
                injected = true;
                return value & ~1;
            }
            return value;
        };
    } else if (scenario.startsWith('crc-')) {
        const gas = board.getDeviceState('gas');
        const handlers = gas._i2c.handlers;
        const read = handlers.onReadByte;
        const badByte = scenario === 'crc-first' ? 2 : 5;
        handlers.onReadByte = () => {
            const index = gas._respIdx;
            const value = read();
            if (index !== badByte)
                return value;
            injected = true;
            return value ^ 1;
        };
    }
    function sample() {
        const scl = board.readPin(sclPin), sda = board.readPin(sdaPin);
        if (trace.at(-1)?.scl !== scl || trace.at(-1)?.sda !== sda)
            trace.push({scl, sda, time: Number(board.getTime()) / 1000});
    }
    sample();
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    const circuitPins = {
        advanceTo(t) { board.advanceTo(t); },
        dueDeviceDeadline(t) { return board.dueDeviceDeadline(t); },
        readPin(pin) { return wired.has(pin) ? board.readPin(pin) : 1; },
        setPin(pin, mode, high) {
            if (!drivers.has(pin)) return;
            if (!z80) assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C wire high');
            board.setPin(pin, mode, high);
            sample();
        }
    };
    const setPin = board.setPin;
    if (pico2) {
        board.setPin = (pin, mode, high) => {
            if (wired.has(pin)) assert.ok(mode !== 'pushpull' || !high, 'Firmware drove an I²C wire high');
            setPin.call(board, pin, mode, high);
            if (wired.has(pin)) sample();
        };
    } else if (microbit) {
        board.setPin = (pin, mode, high) => {
            if (wired.has(pin) && mode === 'pushpull' && high) {
                const latch = adapter.sim.read_memory(0x50000504, 4);
                const out = new DataView(latch.buffer, latch.byteOffset, latch.byteLength).getUint32(0, true);
                const level = Boolean(out & (pin === sclPin ? 4 : 8));
                throw new Error(`LabWired drove ${pin} high at ${board.getTime()} ns with nRF OUT=${Number(level)}`);
            }
            setPin.call(board, pin, mode, high);
            if (wired.has(pin)) sample();
        };
    } else adapter.attachBoard(circuitPins);
    if (labwired) {
        assert.ok(adapter.maxBatchCycles, 'The fixture needs bounded GPIO feedback');
        labwired.target.run();
    }
    const deadlineMs = stm32 || avr || pico || labwired ? 1000 : 5000;
    try {
        for (let ms = 0; ms < deadlineMs; ms += 5) {
            if (labwired) labwired.target.runFor(5_000_000);
            else adapter.advanceNs(5_000_000);
            if (/SENSOR[ -](OK|ERROR)[^\n]*\n|SENSOR[ -]FAULT\s+-[789](?=\s|$)|\x04/.test(output))
                break;
        }
    } finally {
        if (labwired) {
            board.setPin = setPin;
            adapter.sim.free();
        }
    }

    if (stm32 || avr || pico || labwired) {
        const pads = board.getPinStates().filter(({pin}) => wired.has(pin));
        assert.equal(pads.length, 2);
        assert.ok(pads.every(({mode}) => mode === 'input'), JSON.stringify(pads));
    } else if (z80) {
        for (const pin of drivers)
            assert.equal(board.readPin(pin), 0, output);
    } else {
        assert.equal(adapter.machine.chips.via1.ddrb & 0xc0, 0, output);
    }
    assert.equal(board.readPin(sclPin), 1, output);
    assert.equal(board.readPin(sdaPin), 1, output);
    const busVoltage = config ? 5 : 3.3;
    for (const pin of wired)
        assert.ok(Math.abs(board.readAnalog(pin) - busVoltage) < 0.02, `${pin} idle voltage`);
    if (config || pico || pico2) {
        for (const [sensor, volts] of [['color', 3.3], ['current', 3.3], ['motion', 3.3],
            ['light', 3.3], ['gas', 1.8]]) {
            for (const terminal of ['vcc', 'scl', 'sda']) {
                const net = board.nets.find(net => net.terminals.some(pin => pin.part === sensor && pin.terminal === terminal));
                assert.ok(Math.abs(board.nodeVoltage(net.id) - volts) < 0.02, `${sensor} ${terminal} voltage`);
            }
        }
    }
    const frames = clockFrames(trace);
    const fault = {'wrong-id': -7, 'not-ready': -8, 'crc-first': -9, 'crc-second': -9}[scenario];
    if (fault) {
        assert.ok(injected);
        assert.match(output, new RegExp(`SENSOR[ -]FAULT\\s+${fault}(?:\\s|$)`), output);
        assert.doesNotMatch(output, /SENSOR[ -]OK|SENSOR[ -]ERROR/);
        const last = frames.at(-1);
        assert.ok(last?.stop !== undefined);
        if (fault === -9) {
            assert.deepEqual(last.values,
                [0xb1, 0x26, 0, scenario === 'crc-first' ? 6 : 7, 0x1a, 0, scenario === 'crc-second' ? 0 : 1]);
        } else {
            assert.deepEqual(last.values, [0x53, 0]);
        }
        return {scenario, status: fault, frames: frames.length};
    }

    assert.match(output, /SENSOR[ -]OK/, JSON.stringify({output, lastFrames: frames.slice(-5)}));
    const colorOnly = scenario === 'color-quickstart';
    assert.deepEqual(frames.filter(frame => frame.ack[0]).map(frame => frame.values[0]), colorOnly ? [] : [0xd2]);
    for (const [index, frame] of frames.entries()) {
        assert.ok(frame.stop !== undefined || frames[index + 1]?.repeated);
        if (frame.values[0] === 0xd2) continue;
        const expected = frame.values.map(() => 0);
        if (frame.values[0] & 1) expected[expected.length - 1] = 1;
        assert.deepEqual(frame.ack, expected, JSON.stringify(frame));
    }
    const writes = [[0x52, 0x80, 1], [0x52, 0x81, 0xc0], [0x52, 0x8f, 0], [0x52, 0x80, 3]];
    if (!colorOnly) writes.push([0xd0, 0x6b, 1], [0xd0, 0x1b, 0], [0xd0, 0x1c, 0], [0x20, 0, 0, 0]);
    for (const values of writes)
        assert.ok(frames.some(frame => JSON.stringify(frame.values) === JSON.stringify(values)), JSON.stringify(values));
    function transfer(address, register, expected) {
        const i = frames.findIndex(frame => frame.values.length === 2 &&
            frame.values[0] === 2 * address && frame.values[1] === register);
        assert.ok(i >= 0);
        const read = frames[i + 1];
        assert.equal(read.repeated, true);
        assert.deepEqual(read.values, [2 * address + 1, ...expected]);
        return read;
    }
    const stopAfter = bytes => frames.find(frame =>
        frame.values.length === bytes.length && bytes.every((value, i) => value === frame.values[i])).stop;
    const startOf = (address, register) => frames.find(frame =>
        frame.values.length === 2 && frame.values[0] === 2 * address && frame.values[1] === register).start;
    const colorWarmupUs = startOf(0x29, 0x93) - stopAfter([0x52, 0x80, 3]);
    transfer(0x29, 0xb4, [80, 195, 0, 1, 11, 118, 255, 255]);
    if (colorOnly) {
        assert.equal(frames.length, 10);
        assert.ok(colorWarmupUs >= 180000);
        return {scenario, frames: frames.length, colorWarmupUs, clearCounts: 50000};
    }

    const warmupUs = [
        colorWarmupUs,
        startOf(0x68, 0x3b) - stopAfter([0xd0, 0x1c, 0]),
        startOf(0x10, 4) - stopAfter([0x20, 0, 0, 0])
    ];
    assert.ok(warmupUs.every((value, i) => value >= [180000, 100000, 110000][i]), JSON.stringify(warmupUs));

    transfer(0x40, 1, [0xfb, 0x1e]);
    transfer(0x40, 2, [0x25, 0x82]);
    transfer(0x68, 0x3b, [0x10, 0, 0xe0, 0, 0x40, 0, 0x4f, 0xb0, 0xf5, 0xc4, 0x19, 0x96, 0, 0]);
    transfer(0x10, 4, [0x40, 0x9c]);
    transfer(0x10, 5, [0, 0x64]);

    const gasIndex = frames.findIndex(frame => frame.values[0] === 0xb0);
    assert.ok(gasIndex >= 0);
    const gasCommand = frames[gasIndex], gasRead = frames[gasIndex + 1];
    assert.deepEqual(gasCommand.values, [0xb0, 0x20, 0x50]);
    assert.equal(gasRead.repeated, false);
    assert.ok(gasRead.start - gasCommand.stop >= 25000);
    assert.deepEqual(gasRead.values, [0xb1, 0x26, 0, 7, 0x1a, 0, 1]);

    let lastClockEdge;
    const clockRises = [];
    for (const edge of trace) {
        if (lastClockEdge?.scl === edge.scl) continue;
        if (lastClockEdge) {
            assert.ok(edge.time - lastClockEdge.time >= (lastClockEdge.scl ? 4 : 4.7));
            if (edge.scl) clockRises.push(edge.time);
        }
        lastClockEdge = edge;
    }
    const lightPeriods = [];
    for (const [index, frame] of frames.entries()) {
        if (frame.values[0] !== 0x20 && frame.values[0] !== 0x21) continue;
        // Count the address and data clocks, including their ACK bits. A
        // rising edge for STOP or repeated START belongs to neither byte.
        const end = frame.stop ?? frames[index + 1].start;
        const expectedClocks = frame.values.length * 9;
        const rises = clockRises.filter(time => time > frame.start && time < end).slice(0, expectedClocks);
        assert.equal(rises.length, expectedClocks);
        for (let i = 1; i < rises.length; ++i) lightPeriods.push(rises[i] - rises[i - 1]);
    }
    assert.ok(lightPeriods.length > 10);
    assert.ok(lightPeriods.every(period => period >= 10 && period <= 100),
        `VEML7700 clock periods outside 10–100 µs: ${JSON.stringify(lightPeriods)}`);
    return {scenario, frames: frames.length, repeatedStarts: frames.filter(frame => frame.repeated).length,
        gasWaitUs: gasRead.start - gasCommand.stop,
        lightShortestClockUs: Math.min(...lightPeriods), lightLongestClockUs: Math.max(...lightPeriods)};
}

const results = [];
for (const scenario of requested.length ? requested : cases) results.push(await replay(scenario));
if (results[0]?.scenario === 'cold-boot-1' && results[1]?.scenario === 'cold-boot-2')
    assert.deepEqual(results[0], {...results[1], scenario: 'cold-boot-1'});
console.log(JSON.stringify(results, null, 2));
