#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {microbitWiredReplayFactory} from './lib/crisplib-microbit-wired-replay.mjs';
import {viaWiredReplayFactory} from './lib/crisplib-via-i2c-replay.mjs';
import {z80WiredReplayFactory} from './lib/crisplib-z80-i2c-replay.mjs';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';
import {avrWiredReplayFactory} from './lib/crisplib-avr-wired-replay.mjs';
import {stm32WiredReplayFactory} from './lib/crisplib-stm32-wired-replay.mjs';
import {picoWiredReplayFactory} from './lib/crisplib-pico-wired-replay.mjs';

const [platform, profile, path, ...requested] = process.argv.slice(2);
const avr = ['uno', 'nano'].includes(platform);
const microbit = platform === 'microbit-v2';
const via = ['eater', 'gpascal'].includes(platform);
const z80 = platform === 'z80';
const stc = platform === 'stc89';
const stm32 = ['stm32f030', 'stm32g030'].includes(platform);
const lessons = ['gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop'];
const continuous = profile === 'button-led' && !stc && !microbit;
if (!stc && !microbit) lessons.push('button-led');
assert.ok(path && (avr || via || z80 || stc || microbit || stm32 || ['pico', 'pico2'].includes(platform)) && lessons.includes(profile),
    'Usage: node scripts/verify-crisplib-basic-gpio.mjs BOARD LESSON FIRMWARE [CASE ...]');
const button = profile === 'gpio-input' || profile === 'gpio' || continuous;
const hasLed = profile !== 'gpio-input';
const cases = ['cold-boot-1', 'cold-boot-2', ...(button ? ['open-button'] : ['open-led']),
    ...(continuous ? ['open-led', 'power-off-pressed'] : [])];
assert.ok(requested.every(name => cases.includes(name)), 'Unknown replay case');
const family = avr ? 'avr' : via ? 'via' : platform === 'stm32f030' ? 'stm32' : platform;
const circuit = avr ? platform + '.json' : 'circuit.json';
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/native-examples/crisplib-' +
    family + '-' + (continuous ? 'gpio' : profile) + '/' + circuit, import.meta.url), 'utf8'));
const firmware = await readFile(path, avr || stc ? 'utf8' : undefined);
let replay;
if (avr) replay = avrWiredReplayFactory(firmware);
else if (via) replay = viaWiredReplayFactory(platform, firmware);
else if (z80) replay = z80WiredReplayFactory(firmware);
else if (stc) replay = (data, options) => replayStc89Wired(data, firmware, options);
else if (microbit) replay = await microbitWiredReplayFactory(firmware);
else if (stm32) replay = stm32WiredReplayFactory(platform, firmware);
else replay = await picoWiredReplayFactory(firmware, platform);
const input = via ? 'via1.PB5' : z80 ? 'buffer.1a3' : stc ? 'P1.0' : avr ? 'D2' : microbit ? 'P0' : stm32 ? 'PA2' : 'GP2';
const outputPin = via ? 'via1.PB3' : z80 ? 'latch.Q0' : stc ? 'P1.7' : avr ? 'D7' : microbit ? 'P16' : stm32 ? 'PA7' : 'GP13';
const controller = via ? 'via1' : z80 ? 'buffer' : stc ? 'MCU' : avr ? 'avr' : microbit ? 'mcu' : stm32 ? 'stm32' : 'pico';
// These VIA pulses include CPU time between exact counts of Timer 1 ticks.
const pwmToleranceMs = platform === 'gpascal' ? 8 : stc ? 5 : via || z80 ? 2 : 0.15;
const traceTimer = via && profile.startsWith('pwm');

async function run(scenario) {
    const data = structuredClone(fixture);
    const openButton = scenario === 'open-button';
    const openLed = scenario === 'open-led';
    const powerOffPressed = scenario === 'power-off-pressed';
    const wantedCycles = 3;
    const interactions = [];
    let presses = 0;
    if (openButton) data.wires = data.wires.filter(wire => wire.id !== controller + '-' + input.split('.').at(-1).toLowerCase() + '-button-a');
    if (openLed) data.wires = data.wires.filter(wire => wire.id !== 'ledR-b-led-anode');
    const events = {}, edges = [];
    let prior = 0;
    let armed = !stc;
    const timeMs = board => Number(board.getTime()) / 1e6;
    const {board, output, timerTicks} = await replay(data, {
        traceTimer,
        postCompleteMs: stc && (profile === 'pwm-stop' || profile === 'gpio-output') ? 30 : 0,
        requireInitialization: !z80,
        complete: openButton ? /^PRESS\r?\n/m : powerOffPressed ? /^RELEASE\r?\n/m :
            continuous ? /^(?:PRESS\r?\nPRESSED\r?\nRELEASE\r?\nRELEASED\r?\n){3}PRESS\r?\n/m :
                /^GPIO[ -](?:OK|ERROR)\r?\n/m,
        deadlineMs: continuous && !openButton ? (via || z80 ? 2000 : 1000) :
            via || stc ? (openButton ? 250 : 1000) : (openButton ? 90 : 500),
        wiredPins: [input, outputPin],
        outputs: [input, outputPin],
        inputs: [input, outputPin],
        runToDeadline: openButton || powerOffPressed,
        onSerialLine(board, line) {
            if (line === 'exit 0' || line === '\x04') return;
            events[line] = timeMs(board);
            if (continuous) interactions.push({line, time: events[line]});
            if (line === 'PRESS') {
                if (continuous && ++presses > wantedCycles) return;
                assert.equal(board.readPin(input), 1, 'The released input needs a pull-up');
                board.setControl('button', 1);
            }
            if (line === 'RELEASE') {
                if (!hasLed) assert.equal(board.readPin(input), 0, 'The closed switch pulls the input to ground');
                if (!powerOffPressed) board.setControl('button', 0);
            }
        },
        observe: board => name => {
            if (!hasLed || name.toUpperCase().split('.').at(-1) !== outputPin.split('.').at(-1)) return;
            const level = board.readPin(outputPin);
            // STC89 releases Port 1 on reset. Begin the waveform after
            // GpioOutput configures the LED drive low.
            if (!armed) {
                if (!level) armed = true;
                return;
            }
            if (level === prior) return;
            const current = -board.branchCurrent('led', 'anode');
            const lit = current > 0.0005;
            assert.equal(lit, Boolean(level && !openLed), 'The LED branch must follow the GPIO drive');
            edges.push({level, time: timeMs(board), lit});
            prior = level;
        }
    });
    const serialText = stc ? output.replace(/(?:\x00|\x10\xed)+$/, '') : output;
    const lines = serialText.trim().split(/\r?\n/).filter(line => line && line !== 'exit 0' && line !== '\x04');
    if (openButton) {
        assert.deepEqual(lines, ['PRESS']);
        assert.ok(!output.includes('\x04'), 'Firmware must keep waiting for the open button');
        assert.deepEqual(edges, []);
        assert.equal(board.readPin(input), 1);
        return {output, edges, events};
    }
    if (continuous) {
        if (powerOffPressed) {
            assert.deepEqual(lines, ['PRESS', 'PRESSED', 'RELEASE'], output);
            assert.deepEqual(edges.map(edge => edge.level), [1]);
            assert.ok(-board.branchCurrent('led', 'anode') > 0.0005);
            board.setPower(false);
            assert.ok(Math.abs(board.branchCurrent('led', 'anode')) < 0.00001);
            return {output, edges, poweredOff: true};
        }
        const eventsPerCycle = ['PRESS', 'PRESSED', 'RELEASE', 'RELEASED'];
        assert.deepEqual(lines, [...Array.from({length: wantedCycles}, () => eventsPerCycle).flat(), 'PRESS'], output);
        assert.deepEqual(edges.map(edge => edge.level), Array.from({length: wantedCycles}, () => [1, 0]).flat());
        for (let cycle = 0; cycle < wantedCycles; cycle++) {
            const [press, pressed, release, released] = interactions.slice(cycle * 4, cycle * 4 + 4);
            assert.ok(pressed.time - press.time >= 7.9);
            assert.ok(released.time - release.time >= 7.9);
        }
        return {output, edges, interactions};
    }
    assert.match(output, /^GPIO[ -]OK\r?\n/m);
    const levels = edges.map(({level}) => level);
    if (button) {
        assert.deepEqual(lines, ['PRESS', 'PRESSED', 'RELEASE', 'RELEASED', output.includes('GPIO-OK') ?
            'GPIO-OK' : 'GPIO OK']);
        if (hasLed) {
            assert.deepEqual(levels, [1, 0]);
            assert.ok(events.PRESSED - events.PRESS >= 7.9);
            assert.ok(events.RELEASED - events.RELEASE >= 7.9);
            if (via || z80) {
                assert.ok(edges[0].time - events.PRESS >= 7.9);
                assert.ok(edges[1].time - events.RELEASE >= 7.9);
            }
        }
    } else if (profile === 'gpio-output') {
        assert.deepEqual(levels, [1, 0, 1]);
        const [on, off, final] = edges.map(edge => edge.time);
        assert.ok(off - on >= 79.9 && final - off >= 79.9);
        assert.equal(board.readPin(outputPin), 1);
    } else {
        const widths = profile === 'pwm' ? [20, 20, 60, 60] : [40, 40, 40];
        assert.deepEqual(levels, widths.flatMap(() => [1, 0]));
        if (traceTimer) {
            const expected = widths.flatMap(width => [width, 80 - width]);
            if (profile === 'pwm-stop') expected.push(80);
            assert.deepEqual(timerTicks, expected);
        }
        for (const [index, width] of widths.entries()) {
            const rise = edges[2 * index].time;
            const fall = edges[2 * index + 1].time;
            assert.ok(Math.abs(fall - rise - width) < pwmToleranceMs, JSON.stringify(edges));
            // Each blocking call starts a new train. The language can do work
            // between trains without changing the configured 80 ms period.
            if (index && width === widths[index - 1])
                assert.ok(Math.abs(rise - edges[2 * index - 2].time - 80) < pwmToleranceMs, JSON.stringify(edges));
        }
        assert.equal(board.readPin(outputPin), 0);
        if (profile === 'pwm-stop') assert.ok(timeMs(board) - edges.at(-1).time >= 79.9);
    }
    return traceTimer ? {output, edges, events, timerTicks} : {output, edges, events};
}

const results = {};
for (const scenario of requested.length ? requested : cases) results[scenario] = await run(scenario);
if (results['cold-boot-1'] && results['cold-boot-2'])
    assert.deepEqual(results['cold-boot-1'], results['cold-boot-2']);
console.log(JSON.stringify({platform, profile, results}));
