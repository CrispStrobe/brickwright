// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {createRobotLabApi} from '../overlay/scratch-gui/src/lib/bw-sim/api/robot-lab-api.js';

const makeScene = () => {
    const listeners = new Set();
    const events = [];
    const moves = [];
    const hub = {
        directCommand (port, command) {
            moves.push([port, command]);
            return {ok: true};
        }
    };
    const record = {id: 'brick', profile: 'lab-direct', hub};
    const collider = {shape: 'box', halfExtents: [0.2, 0.2, 0.2]};
    const scene = {
        mechanism: {version: 2, actuators: [{id: 'motor', hub: 'brick', joint: 'j', port: 'A'}], devices: [],
            bodies: [{id: 'robot', parts: ['part'], position: [0, 0, 0], colliders: [collider]},
                {id: 'ground', parts: [], position: [0, 0, 0], colliders: [collider]}]},
        model: {parts: [{id: 'part', part: 'part.dat', position: [0, 0, 0]}]},
        hubs: [record],
        separated: true,
        reads: 0,
        core: {bodyPose (id) {
            scene.reads++;
            return {rotation: [0, 0, 0, 1], position: id === 'robot' && scene.separated ? [2, 0, 0] : [0, 0, 0]};
        }},
        onAdvance (listener) {
            listeners.add(listener);
            events.push('subscribed');
            return () => { listeners.delete(listener); events.push('unsubscribed'); };
        }
    };
    return {scene, moves, hub, record, listeners, events, emit: () => { for (const fn of [...listeners]) fn(); }};
};

const setup = () => {
    const first = makeScene();
    let active = first.scene;
    const host = {getSession: () => active, getStatus: () => 'ready'};
    const api = createRobotLabApi(host);
    const setScene = (next, notify = true) => {
        active = next?.scene || null;
        if (notify) api.sessionChanged();
    };
    return {...first, api, host, setScene};
};

const settle = async promise => {
    const pending = Symbol('pending');
    const result = await Promise.race([promise, setImmediate(pending)]);
    assert.notEqual(result, pending, 'the retired API call should already be settled');
    return result;
};

test('Stop settles a pending Start immediately while the old host work finishes', async () => {
    const {api, host} = setup();
    const start = Promise.withResolvers();
    host.start = () => start.promise;
    let stopped = 0;
    host.stop = () => { stopped++; };
    const request = api.start();
    api.stop();
    try {
        assert.equal((await settle(request)).code, 'superseded');
        assert.equal(stopped, 1);
    } finally { start.resolve(); await request; }
});

test('replacing the scene settles an older pending Start without waiting for the host', async () => {
    const {api, host, setScene} = setup();
    const start = Promise.withResolvers();
    host.start = () => start.promise;
    const request = api.start();
    setScene(makeScene());
    try { assert.equal((await settle(request)).code, 'scene-changed'); }
    finally { start.resolve(); await request; }
});

test('Start cannot count an unannounced replacement scene as success', async () => {
    const {api, host, setScene} = setup();
    const start = Promise.withResolvers();
    host.start = () => start.promise;
    const request = api.start();
    setScene(makeScene(), false);
    start.resolve();
    assert.equal((await request).code, 'scene-changed');
});

test('a refused Reset stays refused even while the old scene remains available', async () => {
    const {api, host} = setup();
    host.reset = () => false;
    assert.deepEqual(await api.reset(), {ok: false, status: 'ready'});
});

test('disposing the API settles a pending Reset without awaiting its host', async () => {
    const {api, host} = setup();
    const reset = Promise.withResolvers();
    host.reset = () => reset.promise;
    const request = api.reset();
    api.dispose();
    try { assert.equal((await settle(request)).code, 'no-model'); }
    finally { reset.resolve(); await request; }
});

test('disposing the API settles a pending model load even if the host later reports success', async () => {
    const {api, host} = setup();
    const load = Promise.withResolvers();
    host.loadModel = () => load.promise;
    const request = api.loadModel('0 Old model');
    api.dispose();
    try { assert.equal((await settle(request)).code, 'no-model'); }
    finally { load.resolve({ok: true}); await request; }
});

test('a second model request supersedes the older API result', async () => {
    const {api, host} = setup();
    const old = Promise.withResolvers();
    host.loadModel = text => text.includes('Old') ? old.promise : {ok: true, model: text};
    const request = api.loadModel('0 Old model');
    const next = api.loadModel('0 New model');
    try {
        assert.equal((await settle(request)).code, 'superseded');
        assert.deepEqual(await next, {ok: true, model: '0 New model'});
    } finally { old.resolve({ok: true, model: 'old'}); await request; }
});

test('an API handle stops sending commands and preferences after Close', async () => {
    const {api, host, moves, listeners} = setup();
    const touched = [];
    for (const key of ['start', 'stop', 'reset', 'loadModel', 'setTimeScale', 'camera', 'listModels', 'drawing']) {
        host[key] = () => { touched.push(key); };
    }
    api.dispose();
    assert.equal(api.status(), 'no-model');
    for (const work of [() => api.start(), () => api.stop(), () => api.reset(), () => api.loadModel('0 model'),
        () => api.setMotorPower('A', 50), () => api.setTimeScale(2), () => api.camera('top')]) {
        const result = await work();
        assert.ok(result === false || result?.code === 'no-model');
    }
    assert.deepEqual(api.models(), []);
    assert.deepEqual(api.drawing(), []);
    api.onContact('part', 'ground', () => {});
    api.sessionChanged();
    assert.deepEqual(touched, []);
    assert.deepEqual(moves, []);
    assert.equal(listeners.size, 0);
});

test('a motor command whose start callback replaces the model never reaches the old motor', () => {
    const {api, host, setScene, moves} = setup();
    const next = makeScene();
    host.ensureRunning = () => setScene(next);
    assert.equal(api.setMotor('A', {power: 50}).code, 'scene-changed');
    assert.deepEqual(moves, []);
    assert.deepEqual(next.moves, []);
});

test('a start callback cannot keep driving a hub replaced in place', () => {
    const {api, host, record, moves} = setup();
    const next = makeScene();
    host.ensureRunning = () => { record.hub = next.hub; };
    assert.equal(api.setMotor('A', {power: 50}).code, 'scene-changed');
    assert.deepEqual(moves, []);
    assert.deepEqual(next.moves, []);
});

test('a motor command that triggers its own model replacement cannot register a stale wait', async () => {
    const {api, hub, setScene} = setup();
    const done = Promise.withResolvers();
    hub.directCommand = () => {
        setScene(makeScene());
        return {ok: true, done: done.promise};
    };
    try { assert.equal(await settle(api.runMotorDegrees('A', 90, 50)), 'scene-changed'); }
    finally { done.resolve('completed'); }
});

test('a malformed motor command returns a refusal rather than throwing from the API', () => {
    const {api, moves} = setup();
    assert.equal(api.setMotor('A', null).code, 'bad-command');
    assert.deepEqual(moves, []);
});

test('the last contact unsubscribe releases the scene listener', () => {
    const {api, listeners} = setup();
    const off = api.onContact('part', 'ground', () => {});
    assert.equal(listeners.size, 1);
    off();
    assert.equal(listeners.size, 0);
});

test('the retained callback of an old scene cannot report a contact in its replacement', () => {
    const {api, setScene, listeners} = setup();
    const hits = [];
    api.onContact('part', 'ground', e => hits.push(e));
    const old = [...listeners][0];
    const next = makeScene();
    setScene(next);
    next.scene.separated = false;
    old();
    assert.deepEqual(hits, []);
    next.emit();
    assert.equal(hits.length, 1);
});

test('reentrant scene replacement stops the old contact dispatch and keeps the successor edge', () => {
    const {scene, api, setScene, emit} = setup();
    const hits = [];
    const next = makeScene();
    let replaced = false;
    api.onContact('part', 'ground', () => {
        if (!replaced) { replaced = true; setScene(next); }
        hits.push('first');
    });
    api.onContact('part', 'ground', () => hits.push('second'));
    scene.separated = false;
    emit();
    assert.deepEqual(hits, ['first']);
    next.scene.separated = false;
    next.emit();
    assert.deepEqual(hits, ['first', 'first', 'second']);
});

test('contact release failure cannot strand an outstanding motor wait on Close', async () => {
    const {api, scene, hub} = setup();
    const fault = new Error('contact release failed');
    scene.onAdvance = () => () => { throw fault; };
    api.onContact('part', 'ground', () => {});
    const done = Promise.withResolvers();
    hub.directCommand = () => ({ok: true, done: done.promise});
    const waiting = api.runMotorDegrees('A', 90, 50);
    try {
        assert.throws(() => api.dispose(), error => error === fault);
        assert.equal(await settle(waiting), 'interrupted');
        assert.equal(api.status(), 'no-model');
    } finally { done.resolve('completed'); await waiting; }
});

test('Reset can report success when its own host operation installs a new scene', async () => {
    const {api, host, setScene} = setup();
    host.reset = () => { setScene(makeScene()); return true; };
    assert.deepEqual(await api.reset(), {ok: true, status: 'ready'});
});

test('closing the API from a contact unsubscribe settles even a pending model load', async () => {
    const {api, scene, host, setScene} = setup();
    scene.onAdvance = () => () => api.dispose();
    api.onContact('part', 'ground', () => {});
    const load = Promise.withResolvers();
    host.loadModel = () => load.promise;
    const pending = api.loadModel('0 Pending model');
    try {
        setScene(makeScene());
        assert.equal((await settle(pending)).code, 'no-model');
    } finally { load.resolve({ok: true}); await pending; }
});

test('retiring a contact subscription cannot press a button into the scene being reset', () => {
    const {api, scene, record, hub} = setup();
    record.profile = 'ev3';
    const writes = [];
    hub.button = () => false;
    hub.pressButton = (id, pressed) => writes.push([id, pressed]);
    let result;
    scene.onAdvance = () => () => { result = api.pressButton('brick', 'up'); };
    api.onContact('part', 'ground', () => {});
    api.sessionChanged();
    assert.equal(result.code, 'buttons-unavailable');
    assert.deepEqual(writes, []);
});
