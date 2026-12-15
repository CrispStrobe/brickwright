#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {viaWiredReplayFactory} from './lib/crisplib-via-i2c-replay.mjs';
import {z80WiredReplayFactory} from './lib/crisplib-z80-i2c-replay.mjs';

const [platform, firmware, expected = 'SERVO OK'] = process.argv.slice(2);
assert.ok(firmware && ['z80', 'eater', 'gpascal'].includes(platform),
    'Usage: node scripts/verify-crisplib-retro-servo.mjs z80|eater|gpascal FIRMWARE [SUCCESS_MESSAGE]');

const z80 = platform === 'z80';
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-${z80 ? 'z80' : 'via'}-servo/circuit.json`,
    import.meta.url), 'utf8'));
const program = await readFile(firmware);
const replay = z80 ? z80WiredReplayFactory(program) : viaWiredReplayFactory(platform, program);
const pin = z80 ? 'latch.Q0' : 'via1.PB0';

function run(openSignal, stallTimer1 = false) {
    const data = structuredClone(fixture);
    if (openSignal) data.wires = data.wires.filter(wire => wire.to?.terminal !== 'signal');
    const pulses = [];
    let start;
    let lowAngle = 90;
    let returnAngle = 0;
    const {board, output} = replay(data, {
        outputs: [pin], inputs: [pin], stallTimer1,
        deadlineMs: 1800, runToDeadline: true, requireInitialization: false,
        observe: board => (_pin, mode, high) => {
            const {actualAngle} = board.getDeviceState('servo');
            lowAngle = Math.min(lowAngle, actualAngle);
            if (pulses.length >= 12) returnAngle = Math.max(returnAngle, actualAngle);
            const timeUs = Number(board.getTime()) / 1000;
            if (mode === 'pushpull' && high) {
                start ??= timeUs;
            } else if (start !== undefined) {
                pulses.push({start, width: timeUs - start});
                start = undefined;
            }
        }
    });
    const lines = output.trim().split(/\r?\n/).filter(line => line && line !== '\x04' && line !== 'exit 0');
    const receipt = stallTimer1 ? 'SERVO ERROR' : expected;
    assert.ok(lines.length === 1 && lines[0].replace('-', ' ') === receipt, JSON.stringify({output, pulses}));
    assert.equal(start, undefined, 'Servo signal stayed high');
    assert.equal(board.readPin(pin), 0);
    if (stallTimer1) {
        assert.equal(pulses.length, 1, 'Timeout must stop the pulse train');
        assert.ok(pulses[0].width < 50000, JSON.stringify(pulses[0]));
        return pulses[0];
    }
    assert.equal(pulses.length, 24);
    for (const [i, pulse] of pulses.entries()) {
        const requestedWidth = i < 12 ? 1000 : 2000;
        assert.ok(Math.abs(pulse.width - requestedWidth) < 225, JSON.stringify({i, pulse}));
        if (i !== 0 && i !== 12) {
            const period = pulse.start - pulses[i - 1].start;
            assert.ok(Math.abs(period - 20000) < 700, JSON.stringify({i, period}));
        }
    }
    const {targetAngle} = board.getDeviceState('servo');
    if (openSignal) {
        assert.equal(lowAngle, 90);
        assert.equal(returnAngle, 90);
        assert.equal(targetAngle, 90);
    } else {
        assert.ok(lowAngle < 60 && returnAngle - lowAngle > 40 && targetAngle > 170,
            JSON.stringify({lowAngle, returnAngle, targetAngle}));
    }
    return {pulses, lowAngle, returnAngle, targetAngle};
}

const first = run(false);
const second = run(false);
assert.deepEqual(first, second, 'Cold boot changed the pulse train');
const openSignal = run(true);
assert.deepEqual(first.pulses, openSignal.pulses, 'Disconnecting the signal changed the pulse train');
const timerFault = z80 || expected !== 'SERVO OK' ? undefined : run(false, true);
console.log(JSON.stringify({platform, first, second, openSignal, timerFault}));
