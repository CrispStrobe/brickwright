// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {circuitGalleryExample, isDrawingOnlyExample, normalizeDeviceId, requestExampleHandoff, resolveExampleBench} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {scopeAfter} from './helpers/js-scope.mjs';

const read = file => readFileSync(new URL(`../overlay/scratch-gui/src/components/${file}`, import.meta.url), 'utf8');
const tab = read('tw-pseudocode/circuit-tab.jsx');
const gui = read('gui/gui.jsx');
const code = read('tw-pseudocode/pseudocode-importer.jsx');
const cancelled = {ok: false, cancelled: true};
const variant = {id: 'pwm', variants: [{id: 'basic', codeExample: {id: 'pwm-basic'}}]};
const regular = {id: 'led', files: {circuit: 'led/circuit.json'}};

function fixture ({mounted = true, fetch = async () => ({ok: true, json: async () => ({
    parts: [{id: 'led', kind: 'led'}], wires: []
})})} = {}) {
    const window = new EventTarget();
    const props = {};
    const currentRequest = {current: null};
    const open = new Function('currentCircuitCodeExample', 'setCircuitCodeExample',
        `return event => ${scopeAfter(gui, 'const open = event => {\n            const {detail} = event;')}`)(
        currentRequest, request => { props.circuitCodeExample = request; });
    if (mounted) window.addEventListener('bw-load-circuit-code-example', open);
    const loadExample = new Function('fetch', 'window', 'circuitGalleryExample', 'normalizeDeviceId', 'requestExampleHandoff', 'resolveExampleBench', 'isDrawingOnlyExample',
        `return async function (ex, opts) ${scopeAfter(tab, 'async loadExample (ex, opts) {')}`)(
        fetch, window, circuitGalleryExample, normalizeDeviceId, requestExampleHandoff, resolveExampleBench, isDrawingOnlyExample);
    const host = {state: {}, loadExample, readStc() {}, selectKim1() {}, activateCp1Circuit() {},
        retireCircuitDebugger() {}, async applyControllerLayout() {},
        publishExampleTitle(example) { this.title = example.id; },
        setState(patch) { Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch); }};
    const openRequestedCircuitExample = new Function(
        scopeAfter(code, 'openRequestedCircuitExample () {').slice(1, -1));
    return {host, props, openRequestedCircuitExample,
        openVariant: options => host.loadExample(variant, {variant: 'basic', ...options})};
}

for (const result of [{ok: true}, {ok: false, error: 'late Code error'}]) {
    test(`a late Code variant ${result.ok ? 'success' : 'error'} preserves the newer gallery selection`, async () => {
        const {host, props, openVariant} = fixture();
        const pending = openVariant();
        const request = props.circuitCodeExample;
        assert.equal(request.isCurrent(), true);
        assert.equal((await host.loadExample(regular)).ok, true);
        assert.equal(request.isCurrent(), false);
        request.onResult(result);
        assert.deepEqual(await pending, cancelled);
        assert.equal(props.circuitCodeExample, null);
        assert.equal(host.title, 'led');
        assert.equal(host.state.circuitData.parts[0].id, 'led');
        assert.equal(host.state.examplesError, null);
    });
}

test('the lazy Code editor settles an expired gallery request without opening its source', async () => {
    const {host, props, openRequestedCircuitExample, openVariant} = fixture();
    const pending = openVariant();
    assert.equal((await host.loadExample(regular)).ok, true);
    openRequestedCircuitExample.call({props, chooseCodeExample: () => assert.fail('superseded Code example opened')});
    assert.deepEqual(await pending, cancelled);
    assert.equal(props.circuitCodeExample, null);
});

test('a later Code variant supersedes a pending ordinary circuit load', async () => {
    const response = Promise.withResolvers();
    const {host, props, openVariant} = fixture({fetch: () => response.promise});
    const old = host.loadExample(regular);
    const current = openVariant();
    props.circuitCodeExample.onResult({ok: true});
    assert.deepEqual(await current, {ok: true});
    response.resolve({ok: true, json: async () => ({parts: [], wires: []})});
    assert.deepEqual(await old, cancelled);
    assert.equal(host.state.circuitData, undefined);
});

test('closing Machines cancels a Code variant even while the Code editor is still mounting', async () => {
    const {host, props, openVariant} = fixture();
    const caller = new AbortController();
    const pending = openVariant({signal: caller.signal});
    const request = props.circuitCodeExample;
    assert.equal(request.isCurrent(), true);
    caller.abort();
    assert.deepEqual(await pending, cancelled);
    assert.equal(request.signal.aborted, true);
    assert.equal(request.isCurrent(), false);
    assert.equal(props.circuitCodeExample, null);
    request.onResult({ok: false, error: 'late Code error'});
    assert.equal(host.state.examplesError, undefined);
});

test('the next Code variant aborts the previous request and retains a successful handoff until another selection', async () => {
    const {host, props, openVariant} = fixture();
    const old = openVariant();
    const previous = props.circuitCodeExample;
    const current = openVariant();
    const request = props.circuitCodeExample;
    assert.equal(previous.signal.aborted, true);
    assert.deepEqual(await old, cancelled);
    request.onResult({ok: true});
    assert.deepEqual(await current, {ok: true});
    assert.equal(request.signal.aborted, false);
    assert.equal(request.isCurrent(), true);
    assert.equal((await host.loadExample(regular)).ok, true);
    assert.equal(request.isCurrent(), false);
});

test('a Code variant retires a pending Microtronic handoff at admission', async () => {
    const {host, props, openVariant} = fixture();
    let cancellations = 0;
    host._cancelMicrotronicExample = () => {
        assert.equal(props.circuitCodeExample, undefined);
        cancellations++;
    };

    const refused = await host.loadExample(variant, {variant: 'basic', canStart: () => false});
    assert.deepEqual(refused, cancelled);
    assert.equal(cancellations, 0);

    const opened = openVariant();
    assert.equal(cancellations, 1);
    props.circuitCodeExample.onResult({ok: true});
    assert.deepEqual(await opened, {ok: true});
});

test('an unavailable Code host returns a visible Circuit error and never leaves the gallery pending', async () => {
    const {host, openVariant} = fixture({mounted: false});
    const result = await openVariant();
    assert.equal(result.ok, false);
    assert.match(result.error, /loader is unavailable/);
    assert.equal(host.state.examplesError, result.error);
});

test('a circuit-only launch picks the matching bench without fetching a program', async () => {
    const fetched = [];
    const {host} = fixture({fetch: async url => {
        fetched.push(url);
        return {ok: true, json: async () => ({parts: [], wires: []})};
    }});
    const result = await host.loadExample({
        id: 'targeted', authored: 'arduino-uno', devices: ['pico'],
        files: {circuit: 'uno.json', program: 'lesson.bw'}, benches: {pico: 'pico.json'}
    }, {circuitOnly: true, device: 'pico'});
    assert.equal(result.ok, true);
    assert.deepEqual(fetched, ['examples/pico.json']);
});
