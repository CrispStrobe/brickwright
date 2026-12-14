// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhysicsHost} from '../overlay/scratch-gui/src/lib/bw-sim/physics/physics-host.js';
import {SimHubBridge, HubReplay} from '../overlay/scratch-gui/src/lib/bw-sim/hub-bridge.js';
import {createSimRunner} from '../overlay/scratch-gui/src/lib/bw-sim/sim-worker-protocol.js';
import {SimSession} from '../overlay/scratch-gui/src/lib/bw-sim/sim-session.js';

const bodies = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
const snapshot = () => ({t: 0, bodies: bodies.slice(), joints: new Float64Array(0)});
const mechanism = {version: 2, bodies: [{id: 'main', motion: 'dynamic', parts: []}], joints: [], gears: [],
    sensors: [], actuators: [], devices: []};

const testHost = ({makeRunner, makeCore, postReply} = {}) => {
    const replies = [];
    const host = createPhysicsHost({
        loadJolt: async () => ({}), createPhysicsCore: makeCore,
        createSimRunner: makeRunner, post: reply => { postReply?.(reply); replies.push(reply); }
    });
    let count = 0;
    return {
        async send(type, options = {}) {
            await host.handle({type, id: ++count, ...options});
            return replies.at(-1);
        }
    };
};

for (const stage of ['allocation', 'poses', 'readings', 'reply']) {
    test(`a worker scene rejected during ${stage} leaves the previous scene usable`, async () => {
        const destroyed = [];
        const {send} = testHost({
            makeRunner: ({mechanism: id}) => {
                if (id === 'bad' && stage === 'allocation') throw new Error('allocation failed');
                return {
                    poses () { if (id === 'bad' && stage === 'poses') throw new Error('poses failed'); return snapshot(); },
                    readings () { if (id === 'bad' && stage === 'readings') throw new Error('readings failed'); return {}; },
                    run: () => ({...snapshot(), t: id === 'old' ? 1 : 2, frames: []}),
                    destroy () { destroyed.push(id); }
                };
            },
            postReply: reply => {
                if (reply.type === 'sim-loaded' && reply.id === 2 && stage === 'reply') throw new Error('reply failed');
            }
        });
        const old = await send('sim-load', {mechanism: 'old'});
        const refused = await send('sim-load', {mechanism: 'bad'});
        assert.equal(refused.type, 'error');
        assert.equal((await send('sim-batch', {scene: old.id})).t, 1);
        assert.deepEqual(destroyed, stage === 'allocation' ? [] : ['bad']);
        const next = await send('sim-load', {mechanism: 'next'});
        await send('sim-dispose', {scene: old.id});
        assert.equal((await send('sim-batch', {scene: next.id})).t, 2);
        await send('sim-dispose', {scene: next.id});
        assert.deepEqual(destroyed, [...(stage === 'allocation' ? [] : ['bad']), 'old', 'next']);
    });
}

for (const operation of ['load', 'reset']) {
    test(`a rejected core ${operation} preserves the previous core and its position`, async () => {
        const old = {...mechanism, offset: 2};
        const {send} = testHost({makeCore: (_J, candidate) => {
            if (candidate.fail) throw new Error('core factory failed');
            let time = candidate.offset;
            return {step: dt => { time += dt; }, snapshot: () => ({...snapshot(), t: time}), destroy () {}};
        }});
        await send('load', {mechanism: old});
        await send('step', {dtSeconds: 1});
        if (operation === 'reset') old.fail = true;
        const refused = await send(operation, {mechanism: {...mechanism, fail: true}});
        assert.equal(refused.type, 'error');
        assert.equal((await send('step', {dtSeconds: 1})).t, 4);
        await send('dispose');
    });
}

test('if creating a later mirror fails, the runner releases every earlier acquisition', () => {
    const cleanup = [];
    const error = new Error('second mirror failed');
    assert.throws(() => createSimRunner({mechanism, stepMs: 5, hubs: [{id: 'one'}, {id: 'two'}],
        createPhysicsCore: () => ({destroy: () => cleanup.push('core')}),
        registry: {create: (_profile, {id}) => {
            if (id === 'two') throw error;
            return {dispose: () => cleanup.push(id)};
        }}}), thrown => thrown === error);
    assert.deepEqual(cleanup, ['one', 'core']);
});

test('if a mirror cannot be plugged, the runner releases it and the core', () => {
    const cleanup = [];
    const error = new Error('mirror plug failed');
    assert.throws(() => createSimRunner({mechanism, stepMs: 5, hubs: [{id: 'one', body: 'main'}],
        createPhysicsCore: () => ({bodyPose: () => ({rotation: [0, 0, 0, 1]}), destroy: () => cleanup.push('core')}),
        registry: {create: () => ({id: 'one', plug () { throw error; }, dispose: () => cleanup.push('one')})}}),
    thrown => thrown === error);
    assert.deepEqual(cleanup, ['one', 'core']);
});

test('runner destruction disposes its mirror even when disposal throws, and retires the core only once', () => {
    const cleanup = [];
    const error = new Error('mirror dispose failed');
    const runner = createSimRunner({mechanism, stepMs: 5, hubs: [{id: 'one', body: 'main'}],
        createPhysicsCore: () => ({bodyPose: () => ({rotation: [0, 0, 0, 1]}), destroy: () => cleanup.push('core')}),
        registry: {create: () => ({id: 'one', plug: () => [], dispose () { cleanup.push('one'); throw error; }})}});
    assert.throws(runner.destroy, thrown => thrown instanceof AggregateError && thrown.errors.includes(error));
    runner.destroy();
    assert.deepEqual(cleanup, ['one', 'core']);
});

const sceneFixture = () => {
    const events = [];
    const hub = {
        id: 'lab-direct', profile: {},
        plug () { events.push('plug'); return []; },
        dispose () { events.push('hub closed'); }
    };
    const catalog = new Map();
    const model = {parts: []};
    const prepared = {model, runModel: model, issues: [], mechanism: {...mechanism,
        hubs: [{id: 'lab-direct', profile: 'lab-direct', body: 'main'}]}};
    const load = Promise.withResolvers();
    const worker = {
        simLoad () { events.push('load'); return load.promise; },
        async simDispose (id) { events.push(['world closed', id]); }
    };
    const registry = {has: () => true, create: () => hub};
    const options = {catalog, prepared, worker, registry};
    return {options, hub, events, load};
};

test('a scene canceled before load cannot allocate worker physics or plug its hubs', async () => {
    const {options, events, load} = sceneFixture();
    load.resolve({scene: 2, ...snapshot()});
    const result = await SimSession.fromText('', {...options, isCurrent: () => false});
    try {
        assert.equal(result.session, null);
        assert.deepEqual(events, []);
    } finally { result.session?.dispose(); }
});

test('a superseded worker load retires the returned world without plugging its old hubs', async () => {
    const {options, events, load} = sceneFixture();
    let current = true;
    const pending = SimSession.fromText('', {...options, isCurrent: () => current});
    current = false;
    load.resolve({scene: 7, ...snapshot()});
    const result = await pending;
    try {
        assert.equal(result.session, null);
        assert.deepEqual(events, ['load', ['world closed', 7], 'hub closed']);
    } finally { result.session?.dispose(); }
});

test('a superseded worker load rejection skips the in-thread fallback', async () => {
    const {options, events, load} = sceneFixture();
    let current = true;
    const pending = SimSession.fromText('', {...options, isCurrent: () => current});
    current = false;
    load.reject(new Error('worker fault after new selection'));
    const result = await pending;
    try {
        assert.equal(result.session, null);
        assert.deepEqual(events, ['load', 'hub closed']);
    } finally { result.session?.dispose(); }
});

test('hub installation failure retires the worker scene and disposes the partial adapter', async () => {
    const {options, events, load, hub} = sceneFixture();
    const reason = new Error('hub plug failed');
    hub.plug = () => { events.push('plug'); throw reason; };
    load.resolve({scene: 8, ...snapshot()});
    await assert.rejects(SimSession.fromText('', options), error => error === reason);
    assert.deepEqual(events, ['load', 'plug', ['world closed', 8], 'hub closed']);
});

test('a later hub factory exception retires already allocated scene hubs', async () => {
    const {options, hub, events} = sceneFixture();
    options.prepared.mechanism.hubs = [
        {id: 'first', profile: 'ev3', body: 'main'}, {id: 'second', profile: 'nxt', body: 'main'}
    ];
    const failure = new Error('second hub factory failed');
    await assert.rejects(SimSession.fromText('', {...options, createHub: ({id}) => {
        if (id === 'second') throw failure;
        return hub;
    }}), error => error === failure);
    assert.deepEqual(events, ['hub closed']);
});

for (const Bridge of [SimHubBridge, HubReplay]) {
    test(`${Bridge.name} releases the later hubs when retiring the first hub throws`, () => {
        const bridge = Object.create(Bridge.prototype);
        const first = new Error('hub A could not retire');
        const third = new Error('hub C could not retire');
        const stopped = [];
        bridge.hubs = [
            {hub: {dispose () { stopped.push('A'); throw first; }}},
            {hub: {dispose () { stopped.push('B'); }}},
            {hub: {dispose () { stopped.push('C'); throw third; }}}
        ];
        assert.throws(() => bridge.dispose(), error => error instanceof AggregateError &&
            error.errors[0] === first && error.errors[1] === third);
        bridge.dispose();
        assert.deepEqual(stopped, ['A', 'B', 'C']);
    });
}
