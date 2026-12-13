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
import {parseUF2, FLASH_BASE} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [profile, path] = process.argv.slice(2);
assert.ok(['uno', 'nano', 'pico'].includes(profile) && path,
    'Usage: node scripts/verify-crisplib-gpio-peripherals.mjs uno|nano|pico FIRMWARE');
const pico = profile === 'pico';
const firmware = await readFile(path);
const image = pico ? parseUF2(firmware) : {image: parseIntelHex(firmware.toString('utf8'))};
if (pico) assert.equal(image.base, FLASH_BASE);
const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const fixtureName = pico ? 'crisplib-pico-gpio-peripherals/circuit.json' :
    'crisplib-avr-gpio-peripherals/' + profile + '.json';
const fixture = JSON.parse(await readFile(new URL(fixtureName, root), 'utf8'));
const controller = pico ? 'pico' : 'avr';
const pinFor = number => pico ? 'gp' + number : number >= 14 ? 'a' + (number - 14) : 'd' + number;
const referenceVolts = pico ? 3.3 : 5;
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay({badInput = false, badMiso = false, changeInputs = true} = {}) {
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
    const model = Circuit.fromJSON(data);
    assert.equal(model.netlistError, null);
    const {board} = model;
    const adapter = pico ? createRp2040jsAdapter() :
        createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program: image.image});
    if (pico) adapter.bootFromFlash(image.image);
    const rows = new Set([2, 3, 4, 5].map(pinFor));
    const wired = new Set(data.wires.flatMap(({from, to}) => [from, to])
        .filter(end => end.part === controller).map(end => end.terminal));
    const patterns = [], patternTimes = [], sampledRows = [], adcCodes = [], volts = [], inputBits = [];
    const modes = new Map();
    let lastLatch = 0, lastSample = false, output = '', changed = false, loadHigh = false, clkHigh = false;
    const qualifiedPin = pin => controller + '.' + pin.toLowerCase();
    const read = pin => board.readPin(qualifiedPin(pin));
    const ch0 = board.nets.find(net => net.terminals.some(end => end.part === 'adc' && end.terminal === 'ch0')).id;
    const reference = board.nets.find(net => net.terminals.some(end => end.part === 'adc' && end.terminal === 'vref')).id;
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    board.setPower(true);
    adapter.attachBoard({
        advanceTo: time => board.advanceTo(time),
        dueDeviceDeadline: time => board.dueDeviceDeadline(time),
        readPin: read,
        setPin(name, mode, high) {
            const pin = name.toLowerCase();
            if (!wired.has(pin)) return;
            board.setPin(qualifiedPin(pin), mode, high);
            const previousMode = modes.get(pin);
            modes.set(pin, mode);
            if (pin === pinFor(10) && mode === 'pushpull' && high && !loadHigh) {
                loadHigh = true;
                inputBits.push(read(pinFor(18)));
            }
            if (pin === pinFor(7)) {
                if (loadHigh && high && !clkHigh && inputBits.length < 8) inputBits.push(read(pinFor(18)));
                clkHigh = high;
            }
            if (rows.has(pin) && mode === 'pushpull' && mode !== previousMode) {
                assert.equal(high, false, 'A selected keypad row must pull low');
                assert.equal(board.getPinStates().filter(state =>
                    rows.has(state.pin.toLowerCase().replace(controller + '.', '')) && state.mode === 'pushpull').length, 1);
                sampledRows.push(pin);
            }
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
    });
    for (let ms = 0; ms < (pico ? 900 : 450); ms++) {
        adapter.advanceNs(1_000_000);
        board.advanceTo(adapter.timeNs());
        // Change stimuli after the first conversion while the guest waits.
        if (adcCodes.length === 1 && !changed && changeInputs) {
            board.setPartParam('keypad', 'pressed', -1);
            board.setTemperature(-10);
            changed = true;
        }
        if (/^BUS[ -](?:OK|ERROR(?:[ -].*)?)\r?\n/m.test(output)) break;
    }
    const receipt = {output, patterns, patternTimes, inputBits, sampledRows, adcCodes, volts};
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
        assert.ok([232, 233].includes(adcCodes[0]));
        return receipt;
    }
    assert.match(output, /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
    assert.deepEqual(patterns, [[165, 165], [119, 119], [0, 0]]);
    assert.ok(patternTimes[1] - patternTimes[0] >= 99 && patternTimes[2] - patternTimes[1] >= 99, JSON.stringify(receipt));
    assert.equal(/^LIVE[ -]OK\r?\n/m.test(output), changeInputs);
    assert.deepEqual(sampledRows, [...rows, ...rows]);
    assert.ok((pico ? [232, 233] : [153]).includes(adcCodes[0]), JSON.stringify(receipt));
    assert.deepEqual(adcCodes, [adcCodes[0], changeInputs ? (pico ? 124 : 82) : adcCodes[0]]);
    for (const [v, wanted] of volts.map(([input, ref], i) => [[input, ref], [i && changeInputs ? 0.4 : 0.75, referenceVolts]]))
        assert.ok(v.every((value, i) => Math.abs(value - wanted[i]) < 0.001), JSON.stringify(volts));
    const rowStates = board.getPinStates().filter(state => rows.has(state.pin.toLowerCase().replace(controller + '.', '')));
    assert.equal(rowStates.length, 4);
    assert.ok(rowStates.every(state => state.mode === 'input'));
    return receipt;
}

const coldBoot = replay();
assert.deepEqual(replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, gallery: replay({changeInputs: false}),
    wrongInput: replay({badInput: true}), ...(pico ? {groundedMiso: replay({badMiso: true, changeInputs: false})} : {})}));
