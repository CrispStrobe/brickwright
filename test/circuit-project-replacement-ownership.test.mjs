// SPDX-License-Identifier: BSD-3-Clause
// The project loader applies its accepted sidecar before awaiting the VM. The
// VM's project-loaded tab transition can hide the old Circuit in that interval.
// Execute the real loader, bundle transaction, Circuit host consumers and model;
// the VM boundary only schedules that deterministic transition (no sleeps).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {BoardImpl, ControllerPanel, registerAllDevices, getDevice} from 'bw-board';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import * as bundle from '../overlay/scratch-gui/src/lib/bw-project-bundle.js';
import * as autosave from '../overlay/scratch-gui/src/lib/circuit-autosave-record.js';
import {runProjectOperation} from '../overlay/scratch-gui/src/lib/bw-project-operation.js';
import {serializeControllerPanel} from '../overlay/scratch-gui/src/lib/controller-inputs.js';
import {inspectArtwork, applyArtwork} from '../overlay/scratch-gui/src/lib/bw-artwork-bundle.js';
import {restorePicoFlashProject} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-flash.js';
import {unpackLms, setActiveLms, clearActiveLms} from '../overlay/scratch-gui/src/lib/mindstorms-lms.js';
import {readCardiacWorkspaceActive, setCardiacWorkspaceActive} from '../overlay/scratch-gui/src/lib/cardiac-project.js';
import {scopeAfter} from './helpers/js-scope.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const tabPath = 'overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx';
const source = read(tabPath);
const loader = read('overlay/scratch-gui/src/lib/bw-project-load.js');
const scout = readFileSync(new URL('../overlay/scratch-gui/static/circuit-cad/scout-encoder.sb3', import.meta.url));
const circuitKey = 'bw-circuit-autosave';
const guard = 'this._circuitProjectGeneration === getCircuitProjectGeneration()';
const collectGuard = 'if (this._circuitProjectGeneration !== getCircuitProjectGeneration()) return;';
const adopt = 'this._circuitProjectGeneration = getCircuitProjectGeneration();';
registerAllDevices();
setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});

const storageFixture = () => {
    const values = new Map();
    return {get length () { return values.size; }, key: i => [...values.keys()][i] ?? null,
        getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
        removeItem: key => values.delete(key), dump: () => Object.fromEntries(values)};
};

const archive = async sidecar => {
    const zip = new JSZip();
    zip.file('project.json', '{"targets":[]}');
    if (sidecar !== undefined) zip.file('brickwright/state.json', sidecar);
    return zip.generateAsync({type: 'arraybuffer'});
};

const scoutWithWidgets = async () => {
    const zip = await JSZip.loadAsync(scout);
    const sidecar = JSON.parse(await zip.file('brickwright/state.json').async('text'));
    const panel = new ControllerPanel();
    panel.addWidget('incoming-speed', 'slider', {value: 42});
    sidecar.state.controller = serializeControllerPanel(panel);
    zip.file('brickwright/state.json', JSON.stringify(sidecar));
    return zip.generateAsync({type: 'arraybuffer'});
};

function fixture (t, candidate = source) {
    const storage = storageFixture();
    const previousStorage = globalThis.localStorage;
    globalThis.localStorage = storage;
    t.after(() => { globalThis.localStorage = previousStorage; });
    const browser = new EventTarget();
    const model = new Circuit(5);
    model.addPart('resistor', {ohms: 1000}, 0, 0);
    storage.setItem(circuitKey, JSON.stringify(model.toJSON()));
    const runtime = {circuitModel: model, circuitBoard: model.board, targets: []};
    const vm = {runtime, loadProject: async input => { await f.onVmLoad(input); }};
    const host = {props: {vm, isVisible: false}, _boxRef: {current: null}, _designerShown: true,
        state: {circuit: model}, _Circuit: Circuit, _markReactUpdate () {},
        setState (patch) { Object.assign(this.state, patch); f.onStateChange?.(); },
        activateCp1Circuit () { return false; }, _onCardiacCodeSelection () {}};
    // Execute the real constructor's ownership capture, without mounting unrelated
    // UI portals. Removing it must not silently create an already-owned fixture.
    const constructor = scopeAfter(candidate, '    constructor (props) {\n');
    assert.ok(constructor.includes(adopt), 'the Circuit constructor captures its project ownership');
    new Function('getCircuitProjectGeneration', adopt).call(host, autosave.getCircuitProjectGeneration);
    const apply = new Function('data', 'window', 'CustomEvent',
        scopeAfter(candidate, 'this._applyToLiveCircuit = data => {').slice(1, -1));
    host._applyToLiveCircuit = data => apply.call(host, data, browser, CustomEvent);
    const consume = new Function('event', 'localStorage', 'readCardiacWorkspaceActive',
        'setCardiacWorkspaceActive', 'getCircuitProjectGeneration',
        scopeAfter(candidate, 'this._onBundleLoaded = event => {').slice(1, -1));
    browser.addEventListener('bw-project-bundle-loaded', event =>
        consume.call(host, event, storage, readCardiacWorkspaceActive, setCardiacWorkspaceActive,
            autosave.getCircuitProjectGeneration));
    const start = candidate.indexOf('        if (prevProps.isVisible && !this.props.isVisible && !this._boxRef.current');
    const end = candidate.indexOf('        this._designerShown =', start);
    assert.ok(start >= 0 && end > start, 'the actual Circuit hide flush is identifiable');
    const flush = new Function('prevProps', 'localStorage', 'circuitAutosaveRecord',
        'readCircuitOwner', 'getCircuitProjectGeneration', candidate.slice(start, end));
    const collect = new Function('localStorage', 'serializeControllerPanel', 'getCircuitProjectGeneration',
        scopeAfter(candidate, 'this._onBundleCollect = () => {').slice(1, -1));
    browser.addEventListener('bw-project-bundle-collect', () =>
        collect.call(host, storage, serializeControllerPanel, autosave.getCircuitProjectGeneration));
    const dependencies = {...bundle, inspectArtwork, applyArtwork, restorePicoFlashProject, runProjectOperation,
        unpackLms, setActiveLms, clearActiveLms, window: browser, CustomEvent};
    const load = new Function(...Object.keys(dependencies),
        `const announce = detail => ${scopeAfter(loader, 'const announce = detail => {')};
         return async (vm, input, filename) => ${scopeAfter(loader, 'const loadProjectFile = async (vm, input, filename) => {')};`)
        (...Object.values(dependencies));
    const f = {storage, model, runtime, host, vm, browser, onVmLoad: async () => {},
        load: (bytes = scout) => load(vm, bytes, 'scout-encoder.sb3'),
        collect: () => browser.dispatchEvent(new CustomEvent('bw-project-bundle-collect')),
        hide: () => flush.call(host, {isVisible: true}, storage, autosave.circuitAutosaveRecord,
            autosave.readCircuitOwner, autosave.getCircuitProjectGeneration)};
    return f;
}

function acceptedScout (f) {
    const ids = f.model.parts.map(part => part.id);
    assert.ok(['uno', 'left', 'right'].every(id => ids.includes(id)),
        'accepted Scout project must own the displayed board');
    assert.equal(f.runtime.circuitModel, f.model, 'the live model retains its identity');
    assert.equal(f.runtime.circuitBoard, f.model.board);
    assert.equal(f.browser.__board, f.model.board);
    assert.ok(['uno', 'left', 'right'].every(id => f.runtime.circuitBoard.getParts().some(part => part.id === id)));
    assert.equal(f.model.netlistError, null);
}

test('accepted Scout import survives the old Circuit hide flush during the real project load', async t => {
    const f = fixture(t);
    let incomingRecord;
    f.onVmLoad = async input => {
        assert.equal(input, scout);
        incomingRecord = f.storage.getItem(circuitKey);
        assert.ok(JSON.parse(incomingRecord).parts.some(part => part.id === 'uno'));
        f.hide();
        assert.equal(f.storage.getItem(circuitKey), incomingRecord, 'retired view must not overwrite the accepted record');
    };
    await f.load();
    acceptedScout(f);
    assert.equal(f.storage.getItem(circuitKey), incomingRecord);
});

test('a synchronous hide while the replacement state is published cannot revive the retired model', async t => {
    const f = fixture(t);
    f.onStateChange = () => f.hide();
    await f.load();
    acceptedScout(f);
    assert.ok(JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === 'uno'));
});

for (const oldWidgets of [false, true]) {
    test(`accepted Scout import survives collection with ${oldWidgets ? 'populated' : 'empty'} retired widgets`, async t => {
        const f = fixture(t);
        f.runtime.controllerPanel = new ControllerPanel();
        if (oldWidgets) f.runtime.controllerPanel.addWidget('retired-button', 'button');
        let incomingRecord;
        f.onVmLoad = async () => {
            incomingRecord = f.storage.getItem(circuitKey);
            assert.ok(JSON.parse(incomingRecord).parts.some(part => part.id === 'uno'));
            assert.ok(JSON.parse(f.storage.getItem('bw-ctl-widgets')).widgets.length > 0);
            const accepted = f.storage.dump();
            f.collect();
            assert.deepEqual(f.storage.dump(), accepted,
                'collection by a retired view must preserve every accepted storage record');
        };
        await f.load(await scoutWithWidgets());
        acceptedScout(f);
        assert.equal(f.storage.getItem(circuitKey), incomingRecord);
    });
}

test('after adopting a replacement, collection saves new live Circuit edits', async t => {
    const f = fixture(t);
    await f.load();
    acceptedScout(f);
    const extra = f.model.addPart('resistor', {ohms: 2200}, 300, 300);
    const panel = f.runtime.controllerPanel = new ControllerPanel();
    panel.addWidget('speed', 'slider', {min: 0, max: 100});
    panel.setSliderInput('speed', 73);
    assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === extra.id));
    f.collect();
    assert.equal(f.storage.getItem(circuitKey), JSON.stringify(f.model.toJSON()));
    assert.ok(JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === extra.id));
    assert.equal(f.storage.getItem('bw-ctl-widgets'), JSON.stringify(serializeControllerPanel(panel)));
    assert.equal(JSON.parse(f.storage.getItem('bw-ctl-widgets')).widgets[0].config.value, 73);
});

test('after adopting a replacement, ordinary hide still flushes new unsaved circuit edits', async t => {
    const f = fixture(t);
    f.onVmLoad = async () => f.hide();
    await f.load();
    acceptedScout(f);
    const extra = f.model.addPart('resistor', {ohms: 2200}, 300, 300);
    const expected = autosave.circuitAutosaveRecord(f.model, autosave.readCircuitOwner(f.storage));
    assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === extra.id));
    f.hide();
    assert.equal(f.storage.getItem(circuitKey), expected);
    assert.ok(JSON.parse(expected).parts.some(part => part.id === extra.id));
});

test('a legacy project with no Circuit cannot regain the old circuit while its VM is loading', async t => {
    const f = fixture(t);
    f.onVmLoad = async () => {
        assert.equal(f.storage.getItem(circuitKey), null);
        f.hide();
        assert.equal(f.storage.getItem(circuitKey), null);
        f.collect();
        assert.equal(f.storage.getItem(circuitKey), null, 'collection cannot revive the legacy project circuit');
    };
    await f.load(await archive());
    assert.deepEqual(f.model.parts, []);
    assert.equal(f.runtime.circuitBoard, f.model.board);
    assert.deepEqual(f.runtime.circuitBoard.getParts(), []);
});

test('an accepted sidecar rejected by the actual Circuit parser never reauthorizes the old model', async t => {
    const f = fixture(t);
    const generation = autosave.getCircuitProjectGeneration();
    const warnings = [];
    const originalWarn = console.warn;
    console.warn = (...args) => warnings.push(args);
    t.after(() => { console.warn = originalWarn; });
    const brokenCircuit = {version: 1, parts: [null], wires: []};
    await f.load(await archive(JSON.stringify({format: 'brickwright-state', version: 2,
        state: {circuit: brokenCircuit}})));
    assert.ok(warnings.some(args => args[0].includes('could not apply the loaded circuit')),
        'the real parser refusal must remain observable');
    assert.equal(f.host._circuitProjectGeneration, generation, 'a refused replacement cannot adopt ownership');
    assert.notEqual(autosave.getCircuitProjectGeneration(), generation);
    assert.deepEqual(f.model.parts.map(part => part.kind), ['resistor']);
    f.hide();
    assert.deepEqual(JSON.parse(f.storage.getItem(circuitKey)), brokenCircuit,
        'a stale model cannot replace the accepted record after a parser refusal');
    f.collect();
    assert.deepEqual(JSON.parse(f.storage.getItem(circuitKey)), brokenCircuit,
        'collection cannot replace the accepted record after a parser refusal');
});

test('a lazy host with no old model adopts the accepted project and can save its mounted Circuit', async t => {
    const f = fixture(t);
    f.host.state.circuit = null;
    f.runtime.circuitModel = null;
    f.runtime.circuitBoard = null;
    await f.load();
    assert.equal(f.host._circuitProjectGeneration, autosave.getCircuitProjectGeneration());
    const mounted = Circuit.fromJSON(f.host.state.circuitData);
    f.host.state.circuit = mounted;
    f.runtime.circuitModel = mounted;
    f.runtime.circuitBoard = mounted.board;
    mounted.addPart('resistor', {ohms: 6800}, 25, 25);
    const expected = autosave.circuitAutosaveRecord(mounted, autosave.readCircuitOwner(f.storage));
    assert.notEqual(f.storage.getItem(circuitKey), expected);
    f.hide();
    assert.equal(f.storage.getItem(circuitKey), expected, 'first mount must not leave ordinary saving disabled');
});

test('a rejected VM load rolls back both the exact saved record and the old Circuit ownership', async t => {
    const f = fixture(t);
    const before = f.storage.dump();
    const generation = autosave.getCircuitProjectGeneration();
    f.onVmLoad = async () => { f.hide(); throw new Error('VM rejected the project'); };
    await assert.rejects(f.load(), /VM rejected the project/);
    assert.deepEqual(f.storage.dump(), before);
    assert.equal(autosave.getCircuitProjectGeneration(), generation);
    f.model.addPart('resistor', {ohms: 3300}, 10, 10);
    const expected = autosave.circuitAutosaveRecord(f.model, autosave.readCircuitOwner(f.storage));
    f.hide();
    assert.equal(f.storage.getItem(circuitKey), expected, 'rollback returns ordinary edit ownership');
});

test('a rejected VM load restores ordinary Circuit collection ownership', async t => {
    const f = fixture(t);
    const before = f.storage.dump();
    f.onVmLoad = async () => { f.collect(); throw new Error('VM rejected the project'); };
    await assert.rejects(f.load(), /VM rejected the project/);
    assert.deepEqual(f.storage.dump(), before);
    const extra = f.model.addPart('resistor', {ohms: 3300}, 10, 10);
    f.collect();
    assert.equal(f.storage.getItem(circuitKey), JSON.stringify(f.model.toJSON()));
    assert.ok(JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === extra.id));
});

for (const [outcome, sidecar] of [
    ['invalid', '{broken'],
    ['future', JSON.stringify({format: 'brickwright-state', version: 999, state: {}})]
]) {
    test(`${outcome} sidecar neither retires the existing Circuit nor calls the VM`, async t => {
        const f = fixture(t);
        const before = f.storage.dump();
        const generation = autosave.getCircuitProjectGeneration();
        let calls = 0;
        f.onVmLoad = async () => { calls++; };
        await assert.rejects(f.load(await archive(sidecar)), new RegExp(outcome));
        assert.equal(calls, 0);
        assert.deepEqual(f.storage.dump(), before);
        assert.equal(autosave.getCircuitProjectGeneration(), generation);
        f.model.addPart('resistor', {ohms: 4700}, 20, 20);
        const expected = autosave.circuitAutosaveRecord(f.model, autosave.readCircuitOwner(f.storage));
        f.hide();
        assert.equal(f.storage.getItem(circuitKey), expected);
    });
}

test('a storage failure which rolls back does not retire the current Circuit', async t => {
    const f = fixture(t);
    const before = f.storage.dump();
    const generation = autosave.getCircuitProjectGeneration();
    const originalSet = f.storage.setItem;
    let rejected = false;
    f.storage.setItem = (key, value) => {
        if (!rejected && key === circuitKey && value.includes('"uno"')) {
            rejected = true;
            throw new Error('storage refused the incoming circuit');
        }
        originalSet(key, value);
    };
    const result = bundle.applyBrickwrightInspection(await bundle.inspectBrickwrightState(scout), f.storage);
    assert.equal(result.outcome, 'storage-failed');
    assert.equal(result.rolledBack, true);
    assert.deepEqual(f.storage.dump(), before);
    assert.equal(autosave.getCircuitProjectGeneration(), generation);
});

test('negative control: removing only the ownership guard reproduces the old displayed circuit', async t => {
    assert.equal(source.split(guard).length, 2);
    const f = fixture(t, source.replace(guard, 'true'));
    f.onVmLoad = async () => f.hide();
    await f.load();
    assert.throws(() => acceptedScout(f), /accepted Scout project must own the displayed board/);
    assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === 'uno'));
});

test('negative control: removing only collection ownership restores the stale Circuit overwrite', async t => {
    assert.equal(source.split(collectGuard).length, 2);
    const f = fixture(t, source.replace(collectGuard, ''));
    f.onVmLoad = async () => f.collect();
    await f.load();
    assert.throws(() => acceptedScout(f), /accepted Scout project must own the displayed board/);
    assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === 'uno'));
});

test('the Circuit ownership sources in the package remain exact overlay mirrors', () => {
    for (const path of ['components/tw-pseudocode/circuit-tab.jsx',
        'lib/bw-project-bundle.js', 'lib/circuit-autosave-record.js']) {
        assert.equal(read(`packages/scratch-gui/src/${path}`), read(`overlay/scratch-gui/src/${path}`), path);
    }
});
