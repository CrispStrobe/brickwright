#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createAvr8jsAdapter} from 'bw-board/avr8js-adapter.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {createDebugTarget} from 'bw-board/debug-target-factory.js';
import {labwiredFirmwareImage} from '../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {parseUF2, FLASH_BASE} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [profile, path, scenario = 'gpio-peripherals'] = process.argv.slice(2);
const microbit = profile === 'microbit-v2';
const stm32 = profile === 'stm32f030' || profile === 'stm32g030';
assert.ok(path && (microbit || stm32 || ['uno', 'nano', 'pico'].includes(profile)) &&
    (scenario === 'gpio-peripherals' || (stm32 && scenario === 'keypad')),
    'Usage: node scripts/verify-crisplib-gpio-peripherals.mjs uno|nano|pico|stm32f030|stm32g030|microbit-v2 FIRMWARE [keypad]');
const pico = profile === 'pico';
const f030 = profile === 'stm32f030';
const logic = scenario !== 'keypad';
const keypad = (!stm32 && !microbit) || !logic;
const firmware = await readFile(path);
const image = stm32 ? {image: new Uint8Array(firmware)} :
    microbit ? labwiredFirmwareImage({text: firmware.toString('utf8')}, 'microbit_v2') :
    pico ? parseUF2(firmware) : {image: parseIntelHex(firmware.toString('utf8'))};
if (pico) assert.equal(image.base, FLASH_BASE);
if (stm32) {
    assert.equal(firmware.readUInt32LE(0), f030 ? 0x20001000 : 0x20002000);
    assert.ok(firmware.length <= (f030 ? 16384 : 32768));
}
const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const fixtureName = microbit ? 'crisplib-microbit-v2-gpio-peripherals/circuit.json' : stm32 ? `crisplib-${f030 ? 'stm32' : profile}-${scenario}/circuit.json` :
    pico ? 'crisplib-pico-gpio-peripherals/circuit.json' : `crisplib-avr-gpio-peripherals/${profile}.json`;
const fixture = JSON.parse(await readFile(new URL(fixtureName, root), 'utf8'));
const controller = microbit ? 'mcu' : stm32 ? 'stm32' : pico ? 'pico' : 'avr';
const pinFor = number => stm32 ? 'pa' + number : pico ? 'gp' + number :
    number >= 14 ? 'a' + (number - 14) : 'd' + number;
const load = microbit ? 'p8' : pinFor(stm32 ? 5 : 10);
const serial = microbit ? 'p2' : pinFor(stm32 ? 7 : 18);
const clock = microbit ? 'p13' : pinFor(stm32 ? 2 : 7);
const referenceVolts = pico || stm32 || microbit ? 3.3 : 5;
const warmCodes = referenceVolts === 3.3 ? [232, 233] : [153];
const coldCode = referenceVolts === 3.3 ? 124 : 82;
const labwiredRoot = new URL('../packages/scratch-gui/static/labwired/', import.meta.url);
const wasm = microbit ? await import(new URL('labwired_wasm.js', labwiredRoot)) : null;
if (wasm) wasm.initSync({module: await readFile(new URL('labwired_wasm_bg.wasm', labwiredRoot))});
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

async function replay({badInput = false, badMiso = false, shortKey = false, changeInputs = true} = {}) {
    const data = structuredClone(fixture);
    if (badInput) {
        const jumper = data.wires.find(({to}) => to.part === 'inputShift' && to.terminal === 'h');
        jumper.from = {part: 'GND', terminal: 'gnd'};
    }
    if (badMiso) {
        const miso = data.wires.find(({from, to}) => [from, to]
            .some(end => end.part === 'adc' && end.terminal === 'dout'));
        const side = miso.from.part === 'adc' ? 'from' : 'to';
        miso[side] = {part: 'GND', terminal: 'gnd'};
    }
    if (shortKey) {
        data.parts.push({id: 'shortKey', kind: 'resistor', x: 700, y: 200, terminals: ['a', 'b'],
            params: {ohms: 1}});
        data.wires.push(
            {from: {part: 'keypad', terminal: 'r0'}, to: {part: 'shortKey', terminal: 'a'}},
            {from: {part: 'keypad', terminal: 'c0'}, to: {part: 'shortKey', terminal: 'b'}});
    }
    const model = Circuit.fromJSON(data);
    assert.equal(model.netlistError, null);
    const {board} = model;
    const labwired = microbit ? await createDebugTarget('labwired', {
        wasm, board, firmware: image.image, firmwareAddress: image.address, chipKind: 'microbit_v2'
    }) : null;
    const adapter = labwired?.adapter ?? (stm32 ? (f030 ? createStm32F0Adapter : createStm32G0Adapter)({program: image.image}) :
        pico ? createRp2040jsAdapter() :
        createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program: image.image}));
    if (pico) adapter.bootFromFlash(image.image);
    const rows = new Set(keypad ? (stm32 ? [0, 1, 2, 3] : [2, 3, 4, 5]).map(pinFor) : []);
    const wired = new Set(data.wires.flatMap(({from, to}) => [from, to])
        .filter(end => end.part === controller).map(end => end.terminal));
    const patterns = [], patternTimes = [], sampledRows = [], adcCodes = [], volts = [], inputBits = [];
    const modes = new Map();
    let lastLatch = 0, lastSample = false, output = '', changed = false, loadHigh = false, clkHigh = false;
    const localPin = pin => pin.toLowerCase().replace(controller + '.', '');
    const qualifiedPin = pin => microbit ? localPin(pin) : controller + '.' + localPin(pin);
    const read = pin => board.readPin(qualifiedPin(pin));
    const adcNet = terminal => board.nets.find(net => net.terminals.some(end => end.part === 'adc' && end.terminal === terminal))?.id;
    const ch0 = adcNet('ch0');
    const reference = adcNet('vref');
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    board.setPower(true);
    const setBoardPin = board.setPin.bind(board);
    const circuitPins = {
        advanceTo: time => board.advanceTo(time),
        dueDeviceDeadline: time => board.dueDeviceDeadline(time),
        readPin: read,
        setPin(name, mode, high) {
            const pin = localPin(name);
            if (!wired.has(pin)) return;
            setBoardPin(qualifiedPin(pin), mode, high);
            const previousMode = modes.get(pin);
            modes.set(pin, mode);
            if (logic && pin === load && mode === 'pushpull' && high && !loadHigh) {
                loadHigh = true;
                inputBits.push(read(serial));
            }
            if (logic && pin === clock) {
                if (loadHigh && high && !clkHigh && inputBits.length < 8) inputBits.push(read(serial));
                clkHigh = high;
            }
            if (rows.has(pin) && mode === 'pushpull' && mode !== previousMode) {
                assert.equal(high, false, 'A selected keypad row must pull low');
                assert.equal(board.getPinStates().filter(state =>
                    rows.has(localPin(state.pin)) && state.mode === 'pushpull').length, 1);
                sampledRows.push(pin);
            }
            if (!logic) return;
            const latch = board.getDeviceState('shift').latchReg;
            if (latch !== lastLatch) {
                lastLatch = latch;
                let lit = 0;
                for (let bit = 0; bit < 8; bit++)
                    if (-board.branchCurrent('led' + bit, 'anode') > 0.0005) lit |= 1 << bit;
                patterns.push([latch, lit]);
                patternTimes.push(Number(board.getTime()) / 1e6);
            }
            const adc = board.getDeviceState('adc');
            if (!adc._haveCfg) lastSample = false;
            if (adc._haveCfg && adc._pos >= 2 && !lastSample) {
                adcCodes.push(adc._result);
                volts.push([board.nodeVoltage(ch0), board.nodeVoltage(reference)]);
                lastSample = true;
            }
        }
    };
    if (labwired) {
        assert.deepEqual(labwired.refusals, []);
        assert.ok(adapter.maxBatchCycles, 'The fixture needs bounded GPIO feedback');
        board.setPin = circuitPins.setPin;
        labwired.target.run();
    } else adapter.attachBoard(circuitPins);
    const step = microbit ? 2 : 1;
    try {
        for (let ms = 0; ms < (pico ? 900 : 450); ms += step) {
            if (labwired) labwired.target.runFor(step * 1_000_000);
            else adapter.advanceNs(step * 1_000_000);
            board.advanceTo(adapter.timeNs());
            // Change stimuli after the first conversion while the guest waits.
            if ((logic ? adcCodes.length === 1 : sampledRows.length === 4) && !changed && changeInputs) {
                if (keypad) board.setPartParam('keypad', 'pressed', -1);
                if (logic) board.setTemperature(-10);
                changed = true;
            }
            if (/^BUS[ -](?:OK|ERROR(?:[ -].*)?)\r?\n/m.test(output)) break;
        }
    } finally {
        if (labwired) adapter.sim.free();
    }
    const receipt = {output, patterns, patternTimes, inputBits, sampledRows, adcCodes, volts};
    if (keypad && !badInput && !badMiso) {
        const rowStates = board.getPinStates().filter(state => rows.has(localPin(state.pin)));
        assert.equal(rowStates.length, 4);
        assert.ok(rowStates.every(state => state.mode === 'input'));
    }
    if (shortKey) {
        assert.match(output, /^BUS[ -]ERROR/m, JSON.stringify(receipt));
        assert.deepEqual(sampledRows, [...rows]);
        return receipt;
    }
    if (!logic) {
        assert.match(output, /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
        assert.equal(/^LIVE[ -]OK\r?\n/m.test(output), changeInputs, JSON.stringify(receipt));
        assert.deepEqual(sampledRows, [...rows, ...rows]);
        return receipt;
    }
    assert.deepEqual(inputBits, [badInput ? 0 : 1, 0, 1, 0, 0, 1, 0, 1]);
    if (badInput) {
        assert.match(output, /^BUS[ -]ERROR/m, JSON.stringify(receipt));
        assert.deepEqual(adcCodes, []);
        assert.deepEqual(patterns, [[165, 165]]);
        return receipt;
    }
    if (badMiso) {
        assert.match(output, /^BUS[ -]ERROR/m, JSON.stringify(receipt));
        assert.deepEqual(patterns, [[165, 165], [119, 119], [0, 0]]);
        assert.equal(adcCodes.length, 1);
        assert.ok(warmCodes.includes(adcCodes[0]));
        return receipt;
    }
    assert.match(output, /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
    assert.deepEqual(patterns, [[165, 165], [119, 119], [0, 0]]);
    assert.ok(patternTimes[1] - patternTimes[0] >= 99 && patternTimes[2] - patternTimes[1] >= 99, JSON.stringify(receipt));
    assert.equal(/^LIVE[ -]OK\r?\n/m.test(output), changeInputs);
    if (keypad) assert.deepEqual(sampledRows, [...rows, ...rows]);
    assert.ok(warmCodes.includes(adcCodes[0]), JSON.stringify(receipt));
    assert.deepEqual(adcCodes, [adcCodes[0], changeInputs ? coldCode : adcCodes[0]]);
    for (const [v, wanted] of volts.map(([input, ref], i) => [[input, ref], [i && changeInputs ? 0.4 : 0.75, referenceVolts]]))
        assert.ok(v.every((value, i) => Math.abs(value - wanted[i]) < 0.001), JSON.stringify(volts));
    return receipt;
}

const coldBoot = await replay();
assert.deepEqual(await replay(), coldBoot);
const gallery = await replay({changeInputs: false});
console.log(JSON.stringify({profile, scenario, coldBoot, gallery,
    ...(logic ? {wrongInput: await replay({badInput: true})} : {shortedKey: await replay({shortKey: true, changeInputs: false})}),
    ...(logic && (pico || stm32 || microbit) ? {groundedMiso: await replay({badMiso: true, changeInputs: false})} : {})
}));
