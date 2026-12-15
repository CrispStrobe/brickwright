#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {microbitWiredReplayFactory} from './lib/crisplib-microbit-wired-replay.mjs';
import {z80WiredReplayFactory} from './lib/crisplib-z80-i2c-replay.mjs';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';

const [profile, path] = process.argv.slice(2);
const microbit = profile === 'microbit-v2';
const stc89 = profile === 'stc89';
const z80 = profile === 'z80';
assert.ok(path && (microbit || stc89 || z80),
    'Usage: node scripts/verify-crisplib-gpio-motor-wired.mjs microbit-v2|stc89|z80 FIRMWARE');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${profile}-gpio-motor/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path);
const [button, led, enable, first, second] = microbit ?
    ['P0', 'P1', 'P8', 'P12', 'P16'] : stc89 ? ['P1.0', 'P1.7', 'P1.6', 'P1.4', 'P1.5'] :
        ['buffer.1a3', 'latch.Q3', 'latch.Q2', 'latch.Q1', 'latch.Q0'];
const wiredPins = [button, led, enable, first, second];
const run = microbit ? await microbitWiredReplayFactory(firmware) : z80 ? z80WiredReplayFactory(firmware) :
    (circuit, options) => replayStc89Wired(circuit, firmware.toString('utf8'), {...options, wiredPins});
const complete = /^GPIO[ -](OK|ERROR)\r?\n/m;
const now = board => Number(board.getTime()) / 1e6;

async function replay(held) {
    const motorStates = [], pulses = [];
    let enableNet, previous, rise, speedMax = 0, speedMin = 0;
    let observeLed = !stc89;
    const enabled = board => board.nodeVoltage(enableNet) > 2;
    const {board, output} = await run(structuredClone(fixture), {
        complete,
        inputs: [button], outputs: [led, enable, first, second], requireInitialization: !held,
        deadlineMs: held ? (z80 ? 700 : 210) : 1200,
        runToDeadline: held,
        configure(board) {
            enableNet = board.nets.find(net => net.terminals.some(pin =>
                pin.part === 'bridge' && pin.terminal === 'en1')).id;
            assert.equal(enabled(board), false, 'Bridge must be disabled before the CPU starts');
        },
        onSerialLine(board, line) {
            if (line === 'PRESS') {
                observeLed = true;
                board.setControl('button', 1);
            }
            if (line === 'RELEASE' && !held) board.setControl('button', 0);
        },
        observe: board => name => {
            const pin = z80 ? name : name.toUpperCase();
            const timestamp = now(board);
            if (pin === led && observeLed) {
                const level = board.readPin(led);
                if (level && rise === undefined) {
                    const current = -board.branchCurrent('led', 'anode');
                    assert.ok(current > 0.0005, 'LED must draw current when lit');
                    rise = {timestamp, current};
                }
                if (!level && rise !== undefined) {
                    pulses.push([rise.timestamp, timestamp - rise.timestamp, rise.current]);
                    rise = undefined;
                }
            }
            if (pin !== enable && pin !== first && pin !== second) return;
            const state = Number(enabled(board)) * 4 + board.readPin(first) * 2 + board.readPin(second);
            if (state === previous) return;
            if (previous !== undefined && ((state ^ previous) & 3))
                assert.equal(previous & 4, 0, 'Direction changed while the bridge was enabled');
            previous = state;
            motorStates.push([state, timestamp]);
            const speed = board.getDeviceState('motor').velocity;
            speedMax = Math.max(speedMax, speed);
            speedMin = Math.min(speedMin, speed);
        }
    });
    const details = JSON.stringify({output, motorStates, pulses, speedMax, speedMin});
    const drive = motorStates.filter(([state]) => state & 4);
    assert.equal(enabled(board), false, details);
    assert.equal(board.readPin(led), 0, details);
    assert.match(output, /PRESS\r?\nRELEASE\r?\n/m, details);
    if (held) {
        assert.doesNotMatch(output, complete, details);
        assert.deepEqual(drive, [], details);
        assert.equal(pulses.length, stc89 ? 0 : 1, details);
    } else {
        assert.match(output, /^GPIO[ -]OK\r?\n/m, details);
        assert.deepEqual(drive.map(([state]) => state), [6, 5, 4], details);
        assert.ok(speedMax > 1 && speedMin < -1, details);
        const wanted = stc89 ? [100, 110, 40] : [70, 75, 25];
        const highTimes = stc89 ? [10, 10, 10] : [20, 5, 5, 5, 40];
        for (const [i, edge] of drive.entries()) {
            const next = motorStates[motorStates.indexOf(edge) + 1];
            const elapsed = next[1] - edge[1] - wanted[i];
            // On CP/M the CrispLogo interpreter contributes time between
            // the motor command, delay, and next command.
            assert.ok(elapsed > (stc89 ? -18 : -4) && elapsed < (z80 ? 24 : stc89 ? 18 : 2), details);
        }
        assert.equal(pulses.length, highTimes.length, details);
        for (const [i, [, width]] of pulses.entries()) {
            const elapsed = width - highTimes[i];
            const tolerance = stc89 ? 8 : microbit ? 2 : 4;
            assert.ok(elapsed > -tolerance && elapsed < (z80 && i === 0 ? 24 : tolerance), details);
        }
    }
    return {output, motorStates, pulses, speedMax, speedMin};
}

const coldBoot = await replay(false);
console.log(JSON.stringify({profile, coldBoot, heldButton: await replay(true)}, null, 2));
