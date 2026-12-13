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
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [profile, path] = process.argv.slice(2);
assert.ok(['uno', 'nano'].includes(profile) && path,
    'Usage: node scripts/verify-crisplib-avr-gpio-peripherals.mjs uno|nano FIRMWARE.hex');
const program = parseIntelHex(await readFile(path, 'utf8'));
const root = new URL('../overlay/scratch-gui/native-examples/crisplib-avr-gpio-peripherals/', import.meta.url);
const fixture = JSON.parse(await readFile(new URL(profile + '.json', root), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay({badInput = false, changeInputs = true} = {}) {
    const data = structuredClone(fixture);
    if (badInput) {
        const jumper = data.wires.find(({to}) => to.part === 'inputShift' && to.terminal === 'h');
        jumper.from = {part: 'GND', terminal: 'gnd'};
    }
    const model = Circuit.fromJSON(data);
    assert.equal(model.netlistError, null);
    const {board} = model;
    const adapter = createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program});
    const rows = new Set(['d2', 'd3', 'd4', 'd5']);
    const wired = new Set(data.wires.flatMap(({from, to}) => [from, to])
        .filter(end => end.part === 'avr').map(end => end.terminal));
    const patterns = [], patternTimes = [], sampledRows = [], adcCodes = [], volts = [], inputBits = [];
    const modes = new Map();
    let lastLatch = 0, lastSample = false, output = '', changed = false, loadHigh = false, clkHigh = false;
    const read = pin => board.readPin('avr.' + pin.toLowerCase());
    const ch0 = board.nets.find(net => net.terminals.some(end => end.part === 'adc' && end.terminal === 'ch0')).id;
    const reference = board.nets.find(net => net.terminals.some(end => end.part === 'adc' && end.terminal === 'vref')).id;
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    board.setPower(true);
    adapter.attachBoard({
        advanceTo: time => board.advanceTo(time),
        readPin: read,
        setPin(name, mode, high) {
            const pin = name.toLowerCase();
            if (!wired.has(pin)) return;
            board.setPin('avr.' + pin, mode, high);
            const previousMode = modes.get(pin);
            modes.set(pin, mode);
            if (pin === 'd10' && mode === 'pushpull' && high && !loadHigh) {
                loadHigh = true;
                inputBits.push(read('a4'));
            }
            if (pin === 'd7') {
                if (loadHigh && high && !clkHigh && inputBits.length < 8) inputBits.push(read('a4'));
                clkHigh = high;
            }
            if (rows.has(pin) && mode === 'pushpull' && mode !== previousMode) {
                assert.equal(high, false, 'A selected keypad row must pull low');
                assert.equal(board.getPinStates().filter(state =>
                    rows.has(state.pin.toLowerCase().replace('avr.', '')) && state.mode === 'pushpull').length, 1);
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
    for (let ms = 0; ms < 450; ms++) {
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
    assert.match(output, /^BUS[ -]OK\r?\n/m, JSON.stringify(receipt));
    assert.deepEqual(patterns, [[165, 165], [119, 119], [0, 0]]);
    assert.ok(patternTimes[1] - patternTimes[0] >= 99 && patternTimes[2] - patternTimes[1] >= 99, JSON.stringify(receipt));
    assert.equal(/^LIVE[ -]OK\r?\n/m.test(output), changeInputs);
    assert.deepEqual(sampledRows, [...rows, ...rows]);
    assert.deepEqual(adcCodes, [153, changeInputs ? 82 : 153]);
    for (const [v, wanted] of volts.map(([input, ref], i) => [[input, ref], [i && changeInputs ? 0.4 : 0.75, 5]]))
        assert.ok(v.every((value, i) => Math.abs(value - wanted[i]) < 0.001), JSON.stringify(volts));
    const rowStates = board.getPinStates().filter(state => rows.has(state.pin.toLowerCase().replace('avr.', '')));
    assert.equal(rowStates.length, 4);
    assert.ok(rowStates.every(state => state.mode === 'input'));
    return receipt;
}

const coldBoot = replay();
assert.deepEqual(replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, gallery: replay({changeInputs: false}), wrongInput: replay({badInput: true})}));
