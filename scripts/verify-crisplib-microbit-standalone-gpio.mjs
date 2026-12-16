#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {microbitWiredReplayFactory} from './lib/crisplib-microbit-wired-replay.mjs';

const [profile, path] = process.argv.slice(2);
assert.ok(path && ['button-led', 'l293d'].includes(profile),
    'Usage: node scripts/verify-crisplib-microbit-standalone-gpio.mjs button-led|l293d FIRMWARE.hex');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-microbit-v2-${profile}/circuit.json`, import.meta.url), 'utf8'));
const replay = await microbitWiredReplayFactory(await readFile(path));
const transitions = [];

if (profile === 'button-led') {
    const pressedAt = 42;
    const releasedAt = 90;
    const changes = new Set([pressedAt - 4, pressedAt - 2, pressedAt, releasedAt]);
    let pressed = false;
    let lit = false;
    const {board} = await replay(fixture, {
        runToDeadline: true,
        deadlineMs: 132,
        onTimeSlice(board, ms) {
            if (changes.has(ms)) {
                pressed = !pressed;
                board.setControl('button', Number(pressed));
            }
            if (ms < 35) return;
            assert.equal(board.readPin('P0'), pressed ? 0 : 1);
            const current = -board.branchCurrent('led', 'anode');
            const on = current > 0.0005;
            if (on !== lit) {
                if (on) assert.ok(board.ledBrightnessNow('led') > 0.1);
                transitions.push({ms, current, on});
            }
            lit = on;
        }
    });
    const details = JSON.stringify(transitions);
    assert.deepEqual(transitions.map(edge => edge.on), [true, false], details);
    assert.ok(transitions[0].ms >= pressedAt + 18 && transitions[0].ms <= pressedAt + 36, details);
    assert.ok(transitions[1].ms >= releasedAt + 18 && transitions[1].ms <= releasedAt + 36, details);
    assert.equal(board.ledBrightnessNow('led'), 0);
    console.log(JSON.stringify({profile, transitions}));
} else {
    const pins = ['P8', 'P12', 'P16'];
    const state = board => pins.reduce((levels, pin) => levels * 2 + board.readPin(pin), 0);
    let fastest = 0;
    let slowest = 0;
    const {board} = await replay(fixture, {
        runToDeadline: true,
        deadlineMs: 440,
        onTimeSlice(board, ms) {
            const next = state(board);
            if (next !== transitions.at(-1)?.state) transitions.push({ms, state: next});
            const speed = board.getDeviceState('motor').velocity;
            fastest = Math.max(fastest, speed);
            slowest = Math.min(slowest, speed);
        }
    });
    const details = JSON.stringify({transitions, fastest, slowest});
    assert.equal(state(board), 0, details);
    assert.ok(fastest > 1 && slowest < -1, details);
    assert.deepEqual(transitions.map(edge => edge.state), [0, 6, 0, 5, 4, 0], details);
    for (const [index, duration] of [[1, 120], [3, 130], [4, 70]]) {
        const elapsed = transitions[index + 1].ms - transitions[index].ms;
        assert.ok(Math.abs(elapsed - duration) <= 6, details);
    }
    console.log(JSON.stringify({profile, transitions, fastest, slowest}));
}
