#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {picoWiredReplayFactory} from './lib/crisplib-pico-wired-replay.mjs';

const [platform, profile, path, ...requested] = process.argv.slice(2);
const variants = {'74hc595': [], '74hc165': ['wrong-input'], 'seven-segment': [],
    tmp36: ['live', 'missing-miso'], keypad: ['live', 'wrong-key']};
assert.ok(path && ['pico', 'pico2'].includes(platform) && Object.hasOwn(variants, profile),
    'Usage: node scripts/verify-crisplib-pico-gpio-devices.mjs BOARD DEVICE FIRMWARE [CASE ...]');
const cases = ['cold-boot-1', 'cold-boot-2', ...variants[profile]];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-' +
    platform + '-' + profile + '/circuit.json', import.meta.url), 'utf8'));
const replay = await picoWiredReplayFactory(await readFile(path), platform);
const ground = {part: 'GND', terminal: 'gnd'};
const rows = ['gp2', 'gp3', 'gp4', 'gp5'];
const columns = ['GP14', 'GP15', 'GP16', 'GP17'];

async function run(scenario) {
    const data = structuredClone(fixture);
    const wrongInput = scenario === 'wrong-input';
    const missingMiso = scenario === 'missing-miso';
    const wrongKey = scenario === 'wrong-key';
    const live = scenario === 'live';
    if (wrongInput) data.wires.find(({to}) => to.part === 'inputShift' && to.terminal === 'h').from = ground;
    if (missingMiso) {
        const wire = data.wires.find(({from, to}) => [from, to].some(end => end.part === 'adc' && end.terminal === 'dout'));
        wire[wire.from.part === 'adc' ? 'from' : 'to'] = ground;
    }
    const shiftsOut = profile === '74hc595' || profile === 'seven-segment';
    const patterns = [], times = [], bits = [], samples = [], scanned = [], columnMasks = [];
    const drivenRows = new Set();
    let lastLatch = 0, loaded = false, clockHigh = false, loadLow = false, sampled = false, changed = false;
    const complete = /^BUS[ -](?:OK|ERROR)\r?\n/m;
    const {board, output} = await replay(data, {complete, deadlineMs: 600, configure: board => {
        if (wrongKey) board.setPartParam('keypad', 'pressed', 0);
    }, observe: board => {
        const net = terminal => board.nets.find(item =>
            item.terminals.some(end => end.part === 'adc' && end.terminal === terminal))?.id;
        const adcInput = net('ch0');
        const adcRef = net('vref');
        return (name, mode, high) => {
            const pin = name.toLowerCase().replace(/^pico\./, '');
            if (shiftsOut) {
                const latch = board.getDeviceState('shift').latchReg;
                if (latch === lastLatch) return;
                lastLatch = latch;
                let lit = 0;
                for (let bit = 0; bit < 8; bit++)
                    if (Math.abs(board.branchCurrent('r' + bit, 'a')) > 0.0005) lit |= 1 << bit;
                patterns.push([latch, lit]);
                times.push(Number(board.getTime()) / 1e6);
            }
            if (profile === '74hc165') {
                if (pin === 'gp10' && !high && mode === 'pushpull') loadLow = true;
                if (pin === 'gp10' && high && !loaded && loadLow) {
                    loaded = true;
                    bits.push(board.readPin('GP18'));
                }
                if (pin === 'gp7') {
                    if (loaded && high && !clockHigh && bits.length < 8) bits.push(board.readPin('GP18'));
                    clockHigh = high;
                }
            }
            if (profile === 'tmp36') {
                const adc = board.getDeviceState('adc');
                if (!adc._haveCfg) sampled = false;
                if (adc._haveCfg && adc._pos >= 2 && !sampled) {
                    samples.push([adc._result, board.nodeVoltage(adcInput), board.nodeVoltage(adcRef)]);
                    sampled = true;
                }
                if (live && !changed && samples.length === 1 && board.readPin('GP13')) {
                    board.setTemperature(-10);
                    changed = true;
                }
            }
            if (profile === 'keypad' && rows.includes(pin)) {
                if (mode === 'pushpull') {
                    assert.equal(high, false, 'A selected keypad row must pull low');
                    if (!drivenRows.has(pin)) {
                        scanned.push(pin);
                        columnMasks.push(columns.reduce((mask, column, index) =>
                            mask | (board.readPin(column) ? 0 : 1 << index), 0));
                    }
                    drivenRows.add(pin);
                    assert.equal(drivenRows.size, 1, 'Only the selected row may drive');
                } else {
                    drivenRows.delete(pin);
                    if (live && !changed && scanned.length === 4 && !drivenRows.size) {
                        board.setPartParam('keypad', 'pressed', -1);
                        changed = true;
                    }
                }
            }
        };
    }});
    const result = output.match(complete)[0].trim().replace('-', ' ');
    assert.equal(result, wrongInput || missingMiso || wrongKey ? 'BUS ERROR' : 'BUS OK');
    if (profile === '74hc595') assert.deepEqual(patterns, [[165, 165]]);
    if (profile === 'seven-segment') {
        assert.deepEqual(patterns, [[119, 119], [0, 0], [119, 119]]);
        assert.ok(times[1] - times[0] >= 99, JSON.stringify(times));
    }
    if (profile === '74hc165') assert.deepEqual(bits, [wrongInput ? 0 : 1, 0, 1, 0, 0, 1, 0, 1]);
    if (profile === 'tmp36') {
        assert.ok([232, 233].includes(samples[0]?.[0]), JSON.stringify(samples));
        assert.deepEqual(samples.map(([value]) => value),
            missingMiso ? [samples[0][0]] : [samples[0][0], live ? 124 : samples[0][0]]);
        for (const [index, [, volts, ref]] of samples.entries()) {
            assert.ok(Math.abs(volts - (live && index === 1 ? 0.4 : 0.75)) < 0.001, JSON.stringify(samples));
            assert.ok(Math.abs(ref - 3.3) < 0.001, JSON.stringify(samples));
        }
    }
    if (profile === 'keypad') {
        assert.deepEqual(scanned, wrongKey ? rows : [...rows, ...rows]);
        assert.deepEqual(columnMasks, wrongKey ? [1, 0, 0, 0] :
            [0, 0, 2, 0, 0, 0, live ? 0 : 2, 0]);
        assert.equal(drivenRows.size, 0);
        const rowStates = board.getPinStates().filter(({pin}) => rows.includes(pin.toLowerCase().replace(/^pico\./, '')));
        assert.equal(rowStates.length, 4);
        assert.ok(rowStates.every(({mode}) => mode === 'input'));
    }
    return {result, output, patterns, bits, samples, scanned, columnMasks};
}

const results = {};
for (const scenario of requested.length ? requested : cases) results[scenario] = await run(scenario);
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({platform, profile, results}));
