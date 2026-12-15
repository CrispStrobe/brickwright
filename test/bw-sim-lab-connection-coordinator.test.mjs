// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLabConnectionCoordinator, labConnectionRoutes} from '../overlay/scratch-gui/src/lib/bw-sim/transports/lab-connection-coordinator.js';
import {createLabExtensionConnection, serializeLabLegacyConnection} from '../overlay/scratch-gui/src/lib/bw-sim/transports/lab-extension-connection.js';
import {createLabVirtualTransports} from '../overlay/scratch-gui/src/lib/bw-sim/transports/lab-virtual-transports.js';
import {Ev3VirtualHub} from '../overlay/scratch-gui/src/lib/bw-sim/hubs/ev3/ev3-virtual-hub.js';
const deferred = () => { let resolve; const promise = new Promise(done => { resolve = done; }); return {promise, resolve}; };
const makeScene = () => ({hubs: [{id: 'brick', profile: 'ev3', hub: new Ev3VirtualHub()}]});

const fixture = (t, {connect = () => {}, disconnect = () => {}, prepareRun = () => {}, startClock = null, onState = () => {}, onGetVM = () => {}, autoCleanup = true} = {}) => {
    let connected = false;
    const events = [];
    const state = {clock: false, flags: 0, calls: 0, closes: 0};
    const physicalFetch = async () => { throw new Error('physical network fallback'); };
    const host = {fetch: physicalFetch, WebSocket: class PhysicalSocket {}};
    const navigatorHost = {};
    const vm = {runtime: {_primitives: {
        ev3comprehensive_disconnect: async () => { state.closes++; await disconnect(state.closes); connected = false; },
        ev3comprehensive_setMode: () => {},
        ev3comprehensive_connect: async () => { state.calls++; connected = true; await connect(state.calls); },
        ev3comprehensive_isConnected: () => connected
    }}, stopAll () { events.push('stop'); }, greenFlag () { state.flags++; }};
    const routing = createLabVirtualTransports({host, navigatorHost});
    const coordinator = createLabConnectionCoordinator({getVM: () => { onGetVM(); return state.vm || vm; }, host, navigatorHost, routing,
        stopClock: () => { state.clock = false; events.push('clock-stop'); }, stopProgram: oldVM => oldVM?.stopAll(),
        startClock: () => { state.clock = true; if (startClock) startClock(coordinator); }, prepareRun,
        onState: value => { events.push(value.status); onState(value, coordinator); }});
    if (autoCleanup) t.after(async () => { await coordinator.dispose(); });
    return {coordinator, routing, host, navigatorHost, vm, state, events, physicalFetch};
};
const selected = async f => { await f.coordinator.setScene(makeScene()); await f.coordinator.select({route: 'bridge'}); };

test('route choices refuse unsupported and firmware-owned inputs', () => {
    const s = makeScene();
    assert.deepEqual(labConnectionRoutes(s, s.hubs[0]), ['bluetooth', 'serial', 'bridge', 'http']);
    assert.deepEqual(labConnectionRoutes({...s, lockstep: {}}, s.hubs[0]), []);
    assert.deepEqual(labConnectionRoutes(s, {profile: 'rcx', hub: {}}), []);
    assert.deepEqual(labConnectionRoutes(s, {profile: 'wedo2', hub: {protocol: 'wedo2'}}), ['bluetooth']);
});

test('Connect admits routes without starting execution; explicit Run starts once and Disconnect invalidates synchronously', async t => {
    const f = fixture(t);
    await selected(f);
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503, 'selection alone exposes no brick');
    await f.coordinator.connect();
    assert.equal(f.coordinator.snapshot().status, 'connected');
    assert.equal(f.state.flags, 0); assert.equal(f.state.clock, false);
    assert.deepEqual(await (await f.host.fetch('http://localhost:8080/')).json(), {status: 'ev3_bridge_active'});
    await f.coordinator.run();
    assert.equal(f.state.flags, 1); assert.equal(f.state.clock, true);
    const cleanup = f.coordinator.disconnect();
    assert.equal(f.state.clock, false);
    assert.equal(f.coordinator.snapshot().status, 'idle');
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
    await cleanup;
});

test('a delayed old provider cannot expose or start the replacement scene, and the newer connect waits for cleanup', async t => {
    const gate = deferred(); const entered = deferred();
    const f = fixture(t, {connect: n => { if (n === 1) { entered.resolve(); return gate.promise; } }});
    t.after(() => gate.resolve());
    await selected(f);
    const first = f.coordinator.connect();
    const firstRefusal = assert.rejects(first, {name: 'AbortError'});
    await entered.promise;
    const replacement = makeScene(); replacement.hubs[0].hub.pressButton(1, true);
    const cleanup = f.coordinator.setScene(replacement);
    assert.equal(f.coordinator.snapshot().status, 'idle');
    assert.equal(f.state.clock, false); assert.equal(f.state.flags, 0);
    assert.equal((await f.host.fetch('http://localhost:8080/button/up')).status, 503, 'late old requests cannot reach the new brick');
    const next = f.coordinator.connect();
    await Promise.resolve(); assert.equal(f.state.calls, 1);
    gate.resolve(); await firstRefusal; await cleanup; await next;
    assert.equal(f.state.calls, 2);
    assert.deepEqual(await (await f.host.fetch('http://localhost:8080/button/up')).json(), {value: true});
    assert.equal(f.state.flags, 0);
});

test('Stop while the pane commits Run prevents a late clock install and green flag; retry remains usable', async t => {
    const gate = deferred(); const entered = deferred(); let prepares = 0;
    const f = fixture(t, {prepareRun: () => { if (++prepares === 1) { entered.resolve(); return gate.promise; } }});
    t.after(() => gate.resolve());
    await selected(f);
    const run = f.coordinator.run(); const stopped = assert.rejects(run, {name: 'AbortError'});
    await entered.promise;
    const cleanup = f.coordinator.disconnect();
    assert.equal(f.state.clock, false);
    gate.resolve(); await stopped; await cleanup;
    assert.equal(f.state.clock, false, "late completion must not reinstall the stopped world clock");
    assert.equal(f.state.flags, 0);
    await f.coordinator.run(); assert.equal(f.state.flags, 1);
});

test('replacement during clock installation cannot reach the VM green flag', async t => {
    let cleanup;
    const f = fixture(t, {startClock: coordinator => { cleanup = coordinator.setScene(makeScene()); }});
    await selected(f);
    await assert.rejects(f.coordinator.run(), {name: 'AbortError'});
    await cleanup;
    assert.equal(f.state.clock, false); assert.equal(f.state.flags, 0);
});

test('a failed connection with successful rollback can be retried', async t => {
    const failure = new Error('connection refused');
    const f = fixture(t, {connect: n => { if (n === 1) throw failure; }});
    await selected(f);
    await assert.rejects(f.coordinator.connect(), error => error === failure);
    assert.equal(f.coordinator.snapshot().status, 'failed');
    await f.coordinator.connect();
    assert.equal(f.coordinator.snapshot().status, 'connected');
    assert.equal(f.state.calls, 2); assert.equal(f.state.flags, 0);
});

test('the newest reentrant Run intent wins when publication requests another Run', async t => {
    let second; let once = false;
    const f = fixture(t, {onState: (value, coordinator) => {
        if (value.status === 'connecting' && !once) { once = true; second = coordinator.run(); }
    }});
    await selected(f);
    await assert.rejects(f.coordinator.run(), {name: 'AbortError'});
    await second;
    assert.equal(f.state.flags, 1);
});

test('failed connecting publication cannot start a provider or strand the request', async t => {
    const failure = new Error('state publication failed'); let once = false;
    const f = fixture(t, {onState: value => {
        if (value.status === 'connecting' && !once) { once = true; throw failure; }
    }});
    await selected(f);
    await assert.rejects(Promise.resolve().then(() => f.coordinator.connect()), error => error === failure);
    await Promise.resolve();
    assert.equal(f.state.calls, 0);
    assert.equal(f.state.clock, false);
    assert.equal(f.coordinator.snapshot().status, 'failed');
    await f.coordinator.connect();
    assert.equal(f.state.calls, 1);
});

test('failed producer cleanup remains visible and quarantines routes until the provider is actually retired', async t => {
    const failure = new Error('provider cleanup failed');
    let fail = false;
    const f = fixture(t, {autoCleanup: false, disconnect: () => { if (fail) throw failure; }});
    t.after(async () => {
        // Retire the injected failing producer before releasing this test's
        // independently owned routing resource. No product cleanup is faked.
        fail = false;
        await f.vm.runtime._primitives.ev3comprehensive_disconnect();
        await f.routing.dispose();
    });
    await selected(f); await f.coordinator.connect();
    fail = true;
    await assert.rejects(f.coordinator.disconnect(), error => error === failure);
    await assert.rejects(f.coordinator.connect(), error => error === failure);
    assert.equal(f.state.calls, 1, 'failed cleanup cannot admit a new producer');
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
    const disposing = f.coordinator.dispose();
    await assert.rejects(disposing, error => error === failure);
    assert.equal(f.coordinator.dispose(), disposing, 'repeat disposal retains the same failed result');
    await assert.rejects(f.coordinator.dispose(), error => error === failure);
    assert.notEqual(f.host.fetch, f.physicalFetch, 'late old requests retain virtual refusal instead of physical fallback');
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
});


test('an API world pause during the running commit cancels startup without stopping the current program or losing the connection', async t => {
    const gate = deferred(); const entered = deferred();
    const f = fixture(t, {prepareRun: () => { entered.resolve(); return gate.promise; }});
    t.after(() => gate.resolve());
    await selected(f);
    const run = f.coordinator.run();
    const refused = assert.rejects(run, {name: 'AbortError'});
    await entered.promise;
    const stops = f.events.filter(event => event === 'stop').length;
    f.coordinator.pauseRun();
    assert.equal(f.state.clock, false);
    assert.equal(f.events.filter(event => event === 'stop').length, stops);
    gate.resolve(); await refused;
    assert.equal(f.state.clock, false, "world pause survives the delayed running commit");
    assert.equal(f.state.flags, 0);
    assert.equal(f.coordinator.snapshot().status, 'connected');
});


test('VM replacement cannot transfer old-scene cleanup to the new VM', async t => {
    const f = fixture(t);
    await selected(f); await f.coordinator.connect();
    const before = f.events.filter(event => event === 'stop').length;
    let foreignStops = 0;
    f.state.vm = {stopAll () {foreignStops++;}};
    await f.coordinator.disconnect();
    assert.equal(foreignStops, 0);
    assert.equal(f.events.filter(event => event === 'stop').length, before + 1);
});

for (const stage of ['prepare', 'clock', 'greenFlag']) test(`a current ${stage} failure retires execution and routes before rejecting, then permits recovery`, async t => {
    const failure = new Error(`${stage} failed after admission`);
    let attempts = 0;
    const f = fixture(t, {
        prepareRun: stage === 'prepare' ? () => {if (++attempts === 1) throw failure;} : () => {},
        startClock: stage === 'clock' ? () => {if (++attempts === 1) throw failure;} : null
    });
    await selected(f);
    if (stage === 'greenFlag') {
        f.vm.greenFlag = () => {f.state.flags++; f.state.program = true; if (++attempts === 1) throw failure;};
        const original = f.vm.stopAll;
        f.vm.stopAll = () => {f.state.program = false; original();};
    }
    await assert.rejects(f.coordinator.run(), error => error === failure);
    assert.equal(f.state.clock, false, 'failure cannot leave a partially installed world clock');
    assert.notEqual(f.state.program, true, 'a partially started script must be stopped');
    assert.equal(f.coordinator.snapshot().status, 'failed');
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503, 'failed execution cannot expose its old route');
    await f.coordinator.run();
    assert.equal(f.state.clock, true);
    assert.equal(f.coordinator.snapshot().status, 'connected');
    assert.equal(f.state.flags, stage === 'greenFlag' ? 2 : 1);
});

test('execution and rollback failures are both retained, and uncertain cleanup blocks another admission', async t => {
    const failure = new Error('clock installation failed');
    const cleanup = new Error('program retirement failed');
    let armed = false;
    const f = fixture(t, {startClock: () => {armed = true; throw failure;}, autoCleanup: false});
    await selected(f);
    const original = f.vm.stopAll;
    f.vm.stopAll = () => {original(); if (armed) throw cleanup;};
    await assert.rejects(f.coordinator.run(), error => error instanceof AggregateError &&
        error.errors.includes(failure) && error.errors.includes(cleanup));
    assert.equal(f.state.clock, false);
    assert.equal(f.coordinator.snapshot().status, 'failed');
    const calls = f.state.calls;
    await assert.rejects(f.coordinator.connect(), error => error === cleanup);
    assert.equal(f.state.calls, calls, 'uncertain program cleanup refuses another producer');
    armed = false;
    await assert.rejects(f.coordinator.dispose(), error => error === cleanup);
});

test('failed execution publication cannot hide the original failure or bypass clock cleanup', async t => {
    const failure = new Error('clock installation failed');
    const publication = new Error('failure publication refused');
    const f = fixture(t, {startClock: () => {throw failure;}, onState: value => {
        if (value.status === 'failed') throw publication;
    }});
    await selected(f);
    await assert.rejects(f.coordinator.run(), error => error instanceof AggregateError &&
        error.errors.includes(failure) && error.errors.includes(publication));
    assert.equal(f.state.clock, false);
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
});

test('a throwing older green flag cannot roll back a newer Run started inside its callback', async t => {
    const failure = new Error('old green flag failed');
    const f = fixture(t);
    await selected(f);
    let newer = null;
    f.vm.greenFlag = () => {
        f.state.flags++;
        if (!newer) {newer = f.coordinator.run(); throw failure;}
    };
    await assert.rejects(f.coordinator.run(), error => error === failure);
    await newer;
    assert.equal(f.state.clock, true);
    assert.equal(f.state.flags, 2);
    assert.equal(f.coordinator.snapshot().status, 'connected');
});

for (const replacement of ['VM', 'brick', 'disposed scene']) {
    test(`losing the ${replacement} during Connect clears the pending ticket and retires the exposed routes`, async t => {
        const gate = deferred();
        const entered = deferred();
        const f = fixture(t, {connect: () => { entered.resolve(); return gate.promise; }});
        const s = makeScene();
        await f.coordinator.setScene(s);
        await f.coordinator.select({route: 'bridge'});
        const connecting = f.coordinator.connect();
        const refused = assert.rejects(connecting, {name: 'AbortError'});
        await entered.promise;
        try {
            if (replacement === 'VM') f.state.vm = {runtime: {_primitives: {}}};
            if (replacement === 'brick') s.hubs[0] = {...s.hubs[0], hub: new Ev3VirtualHub()};
            if (replacement === 'disposed scene') s._disposed = true;
        } finally { gate.resolve(); }
        await refused;
        assert.equal(f.coordinator.snapshot().status, 'failed');
        assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
        assert.equal(f.state.flags, 0);
    });
}

test('replacing the VM during Run preparation rolls back routing owned by the failed Run', async t => {
    const gate = deferred();
    const entered = deferred();
    const f = fixture(t, {prepareRun: () => { entered.resolve(); return gate.promise; }});
    await selected(f);
    const running = f.coordinator.run();
    const refused = assert.rejects(running, {name: 'AbortError'});
    await entered.promise;
    f.state.vm = {runtime: {_primitives: {}}};
    gate.resolve();
    await refused;
    assert.equal(f.coordinator.snapshot().status, 'failed');
    assert.equal(f.state.flags, 0);
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
});

test('a different provider takeover during Run preparation prevents the old program from starting', async t => {
    const gate = deferred();
    const entered = deferred();
    const f = fixture(t, {prepareRun: () => { entered.resolve(); return gate.promise; }});
    await selected(f);
    const running = f.coordinator.run();
    const result = running.then(() => null, error => error);
    await entered.promise;
    Object.assign(f.vm.runtime._primitives, {
        legonxt_disconnect () {}, legonxt_setConnectionMode () {}, legonxt_connect () {}, legonxt_isConnected: () => true
    });
    const next = createLabExtensionConnection({vm: f.vm, extensionId: 'legonxt', route: 'serial'});
    try {
        await next.ready;
        gate.resolve();
        assert.equal((await result)?.name, 'AbortError');
        assert.equal(f.state.flags, 0);
    } finally { gate.resolve(); await result; await next.cancel(); }
});

test('Connect reports a missing runtime opcode table as a rejected admission', async t => {
    const f = fixture(t);
    await selected(f);
    f.state.vm = {runtime: {}};
    await assert.rejects(f.coordinator.connect(), /Load a program using the matching LEGO extension/);
    assert.equal(f.coordinator.snapshot().status, 'idle');
    assert.equal(f.state.calls, 0);
});

test('a scene replacement from the VM getter wins over the older setScene', async t => {
    const old = makeScene();
    old.hubs[0].id = 'old';
    const winner = makeScene();
    winner.hubs[0].id = 'winner';
    let duringLookup;
    const f = fixture(t, {onGetVM: () => duringLookup?.()});
    let installed;
    duringLookup = () => {
        duringLookup = null;
        installed = f.coordinator.setScene(winner);
    };
    await assert.rejects(f.coordinator.setScene(old), {name: 'AbortError'});
    await installed;
    assert.equal(f.coordinator.snapshot().hubId, 'winner');
});

test('an error reading the next VM leaves the current scene and program intact', async t => {
    const failure = new Error('VM getter failed');
    let fail = false;
    const f = fixture(t, {onGetVM: () => { if (fail) throw failure; }});
    await selected(f);
    await f.coordinator.run();
    const before = f.events.slice();
    fail = true;
    try {
        assert.throws(() => f.coordinator.setScene(makeScene()), error => error === failure);
        assert.deepEqual(f.events, before);
        assert.equal(f.state.clock, true);
        assert.equal(f.coordinator.snapshot().status, 'connected');
    } finally { fail = false; }
});

test('the replacement scene stays private until an older runtime radio finishes closing', async t => {
    const gate = deferred();
    const f = fixture(t);
    const radio = {vm: f.vm, disconnect: () => gate.promise};
    await serializeLabLegacyConnection({vm: f.vm, radio, connect () {}});
    await selected(f);
    const connecting = f.coordinator.connect();
    try {
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(f.state.calls, 0);
        assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
    } finally { gate.resolve(); await connecting; }
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 200);
});

test('the replacement scene stays private until an older virtual extension finishes closing', async t => {
    const gate = deferred();
    const f = fixture(t);
    let closes = 0;
    Object.assign(f.vm.runtime._primitives, {
        legonxt_disconnect () { if (++closes === 2) return gate.promise; },
        legonxt_setConnectionMode () {}, legonxt_connect () {}, legonxt_isConnected: () => true
    });
    const old = createLabExtensionConnection({vm: f.vm, extensionId: 'legonxt', route: 'serial'});
    await old.ready;
    await selected(f);
    const connecting = f.coordinator.connect();
    try {
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(closes, 2);
        assert.equal(f.state.calls, 0);
        assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
    } finally { gate.resolve(); await Promise.allSettled([connecting, old.cancel()]); }
    await connecting;
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 200);
});

test('superseding Connect from the VM getter cannot run the older provider against the new scene', async t => {
    let duringLookup;
    const f = fixture(t, {onGetVM: () => duringLookup?.()});
    await selected(f);
    const stoppedBefore = f.events.filter(event => event === 'clock-stop').length;
    const winner = makeScene();
    winner.hubs[0].id = 'winner';
    let installed;
    duringLookup = () => {
        duringLookup = null;
        installed = f.coordinator.setScene(winner);
    };
    await assert.rejects(f.coordinator.connect(), {name: 'AbortError'});
    await installed;
    assert.equal(f.coordinator.snapshot().hubId, 'winner');
    assert.equal(f.events.filter(event => event === 'clock-stop').length, stoppedBefore + 1);
    assert.equal(f.state.calls, 0);
    assert.equal((await f.host.fetch('http://localhost:8080/')).status, 503);
});
