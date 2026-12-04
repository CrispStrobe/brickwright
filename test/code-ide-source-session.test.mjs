// SPDX-License-Identifier: BSD-3-Clause
// The shared IDE session publishes a source location, stop identity and
// breakpoint bindings only for the adapter's captured source, and routes
// source steps to the runner's source stepper rather than the target.
import assert from 'node:assert/strict';
import test from 'node:test';

import {createCodeDebugAdapter} from '../overlay/scratch-gui/src/lib/code-ide-debug-adapter.js';
import {createCodeIdeSession} from '../overlay/scratch-gui/src/lib/code-ide-session.js';

const SOURCE = 'c-source:fnv1a:0123456789abcdef:42';
const bindings = Object.freeze([{requested: 12, status: 'bound', line: 12, addresses: [0xb0]}]);

function fixture ({source = SOURCE, mapSource = SOURCE, phase = 'paused'} = {}) {
    const calls = [];
    let state = {phase, session: {}, debugCapabilities: {schema: 1, steps: ['insn', 'over', 'out']},
        sourceDebug: {source: {id: mapSource, digest: 'd'}, steps: ['statement', 'line', 'line-over', 'line-out'],
            lines: Object.freeze([10, 12, 13]), breakpoints: bindings, stop: {id: 7, reason: 'breakpoint', pc: 0xb0}},
        location: {source: mapSource, line: 12, exact: true}};
    const runner = {
        state: () => state,
        pause: () => calls.push(['pause']),
        resume: () => calls.push(['resume']),
        step: kind => { calls.push(['target-step', kind]); },
        stepSource: kind => { calls.push(['source-step', kind]); },
        setSourceBreakpoints: lines => { calls.push(['bind', lines]); return bindings; },
        runToSourceLine: line => { calls.push(['run-to', line]); return {accepted: true, binding: {line}}; },
        inspect: () => ({regs: {pc: 0xb0, sp: 9}, sfr: {P1: 0}, tNs: 1234n}),
        variables: () => []
    };
    const bridge = createCodeIdeSession();
    const handle = bridge.register(createCodeDebugAdapter({runner, target: 'emulator', route: 'r', source,
        onStop: () => calls.push(['stop'])}));
    return {bridge, handle, calls, runner, set: patch => { state = {...state, ...patch}; handle.publish(state); }};
}

test('a matching source map publishes location, stop identity, bindings and source steps', () => {
    const {bridge} = fixture();
    const view = bridge.read();
    assert.equal(view.line, 12);
    assert.equal(view.exact, true);
    assert.deepEqual([view.stopId, view.stopReason], [7, 'breakpoint']);
    assert.equal(view.breakpoints, bindings);
    assert.deepEqual(view.executableLines, [10, 12, 13]);
    assert.deepEqual(view.steps, ['statement', 'line', 'line-over', 'line-out', 'insn', 'over', 'out']);
    for (const command of ['step:line', 'step:statement', 'step:line-over', 'step:line-out', 'step:over']) {
        assert.ok(view.commands.includes(command), command);
    }
    assert.equal(view.canBreak, true);
    assert.equal(view.canRunToLine, true);
});

test('source steps use the source stepper; instruction over/out keep the target path', async () => {
    const {bridge, handle, calls} = fixture();
    assert.equal((await bridge.command(handle.generation, 'step:line-over', 'r')).accepted, true);
    assert.equal((await bridge.command(handle.generation, 'step:over', 'r')).accepted, true);
    assert.deepEqual(calls, [['source-step', 'line-over'], ['target-step', 'over']]);
});

test('a map for another source shows nothing and offers no source commands', async () => {
    const {bridge, handle, calls} = fixture({mapSource: 'c-source:other'});
    const view = bridge.read();
    assert.deepEqual([view.line, view.stopId, view.canBreak, view.canRunToLine], [null, null, false, false]);
    assert.deepEqual(view.steps, ['insn', 'over', 'out']);
    assert.equal((await bridge.setBreakpoints(handle.generation, [12])).accepted, false);
    assert.equal((await bridge.runToLine(handle.generation, 12)).accepted, false);
    assert.deepEqual(calls, []);
});

test('breakpoints bind while running; run to line needs a pause and the same source', async () => {
    const {bridge, handle, calls, set} = fixture({phase: 'running'});
    assert.equal(bridge.read().line, null, 'no location while running');
    const bound = await bridge.setBreakpoints(handle.generation, [12], SOURCE);
    assert.deepEqual([bound.accepted, bound.value], [true, bindings]);
    assert.equal((await bridge.runToLine(handle.generation, 13, SOURCE)).accepted, false);
    set({phase: 'paused'});
    assert.equal((await bridge.runToLine(handle.generation, 13, 'c-source:edited')).accepted, false);
    assert.equal((await bridge.runToLine(handle.generation, 13, SOURCE)).accepted, true);
    assert.equal((await bridge.setBreakpoints(handle.generation + 1, [1])).code, 'stale-session');
    assert.deepEqual(calls, [['bind', [12]], ['run-to', 13]]);
});

test('inspection carries the port latches, simulated time and the stop it belongs to', async () => {
    const {bridge, handle} = fixture();
    const result = await bridge.inspect(handle.generation);
    assert.deepEqual(result.value, {registers: {pc: 0xb0, sp: 9}, ports: {P1: 0}, timeNs: '1234', stopId: 7, variables: []});
});

test('a direct publish of raw runner state still offers the source steps', () => {
    // The Debugger panel publishes runner.state() directly, bypassing the
    // adapter's read(). Source steps must not depend on which path published.
    const {bridge, set} = fixture();
    set({phase: 'paused'});
    assert.deepEqual(bridge.read().steps, ['statement', 'line', 'line-over', 'line-out', 'insn', 'over', 'out']);
    assert.ok(bridge.read().commands.includes('step:line-out'));
});

test('a diverged location is published as diverged, never as a line', () => {
    const {bridge, set} = fixture();
    set({location: {source: SOURCE, line: null, exact: false, pc: 0xb0, diverged: true}});
    assert.deepEqual([bridge.read().line, bridge.read().diverged], [null, true]);
    set({location: {source: SOURCE, line: 12, exact: true}});
    assert.deepEqual([bridge.read().line, bridge.read().diverged], [12, false]);
});

test('CP1 keeps both meanings of Step: one teaching command and one 8049 instruction', async () => {
    const calls = [];
    const bridge = createCodeIdeSession();
    const handle = bridge.register(createCodeDebugAdapter({target: 'cp1', route: 'cp1-route', onStop: () => {},
        runner: {state: () => ({phase: 'paused', session: {}, capabilities: {steps: ['insn', 'cp1']}}),
            step: kind => { calls.push(kind); }, pause () {}, resume () {}, inspect: () => null, variables: () => []}}));
    const view = bridge.read();
    assert.deepEqual(view.steps, ['cp1', 'insn']);
    assert.ok(view.commands.includes('step:cp1') && view.commands.includes('step:insn'));
    assert.equal((await bridge.command(handle.generation, 'step:cp1', 'cp1-route')).accepted, true);
    assert.equal((await bridge.command(handle.generation, 'step:insn', 'cp1-route')).accepted, true);
    assert.deepEqual(calls, ['cp1', 'insn'], 'each reaches the same runner with its own kind');
    assert.equal(view.line, null, 'no authored-source line without a source map');
});
