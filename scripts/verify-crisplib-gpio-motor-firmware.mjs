#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {BoardImpl} from 'bw-board/board.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {getDevice} from 'bw-board/devices.js';
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseUF2} from 'bw-board/uf2.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';

const [path] = process.argv.slice(2);
assert.ok(path, 'Usage: node scripts/verify-crisplib-gpio-motor-firmware.mjs FIRMWARE.uf2');
const {image, base} = parseUF2(await readFile(path));
assert.equal(base, 0x10000000);
const fixture = JSON.parse(await readFile(new URL(
    '../overlay/scratch-gui/static/code-examples/crisplib-pico-gpio-motor-bench.json', import.meta.url), 'utf8'));
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

function replay(resetDuringForward = false) {
    const circuit = Circuit.fromJSON(structuredClone(fixture));
    assert.equal(circuit.netlistError, null);
    const {board} = circuit;
    const wired = new Set(['GP2', 'GP4', 'GP5', 'GP9', 'GP13']);
    const enable = 'GP9', first = 'GP4', second = 'GP5';
    const motorStates = [], ledPulses = [], buttonEvents = [];
    let output = '', ledRise;
    let resetting = false;
    let fastest = 0, slowest = 0, enableVoltage;
    const enableNet = board.nets.find(net => net.terminals.some(pin =>
        pin.part === 'bridge' && pin.terminal === 'en1')).id;

    function attach(adapter, epoch) {
        adapter.bootFromFlash(image);
        adapter.onSerial(byte => {
            output += String.fromCharCode(byte);
            if (byte !== 10) return;
            // gate-shapes-allow: the last serial line, not a path segment.
            const line = output.trimEnd().split(/\r?\n/).at(-1);
            const now = epoch + adapter.timeNs();
            if (line === 'PRESS') {
                buttonEvents.push([now, 1], [now + 6_000_000n, 0], [now + 10_000_000n, 1]);
            } else if (line === 'RELEASE') {
                buttonEvents.push([now, 0]);
            }
        });
        adapter.attachBoard({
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
                if (pin === 'GP13' && prior !== level) {
                    if (level) {
                        assert.ok(board.ledCurrents.get('led') > 0.0005, 'LED did not light under load');
                        ledRise = time;
                    } else if (ledRise !== undefined) {
                        ledPulses.push([ledRise, time - ledRise]);
                        ledRise = undefined;
                    }
                }
            }
        });
    }

    board.setPower(true);
    const adapter = createRp2040jsAdapter();
    attach(adapter, 0n);
    for (let ms = 0; ms < 850; ++ms) {
        adapter.advanceNs(1_000_000);
        const speed = board.getDeviceState('motor').velocity;
        fastest = Math.max(fastest, speed);
        slowest = Math.min(slowest, speed);
        if (resetDuringForward && speed > 1 && board.readPin(enable)) {
            const epoch = adapter.timeNs();
            const replacement = createRp2040jsAdapter();
            resetting = true;
            attach(replacement, epoch);
            resetting = false;
            assert.equal(board.readPin(enable), 0);
            replacement.advanceNs(1_000_000);
            assert.equal(board.readPin(enable), 0);
            assert.ok(!board.getPinStates().some(p => p.pin === enable && p.mode === 'pushpull' && p.high));
            return {enableReleasedOnReset: true};
        }
        if (/GPIO[ -](OK|ERROR).*\n/.test(output)) break;
    }
    const lines = output.trim().split(/\r?\n/).filter(line => line && line !== 'exit 0' && line !== '\x04')
        .map(line => line === 'GPIO-OK' ? 'GPIO OK' : line);
    assert.deepEqual(lines, ['PRESS', 'RELEASE', 'PWM', 'MOTOR', 'GPIO OK'],
        JSON.stringify({output, ledPulses, motorStates}));
    assert.equal(resetDuringForward, false, 'Reset bench never observed forward motion');
    assert.ok(Math.abs(enableVoltage - 3.3) < 0.05);
    assert.ok(fastest > 1 && slowest < -1);
    assert.equal(motorStates.at(-1)[0], 0);
    assert.deepEqual(motorStates.filter(([state]) => state >= 4).map(([state]) => state), [6, 5, 4]);
    for (const [command, durationMs] of [[6, 200], [5, 220], [4, 80]]) {
        const at = motorStates.findIndex(([state]) => state === command);
        assert.ok(Math.abs(motorStates[at + 1][1] - motorStates[at][1] - durationMs) < 0.1,
            JSON.stringify(motorStates));
    }

    assert.equal(board.readPin('GP2'), 1);
    assert.equal(board.readPin('GP13'), 0);
    assert.equal(ledRise, undefined);
    assert.equal(ledPulses.length, 5);
    for (const [i, expectedMs] of [10, 5, 5, 5, 20].entries())
        assert.ok(Math.abs(ledPulses[i][1] - expectedMs) < 0.05, JSON.stringify(ledPulses));
    for (const i of [1, 2])
        assert.ok(Math.abs(ledPulses[i + 1][0] - ledPulses[i][0] - 20) < 0.05, JSON.stringify(ledPulses));
    // The final gap spans three language calls, including a read and a zero-duty frame.
    const quietGap = ledPulses[4][0] - ledPulses[3][0];
    assert.ok(quietGap >= 39.95 && quietGap <= 40.2, JSON.stringify(ledPulses));
    return {fastest, slowest, enableVoltage, ledPulses, motorStates};
}

const firstBoot = replay(), secondBoot = replay();
assert.deepEqual(firstBoot, secondBoot);
console.log(JSON.stringify({coldBoots: [firstBoot, secondBoot], reset: replay(true)}, null, 2));
