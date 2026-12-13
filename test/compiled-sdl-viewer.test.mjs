// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import test from 'node:test';

const source = readFileSync(new URL('../overlay/scratch-gui/static/crispbasic-sdl/compiled-viewer.mjs', import.meta.url),
    'utf8');
const loadViewer = new Function('document', 'window', 'createSDLStream', 'loadDisplayRuntime',
    'createCompiledWasmSession', 'GRAPHICS_OPERATIONS', source.replace(/^import .*;$/gm, '')
        .replace('export function mountCompiledSdl', 'return function mountCompiledSdl'));

const deferred = () => {
    let resolve;
    const promise = new Promise(complete => { resolve = complete; });
    return {resolve, promise};
};
const success = {exitCode: 0, stderr: new Uint8Array()};
const streamFixture = hooks => ({
    bytesWritten: 0, supportsOperation: () => true, write: async () => {}, request: async () => {},
    close: async () => {}, dispose: async () => {}, ...hooks
});

function mountViewer (t, options = {}) {
    const nodes = [];
    const marks = [];
    const states = [];
    const errors = [];
    const finishes = [];
    const document = {
        createElement: node => ({node, style: {}, getContext () {}, focus () {}, setAttribute () {},
            remove () { marks.push(['remove', node]); }}),
        body: {append: (...elements) => nodes.push(...elements)}
    };
    const settings = {onReady: () => states.push('ready'), onStatus: message => states.push(message),
        onFinish: message => finishes.push(message), onError: message => errors.push(message),
        ...options.callbacks};
    const mount = loadViewer(document, new EventTarget(), options.createSDLStream || (async () => streamFixture()),
        options.loadDisplayRuntime || (async () => ({})),
        options.createWorker || (() => ({run: async () => success, dispose: async () => {}})), {POINT: 1});
    const viewer = mount(new Uint8Array(), settings);
    t.after(() => viewer.dispose());
    return {viewer, start: nodes[0], marks, states, errors, finishes};
}

test('the compiled SDL Start handler is ready when the viewer announces readiness', async t => {
    let handler;
    let app;
    app = mountViewer(t, {callbacks: {onReady: () => { handler = app.start.onclick; }}});
    await setImmediate();
    assert.equal(typeof handler, 'function');
    assert.equal(app.start.disabled, false);
});

test('one compiled SDL Start cannot launch two runtimes', async t => {
    let opens = 0;
    const app = mountViewer(t, {createSDLStream: async () => { opens++; return streamFixture(); }});
    await setImmediate();
    const click = app.start.onclick;
    await Promise.all([click(), click()]);
    assert.equal(opens, 1);
    assert.deepEqual(app.finishes, ['SDL finished (exit 0).']);
});

test('disposing a viewer during SDL startup releases a late runtime without launching a worker', async t => {
    const opening = deferred();
    let disposed = 0;
    const app = mountViewer(t, {
        createSDLStream: () => opening.promise,
        createWorker: () => assert.fail('obsolete worker launched')
    });
    await setImmediate();
    const start = app.start.onclick();
    app.viewer.dispose();
    opening.resolve(streamFixture({dispose: async () => { disposed++; }}));
    await start;
    assert.equal(disposed, 1);
    assert.deepEqual(app.errors, []);
    assert.deepEqual(app.finishes, []);
});

test('compiled SDL does not close an abandoned final frame after an outstanding graphics read', async t => {
    const reading = deferred();
    const requested = deferred();
    let closes = 0;
    const app = mountViewer(t, {
        createSDLStream: async () => streamFixture({
            bytesWritten: 12, request: () => { requested.resolve(); return reading.promise; },
            close: async () => { closes++; }
        })
    });
    await setImmediate();
    const run = app.start.onclick();
    await requested.promise;
    app.viewer.dispose();
    reading.resolve();
    await run;
    assert.equal(closes, 0);
    assert.deepEqual(app.finishes, []);
});

test('a compiled SDL execution error disposes both the worker and the graphics stream', async t => {
    let streamDisposes = 0;
    let workerDisposes = 0;
    const app = mountViewer(t, {
        createSDLStream: async () => streamFixture({dispose: async () => { streamDisposes++; }}),
        createWorker: () => ({
            run: async () => { throw new Error('guest trapped'); },
            dispose: async () => { workerDisposes++; }
        })
    });
    await setImmediate();
    await app.start.onclick();
    assert.deepEqual(app.errors, ['guest trapped']);
    assert.equal(workerDisposes, 1);
    assert.equal(streamDisposes, 1);
    app.viewer.dispose();
    app.viewer.dispose();
    assert.equal(streamDisposes, 1);
    assert.deepEqual(app.marks, [['remove', 'button'], ['remove', 'canvas']]);
});
