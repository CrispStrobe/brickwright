#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {createStm32F0Adapter, createStm32G0Adapter} from 'bw-board/stm32-adapter.js';
import {parseUF2} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

import {pico2ReplayFactory} from './lib/crisplib-pico2-replay.mjs';

const [path, profile, consumer] = process.argv.slice(2);
const pico2 = profile === 'pico2';
const picoGallery = profile === 'pico';
const stm32g0 = profile === 'stm32g030';
const stm32 = profile === 'stm32f030' || stm32g0;
const stm32Fixture = stm32g0 ? 'stm32g030' : 'stm32';
const createStm32Adapter = stm32g0 ? createStm32G0Adapter : createStm32F0Adapter;
assert.ok(path && (!profile || picoGallery || stm32 || pico2) && (!consumer || (stm32 && consumer === 'logo')),
    'Usage: node scripts/verify-crisplib-gpio-motor-firmware.mjs FIRMWARE.uf2 [pico] | FIRMWARE.elf pico2 | FIRMWARE.bin stm32f030|stm32g030 [logo]');
// This interval spans several source-level calls, including a rejected
// command during forward motion. Compact Logo spends time checking them.
const motorTimingToleranceMs = consumer === 'logo' ? 3 : stm32 || pico2 ? 2 : 0.1;
const bytes = await readFile(path);
const {image, base} = pico2 ? {} : stm32 ? {image: new Uint8Array(bytes)} : parseUF2(bytes);
if (stm32) {
    assert.ok(bytes.length >= 8 && bytes.length <= (stm32g0 ? 32 : 16) * 1024);
    assert.equal(bytes.readUInt32LE(0), stm32g0 ? 0x20002000 : 0x20001000);
} else if (!pico2) {
    assert.equal(base, 0x10000000);
}
const fixturePath = stm32 ? `native-examples/crisplib-${stm32Fixture}-gpio-motor/circuit.json` :
    pico2 || picoGallery ? `native-examples/crisplib-${profile}-gpio-motor/circuit.json` :
        'static/code-examples/crisplib-pico-gpio-motor-bench.json';
const fixture = JSON.parse(await readFile(new URL(`../overlay/scratch-gui/${fixturePath}`, import.meta.url), 'utf8'));
const [button, led, enable, first, second, servo] = stm32 ?
    ['PA2', 'PA7', 'PA6', 'PA4', 'PA5', 'PA3'] : ['GP2', 'GP13', 'GP9', 'GP4', 'GP5'];
const wired = new Set([button, led, enable, first, second, ...(servo ? [servo] : [])]);
const createAdapter = () => stm32 ? createStm32Adapter({program: image}) : createRp2040jsAdapter();
const newPico2 = pico2 ? await pico2ReplayFactory(bytes) : null;
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

async function replay({resetDuringForward = false, holdButton = false} = {}) {
    const circuit = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    const motorStates = [], ledPulses = [], buttonEvents = [], servoPulses = [];
    const phases = {};
    let servoRise;
    const servoTargets = new Set();
    let output = '', ledRise;
    let resetting = false;
    let fastest = 0, slowest = 0, enableVoltage;
    const enableNet = board.nets.find(net => net.terminals.some(pin =>
        pin.part === 'bridge' && pin.terminal === 'en1')).id;

    async function attach(epoch) {
        function serial(byte, time) {
            output += String.fromCharCode(byte);
            if (byte !== 10) return;
            // gate-shapes-allow: the last serial line, not a path segment.
            const line = output.trimEnd().split(/\r?\n/).at(-1);
            const now = epoch + time;
            phases[line] = Number(now) / 1e6;
            if (line === 'PRESS' || (line === 'RELEASE' && !holdButton)) {
                const level = Number(line === 'PRESS');
                buttonEvents.push([now, level]);
                if (stm32 || pico2 || level) {
                    // Hold the rebound long enough for every native consumer
                    // to sample it, including Logo's call overhead.
                    buttonEvents.push([now + 6_000_000n, 1 - level],
                        [now + (stm32 || pico2 ? 14_000_000n : 10_000_000n), level]);
                }
            }
        }
        const pins = {
            advanceTo(t) {
                const absolute = epoch + t;
                while (buttonEvents.length && buttonEvents[0][0] <= absolute) {
                    const [at, level] = buttonEvents.shift();
                    if (at >= board.getTime()) board.advanceTo(at);
                    board.setControl('button', level);
                }
                board.advanceTo(absolute);
            },
            dueDeviceDeadline(t) {
                const absolute = epoch + t;
                return (buttonEvents.length && buttonEvents[0][0] <= absolute) || board.dueDeviceDeadline(absolute);
            },
            readPin(pin) { return wired.has(pin) ? board.readPin(pin) : 0; },
            setPin(pin, mode, high) {
                if (!wired.has(pin)) return;
                const prior = board.readPin(pin);
                const before = board.readPin(enable);
                board.setPin(pin, mode, high);
                const level = board.readPin(pin);
                const time = Number(board.getTime()) / 1e6;
                if (pin === first || pin === second) {
                    if (!resetting && prior !== level)
                        assert.equal(before, 0, 'Direction input changed while EN was high');
                }
                if (pin === enable && level && enableVoltage === undefined)
                    enableVoltage = board.nodeVoltage(enableNet);

                if (pin === enable || pin === first || pin === second) {
                    const state = board.readPin(enable) * 4 + board.readPin(first) * 2 + board.readPin(second);
                    if (motorStates.at(-1)?.[0] !== state) motorStates.push([state, time]);
                }
                if (pin === led && prior !== level) {
                    if (level) {
                        assert.ok(board.ledCurrents.get('led') > 0.0005, 'LED did not light under load');
                        ledRise = time;
                    } else if (ledRise !== undefined) {
                        ledPulses.push([ledRise, time - ledRise]);
                        ledRise = undefined;
                    }
                }
                if (pin === servo && prior !== level) {
                    if (level) servoRise = time;
                    else if (servoRise !== undefined) {
                        servoPulses.push([servoRise, time - servoRise]);
                        servoRise = undefined;
                    }
                }
            }
        };
        if (pico2) return newPico2(board, pins, serial);
        const adapter = createAdapter();
        if (!stm32) adapter.bootFromFlash(image);
        adapter.onSerial(byte => serial(byte, adapter.timeNs()));
        adapter.attachBoard(pins);
        return adapter;
    }

    board.setPower(true);
    const adapter = await attach(0n);
    try {
        for (let ms = 0; ms < (holdButton ? 150 : stm32 ? 1100 : 850); ++ms) {
            const halted = adapter.advanceNs(1_000_000);
            if (pico2 && halted && !/GPIO[ -](OK|ERROR)/.test(output))
                assert.fail(halted + '\n' + output);
            if (servo) servoTargets.add(Math.round(board.getDeviceState('servo').targetAngle));
            const speed = board.getDeviceState('motor').velocity;
            fastest = Math.max(fastest, speed);
            slowest = Math.min(slowest, speed);
            if (resetDuringForward && speed > 1 && board.readPin(enable)) {
                const epoch = adapter.timeNs();
                resetting = true;
                const replacement = await attach(epoch);
                resetting = false;
                try {
                    assert.equal(board.readPin(enable), 0);
                    replacement.advanceNs(1_000_000);
                    assert.equal(board.readPin(enable), 0);
                    assert.ok(!board.getPinStates().some(p => p.pin.toUpperCase() === enable &&
                        p.mode === 'pushpull' && p.driveHigh));
                    return {enableReleasedOnReset: true};
                } finally {
                    if (pico2) replacement.free();
                }
            }
            if (/GPIO[ -](OK|ERROR).*\n/.test(output)) break;
        }
    } finally {
        if (pico2) adapter.free();
    }
    const lines = output.trim().split(/\r?\n/).filter(line => line && line !== 'exit 0' && line !== '\x04')
        .map(line => line === 'GPIO-OK' ? 'GPIO OK' : line);
    if (holdButton) {
        assert.deepEqual(lines, ['PRESS', 'RELEASE']);
        assert.equal(board.readPin(enable), 0);
        assert.equal(servoPulses.length, 0);
        assert.deepEqual(motorStates.map(([state]) => state), [0]);
        return {heldButtonKeepsMotorDisabled: true};
    }
    const expected = ['PRESS', 'RELEASE', 'PWM', 'MOTOR', ...(servo ? ['SERVO'] : []), 'GPIO OK'];
    assert.deepEqual(lines, expected, JSON.stringify({output, ledPulses, motorStates, servoPulses}));
    if (stm32 || pico2) {
        // At least three samples 4 ms apart after the last scheduled bounce
        // (14 ms). UART markers lag the program by a byte time when
        // execution resumes with a byte still in flight.
        assert.ok(phases.RELEASE - phases.PRESS >= 21.8, JSON.stringify(phases));
        assert.ok(phases.PWM - phases.RELEASE >= 21.8, JSON.stringify(phases));
    }
    assert.equal(resetDuringForward, false, 'Reset bench never observed forward motion');
    assert.ok(Math.abs(enableVoltage - 3.3) < 0.05);
    assert.ok(fastest > 1 && slowest < -1);
    assert.equal(motorStates.at(-1)[0], 0);
    assert.deepEqual(motorStates.filter(([state]) => state >= 4).map(([state]) => state), [6, 5, 4]);
    for (const [command, durationMs] of [[6, 200], [5, 220], [4, 80]]) {
        const at = motorStates.findIndex(([state]) => state === command);
        assert.ok(Math.abs(motorStates[at + 1][1] - motorStates[at][1] - durationMs) < motorTimingToleranceMs,
            JSON.stringify(motorStates));
    }

    assert.equal(board.readPin(button), 1);
    assert.equal(board.readPin(led), 0);
    assert.equal(ledRise, undefined);
    assert.equal(ledPulses.length, 5);
    const [digitalPulse, ...pwmPulses] = ledPulses;
    // The digital pulse spans several source-level calls. Its measured high
    // time includes their overhead, while PWM runs entirely inside the driver.
    const digitalHighLimitMs = consumer === 'logo' ? 13 : stm32 || pico2 ? 12 : 10.05;
    assert.ok(digitalPulse[1] >= 9.95 && digitalPulse[1] <= digitalHighLimitMs,
        JSON.stringify(digitalPulse));
    for (const [i, expectedMs] of [5, 5, 5, 20].entries())
        assert.ok(Math.abs(pwmPulses[i][1] - expectedMs) < 0.05, JSON.stringify(pwmPulses));
    for (const i of [1, 2])
        assert.ok(Math.abs(ledPulses[i + 1][0] - ledPulses[i][0] - 20) < 0.05, JSON.stringify(ledPulses));
    // The final gap spans three language calls, including a read and a zero-duty frame.
    const quietGap = ledPulses[4][0] - ledPulses[3][0];
    assert.ok(quietGap >= 39.95 && quietGap <= (stm32 || pico2 ? 43 : 40.2), JSON.stringify(ledPulses));
    if (servo) {
        assert.equal(board.readPin(servo), 0);
        assert.equal(servoPulses.length, 10);
        assert.ok(servoTargets.has(0) && servoTargets.has(180), JSON.stringify([...servoTargets]));
        for (const [i, [start, width]] of servoPulses.entries()) {
            assert.ok(Math.abs(width - (i < 5 ? 1 : 2)) < 0.008, JSON.stringify(servoPulses));
            if (i !== 0 && i !== 5)
                assert.ok(Math.abs(start - servoPulses[i - 1][0] - 20) < 0.008, JSON.stringify(servoPulses));
        }
    }
    return {fastest, slowest, enableVoltage, ledPulses, motorStates,
        ...(servo ? {phases, servoPulses, servoTargets: [...servoTargets]} : {})};
}

const firstBoot = await replay(), secondBoot = await replay();
assert.deepEqual(firstBoot, secondBoot);
console.log(JSON.stringify({coldBoots: [firstBoot, secondBoot], reset: await replay({resetDuringForward: true}),
    ...(stm32 || pico2 ? {heldButton: await replay({holdButton: true})} : {})}, null, 2));
