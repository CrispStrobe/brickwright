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
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [profile, path, mode] = process.argv.slice(2);
const config = {eater: EATER6502, gpascal: GPASCAL}[profile];
const avr = profile === 'uno' || profile === 'nano';
const gallery = mode === '--gallery';
assert.ok(path && (config || (avr && gallery)) && (!mode || gallery),
    'Usage: node scripts/verify-crisplib-via-firmware.mjs eater|gpascal FIRMWARE.rom [--gallery] | uno|nano FIRMWARE.hex --gallery');
const rom = await readFile(path);
const program = avr ? parseIntelHex(rom.toString('utf8')) : undefined;
if (!avr) assert.equal(rom.length, 32768);
const file = !gallery ? 'static/code-examples/crisplib-via-gpio-motor-bench.json' :
    (avr ? `native-examples/crisplib-avr-gpio-motor/${profile}.json` :
        'native-examples/crisplib-via-gpio-motor/circuit.json');
const fixture = JSON.parse(await readFile(new URL('../overlay/scratch-gui/' + file, import.meta.url), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay(timerFailure, holdButton = false) {
    const circuit = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    board.setPower(true);
    const adapter = avr ? createAvr8jsAdapter({chip: 'atmega328p', clockHz: 16000000, program}) :
        createM6502Adapter({config, rom});
    const motorStates = [], ledPulses = [], buttonEvents = [], waits = [];
    let output = '', ledRise, litCurrent, marker = false, fault = false;
    let maxVelocity = 0, minVelocity = 0;
    const pin = bit => avr ? ['d5', 'd4', 'd9', 'd7', 'd3', 'd2'][bit] : 'via1.PB' + bit;
    const read = bit => board.readPin(pin(bit));
    if (avr) {
        for (const address of [0x84, 0x85]) {
            const readCounter = adapter.cpu.readHooks[address];
            adapter.cpu.readHooks[address] = register => fault ? 0 :
                (readCounter ? readCounter(register) : adapter.cpu.data[register]);
        }
    } else {
        const via = adapter.machine.chips.via1;
        const readRegister = via.read.bind(via);
        via.read = register => {
            const value = readRegister(register);
            return fault && register === 13 ? value & ~0x40 : value;
        };
        const writeRegister = via.write.bind(via);
        via.write = (register, value) => {
            writeRegister(register, value);
            if (register === 5) {
                assert.equal(via.t1l, 998);
                assert.equal(via.acr & 0xc0, 0x40);
                assert.equal(via.ier & 0x40, 0);
                waits.push({started: adapter.machine.cycles, ticks: 0});
            } else if (register === 13 && (value & 0x40)) {
                const wait = waits.at(-1);
                ++wait.ticks;
                const elapsed = adapter.machine.cycles - wait.started;
                assert.ok(elapsed >= wait.ticks * 1000 - 10 && elapsed < (wait.ticks + 1) * 1000,
                    `VIA T1 tick ${wait.ticks} occurred at cycle ${elapsed}`);
            }
        };
    }
    assert.equal(read(2), 0, 'Enable must stay low until firmware configures it');
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    adapter.attachBoard({
        advanceTo(now) {
            while (buttonEvents.length && buttonEvents[0][0] <= now) {
                const [at, closed] = buttonEvents.shift();
                board.advanceTo(at);
                board.setControl('button', closed);
            }
            board.advanceTo(now);
        },
        readPin(name) {
            return avr || name === pin(5) ? board.readPin(name) : 1;
        },
        setPin(name, mode, high) {
            if (avr) name = name.toLowerCase();
            const now = board.getTime();
            const ms = Number(now) / 1e6;
            if (name === pin(4) && marker !== high) {
                marker = high;
                if (!high && holdButton) return;
                buttonEvents.push([now + 2_000_000n, Number(high)],
                    [now + 4_000_000n, Number(!high)], [now + 6_000_000n, Number(high)]);
            }
            if (![pin(0), pin(1), pin(2), pin(3)].includes(name)) return;
            const prior = board.readPin(name);
            const enabled = read(2);
            board.setPin(name, mode, high);
            const level = board.readPin(name);
            if ((name === pin(0) || name === pin(1)) && prior !== level)
                assert.equal(enabled, 0, 'Direction changed while EN was high');
            if (name !== pin(3)) {
                const state = read(2) * 4 + read(1) * 2 + read(0);
                if (motorStates.at(-1)?.[0] !== state) motorStates.push([state, ms]);
                if (state === 6 && timerFailure === 'motor') fault = true;
            } else if (prior !== level) {
                if (level) {
                    const current = board.ledCurrents.get('led');
                    assert.ok(current > 0.0005, 'LED did not light under load');
                    litCurrent = current;
                    ledRise = ms;
                    if (ledPulses.length === 1 && timerFailure === 'pwm') fault = true;
                } else if (ledRise !== undefined) {
                    ledPulses.push([ledRise, ms - ledRise]);
                    ledRise = undefined;
                }
            }
        }
    });
    for (let ms = 0; ms < (holdButton ? 1000 : 5000); ++ms) {
        adapter.advanceNs(1_000_000);
        if (avr) board.advanceTo(adapter.timeNs());
        const speed = board.getDeviceState('motor').velocity;
        maxVelocity = Math.max(maxVelocity, speed);
        minVelocity = Math.min(minVelocity, speed);
        if (/(?:VIA|GPIO)[ -](OK|ERROR)[^\n]*\n/.test(output)) break;
    }
    const observed = {output, ledPulses, motorStates, litCurrent, maxVelocity, minVelocity, timerTicks: waits.map(wait => wait.ticks)};
    assert.equal(read(3), 0, JSON.stringify(observed));
    assert.equal(read(2), 0, JSON.stringify(observed));
    if (holdButton) {
        assert.match(output, /PRESS\r?\nRELEASE\r?\n/, JSON.stringify(observed));
        assert.deepEqual(motorStates.map(([state]) => state), [0], JSON.stringify(observed));
        assert.equal(ledPulses.length, 1, JSON.stringify(observed));
        return observed;
    }
    if (timerFailure) {
        assert.ok(fault, JSON.stringify(observed));
        assert.match(output, /(?:VIA|GPIO)[ -]ERROR/, JSON.stringify(observed));
        if (gallery) {
            assert.deepEqual(motorStates.filter(([state]) => state & 4).map(([state]) => state),
                timerFailure === 'motor' ? [6] : [], JSON.stringify(observed));
            if (timerFailure === 'motor') {
                const index = motorStates.findIndex(([state]) => state === 6);
                assert.ok(motorStates[index + 1][1] - motorStates[index][1] < (avr ? 10 : 80),
                    JSON.stringify(observed));
            }
        }
        return observed;
    }
    assert.match(output, /(?:VIA|GPIO)[ -]OK/, JSON.stringify(observed));
    if (!avr) {
        const expected = gallery ? [20, 20, 20, 20, 20, 20, 20, 20, 60, 20, 60, 20, 60, 20, 40, 200, 20, 220, 80] :
            [20, 30, 20, 20, 30, 20, 20, 20, 60, 20, 60, 20, 60, 20, 40, 200, 20, 220, 80];
        assert.deepEqual(observed.timerTicks, expected);
    }
    assert.equal(read(5), 1);
    assert.ok(maxVelocity > 1 && minVelocity < -1, JSON.stringify(observed));
    assert.equal(motorStates.at(-1)[0], 0);
    assert.deepEqual(motorStates.filter(([state]) => state >= 4).map(([state]) => state), [6, 5, 4]);
    const assertDuration = (actual, ms, tolerance) =>
        assert.ok(Math.abs(actual - ms) <= tolerance, JSON.stringify(observed));
    for (const [command, durationMs] of [[6, 200], [5, 220], [4, 80]]) {
        const index = motorStates.findIndex(([state]) => state === command);
        assertDuration(motorStates[index + 1][1] - motorStates[index][1], durationMs, avr ? 2 : 80);
    }
    assert.equal(ledPulses.length, 5);
    for (const [i, expectedMs] of [20, 20, 20, 20, 40].entries())
        assertDuration(ledPulses[i][1], expectedMs, avr ? 2 : i === 0 ? 90 : 8);
    for (const i of [1, 2]) assertDuration(ledPulses[i + 1][0] - ledPulses[i][0], 80, avr ? 2 : 8);
    return observed;
}
const coldBoot = replay();
assert.deepEqual(replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, pwmFault: replay('pwm'), motorFault: replay('motor'),
    ...(gallery ? {heldButton: replay(null, true)} : {})}, null, 2));
