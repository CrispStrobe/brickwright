// SPDX-License-Identifier: BSD-3-Clause
// The IDE adapter drives the existing owner and scheduled runner path. It must
// never build/start a second target or substitute the unscheduled over/out APIs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {createCodeDebugAdapter} from '../overlay/scratch-gui/src/lib/code-ide-debug-adapter.js';
import {createCodeIdeSession, codeIdeSessionFor} from '../overlay/scratch-gui/src/lib/code-ide-session.js';
import {createRunnerOwnership} from '../overlay/scratch-gui/src/lib/bw-debug/runner-ownership.js';

const runnerSource = readFileSync(new URL(
    '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url), 'utf8');
const productionStep = scopeAfter(runnerSource, "step(kind = 'block')");

function fixture ({steps = ['insn'], phase = 'paused', attached = true, fork, stepResult} = {}) {
    const calls = [];
    const route = {};
    let state = {phase, session: attached ? {} : null, capabilities: {steps}};
    const transition = next => { state = {...state, phase: next}; };
    const session = {step: kind => { calls.push(['target-step', kind]); return stepResult; }};
    const target = new Function('session', 'beginForwardBranch', 'reverseContinue', 'setStatus', 'schedule',
        `let reverseCursor = 'old-history'; return {step(kind = 'block') ${productionStep},
            reverseCursor: () => reverseCursor};`)(
        session,
        () => { calls.push(['history-branch']); return fork || {accepted: true}; },
        {reset: () => calls.push(['reset-reverse'])},
        (next, message) => { calls.push(['status', next, message]); transition(next); },
        () => calls.push(['schedule'])
    );
    const runner = {
        state: () => state,
        pause: () => { calls.push(['pause']); transition('paused'); },
        resume: () => { calls.push(['continue']); transition('running'); },
        step: target.step,
        start () { assert.fail('An IDE command must never compile or start another program'); },
        stop () { assert.fail('Stop must preserve the panel-owned cleanup path'); },
        stepOver () { assert.fail('stepOver does not schedule the runner'); },
        stepOut () { assert.fail('stepOut does not schedule the runner'); },
        inspect: () => { calls.push(['inspect']); return {regs: {pc: 256, sp: 120}, sfr: {}, stack: []}; },
        variables: () => { calls.push(['variables']); return [{name: 'counter', value: 7}]; }
    };
    const bridge = createCodeIdeSession();
    const adapter = createCodeDebugAdapter({runner, target: 'test-machine', route,
        beforeCommand: () => calls.push(['invalidate-panel-download']),
        onStop: () => { calls.push(['panel-stop']); transition('idle'); }});
    const handle = bridge.register(adapter);
    return {bridge, adapter, handle, route, runner, calls, target,
        publish: value => { state = {...state, ...value}; handle.publish(state); }};
}

test('adapter publication is passive and captures the existing runner and Code route', () => {
    const f = fixture();
    assert.equal(f.bridge.read().target, 'test-machine');
    assert.equal(f.bridge.read().route, f.route);
    assert.deepEqual(f.calls, []);
    f.handle.publish(f.runner.state());
    assert.deepEqual(f.calls, [], 'publication must not sample memory or advance the machine');
});

for (const kind of ['line', 'block', 'insn', 'cycle', 'over', 'out']) {
    test(`${kind} uses the production runner step lifecycle and schedules execution`, async () => {
        const f = fixture({steps: [kind]});
        assert.equal((await f.bridge.command(f.handle.generation, `step:${kind}`, f.route)).accepted, true);
        assert.deepEqual(f.calls, [
            ['invalidate-panel-download'], ['history-branch'], ['reset-reverse'],
            ['target-step', kind], ['status', 'stepping', undefined], ['schedule']
        ]);
        assert.equal(f.target.reverseCursor(), null);
        assert.equal(f.bridge.read().phase, 'stepping');
        assert.equal(f.bridge.read().commands.includes(`step:${kind}`), false);
    });
}

test('pause and continue drive the same existing runner without a restart', async () => {
    const f = fixture({phase: 'running'});
    assert.equal((await f.bridge.command(f.handle.generation, 'pause')).accepted, true);
    assert.equal(f.bridge.read().phase, 'paused');
    assert.equal((await f.bridge.command(f.handle.generation, 'continue')).accepted, true);
    assert.equal(f.bridge.read().phase, 'running');
    assert.deepEqual(f.calls, [
        ['invalidate-panel-download'], ['pause'], ['invalidate-panel-download'], ['continue']
    ]);
});

test('Stop calls the panel owner exactly once and preserves its cleanup', async () => {
    const f = fixture({phase: 'running'});
    assert.equal((await f.bridge.command(f.handle.generation, 'stop')).accepted, true);
    assert.deepEqual(f.calls, [['invalidate-panel-download'], ['panel-stop']]);
    assert.equal(f.bridge.read().phase, 'idle');
});

test('unsupported steps and in-progress attachment cannot invoke any runner or cleanup operation', async () => {
    const f = fixture();
    for (const command of ['step:line', 'step:block', 'step:over', 'step:out']) {
        assert.equal((await f.bridge.command(f.handle.generation, command)).accepted, false);
    }
    assert.deepEqual(f.calls, []);
    f.publish({phase: 'attaching', session: null});
    for (const command of ['pause', 'continue', 'step:insn', 'stop']) {
        assert.equal((await f.bridge.command(f.handle.generation, command)).accepted, false);
    }
    assert.deepEqual(f.calls, []);
});

test('history refusal is preserved without advancing or scheduling the target', async () => {
    const refusal = {accepted: false, code: 'history-unavailable', reason: 'Cannot fork this checkpoint'};
    const f = fixture({fork: refusal});
    assert.deepEqual(await f.bridge.command(f.handle.generation, 'step:insn'), refusal);
    assert.deepEqual(f.calls, [
        ['invalidate-panel-download'], ['history-branch'], ['status', 'paused', refusal.reason]
    ]);
    assert.equal(f.target.reverseCursor(), 'old-history');
    assert.equal(f.bridge.read().pending, false);
});

test('target refusal stays paused and never schedules a rejected step', async () => {
    const f = fixture({stepResult: {unsupported: 'No instruction decoder is attached'}});
    const result = await f.bridge.command(f.handle.generation, 'step:insn');
    assert.equal(result.code, 'unsupported-command');
    assert.match(result.reason, /instruction decoder/);
    assert.equal(f.calls.some(([kind]) => kind === 'schedule'), false);
    assert.equal(f.bridge.read().phase, 'paused');
});

test('inspection samples real runner registers and variables only on an explicit paused request', async () => {
    const f = fixture({phase: 'running'});
    assert.equal((await f.bridge.inspect(f.handle.generation)).accepted, false);
    assert.deepEqual(f.calls, []);
    f.publish({phase: 'paused'});
    assert.deepEqual(f.calls, []);
    assert.deepEqual(await f.bridge.inspect(f.handle.generation), {accepted: true, value: {
        registers: {pc: 256, sp: 120}, variables: [{name: 'counter', value: 7}]
    }});
    assert.deepEqual(f.calls, [['inspect'], ['variables']]);
});

test('a CPU program counter and backend line do not become an authored editor location', () => {
    const f = fixture({steps: ['insn']});
    f.publish({session: {why: {pc: 256, line: 42}}, line: 42});
    assert.equal(f.bridge.read().source, null);
    assert.equal(f.bridge.read().line, null);
    assert.deepEqual(f.bridge.read().steps, ['insn']);
});

test('a stale route or replaced owner cannot touch the panel or runner', async () => {
    const f = fixture();
    assert.equal((await f.bridge.command(f.handle.generation, 'stop', {})).code, 'wrong-route');
    const replacement = f.bridge.register({target: 'new',
        read: () => ({phase: 'paused', attached: true}), execute: () => true});
    assert.equal((await f.bridge.command(f.handle.generation, 'stop', f.route)).code, 'stale-session');
    assert.deepEqual(f.calls, []);
    assert.equal(replacement.isCurrent(), true);
});

// Exercise the real panel's media delivery and runner registration, replacing
// only its lazy engine import. The small Z80 image avoids unrelated firmware,
// video and browser UI assets while retaining both route-identity boundaries.
const panelSource = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx', import.meta.url), 'utf8');
const bootFromMedia = new Function(`return async function (e) ${scopeAfter(panelSource, 'async _bootFromMedia (e)')}`)();
const createRunnerBody = scopeAfter(panelSource, 'async _createRunner (claim)').replace(
    /await import\(\s*\/\* webpackChunkName: "bw-debug" \*\/ '\.\.\/\.\.\/lib\/bw-debug\/debug-runner\.js'\)/,
    'await createRunnerModule()');
assert.doesNotMatch(createRunnerBody, /await import\(/, 'the engine import must be replaced explicitly');

function panelFixture () {
    const vm = {runtime: {bwCodeRunRoute: {}}};
    const panel = {
        props: {vm},
        state: {kind: 'z80', ui: {phase: 'idle'}},
        _runnerOwnership: createRunnerOwnership(),
        setState (change, done) { Object.assign(this.state, change); done?.(); },
        _ownsCodeMedia: new Function('detail', scopeAfter(panelSource, '_ownsCodeMedia (detail)')),
        _teardownRunner () {
            this._runnerOwnership.release();
            this._ideDebug?.release();
            this._ideDebug = null;
            this._runnerPromise = null;
        },
        _mountGuestTerminal () {},
        _updateHddDownloadSession () {},
        runner () {
            if (!this._runnerPromise) this._runnerPromise = this._createRunner(this._runnerOwnership.claim());
            return this._runnerPromise;
        },
        _bootFromMedia: bootFromMedia,
        // Start ownership (#2450): the real method, so a pending start is refused as the panel refuses it.
        _startRunner: new Function(`return async function (runner, options) ${scopeAfter(panelSource,
            'async _startRunner (runner, options)')}`)()
    };
    const createRunnerModule = () => ({createDebugRunner: options => {
        let current = {phase: 'ready', session: {}, capabilities: {steps: ['insn']}};
        return {state: () => current, setFirmware () {},
            start ({paused}) {
                current = {...current, phase: paused ? 'paused' : 'running'};
                options.onChange(current);
                return {accepted: true};
            }};
    }});
    panel._createRunner = new Function('createRunnerModule', 'ReactDOM', 'codeIdeSessionFor', 'createCodeDebugAdapter',
        `return async function (claim) ${createRunnerBody}`)(createRunnerModule,
        {unstable_batchedUpdates: action => action()}, codeIdeSessionFor, createCodeDebugAdapter);
    return {panel, vm, bridge: codeIdeSessionFor(vm)};
}

test('real media delivery preserves the exact Code route into the published runner', async () => {
    const {panel, vm, bridge} = panelFixture();
    const route = vm.runtime.bwCodeRunRoute;
    const detail = {bytes: Uint8Array.of(0x18, 0xfe), kind: 'z80', slotId: 'rom', codeRoute: route, startPaused: true};
    assert.equal(await panel._bootFromMedia({detail}), true);
    assert.equal(panel._bootMedia.codeRoute, route, 'route identity must not be reduced to a Boolean');
    assert.equal(bridge.read().route, route);
    assert.equal(bridge.read().phase, 'paused');
    assert.deepEqual(bridge.read().steps, ['insn']);
});

test('unrelated media cannot inherit the prior Code firmware route', async () => {
    const {panel, vm, bridge} = panelFixture();
    panel._userFirmware = {name: 'former-code.hex'};
    panel._codeFirmwareRoute = vm.runtime.bwCodeRunRoute;
    await panel._bootFromMedia({detail: {bytes: Uint8Array.of(0x18, 0xfe), kind: 'z80', slotId: 'rom'}});
    assert.equal(bridge.read().route, null);
    assert.equal(bridge.read().attached, true);
});

test('firmware route is captured only when its matching firmware is the execution input', async () => {
    const {panel, vm, bridge} = panelFixture();
    panel._codeFirmwareRoute = vm.runtime.bwCodeRunRoute;
    await panel.runner();
    assert.equal(bridge.read().route, null, 'a stale route without firmware does not own project blocks');
    panel._teardownRunner();
    panel._userFirmware = {name: 'code.hex'};
    await panel.runner();
    assert.equal(bridge.read().route, vm.runtime.bwCodeRunRoute);
});
