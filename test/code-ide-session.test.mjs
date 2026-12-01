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

test('a successful Stop may acknowledge its own explicit release', async () => {
    const bridge = createCodeIdeSession();
    let handle;
    handle = bridge.register({target: 'microbit', controls: {stop: true},
        read: () => ({phase: 'running', attached: true}),
        execute: command => {
            assert.equal(command, 'stop');
            assert.equal(handle.release(), true);
            return {accepted: true, stopped: true};
        }});
    assert.deepEqual(await bridge.command(handle.generation, 'stop'), {accepted: true});
    assert.equal(bridge.read().attached, false);
});

test('releasing without the explicit successful Stop marker does not acknowledge stale commands', async () => {
    for (const [command, result] of [
        ['stop', undefined], ['stop', {accepted: true}], ['stop', {accepted: false, stopped: true}],
        ['continue', {accepted: true, stopped: true}]
    ]) {
        const bridge = createCodeIdeSession();
        let handle;
        handle = bridge.register({controls: {stop: true, continue: true},
            read: () => ({phase: 'paused', attached: true}),
            execute: () => { handle.release(); return result; }});
        assert.equal((await bridge.command(handle.generation, command)).code, 'stale-session');
    }
});

test('a replacement owner cannot be acknowledged by its predecessor Stop completion', async () => {
    const bridge = createCodeIdeSession();
    let handle, finish;
    handle = bridge.register({controls: {stop: true},
        read: () => ({phase: 'running', attached: true}),
        execute: () => {
            handle.release();
            return new Promise(resolve => { finish = resolve; });
        }});
    const pending = bridge.command(handle.generation, 'stop');
    const replacement = fixture(bridge, {adapter: {target: 'replacement'}});
    finish({accepted: true, stopped: true});
    assert.equal((await pending).code, 'stale-session');
    assert.equal(bridge.read().target, 'replacement');
    assert.equal(replacement.handle.isCurrent(), true);
});

test('an intervening replacement that also releases cannot revive a predecessor Stop acknowledgment', async () => {
    const bridge = createCodeIdeSession();
    let handle, finish;
    handle = bridge.register({controls: {stop: true},
        read: () => ({phase: 'running', attached: true}),
        execute: () => {
            handle.release();
            return new Promise(resolve => { finish = resolve; });
        }});
    const pending = bridge.command(handle.generation, 'stop');
    const replacement = fixture(bridge);
    replacement.handle.release();
    finish({accepted: true, stopped: true});
    assert.equal((await pending).code, 'stale-session');
    assert.equal(bridge.read().attached, false);
});

test('inspection invalidates across resume then pause even when the generation and final phase match', async () => {
    const bridge = createCodeIdeSession();
    let finish;
    const a = fixture(bridge, {adapter: {inspect: () => new Promise(resolve => { finish = resolve; })}});
    const pending = bridge.inspect(a.handle.generation);
    a.set({phase: 'running', attached: true, capabilities: {steps: ['insn']}});
    a.set({phase: 'paused', attached: true, capabilities: {steps: ['insn']}});
    finish({registers: {pc: 42}});
    assert.equal((await pending).code, 'stale-inspection');
    assert.equal(bridge.read().phase, 'paused');
    assert.equal(bridge.read().generation, a.handle.generation);
});

test('a completed step invalidates older inspection even if the adapter stays paused synchronously', async () => {
    const bridge = createCodeIdeSession();
    let finish;
    const a = fixture(bridge, {adapter: {inspect: () => new Promise(resolve => { finish = resolve; })}});
    const pending = bridge.inspect(a.handle.generation);
    assert.equal((await bridge.command(a.handle.generation, 'step:insn')).accepted, true);
    finish({registers: {pc: 42}});
    assert.equal((await pending).code, 'stale-inspection');
});

test('a passive unchanged refresh does not invalidate a current inspection', async () => {
    const bridge = createCodeIdeSession();
    let finish;
    const a = fixture(bridge, {adapter: {inspect: () => new Promise(resolve => { finish = resolve; })}});
    const pending = bridge.inspect(a.handle.generation);
    a.set({phase: 'paused', session: {}, capabilities: {steps: ['insn']}});
    finish({registers: {pc: 42}});
    assert.deepEqual(await pending, {accepted: true, value: {registers: {pc: 42}}});
});

test('an expected route must match by identity before any backend command', async () => {
    const bridge = createCodeIdeSession();
    const a = fixture(bridge);
    for (const route of [{...a.route}, null, 'z80']) {
        assert.equal((await bridge.command(a.handle.generation, 'step:insn', route)).code, 'wrong-route');
        assert.deepEqual(a.calls, []);
        assert.equal(bridge.read().pending, false);
    }
    assert.equal((await bridge.command(a.handle.generation, 'step:insn', a.route)).accepted, true);
    assert.deepEqual(a.calls, ['step:insn']);
    // Explicit machine attachment omits the Code route. It still needs the
    // current generation and advertised capability, checked in other tests.
    assert.equal((await bridge.command(a.handle.generation, 'step:insn')).accepted, true);
});

test('inspection errors remain visible without leaving the session busy', async () => {
    const bridge = createCodeIdeSession();
    const a = fixture(bridge, {adapter: {inspect: async () => { throw new Error('device read failed'); }}});
    const result = await bridge.inspect(a.handle.generation);
    assert.equal(result.code, 'inspection-error');
    assert.match(result.reason, /device read failed/);
    assert.equal(bridge.read().pending, false);
});
