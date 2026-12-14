// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import {createRobotLabApi} from '../overlay/scratch-gui/src/lib/bw-sim/api/robot-lab-api.js';
import {robotLabRcxTarget, ROBOT_LAB_RCX_TARGET} from '../overlay/scratch-gui/src/lib/bw-sim/hubs/rcx/rcx-lab-target.js';
import {registerRcxTarget, rcxTargets, selectRcxTarget, virtualDownload} from '../overlay/scratch-gui/src/lib/rcx/rcx-targets.js';
import {queueRobotLabExample, takeRobotLabExample, ROBOT_LAB_EVENTS} from '../overlay/scratch-gui/src/lib/robot-lab-events.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx', import.meta.url), 'utf8');
const parts = [...source.matchAll(/^    (\w+) \(/gm)];
const names = new Set(['bindRuntime', 'releaseRuntime', 'changeRuntime', 'installApi', 'registerRcxTarget',
    'componentDidUpdate', 'componentWillUnmount']);
const methods = parts.flatMap((part, i) => names.has(part[1]) ? [source.slice(part.index, parts[i + 1].index)] : []);

const makeRuntime = () => new EventEmitter();
const project = runtime => ({runtime: runtime || makeRuntime()});
const loaded = () => {
    const state = {status: 'idle', loads: 0, runs: 0};
    return Object.assign(state, {
        loadProgram () { state.loads++; return {ok: true, log: 'loaded'}; },
        run () { state.runs++; state.status = 'running'; return true; }
    });
};

const fixture = ({first = project(), ready = true} = {}) => {
    const events = [];
    const host = {removeEventListener () {}};
    const document = {removeEventListener () {}};
    const Pane = new Function('window', 'document', 'ROBOT_LAB_EVENTS', 'CAMERA_PREFERENCES_EVENT',
        'cancelAnimationFrame', 'takeRobotLabExample', 'notifyEditorMenuActions',
        `return class { ${methods.join('\n')} }`)(host, document, ROBOT_LAB_EVENTS, 'camera', () => {},
        takeRobotLabExample, () => {});
    const pane = Object.assign(new Pane(), {
        props: {vm: first}, state: {status: 'ready'},
        session: {hubs: []},
        hub: loaded(),
        rcxHub () { return this.session ? this.hub : null; },
        setState (value) { Object.assign(this.state, value); },
        setManualOverride (enabled) { this.state.manualOverride = enabled; events.push('override'); },
        stopClock: () => events.push('stop-clock'),
        startClock: () => events.push('start-clock'),
        releaseRadioConnection: () => events.push('release-radio'),
        onBundleCollect () {},
        teardown () {},
        teardownEditor () {},
        openRequestedCodeExample () {
            events.push(['example', takeRobotLabExample(this.props.vm?.runtime)]);
        }
    });
    const lib = {createRobotLabApi, registerRcxTarget, robotLabRcxTarget, selectRcxTarget, ROBOT_LAB_RCX_TARGET};
    const bind = () => {
        if (pane.bindRuntime) pane.bindRuntime();
        else {
            if (!pane.onProgramStart) {
                pane.onProgramStart = () => { if (pane.state.manualOverride || pane.driveHold) pane.setManualOverride(false); };
                pane.props.vm?.runtime?.on('PROJECT_RUN_START', pane.onProgramStart);
            }
            if (pane.lib) { pane.registerRcxTarget(); pane.installApi(); }
        }
    };
    pane.lib = ready ? lib : null;
    bind();
    const swap = vm => {
        const previous = pane.props;
        pane.props = {vm};
        pane.componentDidUpdate(previous, {...pane.state});
    };
    return {pane, swap, events, lib, bind, first};
};

test('replacing a VM moves the Robot Lab API to the new runtime and closes the old handle', async () => {
    const {pane, swap, first} = fixture();
    const old = first.runtime.robotLab;
    const second = project();
    swap(second);
    assert.equal(first.runtime.robotLab, undefined);
    assert.equal(old.status(), 'no-model');
    assert.equal((await old.start()).ok, false);
    assert.equal(second.runtime.robotLab, pane.api);
    assert.notEqual(pane.api, old);
    assert.equal(pane.api.status(), 'ready');
});

test('a late program-start notification from the old runtime cannot stop new manual input', () => {
    const {pane, swap, first, events} = fixture();
    const old = first.runtime.listeners('PROJECT_RUN_START')[0];
    const second = project();
    swap(second);
    pane.state.manualOverride = true;
    old();
    assert.equal(pane.state.manualOverride, true);
    assert.equal(events.includes('override'), false);
    second.runtime.emit('PROJECT_RUN_START');
    assert.equal(pane.state.manualOverride, false);
});

test('the virtual RCX target moves to the new runtime and an old target handle loses its brick', async () => {
    const {pane, swap, first} = fixture();
    const target = first.runtime.rcxTargets.get(ROBOT_LAB_RCX_TARGET);
    const second = project();
    swap(second);
    assert.equal(rcxTargets(first.runtime).length, 0);
    assert.equal(rcxTargets(second.runtime)[0].id, ROBOT_LAB_RCX_TARGET);
    assert.equal(target.download(Uint8Array.of(1)).ok, false);
    assert.equal(pane.hub.loads, 0);
    selectRcxTarget(second.runtime, ROBOT_LAB_RCX_TARGET);
    assert.equal((await virtualDownload(second.runtime, Uint8Array.of(1))).ok, true);
    assert.equal(pane.hub.loads, 1);
});

test('a VM wrapper change invalidates its old API even when it shares the runtime', () => {
    const {pane, swap, first} = fixture();
    const old = pane.api;
    swap(project(first.runtime));
    assert.notEqual(pane.api, old);
    assert.equal(old.status(), 'no-model');
    assert.equal(first.runtime.listenerCount('PROJECT_RUN_START'), 1);
    assert.equal(first.runtime.robotLab, pane.api);
});

test('a runtime arriving after pane startup receives its API and RCX target', () => {
    const {pane, swap} = fixture({first: {}});
    const second = project();
    swap(second);
    assert.equal(second.runtime.robotLab, pane.api);
    assert.equal(rcxTargets(second.runtime)[0].id, ROBOT_LAB_RCX_TARGET);
});

test('a VM swap before the Lab chunk arrives binds hooks to the latest runtime only', () => {
    const {pane, swap, first, lib, bind} = fixture({ready: false});
    const second = project();
    swap(second);
    pane.lib = lib;
    bind();
    const api = pane.api;
    bind();
    assert.equal(first.runtime.robotLab, undefined);
    assert.equal(first.runtime.listenerCount('PROJECT_RUN_START'), 0);
    assert.equal(second.runtime.robotLab, api);
    assert.equal(pane.api, api);
    assert.equal(second.runtime.listenerCount('PROJECT_RUN_START'), 1);
});

test('changing projects cancels the queued old Code example and drains the current one', () => {
    const {swap, first, events} = fixture();
    const result = [];
    const old = {example: 'old', onResult: value => result.push(value)};
    const next = {example: 'next'};
    const second = project();
    queueRobotLabExample(first.runtime, old);
    queueRobotLabExample(second.runtime, next);
    swap(second);
    assert.deepEqual(result, [{ok: false, cancelled: true}]);
    assert.equal(takeRobotLabExample(first.runtime), null);
    assert.deepEqual(events.at(-1), ['example', next]);
});

test('swapping runtime beneath the same VM cancels work queued for its prior runtime', () => {
    const {pane, first, events} = fixture();
    const runtime = first.runtime;
    let canceled = false;
    queueRobotLabExample(runtime, {example: 'old', onResult: result => { canceled = result.cancelled; }});
    first.runtime = makeRuntime();
    pane.componentDidUpdate(pane.props, {...pane.state});
    assert.equal(canceled, true);
    assert.equal(runtime.listenerCount('PROJECT_RUN_START'), 0);
    assert.equal(first.runtime.robotLab, pane.api);
    assert.equal(events.includes('stop-clock'), true);
});

test('a VM swap pauses the retained scene, cancels Run, and rebinds the selected brick', () => {
    const {pane, swap, events} = fixture();
    const session = pane.session;
    pane.state.status = 'running';
    pane.state.programLoading = true;
    pane.runConnection = {};
    pane.programRequest = new AbortController();
    const pending = pane.programRequest;
    pane.observeConnection = action => action();
    pane.connections = {
        snapshot: () => ({hubId: 'nxt', bricks: [{id: 'ev3'}, {id: 'nxt'}]}),
        setScene: (scene, options) => events.push(['scene', scene, options])
    };
    swap(project());
    assert.equal(pane.session, session);
    assert.equal(pane.runConnection, null);
    assert.equal(pending.signal.aborted, true);
    assert.equal(pane.state.programLoading, false);
    assert.equal(pane.state.status, 'paused');
    assert.ok(events.includes('stop-clock'));
    assert.ok(events.some(event => Array.isArray(event) && event[0] === 'scene' &&
        event[1] === session && event[2].hubId === 'nxt'));
});

test('a failed old listener removal still releases its API and RCX and binds the new VM', () => {
    const {pane, swap, first} = fixture();
    first.runtime.removeListener = () => { throw new Error('listener failure'); };
    const next = project();
    swap(next);
    assert.equal(first.runtime.robotLab, undefined);
    assert.equal(rcxTargets(first.runtime).length, 0);
    assert.equal(next.runtime.robotLab, pane.api);
    assert.equal(next.runtime.listenerCount('PROJECT_RUN_START'), 1);
    assert.match(pane.state.message, /runtime binding failed/);
});

test('unmount detaches its captured runtime even if props already point at a different VM', () => {
    const {pane, first} = fixture();
    const next = project();
    const foreign = {dispose () { assert.fail('foreign API disposed'); }};
    pane.props = {vm: next};
    next.runtime.robotLab = foreign;
    pane.componentWillUnmount();
    assert.equal(first.runtime.robotLab, undefined);
    assert.equal(first.runtime.listenerCount('PROJECT_RUN_START'), 0);
    assert.equal(rcxTargets(first.runtime).length, 0);
    assert.equal(next.runtime.robotLab, foreign);
});

test('a pending Start on the old API settles when the pane moves to a different project', async () => {
    const {pane, swap} = fixture();
    const gate = Promise.withResolvers();
    pane.apiStart = () => gate.promise;
    const pending = pane.api.start();
    swap(project());
    try {
        const result = await Promise.race([pending, setImmediate(null)]);
        assert.equal(result?.code, 'no-model');
    } finally { gate.resolve(); await pending; }
});

for (const replacement of [false, true]) {
    test(`a queued virtual RCX download is refused after ${replacement ? 'target replacement' : 'target removal'}`, async () => {
        const runtime = makeRuntime();
        let calls = 0;
        const target = {id: 'virtual', download: () => { calls++; return {ok: true}; }};
        const unbind = registerRcxTarget(runtime, target);
        const pending = virtualDownload(runtime, Uint8Array.of(1), {target: 'virtual'});
        if (replacement) registerRcxTarget(runtime, {...target});
        else unbind();
        assert.equal((await pending).ok, false);
        assert.equal(calls, 0);
    });
}

for (const phase of ['load', 'run']) {
    test(`an RCX replacement during ${phase} cannot publish or start the wrong hub`, () => {
        const old = loaded();
        const next = loaded();
        let active = old;
        let published = 0;
        if (phase === 'load') old.loadProgram = () => { active = next; return {ok: true}; };
        else old.run = () => { active = next; return true; };
        const target = robotLabRcxTarget(() => active, {onLoaded: () => { published++; }});
        assert.equal(target.download(Uint8Array.of(1)).ok, false);
        assert.equal(old.runs, 0);
        assert.equal(next.runs, 0);
        assert.equal(published, 0);
    });
}

test('a same-runtime VM handoff keeps the RCX selection tied to its new target', () => {
    const {swap, first} = fixture();
    const previous = first.runtime.rcxTargets.get(ROBOT_LAB_RCX_TARGET);
    selectRcxTarget(first.runtime, ROBOT_LAB_RCX_TARGET);
    swap(project(first.runtime));
    assert.equal(first.runtime.rcxDownloadTarget, ROBOT_LAB_RCX_TARGET);
    assert.notEqual(first.runtime.rcxTargets.get(ROBOT_LAB_RCX_TARGET), previous);
});

test('a reentrant VM swap retires even a listener that finishes registering late', () => {
    const {pane, swap, first} = fixture();
    const middle = project();
    const winner = project();
    const on = middle.runtime.on.bind(middle.runtime);
    middle.runtime.on = (type, listener) => {
        swap(winner);
        return on(type, listener);
    };
    swap(middle);
    assert.equal(pane.props.vm, winner);
    assert.equal(first.runtime.robotLab, undefined);
    assert.equal(middle.runtime.listenerCount('PROJECT_RUN_START'), 0);
    assert.equal(middle.runtime.robotLab, undefined);
    assert.equal(winner.runtime.robotLab, pane.api);
});
