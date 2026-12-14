// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {SimLabClock} from '../overlay/scratch-gui/src/lib/bw-sim/sim-clock.js';
import {SimSession} from '../overlay/scratch-gui/src/lib/bw-sim/sim-session.js';

const fixture = t => {
    const batches = [];
    const snapshots = (t = 0) => ({t, bodies: Float64Array.of(0, 0, 0, 0, 0, 0, 1), joints: Float64Array.of(0, 0)});
    const mock = {
        disposals: 0,
        simBatch (request) {
            const reply = Promise.withResolvers();
            batches.push({request, ...reply});
            return reply.promise;
        },
        async simDispose () { this.disposals++; }
    };
    const session = new SimSession({model: {}, mechanism: {bodies: [{id: 'body'}], joints: [{id: 'joint'}]},
        hubs: [], worker: mock, loaded: {scene: 5, ...snapshots()}});
    t.after(() => session.dispose());
    const clockFor = () => {
        const tasks = [];
        const clock = new SimLabClock({defer: fn => tasks.push(fn), wallNow: () => 0});
        const steps = [];
        const runtime = {currentStepTime: 20, _step () { steps.push([clock.programMs, session.time]); }};
        t.after(() => clock.uninstall());
        return {clock, runtime, tasks, steps};
    };
    return {mock, session, batches, clockFor, snapshots};
};

const settleError = async promise => {
    const pending = Symbol('pending physics');
    const result = await Promise.race([promise.then(() => null, error => error), setImmediate(pending)]);
    assert.notEqual(result, pending, 'the queued idle waiter must settle immediately after failure');
    return result;
};

test('Pause then Run on the same session waits for the old worker batch and rebases program time', async t => {
    const {session, clockFor, batches, snapshots} = fixture(t);
    const {clock, runtime, tasks, steps} = clockFor();
    clock.install(runtime, session);
    runtime._step();
    tasks.shift()();
    clock.uninstall();
    clock.install(runtime, session);
    runtime._step();
    assert.deepEqual(steps, [[0, 0]]);
    assert.equal(batches.length, 1);
    batches[0].resolve(snapshots(0.02));
    await session.idle();
    assert.equal(clock.programMs, 0);
    runtime._step();
    assert.deepEqual(steps, [[0, 0], [0, 20]]);
    assert.equal(clock.simulatedMs, 0);
    tasks.shift()();
    batches[1].resolve(snapshots(0.04));
    await session.idle();
    await setImmediate();
    assert.equal(clock.programMs, 20);
    assert.equal(clock.simulatedMs, 20);
    assert.equal(clock.stats.maxSkewMs, 0);
});

test('a different clock joins a manual batch that predates its installation', async t => {
    const {session, clockFor, batches, snapshots} = fixture(t);
    const {clock, runtime, steps} = clockFor();
    session.tick(25);
    clock.install(runtime, session);
    runtime._step();
    assert.deepEqual(steps, []);
    batches[0].resolve(snapshots(0.025));
    await session.idle();
    runtime._step();
    assert.deepEqual(steps, [[0, 25]]);
    assert.equal(clock.simulatedMs, 0);
});

test('a newly queued external tick also blocks the first program step', async t => {
    const {session, clockFor, batches, snapshots} = fixture(t);
    const {clock, runtime, steps} = clockFor();
    clock.install(runtime, session);
    session.tick(25);
    runtime._step();
    assert.deepEqual(steps, []);
    batches[0].resolve(snapshots(0.025));
    await session.idle();
    runtime._step();
    assert.deepEqual(steps, [[0, 25]]);
    assert.equal(clock.simulatedMs, 0);
});

test('a clock starting inside a physics observer waits for all listeners to see the accepted batch', async t => {
    const {session, clockFor, batches, snapshots} = fixture(t);
    const {clock, runtime, steps} = clockFor();
    session.onAdvance(() => {
        clock.install(runtime, session);
        runtime._step();
    });
    let observed;
    session.onAdvance(() => { observed = steps.length; });
    session.tick(10);
    batches[0].resolve(snapshots(0.01));
    await session.idle();
    assert.equal(observed, 0);
    runtime._step();
    assert.deepEqual(steps, [[0, 10]]);
});

test('a reentrant observer tick waits until the current batch finishes publishing', async t => {
    const {session, batches, snapshots} = fixture(t);
    session.onAdvance(() => { if (session.time === 10) session.tick(10); });
    let posted;
    session.onAdvance(() => { if (session.time === 10) posted = batches.length; });
    session.tick(10);
    batches[0].resolve(snapshots(0.01));
    await setImmediate();
    assert.equal(posted, 1);
    assert.equal(batches.length, 2);
    batches[1].resolve(snapshots(0.02));
    await session.idle();
    assert.equal(session.time, 20);
});

for (const queued of [false, true]) {
    test(`worker rejection remains visible to later idle calls ${queued ? 'with' : 'without'} queued ticks`, async t => {
        const {session, batches} = fixture(t);
        const reason = new Error('worker went away');
        session.tick(10);
        if (queued) session.tick(15);
        const waiting = settleError(session.idle());
        batches[0].reject(reason);
        assert.equal(await waiting, reason);
        assert.equal(await settleError(session.idle()), reason);
        assert.equal(session.time, 0);
        assert.equal(batches.length, 1);
    });
}

test('an exception posting a batch fails the session and settles idle', async t => {
    const {session, mock} = fixture(t);
    const reason = new Error('the batch could not be posted');
    mock.simBatch = () => { throw reason; };
    session.tick(10);
    assert.equal(await settleError(session.idle()), reason);
    assert.equal(session.time, 0);
});

for (const [label, invalid] of [
    ['body vector', {bodies: []}], ['joint reading', {joints: [0, NaN]}], ['timestamp', {t: Infinity}]
]) {
    test(`an invalid worker ${label} fails without accepting the snapshot`, async t => {
        const {session, batches, snapshots} = fixture(t);
        const before = session.snapshot();
        session.tick(10);
        const waiting = settleError(session.idle());
        batches[0].resolve({...snapshots(0.01), ...invalid});
        assert.match((await waiting)?.message, /invalid scene snapshot/);
        assert.deepEqual(session.snapshot(), before);
        assert.equal(session.time, 0);
    });
}

test('an observer exception rejects pending work without losing the last accepted snapshot', async t => {
    const {session, batches, snapshots} = fixture(t);
    const reason = new Error('telemetry observer failed');
    session.onAdvance(() => { throw reason; });
    session.tick(10);
    session.tick(20);
    const waiting = settleError(session.idle());
    batches[0].resolve(snapshots(0.01));
    assert.equal(await waiting, reason);
    assert.equal(session.time, 10);
    assert.equal(session.core.time, 0.01);
    assert.equal(batches.length, 1);
});

test('disposing a busy scene twice retires its worker once and ignores its late reply', async t => {
    const {session, mock, batches, snapshots} = fixture(t);
    session.tick(10);
    const waiting = session.idle();
    session.dispose();
    session.dispose();
    await waiting;
    assert.equal(mock.disposals, 1);
    batches[0].resolve(snapshots(0.01));
    await setImmediate();
    assert.equal(session.time, 0);
});

for (const ms of [NaN, Infinity, -1]) {
    test(`rejecting a duration of ${ms} leaves the scene available for a valid tick`, async t => {
        const {session, batches, snapshots} = fixture(t);
        assert.throws(() => session.tick(ms), RangeError);
        assert.equal(batches.length, 0);
        session.tick(10);
        batches[0].resolve(snapshots(0.01));
        await session.idle();
        assert.equal(session.time, 10);
    });
}

test('a synchronous error posting a checkpoint redo settles the original idle waiter', async t => {
    const {session, mock, batches, snapshots} = fixture(t);
    const reason = new Error('the redo could not be posted');
    const original = mock.simBatch.bind(mock);
    mock.simBatch = request => {
        if (request.redo) throw reason;
        return original(request);
    };
    let revision = 0;
    session.hubs = [{id: 'hub', hub: {exportState: () => revision, stateKey: value => String(value)}}];
    session.bridge = {due: () => 1, dispose () {}};
    session.tick(5);
    const waiting = settleError(session.idle());
    revision++;
    batches[0].resolve(snapshots(0.005));
    assert.equal(await waiting, reason);
    assert.equal(session.time, 0);
    assert.equal(batches.length, 1);
});

test('a scene still retires worker physics and settles pending idle after a hub teardown error', async t => {
    const {session, mock, batches, snapshots} = fixture(t);
    const fault = new Error('hub teardown failed');
    session.tick(20);
    const waiting = session.idle();
    session.bridge = {dispose () { throw fault; }};
    assert.throws(() => session.dispose(), error => error instanceof AggregateError && error.errors.includes(fault));
    await waiting;
    assert.equal(mock.disposals, 1);
    batches[0].resolve(snapshots(0.02));
    await setImmediate();
    assert.equal(session.time, 0);
});

test('measurement and runner retirement faults cannot skip bridge and worker cleanup', async t => {
    const {session, mock} = fixture(t);
    const faults = [new Error('collector failed'), new Error('runner failed')];
    let bridgeClosed = false;
    session._measurementCollector = {detach () { throw faults[0]; }};
    session.runner = {dispose () { throw faults[1]; }};
    session.bridge = {dispose () { bridgeClosed = true; }};
    assert.throws(() => session.dispose(), error => error instanceof AggregateError &&
        faults.every(fault => error.errors.includes(fault)));
    assert.equal(bridgeClosed, true);
    assert.equal(mock.disposals, 1);
});

test('a synchronous worker disposal error never strands idle waiters', async t => {
    const {session, mock} = fixture(t);
    const fault = new Error('dispose could not be posted');
    session.tick(20);
    const waiting = session.idle();
    mock.simDispose = () => { throw fault; };
    assert.throws(() => session.dispose(), error => error instanceof AggregateError && error.errors.includes(fault));
    await waiting;
    assert.equal(session.physicsPending, false);
});
