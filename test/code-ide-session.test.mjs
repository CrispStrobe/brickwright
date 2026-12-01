// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {codeIdeOwnsRoute, codeIdeSessionFor, createCodeIdeSession}
    from '../overlay/scratch-gui/src/lib/code-ide-session.js';

const fixture = (bridge, options = {}) => {
    const route = {};
    let state = {phase: 'paused', session: {}, capabilities: {steps: ['insn']}, ...options.state};
    const calls = [];
    const adapter = {target: 'z80', route, controls: {pause: true, continue: true, stop: true},
        read: () => state, execute: command => {
            calls.push(command);
            state = {...state, phase: command === 'continue' ? 'running' : command === 'stop' ? 'idle' : 'paused'};
        }, ...options.adapter};
    const handle = bridge.register(adapter);
    return {handle, route, calls, set: value => { state = value; handle.publish(value); }};
};

test('one VM shares one session while independent VMs remain isolated', () => {
    const vm = {};
    assert.equal(codeIdeSessionFor(vm), codeIdeSessionFor(vm));
    assert.notEqual(codeIdeSessionFor(vm), codeIdeSessionFor({}));
    assert.throws(() => codeIdeSessionFor(null), /owning VM/);
});

test('only advertised step granularity executes, and source stepping is not inferred', async () => {
    const bridge = createCodeIdeSession();
    const {handle, calls, route} = fixture(bridge);
    assert.deepEqual(bridge.read().steps, ['insn']);
    assert.equal(codeIdeOwnsRoute(bridge.read(), route), true);
    assert.equal(codeIdeOwnsRoute(bridge.read(), {}), false);
    assert.equal((await bridge.command(handle.generation, 'step:line')).accepted, false);
    assert.equal((await bridge.command(handle.generation, 'step:insn')).accepted, true);
    assert.deepEqual(calls, ['step:insn']);
    assert.equal((await bridge.command(handle.generation, 'continue')).accepted, true);
    assert.equal((await bridge.command(handle.generation, 'step:insn')).accepted, false);
    assert.equal((await bridge.command(handle.generation, 'pause')).accepted, true);
    assert.equal((await bridge.command(handle.generation, 'stop')).accepted, true);
    assert.equal((await bridge.command(handle.generation, 'continue')).accepted, false);
});

test('a replaced owner cannot publish, release or command its replacement', async () => {
    const bridge = createCodeIdeSession();
    const a = fixture(bridge);
    const b = fixture(bridge, {adapter: {target: 'avr'}});
    assert.equal(a.handle.publish({phase: 'error'}), false);
    assert.equal(a.handle.release(), false);
    assert.equal((await bridge.command(a.handle.generation, 'stop')).code, 'stale-session');
    assert.equal(bridge.read().target, 'avr');
    assert.equal(b.handle.release(), true);
    assert.equal(bridge.read().phase, 'idle');
    assert.deepEqual(a.calls, []);
    assert.deepEqual(b.calls, []);
});

test('late asynchronous completion cannot modify a replacement and double commands are refused', async () => {
    const bridge = createCodeIdeSession();
    let finish;
    let calls = 0;
    const first = fixture(bridge, {adapter: {execute: () => {
        calls++;
        return new Promise(resolve => { finish = resolve; });
    }}});
    const pending = bridge.command(first.handle.generation, 'step:insn');
    assert.equal(bridge.read().pending, true);
    assert.equal((await bridge.command(first.handle.generation, 'step:insn')).accepted, false);
    assert.equal(calls, 1);
    fixture(bridge, {adapter: {target: 'new'}});
    finish();
    assert.equal((await pending).code, 'stale-session');
    assert.equal(bridge.read().target, 'new');
    assert.equal(bridge.read().pending, false);
});

test('building/attaching does not advertise an ineffective stop or step', async () => {
    for (const phase of ['building', 'attaching', 'idle', 'error']) {
        const bridge = createCodeIdeSession();
        const {handle, calls} = fixture(bridge, {state: {phase, session: null}});
        assert.deepEqual(bridge.read().commands, []);
        assert.equal((await bridge.command(handle.generation, 'stop')).accepted, false);
        assert.deepEqual(calls, []);
    }
});

test('unknown capability schema and missing controls do not acquire capabilities', () => {
    const bridge = createCodeIdeSession();
    fixture(bridge, {state: {debugCapabilities: {schema: 99, steps: ['line']},
        capabilities: {steps: ['insn']}}, adapter: {controls: {}}});
    assert.deepEqual(bridge.read().steps, []);
    assert.deepEqual(bridge.read().commands, []);
});

test('unchanged snapshots do not rerender Code for every machine frame', () => {
    const bridge = createCodeIdeSession();
    let notifications = 0;
    const unsubscribe = bridge.subscribe(() => notifications++);
    const {handle} = fixture(bridge);
    for (let i = 0; i < 100; i++) handle.publish({phase: 'paused', session: {}, capabilities: {steps: ['insn']}});
    assert.equal(notifications, 2);
    unsubscribe();
    handle.release();
    assert.equal(notifications, 2);
});

test('locations require explicit captured source identity, a valid line and a paused session', () => {
    const bridge = createCodeIdeSession();
    const source = {};
    const item = fixture(bridge, {adapter: {source}});
    const state = {phase: 'paused', session: {}, location: {source: {}, line: 4}};
    item.set(state);
    assert.equal(bridge.read().line, null);
    item.set({...state, location: {source, line: 4}});
    assert.equal(bridge.read().line, 4);
    for (const line of [0, -1, 1.5, '4', Infinity]) {
        item.set({...state, location: {source, line}});
        assert.equal(bridge.read().line, null);
    }
    item.set({...state, phase: 'running', location: {source, line: 4}});
    assert.equal(bridge.read().line, null);
});

test('inspection never returns data from a replaced or resumed session', async () => {
    const bridge = createCodeIdeSession();
    let finish;
    const a = fixture(bridge, {adapter: {inspect: () => new Promise(resolve => { finish = resolve; })}});
    const pending = bridge.inspect(a.handle.generation);
    fixture(bridge);
    finish({registers: {pc: 42}});
    assert.equal((await pending).code, 'stale-inspection');
});

test('backend refusals and exceptions remain visible and release pending state', async () => {
    for (const outcome of [{unsupported: 'No source map'}, {accepted: false, code: 'history'}, false]) {
        const bridge = createCodeIdeSession();
        const {handle} = fixture(bridge, {adapter: {execute: () => outcome}});
        assert.equal((await bridge.command(handle.generation, 'step:insn')).accepted, false);
        assert.equal(bridge.read().pending, false);
    }
    const bridge = createCodeIdeSession();
    const {handle} = fixture(bridge, {adapter: {execute: () => { throw new Error('device disconnected'); }}});
    assert.match((await bridge.command(handle.generation, 'stop')).reason, /disconnected/);
    assert.equal(bridge.read().pending, false);
});
