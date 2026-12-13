// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-cad-robot-projects.js', import.meta.url), 'utf8')
    .replace(/^import .*;\n/gm, '').replace(/\bexport /g, '');
const bind = new Function('CAD_ROBOT_EXAMPLES', 'loadProjectFile', 'inspectBrickwrightState',
    'nativeMessage', 'setProjectTitle', 'window', 'document', 'CustomEvent', 'fetch',
    source + ';return openCadRobotProject;');

function deferred () {
    let resolve;
    const promise = new Promise(settle => { resolve = settle; });
    return {promise, resolve};
}

function fixture ({confirm = async () => true, fetchBytes, beforeFileCommit, duringFileCommit} = {}) {
    const events = [];
    const fileQueued = deferred();
    const openProject = bind(
        [{id: 'sample', file: 'sample.sb3', name: 'Sample'}],
        async (_vm, _bytes, _name, {beforeCommit} = {}) => {
            fileQueued.resolve();
            if (beforeFileCommit) await beforeFileCommit();
            beforeCommit?.();
            events.push('load');
            if (duringFileCommit) await duringFileCommit();
        },
        async () => {
            events.push('inspect');
            return {outcome: 'loaded', cadText: '{"id":"sample"}',
                state: {'bw-ctl-widgets': {}, 'bw-circuit-autosave': {}}};
        },
        confirm, () => ({type: 'title'}), {dispatchEvent () { events.push('event'); }},
        {baseURI: 'https://example.invalid/app/'}, globalThis.CustomEvent,
        async (url, options) => {
            events.push('fetch');
            if (fetchBytes) return fetchBytes(url, options);
            return {ok: true, arrayBuffer: async () => new Uint8Array([1, 2]).buffer};
        }
    );
    return {events, fileQueued, open: options => openProject({stopAll () { events.push('stop'); }},
        'sample', 'en', options)};
}

test('a pending or declined native confirmation never fetches or replaces the project', async () => {
    const reply = deferred();
    const {events, open} = fixture({confirm: () => reply.promise});
    const pending = open();
    await Promise.resolve();
    assert.deepEqual(events, []);
    reply.resolve(false);
    assert.equal(await pending, false);
    assert.deepEqual(events, []);
});

test('native confirmation failures propagate before destructive work', async () => {
    const {events, open} = fixture({confirm: async () => { throw Error('synthetic dialog failure'); }});
    await assert.rejects(open(), /synthetic dialog failure/);
    assert.deepEqual(events, []);
});

test('accepted native confirmation completes inspection before stop and project replacement', async () => {
    const {events, open} = fixture();
    assert.equal(await open(), true);
    assert.deepEqual(events, ['fetch', 'inspect', 'stop', 'load', 'event']);
});

test('retiring a CAD request during the native prompt prevents even a confirmed download', async () => {
    const reply = deferred();
    const controller = new AbortController();
    const {events, open} = fixture({confirm: () => reply.promise});
    const pending = open({signal: controller.signal});
    controller.abort();
    reply.resolve(true);
    assert.equal(await pending, false);
    assert.deepEqual(events, []);
});

test('CAD downloads use the caller signal and cannot apply a late response', async () => {
    const response = deferred();
    const fetching = deferred();
    const controller = new AbortController();
    const {events, open} = fixture({fetchBytes: (_url, options) => {
        fetching.resolve(options);
        return response.promise;
    }});
    const pending = open({signal: controller.signal});
    assert.equal((await fetching.promise)?.signal, controller.signal);
    controller.abort();
    response.resolve({ok: true, arrayBuffer: () => assert.fail('cancelled response was read')});
    assert.equal(await pending, false);
    assert.deepEqual(events, ['fetch']);
});

test('a CAD request queued behind another VM operation can retire without stopping or replacing the project', async () => {
    const waiting = deferred();
    let current = true;
    const {events, fileQueued, open} = fixture({beforeFileCommit: () => waiting.promise});
    const pending = open({isCurrent: () => current});
    await fileQueued.promise;
    current = false;
    waiting.resolve();
    assert.equal(await pending, false);
    assert.deepEqual(events, ['fetch', 'inspect']);
});

test('starting the actual CAD commit lets that acknowledged project finish even if its picker disappears', async () => {
    const controller = new AbortController();
    const {events, open} = fixture({duringFileCommit: async () => controller.abort()});
    const pending = open({signal: controller.signal, onCommit: () => events.push('commit')});
    assert.equal(await pending, true);
    assert.deepEqual(events, ['fetch', 'inspect', 'commit', 'stop', 'load', 'event']);
});
