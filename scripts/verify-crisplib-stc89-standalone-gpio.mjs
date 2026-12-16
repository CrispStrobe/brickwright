#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {replayStc89Wired} from './lib/crisplib-stc89-wired.mjs';

const [profile, path] = process.argv.slice(2);
assert.ok(path && ['button-led', 'l293d'].includes(profile),
    'Usage: node scripts/verify-crisplib-stc89-standalone-gpio.mjs button-led|l293d FIRMWARE.ihx');
const fixture = JSON.parse(await readFile(new URL(
    `../overlay/scratch-gui/native-examples/crisplib-stc89-${profile}/circuit.json`, import.meta.url), 'utf8'));
const firmware = await readFile(path, 'utf8');

async function buttonLed() {
    const transitions = [];
    let prior = false;
    let pressed = false;
    const stablePress = 27;
    const release = 70;
    const changes = new Set([stablePress - 2, stablePress - 1, stablePress, release]);
    // The five firmware runtimes have different overhead between debounce polls.
    const maxDebounceMs = 32;
    const {board} = await replayStc89Wired(structuredClone(fixture), firmware, {
        deadlineMs: release + maxDebounceMs + 1,
        wiredPins: ['P1.0', 'P1.7'],
        runToDeadline: true,
        onTimeSlice(board, ms) {
            if (changes.has(ms)) {
                pressed = !pressed;
                board.setControl('button', Number(pressed));
            }
            if (ms < 20) return;
            assert.equal(board.readPin('P1.0'), pressed ? 0 : 1);
            const current = -board.branchCurrent('led', 'anode');
            const lit = current > 0.0005;
            if (lit !== prior) transitions.push({ms, current, lit});
            prior = lit;
        }
    });
    assert.deepEqual(transitions.map(edge => edge.lit), [true, false], JSON.stringify(transitions));
    assert.ok(transitions[0].ms >= stablePress + 4 && transitions[0].ms <= stablePress + maxDebounceMs,
        JSON.stringify(transitions));
    assert.ok(transitions[1].ms >= release + 4 && transitions[1].ms <= release + maxDebounceMs,
        JSON.stringify(transitions));
    assert.equal(board.ledBrightnessNow('led'), 0);
    return transitions;
}

async function motor() {
    const pins = ['P1.6', 'P1.4', 'P1.5'];
    const edges = [];
    let fastest = 0;
    let slowest = 0;
    let previous;
    const state = board => pins.reduce((levels, pin) => levels * 2 + board.readPin(pin), 0);
    const {board, output} = await replayStc89Wired(structuredClone(fixture), firmware, {
        deadlineMs: 1100,
        wiredPins: pins,
        complete: /^MOTOR[ _-](OK|ERROR)\r?\n/m,
        observe: board => () => {
            const next = state(board);
            if (next === previous) return;
            previous = next;
            edges.push({state: next, ms: Number(board.getTime()) / 1e6});
        },
        onTimeSlice(board) {
            const speed = board.getDeviceState('motor').velocity;
            fastest = Math.max(fastest, speed);
            slowest = Math.min(slowest, speed);
        }
    });
    const details = JSON.stringify({output, edges, fastest, slowest});
    assert.match(output, /^MOTOR[ _-]OK\r?\n/m, details);
    assert.equal(state(board), 0, details);
    assert.ok(fastest > 1 && slowest < -1, details);
    const forward = edges.findIndex(edge => edge.state === 6);
    assert.ok(forward >= 0, details);
    const phases = edges.slice(forward).filter(edge => edge.state & 4);
    assert.deepEqual(phases.map(edge => edge.state), [6, 5, 4], details);
    assert.ok(edges.slice(forward, edges.indexOf(phases[1])).some(edge => edge.state === 0), details);
    const forwardMs = edges[forward + 1].ms - phases[0].ms;
    const reverseMs = phases[2].ms - phases[1].ms;
    const brakeMs = edges[edges.indexOf(phases[2]) + 1].ms - phases[2].ms;
    for (const [actual, expected] of [[forwardMs, 250], [reverseMs, 260], [brakeMs, 120]])
        assert.ok(Math.abs(actual - expected) < 20, details);
    return {output, forwardMs, reverseMs, brakeMs, fastest, slowest};
}

const replay = profile === 'button-led' ? buttonLed : motor;
const coldBoot = await replay();
assert.deepEqual(await replay(), coldBoot);
console.log(JSON.stringify({profile, coldBoot}));
