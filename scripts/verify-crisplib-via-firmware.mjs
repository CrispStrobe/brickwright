#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createM6502Adapter} from 'bw-board/m6502-adapter.js';
import {EATER6502, GPASCAL} from 'bw-board/m6502-machine.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [profile, path] = process.argv.slice(2);
const config = {eater: EATER6502, gpascal: GPASCAL}[profile];
assert.ok(config && path,
    'Usage: node scripts/verify-crisplib-via-firmware.mjs eater|gpascal FIRMWARE.rom');
const rom = await readFile(path);
assert.equal(rom.length, 32768);
const fixture = JSON.parse(await readFile(new URL(
    '../overlay/scratch-gui/static/code-examples/crisplib-via-gpio-motor-bench.json', import.meta.url), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay(timerFailure) {
    const circuit = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    board.setPower(true);
    const adapter = createM6502Adapter({config, rom});
    const via = adapter.machine.chips.via1;
    const motorStates = [], ledPulses = [], buttonEvents = [], waits = [];
    let output = '', ledRise, litCurrent, marker = false, fault = false;
    let maxVelocity = 0, minVelocity = 0;
    const pin = bit => 'via1.PB' + bit;
    const read = bit => board.readPin(pin(bit));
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
            return name === pin(5) ? board.readPin(name) : 1;
        },
        setPin(name, mode, high) {
            const now = board.getTime();
            const ms = Number(now) / 1e6;
            if (name === pin(4) && marker !== high) {
                marker = high;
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
    for (let ms = 0; ms < 5000; ++ms) {
        adapter.advanceNs(1_000_000);
        const speed = board.getDeviceState('motor').velocity;
        maxVelocity = Math.max(maxVelocity, speed);
        minVelocity = Math.min(minVelocity, speed);
        if (/VIA[ -](OK|ERROR)[^\n]*\n/.test(output)) break;
    }
    const observed = {output, ledPulses, motorStates, litCurrent, maxVelocity, minVelocity, timerTicks: waits.map(wait => wait.ticks)};
    assert.equal(read(3), 0, JSON.stringify(observed));
    assert.equal(read(2), 0, JSON.stringify(observed));
    if (timerFailure) {
        assert.ok(fault, JSON.stringify(observed));
        assert.match(output, /VIA[ -]ERROR/, JSON.stringify(observed));
        return observed;
    }
    assert.match(output, /VIA[ -]OK/, JSON.stringify(observed));
    assert.deepEqual(observed.timerTicks,
        [20, 30, 20, 20, 30, 20, 20, 20, 60, 20, 60, 20, 60, 20, 40, 200, 20, 220, 80]);
    assert.equal(read(5), 1);
    assert.ok(maxVelocity > 1 && minVelocity < -1, JSON.stringify(observed));
    assert.equal(motorStates.at(-1)[0], 0);
    assert.deepEqual(motorStates.filter(([state]) => state >= 4).map(([state]) => state), [6, 5, 4]);
    const assertDuration = (actual, ms, tolerance) =>
        assert.ok(Math.abs(actual - ms) <= tolerance, JSON.stringify(observed));
    for (const [command, durationMs] of [[6, 200], [5, 220], [4, 80]]) {
        const index = motorStates.findIndex(([state]) => state === command);
        assertDuration(motorStates[index + 1][1] - motorStates[index][1], durationMs, 80);
    }
    assert.equal(ledPulses.length, 5);
    for (const [i, expectedMs] of [20, 20, 20, 20, 40].entries())
        assertDuration(ledPulses[i][1], expectedMs, i === 0 ? 90 : 8);
    for (const i of [1, 2]) assertDuration(ledPulses[i + 1][0] - ledPulses[i][0], 80, 8);
    return observed;
}
const coldBoot = replay();
assert.deepEqual(replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot, pwmFault: replay('pwm'), motorFault: replay('motor')}, null, 2));
