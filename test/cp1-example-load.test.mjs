// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {circuitGalleryExample, isAtmega328pCircuitFirmware, isDrawingOnlyExample} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {CP1_WORKSPACE_KEY, cp1WorkspaceWithSource} from '../overlay/scratch-gui/src/lib/cp1-project.js';
import {confirmTrainerDraftReplacement} from '../overlay/scratch-gui/src/lib/trainer-draft-replacement.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const tab = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
const gallery = 'overlay/scratch-gui/examples/';
const index = JSON.parse(read(`${gallery}index.json`));

// Execute the production source loading path without booting the full editor.
function cp1Loader (applyControllerLayout = async () => false, confirmAsync = async () => true) {
    const events = [];
    const state = {machineBooted: false};
    const host = {state, props: {vm: {runtime: {}}},
        setState: patch => Object.assign(state, patch), selectKim1 () {}, showControllerDock () {},
        applyControllerLayout, readStc: () => null, publishExampleTitle () {}};
    const storage = new Map();
    const localStorage = {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)};
    const window = {dispatchEvent: event => {
        events.push(event);
        if (event.type === 'bw-machine-extracted') {
            assert.ok(storage.has('bw-cp1-workspace'), 'the lazy panel can read the persisted source');
            window.__bwMachineExtracted = event.detail;
            state.machineBooted = true;
        }
    }};
    const activate = codeEditorMethod(tab, 'activateCp1Circuit (data, useDefaultMonitor = false) {');
    const loadExample = codeEditorMethod(tab, 'async loadExample (ex, opts) {');
    const retire = codeEditorMethod(tab, 'retireCircuitDebugger (projectReplaced = false) {');
    let circuit;
    let sourceRequested;
    const pendingSource = new Promise(resolve => { sourceRequested = resolve; });
    const fetch = async path => {
        if (path === 'examples/bench.json') return {ok: true, json: async () => circuit};
        sourceRequested();
        return {ok: true, text: async () => read(`overlay/scratch-gui/${path}`)};
    };
    const Event = class { constructor(type, {detail} = {}) { Object.assign(this, {type, detail}); } };
    Object.assign(host, new Function('window', 'localStorage', 'fetch', 'CustomEvent', 'normalizeDeviceId', 'circuitGalleryExample',
        'CP1_WORKSPACE_KEY', 'cp1WorkspaceWithSource', 'confirmTrainerDraftReplacement', 'confirmAsync', 'navigator',
        'isAtmega328pCircuitFirmware', 'isDrawingOnlyExample',
        `return {${activate}, ${retire}, ${loadExample}};`)(window, localStorage, fetch, Event, value => value, circuitGalleryExample,
        CP1_WORKSPACE_KEY, cp1WorkspaceWithSource, confirmTrainerDraftReplacement, confirmAsync, {language: 'en'},
        isAtmega328pCircuitFirmware, isDrawingOnlyExample));
    const load = (entry, data, opts) => {
        circuit = {wires: [], ...data};
        return host.loadExample({...entry, files: {...entry.files, circuit: 'bench.json'}}, {circuitOnly: true, ...opts});
    };
    return {load, pendingSource, invalidate: () => { host._galleryExampleRequest = null; },
        events, state, storage, window, runtime: host.props.vm.runtime};
}

test('declining a CP1 gallery replacement preserves the previous draft and machine', async () => {
    const entry = index.find(ex => ex.id === 'cp1-first-display');
    const circuit = JSON.parse(read(`${gallery}${entry.files.circuit}`));
    const prompts = [];
    const fixture = cp1Loader(async () => assert.fail('declined example applied a Controller'), async prompt => {
        prompts.push(prompt);
        return false;
    });
    const save = JSON.stringify(cp1WorkspaceWithSource(null, {source: 'My draft'}));
    fixture.storage.set(CP1_WORKSPACE_KEY, save);
    assert.deepEqual(await fixture.load(entry, circuit), {ok: false, cancelled: true});
    assert.equal(fixture.storage.get(CP1_WORKSPACE_KEY), save);
    assert.deepEqual(fixture.events, []);
    assert.equal(fixture.state.loadingExample, null);
    assert.equal(prompts.length, 1);
});

test('opening a CP1 bench on behalf of Code leaves the selected listing handoff to Code', async () => {
    const entry = index.find(ex => ex.id === 'cp1-first-display');
    const circuit = JSON.parse(read(`${gallery}${entry.files.circuit}`));
    const fixture = cp1Loader(undefined, () => assert.fail('bench-only opens must not ask about source'));
    const draft = JSON.stringify(cp1WorkspaceWithSource(null, {source: 'My draft'}));
    fixture.storage.set(CP1_WORKSPACE_KEY, draft);
    assert.equal((await fixture.load(entry, circuit, {keepCp1Draft: true})).ok, true);
    assert.equal(fixture.storage.get(CP1_WORKSPACE_KEY), draft);
    assert.deepEqual(fixture.events.map(event => event.type), ['bw-machine-extracted']);
    assert.equal(fixture.events[0].detail.useDefaultMonitor, false);
});

for (const [id, expansion] of [['cp1-first-display', false], ['cp1-cp4-relay-signals', false], ['cp1-cp4-relay-bank', false], ['cp1-cp2-sample-logger', true]]) {
    test(`${id} opens the original listing with the authored machine configuration`, async () => {
        const entry = index.find(ex => ex.id === id);
        const circuit = JSON.parse(read(`${gallery}${entry.files.circuit}`));
        const fixture = cp1Loader();
        const opened = await fixture.load(entry, circuit);
        assert.equal(opened.ok, true, opened.error);
        const draft = JSON.parse(fixture.storage.get('bw-cp1-workspace'));
        assert.equal(draft.source, read(`${gallery}${entry.files.cp1}`));
        assert.deepEqual(draft.configuration, {expansion, clockHz: 6000000});
        assert.equal(draft.rom, null);
        assert.deepEqual(fixture.events.map(event => event.type), ['bw-machine-extracted', 'bw-cp1-source-load']);
        assert.equal(fixture.events[0].detail.config.partId, 'cp1');
        assert.equal(fixture.events[1].detail.source, draft.source);
        assert.equal(fixture.events[1].detail.rom, null);
        assert.equal(fixture.runtime.bwDeviceCore, 'cp1');

        fixture.window.__bwPendingMedia = {detail: {kind: 'cp1'}};
        const replaced = await fixture.load({id: 'z80', files: {}}, {parts: [{kind: 'z80'}]});
        assert.equal(replaced.ok, true, replaced.error);
        assert.equal(fixture.events.at(-1).type, 'bw-cp1-circuit-detached');
        assert.equal(fixture.window.__bwMachineExtracted, undefined);
        assert.equal(fixture.window.__bwPendingMedia, undefined);
        assert.equal(fixture.runtime.bwDeviceCore, undefined);
        assert.equal(fixture.state.machineBooted, false);
    });
}

test('a replaced CP1 example cannot publish its late source', async () => {
    const entry = index.find(ex => ex.id === 'cp1-first-display');
    const circuit = JSON.parse(read(`${gallery}${entry.files.circuit}`));
    const fixture = cp1Loader();
    const pending = fixture.load(entry, circuit);
    await fixture.pendingSource;
    fixture.invalidate();
    assert.deepEqual(await pending, {ok: false, cancelled: true});
    assert.equal(fixture.storage.has('bw-cp1-workspace'), false);
    assert.deepEqual(fixture.events, []);
});

test('a CP1 source that has already downloaded waits for the gallery replacement', async () => {
    const entry = index.find(ex => ex.id === 'cp1-first-display');
    const circuit = JSON.parse(read(`${gallery}${entry.files.circuit}`));
    const waiting = Promise.withResolvers();
    const finish = Promise.withResolvers();
    const fixture = cp1Loader(async example => {
        if (example.id !== entry.id) return false;
        waiting.resolve();
        return finish.promise;
    });
    const old = fixture.load(entry, circuit);
    try {
        await Promise.race([waiting.promise, old.then(() => assert.fail('CP1 load ended before its layout'))]);
        assert.deepEqual(fixture.events, []);
        assert.equal(fixture.storage.has('bw-cp1-workspace'), false);
        assert.equal((await fixture.load({id: 'passive', files: {}}, {parts: [{kind: 'resistor'}]})).ok, true);
    } finally {
        finish.resolve(false);
    }
    assert.deepEqual(await old, {ok: false, cancelled: true});
    assert.deepEqual(fixture.events, []);
    assert.equal(fixture.storage.has('bw-cp1-workspace'), false);
});
