// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import test from 'node:test';
import {mountArcadeControls} from '../overlay/scratch-gui/static/crispbasic-sdl/arcade-controller.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/static/crispbasic-sdl/compiled-viewer.mjs', import.meta.url),
    'utf8');
const loadViewer = new Function('document', 'window', 'createSDLStream', 'loadDisplayRuntime',
    'createCompiledWasmSession', 'GRAPHICS_OPERATIONS', 'mountArcadeControls', source.replace(/^import .*;$/gm, '')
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
    class Element extends EventTarget {
        constructor (node) { super(); this.node = node; }
        children = [];
        style = {};
        classList = new Set();
        append (child) { this.children.push(child); }
        getContext () {}
        focus () {}
        setAttribute (name, value) { this[name] = value; }
        remove () { marks.push(['remove', this.node]); }
    }
    const document = {
        createElement: node => new Element(node),
        body: {append: (...elements) => nodes.push(...elements)}
    };
    const settings = {onReady: () => states.push('ready'), onStatus: message => states.push(message),
        onFinish: message => finishes.push(message), onError: message => errors.push(message),
        arcade: options.arcade, ...options.callbacks};
    const mount = loadViewer(document, new EventTarget(), options.createSDLStream || (async () => streamFixture()),
        options.loadDisplayRuntime || (async () => ({})),
        options.createWorker || (() => ({run: async () => success, dispose: async () => {}})), {POINT: 1}, mountArcadeControls);
    const viewer = mount(new Uint8Array(), settings);
    t.after(() => viewer.dispose());
    return {viewer, start: nodes[0], marks, states, errors, finishes, click: (...labels) => {
        const buttons = nodes[2].children.flatMap(cluster => cluster.children);
        for (const label of labels) buttons.find(button => button['aria-label'] === label).dispatchEvent(new Event('click'));
    }};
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

test('compiled Arcade routes rapid taps through one renderer input queue', async t => {
    const running = deferred();
    const completion = deferred();
    const keys = [];
    let blocked = true;
    const app = mountViewer(t, {
        arcade: true,
        loadDisplayRuntime: async () => ({createModule: async () => ({_crisp_sdl_write_key (value) {
            if (blocked) return 0;
            keys.push(value);
            return 1;
        }})}),
        createSDLStream: async ({createModule}) => { await createModule({}); return streamFixture(); },
        createWorker: () => ({run () { running.resolve(); return completion.promise; }, dispose: async () => {}})
    });
    try {
        await setImmediate();
        const started = app.start.onclick();
        await running.promise;
        app.click('Left', 'A', 'B');
        assert.deepEqual(keys, []);
        blocked = false;
        for (let i = 0; i < 10 && keys.length < 3; i++) {
            await new Promise(resolve => setTimeout(resolve, 5));
        }
        assert.deepEqual(keys, [136, 32, 122]);
        completion.resolve(success);
        await started;
        app.click('Right');
        assert.deepEqual(keys, [136, 32, 122]);
    } finally { completion.resolve(success); }
});

test('finishing and then disposing compiled Arcade removes the input controls once', async t => {
    const app = mountViewer(t, {
        arcade: true,
        loadDisplayRuntime: async () => ({createModule: async () => ({_crisp_sdl_write_key: () => 1})}),
        createSDLStream: async ({createModule}) => { await createModule({}); return streamFixture(); }
    });
    await setImmediate();
    await app.start.onclick();
    app.viewer.dispose();
    assert.equal(app.marks.filter(([action, tag]) => action === 'remove' && tag === 'div').length, 1);
});
