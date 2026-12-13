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
import {autosaveRecord} from 'bw-circuit-ui/model/autosave-record.js';
import {BoardImpl, ControllerPanel, registerAllDevices, getDevice} from 'bw-board';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import * as bundle from '../overlay/scratch-gui/src/lib/bw-project-bundle.js';
import * as autosave from '../overlay/scratch-gui/src/lib/circuit-autosave-record.js';
import {runProjectOperation} from '../overlay/scratch-gui/src/lib/bw-project-operation.js';
import {clearControllerPanel, installControllerLayout, serializeControllerPanel} from '../overlay/scratch-gui/src/lib/controller-inputs.js';
import {inspectArtwork, applyArtwork} from '../overlay/scratch-gui/src/lib/bw-artwork-bundle.js';
import {restorePicoFlashProject} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-flash.js';
import {unpackLms, setActiveLms, clearActiveLms} from '../overlay/scratch-gui/src/lib/mindstorms-lms.js';
import {readCardiacWorkspaceActive, setCardiacWorkspaceActive} from '../overlay/scratch-gui/src/lib/cardiac-project.js';
import {CAD_STORAGE_KEY, getLiveCadText, getCadProjectGeneration} from '../overlay/scratch-gui/src/lib/bw-cad-project.js';
import {createWorkspace, getLiveWorkspace, setLiveWorkspace,
    getWorkspaceGeneration} from '../overlay/scratch-gui/src/lib/logikus/workspace.js';
import {scopeAfter} from './helpers/js-scope.mjs';
import {circuitGalleryBindings} from './helpers/circuit-gallery-bindings.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const tabPath = 'overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx';
const source = read(tabPath);
const debuggerSource = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx');
const loader = read('overlay/scratch-gui/src/lib/bw-project-load.js');
const scout = readFileSync(new URL('../overlay/scratch-gui/static/circuit-cad/scout-encoder.sb3', import.meta.url));
const circuitKey = 'bw-circuit-autosave';
const guard = 'this._circuitProjectGeneration === getCircuitProjectGeneration()';
const collectGuard = 'if (this._circuitProjectGeneration !== getCircuitProjectGeneration()) return;';
const adopt = 'this._circuitProjectGeneration = getCircuitProjectGeneration();';
const designerSource = read('node_modules/bw-circuit-ui/src/components/CircuitDesigner.jsx');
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

function fixture (t, candidate = source, {commit = bundle.commitBrickwrightInspection} = {}) {
    const storage = storageFixture();
    const previousStorage = globalThis.localStorage;
    globalThis.localStorage = storage;
    t.after(() => { globalThis.localStorage = previousStorage; });
    const browser = new EventTarget();
    const model = new Circuit(5);
    model.addPart('resistor', {ohms: 1000}, 0, 0);
    storage.setItem(circuitKey, JSON.stringify(model.toJSON()));
    const initial = bundle.applyBrickwrightInspection(bundle.parseBundleDocument(JSON.stringify({
        format: 'brickwright-state', version: 2, state: {circuit: model.toJSON()}
    })), storage);
    assert.equal(bundle.commitBrickwrightInspection(initial, storage).outcome, 'loaded');
    const runtime = {circuitModel: model, circuitBoard: model.board, targets: []};
    const vm = {runtime, loadProject: async input => { await f.onVmLoad(input); }};
    const host = {props: {vm, isVisible: false}, _boxRef: {current: null}, _designerShown: true,
        state: {circuit: model}, _Circuit: Circuit, _markReactUpdate () {},
        setState (patch) { Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch); f.onStateChange?.(); },
        activateCp1Circuit () { return false; }, _onCardiacCodeSelection () {}};
    // Execute the real constructor's ownership capture, without mounting unrelated
    // UI portals. Removing it must not silently create an already-owned fixture.
    const constructor = scopeAfter(candidate, '    constructor (props) {\n');
    assert.ok(constructor.includes(adopt), 'the Circuit constructor captures its project ownership');
    new Function('getCircuitProjectGeneration', adopt).call(host, autosave.getCircuitProjectGeneration);
    const apply = new Function('data', 'window', 'CustomEvent', 'parsedCircuit',
        scopeAfter(candidate, 'this._applyToLiveCircuit = (data, parsedCircuit) => {').slice(1, -1));
    host._applyToLiveCircuit = data => apply.call(host, data, browser, CustomEvent);
    const consume = new Function('event', 'localStorage', 'readCardiacWorkspaceActive',
        'setCardiacWorkspaceActive', 'getCircuitProjectGeneration',
        scopeAfter(candidate, 'this._onBundleLoaded = event => {').slice(1, -1));
    const accept = new Function('event', scopeAfter(candidate, '_onProjectVmAccepted = event => {').slice(1, -1));
    browser.addEventListener('bw-project-vm-accepted', event => accept.call(host, event));
    browser.addEventListener('bw-project-bundle-loaded', event =>
        consume.call(host, event, storage, readCardiacWorkspaceActive, setCardiacWorkspaceActive,
            autosave.getCircuitProjectGeneration));
    host._cancelPendingExamples = new Function('galleryRequest = null',
        scopeAfter(candidate, '_cancelPendingExamples = (galleryRequest = null) => {').slice(1, -1)).bind(host);
    host.retireCircuitDebugger = new Function('window', 'CustomEvent', 'projectReplaced',
        scopeAfter(candidate, 'retireCircuitDebugger (projectReplaced = false) {').slice(1, -1)).bind(host, browser, CustomEvent);
    host.handleCircuitFileLoaded = new Function('window', 'CustomEvent',
        scopeAfter(candidate, 'handleCircuitFileLoaded = () => {').slice(1, -1)).bind(host, browser, CustomEvent);
    const start = candidate.indexOf('        if (prevProps.isVisible && !this.props.isVisible && !this._boxRef.current');
    const end = candidate.indexOf('        this._designerShown =', start);
    assert.ok(start >= 0 && end > start, 'the actual Circuit hide flush is identifiable');
    const flush = new Function('prevProps', 'localStorage', 'circuitAutosaveRecord',
        'readCircuitOwner', 'getCircuitProjectGeneration', candidate.slice(start, end));
    const collect = new Function('localStorage', 'serializeControllerPanel', 'getCircuitProjectGeneration',
        scopeAfter(candidate, 'this._onBundleCollect = () => {').slice(1, -1));
    browser.addEventListener('bw-project-bundle-collect', () =>
        collect.call(host, storage, serializeControllerPanel, autosave.getCircuitProjectGeneration));
    const dependencies = {...bundle, commitBrickwrightInspection: commit,
        inspectArtwork, applyArtwork, restorePicoFlashProject, runProjectOperation,
        unpackLms, setActiveLms, clearActiveLms, window: browser, CustomEvent};
    const load = new Function(...Object.keys(dependencies),
        `const announce = detail => ${scopeAfter(loader, 'const announce = detail => {')};
         return async (vm, input, filename, options) => ${scopeAfter(loader, 'const loadProjectFile = async (vm, input, filename, options) => {')};`)
        (...Object.values(dependencies));
    const f = {storage, model, runtime, host, vm, browser, onVmLoad: async () => {},
        load: (bytes = scout) => load(vm, bytes, 'scout-encoder.sb3'),
        collect: () => browser.dispatchEvent(new CustomEvent('bw-project-bundle-collect')),
        hide: () => flush.call(host, {isVisible: true}, storage, autosave.circuitAutosaveRecord,
            autosave.readCircuitOwner, autosave.getCircuitProjectGeneration)};
    return f;
}

function bindCircuitDebugger (f, {media, machine, runner}) {
    const callback = new Function('event', scopeAfter(debuggerSource, '_onCircuitReplaced = event => {').slice(1, -1));
    f.host.releaseEsp32S040Input = () => {};
    for (const method of ['handleRunnerGone', 'clearDesignerRunner']) {
        f.host[method] = new Function('replacementBoard = null', scopeAfter(source, `${method} (replacementBoard = null) {`).slice(1, -1));
    }
    const panel = {
        props: {vm: f.vm},
        state: {kind: 'z80', machineConfig: machine?.config, runner, ui: {phase: 'running'}},
        _bootMedia: media,
        _lastMediaDetail: media,
        _teardownRunner () {
            f.host.handleRunnerGone();
            this.state.runner?.destroy();
            this.tornDown = true;
        },
        syncDeviceKind () {},
        setState (patch, after) { Object.assign(this.state, patch); after?.(); }
    };
    f.browser.addEventListener('bw-circuit-replaced', event => callback.call(panel, event));
    if (machine) f.browser.__bwMachineExtracted = machine;
    if (media) f.browser.__bwPendingMedia = {type: 'media', detail: media};
    f.host.state.machineBooted = true;
    return panel;
}

function projectSession (f, {virtual = false} = {}) {
    const runner = {destroy () { this.destroyed = true; }};
    const media = virtual ? {kind: 'z80', slotId: 'com', profile: 'cpm'} :
        {kind: 'z80', slotId: 'rom', wiredZ80Board: f.model.board};
    const machine = virtual ? undefined : {kind: 'z80', config: {}};
    const panel = bindCircuitDebugger(f, {media, machine, runner});
    f.host.state.board = virtual ? null : f.model.board;
    f.host._lastDebugPhase = 'running';
    f.host._lastDebugRunner = runner;
    return {runner, media, panel};
}

for (const [label, virtual] of [['saved circuit', false], ['legacy project', true]]) {
    test(`accepting a ${label} retires the previous project debugger before publishing its replacement board`, async t => {
        const f = fixture(t);
        const {runner, media, panel} = projectSession(f, {virtual});
        const order = [];
        f.host._codeExampleBench = {};
        f.host._cp1Suspended = {};
        f.host._galleryExampleRequest = {};
        panel._suspendedCp1Media = {};
        f.host._wiredExample = {attachment: {cancel: () => order.push('cancel queued circuit')}};
        f.browser.addEventListener('bw-board-ready', () => order.push(runner.destroyed ? 'new board' : 'old runner retained'));
        f.onVmLoad = async () => {
            assert.equal(f.browser.__bwPendingMedia.detail, media);
            assert.equal(runner.destroyed, undefined, 'the previous debugger survives VM preflight');
        };
        await f.load(virtual ? await archive() : scout);
        assert.deepEqual(order, ['cancel queued circuit', 'new board']);
        assert.equal(panel.state.runner, null);
        assert.equal(panel._suspendedCp1Media, null);
        assert.equal(f.host._cp1Suspended, null);
        assert.equal(f.host._codeExampleBench, null);
        assert.equal(f.host._galleryExampleRequest, null);
        assert.equal(f.host.state.machineBooted, false);
        assert.equal(f.browser.__bwPendingMedia, undefined);
        assert.equal(f.browser.__bwMachineExtracted, undefined);
    });
}

test('a project load rejected by the VM preserves the running debugger and its queued work', async t => {
    const f = fixture(t);
    const {runner, media, panel} = projectSession(f);
    const request = f.host._galleryExampleRequest = {};
    f.onVmLoad = async () => { throw new Error('VM rejected the project'); };
    await assert.rejects(f.load(), /VM rejected the project/);
    assert.equal(panel.state.runner, runner);
    assert.equal(runner.destroyed, undefined);
    assert.equal(f.browser.__bwPendingMedia.detail, media);
    assert.equal(f.host._galleryExampleRequest, request);
});

test('an accepted VM replacement retires the previous debugger even if the final project commit fails', async t => {
    const f = fixture(t, source, {commit: () => ({outcome: 'storage-failed', reason: 'quota'})});
    const {runner, panel} = projectSession(f);
    let restored = false;
    f.browser.addEventListener('bw-project-bundle-loaded', () => { restored = true; });
    await assert.rejects(f.load(), error => error.vmAccepted && error.code === 'BRICKWRIGHT_STATE_COMMIT_FAILED');
    assert.equal(runner.destroyed, true);
    assert.equal(panel.state.runner, null);
    assert.equal(f.browser.__bwPendingMedia, undefined);
    assert.equal(restored, false);
});

test('a shared Code payload skips the Circuit project replacement handler', t => {
    const f = fixture(t);
    const {runner, media, panel} = projectSession(f);
    const board = f.runtime.circuitBoard;
    const request = f.host._galleryExampleRequest = {};
    const peerSource = read('overlay/scratch-gui/src/lib/peer-sessions.js');
    const receiveCode = new Function('payload', 'CODE_LANGUAGES', 'localStorage', 'window', 'CustomEvent',
        scopeAfter(peerSource, 'const receiveCode = payload => {').slice(1, -1));
    assert.deepEqual(receiveCode({lang: 'basic', code: 'PRINT 42'}, new Set(['basic']), f.storage, f.browser, CustomEvent),
        {accepted: true});
    assert.equal(JSON.parse(f.storage.getItem('bw-code-autosave')).code, 'PRINT 42');
    assert.equal(f.runtime.circuitBoard, board);
    assert.equal(panel.state.runner, runner);
    assert.equal(runner.destroyed, undefined);
    assert.equal(f.browser.__bwPendingMedia.detail, media);
    assert.equal(f.host._galleryExampleRequest, request);
});

test('a project acceptance event for another VM leaves this Circuit alone', t => {
    const f = fixture(t);
    const {runner, media} = projectSession(f);
    f.browser.dispatchEvent(new CustomEvent('bw-project-vm-accepted', {detail: {vm: {}}}));
    assert.equal(runner.destroyed, undefined);
    assert.equal(f.browser.__bwPendingMedia.detail, media);
    assert.equal(f.host.state.machineBooted, true);
});

test('a new project suppresses the old Run on remount and accepts the next green flag', async t => {
    const f = fixture(t);
    projectSession(f);
    f.host.state.runToken = 7;
    f.host.state.designerRunToken = 3;
    f.host.state.runMachineOnFlag = true;
    const designerRun = source.match(/const designerRunToken = [^;]+;/)?.[0];
    const runProp = source.match(/runToken=\{(designerRunToken [^}]+)\}/)?.[1];
    const flagProp = source.match(/runMachineOnFlag=\{([^}]+)\}/)?.[1];
    assert.ok(designerRun && runProp && flagProp);
    const tokens = new Function(`${designerRun} return [${runProp}, ${flagProp}];`).bind(f.host);
    assert.deepEqual(tokens(), [10, true]);
    await f.load();
    assert.deepEqual(tokens(), [0, false]);
    const start = new Function('event', scopeAfter(source, 'handleProjectStart (event) {').slice(1, -1));
    start.call(f.host, {detail: {runMachine: true}});
    assert.deepEqual(tokens(), [11, true]);
});

test('opening a circuit file stops the wired debugger and retires its pending firmware replay', t => {
    const f = fixture(t);
    let disposed = 0;
    let cancelled = 0;
    const media = {kind: 'z80', slotId: 'rom', wiredZ80Board: f.model.board,
        bootCompletion: {cancel: () => { cancelled++; }}};
    const machine = {kind: 'z80', config: {regions: [{kind: 'rom', start: 0, end: 0x7fff}]}};
    const panel = bindCircuitDebugger(f, {media, machine, runner: {destroy: () => { disposed++; }}});
    f.host.state.board = f.model.board;
    f.host._lastDebugPhase = 'running';
    f.host._lastDebugRunner = panel.state.runner;
    f.host._codeExampleBench = {};
    let nextFrame;
    let replays = 0;
    f.browser.addEventListener('bw-machine-media-load', () => { replays++; });
    const replay = new Function('pending', 'window', 'CustomEvent', 'requestAnimationFrame',
        scopeAfter(source, 'replayPendingMedia (pending) {').slice(1, -1));
    replay(f.browser.__bwPendingMedia, f.browser, CustomEvent, callback => { nextFrame = callback; });
    f.host.handleCircuitFileLoaded();
    nextFrame();
    assert.equal(disposed, 1);
    assert.equal(cancelled, 1);
    assert.equal(replays, 0);
    assert.equal(f.host._codeExampleBench, null);
    assert.equal(f.host._lastDebugRunner, null);
    assert.equal(f.host._lastDebugPhase, null);
    assert.equal(f.host.state.board, null);
    assert.equal(f.host.state.machineBooted, false);
    assert.equal(f.browser.__bwPendingMedia, undefined);
    assert.equal(f.browser.__bwMachineExtracted, undefined);
    assert.equal(panel._bootMedia, null);
    assert.equal(panel._lastMediaDetail, null);
    assert.equal(panel.state.machineConfig, null);
    assert.equal(panel.state.ui.phase, 'idle');
});

for (const [label, machine, media] of [
    ['a pending extracted Z80 ROM', {kind: 'z80', config: {}}, {kind: 'z80', slotId: 'rom'}],
    ['the extracted map without a ROM', {kind: 'eater6502', config: {}}, undefined],
    ['a pending explicitly wired 8086 example', undefined, {kind: 'i8086', slotId: 'rom', wiredExample: true}]
]) {
    test(`opening a circuit file retires ${label} even before a runner is attached`, t => {
        const f = fixture(t);
        const panel = bindCircuitDebugger(f, {media, machine});
        f.host.handleCircuitFileLoaded();
        assert.equal(panel.tornDown, true);
        assert.equal(panel._lastMediaDetail, null);
        assert.equal(f.browser.__bwPendingMedia, undefined);
        assert.equal(f.host.state.machineBooted, false);
    });
}

for (const [label, media, phase] of [
    ['virtual Z80 CP/M', {kind: 'z80', slotId: 'com', profile: 'cpm'}, 'attaching'],
    ['virtual 8086 ROM', {kind: 'i8086', slotId: 'rom'}, 'running']
]) {
    test(`opening a circuit file clears the old map and preserves the ${label} guest`, t => {
        const f = fixture(t);
        f.host._lastDebugPhase = phase;
        const machine = {kind: media.kind, config: {}};
        const runner = {destroy: () => assert.fail('an independent guest was stopped')};
        const panel = bindCircuitDebugger(f, {media, machine, runner});
        f.browser.dispatchEvent(new CustomEvent('bw-circuit-replaced', {detail: {vm: {}, retireRunner: true}}));
        assert.equal(panel.state.machineConfig, machine.config);

        f.host.handleCircuitFileLoaded();
        assert.equal(panel.state.runner, runner);
        assert.equal(panel._bootMedia, media);
        assert.equal(panel.state.machineConfig, null);
        assert.equal(f.browser.__bwMachineExtracted, undefined);
        assert.equal(f.browser.__bwPendingMedia.detail, media);
        assert.equal(f.host.state.machineBooted, true);
    });
}

for (const replaceProject of [true, false]) {
    const scenario = replaceProject ? 'project replacement' : 'board swap';
    test(`a queued wired 8086 ROM cannot boot after a ${scenario} during ROM compatibility checks`, async t => {
        const f = fixture(t);
        const board = {getParts: () => [{kind: 'i8086'}]};
        f.vm.runtime.circuitBoard = board;
        const media = {kind: 'i8086', slotId: 'rom', wiredExample: true, wired8086Board: board,
            bytes: Uint8Array.of(0x90)};
        const panel = bindCircuitDebugger(f, {media, machine: {kind: 'i8086', config: {}}});
        panel._lastMediaDetail = null;
        panel._ownsCodeMedia = () => true;
        const helpers = Promise.withResolvers();
        const body = scopeAfter(debuggerSource, 'async _bootFromMedia (e) {');
        const importSite = "import('../../lib/bw-debug/i8086-media-hardware.js')";
        assert.ok(body.includes(importSite));
        const boot = new Function('window', 'loadHardware', 'confirmAsync',
            `return async function (e) ${body.replace(importSite, 'loadHardware()')};`)(
            f.browser, () => helpers.promise, () => assert.fail('obsolete ROM prompted for a target'));
        const pending = boot.call(panel, {detail: media});
        assert.equal(panel._lastMediaDetail, media, 'the media request entered the hardware import');
        if (replaceProject) f.host.handleCircuitFileLoaded();
        else f.vm.runtime.circuitBoard = {...board};
        helpers.resolve({isI8086Rom: () => true, i8086CanUseBreadboard: () => true});
        if (replaceProject) {
            assert.equal(await pending, false);
            assert.equal(panel.state.ui.phase, 'idle');
        } else {
            await assert.rejects(pending, /8086 circuit changed before boot/);
        }
    });
}

function galleryReplacement (t, {cpu = 'resistor', wired = true, readCircuit, hasRom = false, romOk = true} = {}) {
    const f = fixture(t);
    const old = {kind: 'z80', slotId: 'rom', wiredZ80Board: f.model.board};
    const runner = {destroy () { this.destroyed = true; }};
    const panel = bindCircuitDebugger(f, {media: old, machine: {kind: 'z80', config: {}}, runner});
    f.host.state.board = f.model.board;
    f.host.state.Designer = {supportsWiredExampleBoot: wired};
    f.host.readStc = () => null;
    f.host.selectKim1 = f.host.showControllerDock = () => {};
    f.host.applyControllerLayout = async () => false;
    f.host.publishExampleTitle = ({title}) => { f.host.title = title; };
    const circuit = {parts: [{id: 'incoming', kind: cpu}], wires: []};
    const fetch = async path => path.endsWith('rom.bin')
        ? {ok: romOk, status: romOk ? 200 : 404, arrayBuffer: async () => Uint8Array.of(0x42).buffer}
        : readCircuit ? readCircuit() : {ok: true, json: async () => circuit};
    const loadExample = new Function('fetch', ...Object.keys(circuitGalleryBindings), 'window', 'CustomEvent',
        `return async function (ex, opts) ${scopeAfter(source, 'async loadExample (ex, opts) {')};`)(
        fetch, ...Object.values(circuitGalleryBindings), f.browser, CustomEvent);
    const files = {circuit: 'new/circuit.json', ...(hasRom ? {rom: 'new/rom.bin'} : {})};
    return Object.assign(f, {runner, panel, old,
        open: () => loadExample.call(f.host, {id: 'new', title: 'New board', files})});
}

test('opening a passive gallery circuit releases the previous wired machine', async t => {
    const f = galleryReplacement(t);
    assert.equal((await f.open()).ok, true);
    assert.equal(f.runner.destroyed, true);
    assert.equal(f.panel._bootMedia, null);
    assert.equal(f.host.state.board, null);
    assert.equal(f.host.state.machineBooted, false);
    assert.equal(f.host.state.circuitData.parts[0].id, 'incoming');
});

test('opening a wired gallery circuit retires the old machine before staging the new ROM', async t => {
    const f = galleryReplacement(t, {cpu: 'w65c02', hasRom: true});
    f.onStateChange = () => {
        if (!f.host.state.circuitData) return;
        assert.equal(f.runner.destroyed, true);
        assert.equal(f.browser.__bwPendingMedia, undefined);
        assert.equal(f.host._wiredExample.data, f.host.state.circuitData);
    };
    assert.equal((await f.open()).ok, true);
    assert.equal(f.host.state.circuitData.bootWiredExample, true);
    assert.equal(f.host._wiredExample.media.kind, 'eater6502');
    assert.equal(f.host._wiredExample.media.startPaused, true);
    assert.deepEqual(f.host._wiredExample.media.bytes, Uint8Array.of(0x42));
});

for (const superseded of [false, true]) {
    test(`a direct gallery ROM waits for circuit publication${superseded ? ' and drops a superseded launch' : ''}`, async t => {
        const f = galleryReplacement(t, {cpu: 'w65c02', wired: false, hasRom: true});
        const events = [];
        f.browser.addEventListener('bw-machine-media-load', event => events.push(event.detail));
        const published = Promise.withResolvers();
        const state = f.host.setState.bind(f.host);
        let finishCommit;
        f.host.setState = (patch, after) => {
            state(patch);
            if (patch.circuitData) {
                finishCommit = after;
                published.resolve();
            } else after?.();
        };
        const opened = f.open();
        try {
            await Promise.race([published.promise, opened.then(() => assert.fail('load ended before circuit publication'))]);
            assert.equal(f.runner.destroyed, true);
            assert.deepEqual(events, []);
            if (superseded) f.host._galleryExampleRequest = {};
        } finally {
            finishCommit?.();
        }
        assert.equal((await opened).ok, !superseded);
        assert.deepEqual(events.map(media => media.bytes[0]), superseded ? [] : [0x42]);
    });
}

test('a gallery circuit that failed to download leaves the existing wired machine running', async t => {
    const f = galleryReplacement(t, {readCircuit: () => ({ok: false, status: 404})});
    assert.deepEqual(await f.open(), {ok: false, error: 'HTTP 404'});
    assert.equal(f.panel.state.runner, f.runner);
    assert.equal(f.browser.__bwPendingMedia.detail, f.old);
    assert.equal(f.host.state.machineBooted, true);
});

test('a gallery circuit with missing firmware opens without carrying over the old runner', async t => {
    const f = galleryReplacement(t, {cpu: 'w65c02', hasRom: true, romOk: false});
    assert.deepEqual(await f.open(), {ok: false, error: 'HTTP 404'});
    assert.equal(f.runner.destroyed, true);
    assert.equal(f.host.state.circuitData.parts[0].id, 'incoming');
    assert.equal(f.host._wiredExample.media, null);
    assert.equal(f.browser.__bwPendingMedia, undefined);
    assert.match(f.host.state.examplesError, /Could not load firmware/);
});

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

// Execute the pinned supplier's actual effect, including its captured Circuit
// and file-ownership refs. Control only the scheduler so the 800 ms callback
// can run at the exact load boundary without sleeps or a storage interceptor.
function pendingDesignerAutosave (f, {fileLoaded = false, fileNets = false} = {}) {
    const start = designerSource.indexOf('  const autosaveTimer = useRef(null);');
    const end = designerSource.indexOf('  // Publish the circuit to the host', start);
    assert.ok(start >= 0 && end > start, 'the pinned Designer autosave effect is identifiable');
    let pending;
    let cleanup;
    new Function('useRef', 'useEffect', 'localStorage', 'setTimeout', 'clearTimeout', 'parts',
        'fileLoadedRef', 'fileNetsRef', 'circuit', 'autosaveRecord', 'rev', designerSource.slice(start, end))(
        value => ({current: value}), effect => { cleanup = effect(); }, f.storage,
        (callback, delay) => { assert.equal(delay, 800); pending = callback; return 1; },
        () => { pending = null; }, f.model.parts, {current: fileLoaded}, {current: fileNets},
        f.model, autosaveRecord, 1);
    assert.equal(typeof pending, 'function');
    return {
        fire () { const callback = pending; pending = null; callback(); },
        cleanup () { if (cleanup) cleanup(); }
    };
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

for (const opened of ['project', 'circuit file']) test(`an accepted ${opened} retires a Gallery load waiting for its Controller layout`, async t => {
    const f = fixture(t);
    const requested = Promise.withResolvers();
    const response = Promise.withResolvers();
    const galleryCircuit = {parts: [{id: 'gallery-part', kind: 'resistor'}], wires: []};
    const fetch = async path => {
        if (path.endsWith('controller.json')) {
            requested.resolve();
            return response.promise;
        }
        assert.match(path, /circuit\.json$/);
        return {ok: true, json: async () => galleryCircuit};
    };
    const loadExample = new Function('fetch', ...Object.keys(circuitGalleryBindings),
        `return async function (ex, opts) ${scopeAfter(source, 'async loadExample (ex, opts) {')};`)(fetch, ...Object.values(circuitGalleryBindings));
    const start = source.indexOf('    async applyControllerLayout (');
    const end = source.indexOf('    /** Program-only starters', start);
    const applyLayout = new Function('fetch', 'clearControllerPanel', 'installControllerLayout',
        `return new class {${source.slice(start, end)}};`)(fetch, clearControllerPanel, installControllerLayout);
    f.runtime.controllerPanel = new ControllerPanel();
    f.runtime.stc = {};
    f.host.selectKim1 = f.host.showControllerDock = f.host.readStc = () => {};
    f.host.applyControllerLayout = applyLayout.applyControllerLayout;
    f.host.publishExampleTitle = example => { f.host.title = example.title; };
    const pending = loadExample.call(f.host, {id: 'test-gallery', title: 'Old gallery selection',
        files: {circuit: 'circuit.json', controller: 'controller.json'}});
    try {
        await Promise.race([
            requested.promise,
            pending.then(result => assert.fail(`Gallery load settled before fetching the Controller: ${JSON.stringify(result)}`))
        ]);
        if (opened === 'project') {
            await f.load();
            acceptedScout(f);
        } else {
            const start = designerSource.indexOf('  const handleFileLoad = useCallback(');
            const end = designerSource.indexOf('  // ── circuitData prop', start);
            assert.ok(start >= 0 && end > start);
            const makeOpen = new Function('useCallback', 'handleLoad', 'onCircuitFileLoaded',
                `${designerSource.slice(start, end)} return handleFileLoad;`);
            const open = makeOpen(callback => callback,
                data => Boolean(data?.parts) && f.host._applyToLiveCircuit(data),
                f.host.handleCircuitFileLoaded);
            const request = f.host._galleryExampleRequest;
            assert.equal(open(null), false);
            assert.equal(f.host._galleryExampleRequest, request);
            assert.equal(open({parts: [{id: 'file-part', kind: 'resistor'}], wires: []}), true);
            assert.equal(f.host.state.circuitData, null, 'the stale declarative input is cleared');
        }
        f.runtime.controllerPanel.addWidget('Project control', 'button');
        f.host.title = 'Opened project';
    } finally {
        response.resolve({ok: true, json: async () => ({widgets: [{name: 'Old control', type: 'button'}]})});
    }
    assert.deepEqual(await pending, {ok: false, cancelled: true});
    if (opened === 'project') assert.ok(f.host.state.circuitData.parts.some(part => part.id === 'uno'));
    else {
        assert.equal(f.host.state.circuitData, null);
        assert.equal(f.model.parts[0].id, 'file-part');
    }
    assert.equal(f.host.state.loadingExample, null);
    assert.deepEqual(f.runtime.controllerPanel.getWidgetNames(), ['Project control']);
    assert.equal(f.host.title, 'Opened project');
});

test('a Gallery program queued behind an open project cannot import over the accepted project', async t => {
    const f = fixture(t);
    const enteredVm = Promise.withResolvers();
    const acceptFile = Promise.withResolvers();
    const imports = [];
    f.onVmLoad = async input => {
        imports.push(input);
        enteredVm.resolve();
        await acceptFile.promise;
    };
    const request = {};
    f.host._galleryExampleRequest = request;
    const opening = f.load();
    await enteredVm.promise;
    const start = source.indexOf('        const project = await blob.arrayBuffer();',
        source.indexOf('    async loadExampleProgram ('));
    const end = source.indexOf('        // Auto-select the first sprite', start);
    assert.ok(start >= 0 && end > start);
    const install = new Function('blob', 'vm', 'isCurrent', 'runProjectOperation',
        `return async function () {${source.slice(start, end)} return true;};`);
    const program = new Uint8Array([0x42]).buffer;
    const replace = install({arrayBuffer: async () => program}, f.vm,
        () => f.host._galleryExampleRequest === request, runProjectOperation);
    const queued = replace.call(f.host);
    try {
        await Promise.resolve();
        assert.ok(f.host._exampleProjectLoad);
        assert.deepEqual(imports, [scout], 'the accepted file is the only active VM import');
    } finally {
        acceptFile.resolve();
    }
    await opening;
    assert.equal(await queued, false);
    assert.deepEqual(imports, [scout]);
    acceptedScout(f);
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

test('negative control: without final recommit, removing only the ownership guard reproduces the old displayed circuit', async t => {
    assert.equal(source.split(guard).length, 2);
    // Keep the original guard-layer negative controls independent of the final
    // commit, which now also repairs these earlier writes before publication.
    const f = fixture(t, source.replace(guard, 'true'), {commit: () => ({outcome: 'loaded'})});
    f.onVmLoad = async () => {
        f.hide();
        assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === 'uno'));
    };
    await f.load();
    assert.throws(() => acceptedScout(f), /accepted Scout project must own the displayed board/);
    assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === 'uno'));
});

test('negative control: without final recommit, removing only collection ownership restores the stale Circuit overwrite', async t => {
    assert.equal(source.split(collectGuard).length, 2);
    const f = fixture(t, source.replace(collectGuard, ''), {commit: () => ({outcome: 'loaded'})});
    f.onVmLoad = async () => {
        f.collect();
        assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === 'uno'));
    };
    await f.load();
    assert.throws(() => acceptedScout(f), /accepted Scout project must own the displayed board/);
    assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === 'uno'));
});

test('the Circuit ownership sources in the package remain exact overlay mirrors', () => {
    for (const path of ['components/tw-pseudocode/circuit-tab.jsx',
        'lib/bw-project-bundle.js', 'lib/bw-project-load.js', 'lib/circuit-autosave-record.js']) {
        assert.equal(read(`packages/scratch-gui/src/${path}`), read(`overlay/scratch-gui/src/${path}`), path);
    }
});

test('the actual Designer timer during VM load cannot replace the accepted Scout project', async t => {
    const f = fixture(t);
    const retired = f.storage.getItem(circuitKey);
    const timer = pendingDesignerAutosave(f);
    t.after(() => timer.cleanup());
    let accepted;
    let generation;
    f.onVmLoad = async () => {
        accepted = f.storage.getItem(circuitKey);
        generation = autosave.getCircuitProjectGeneration();
        assert.ok(JSON.parse(accepted).parts.some(part => part.id === 'uno'));
        f.hide();
        f.collect();
        assert.equal(f.storage.getItem(circuitKey), accepted, 'existing host ownership guards remain active');
        timer.fire();
        assert.equal(f.storage.getItem(circuitKey), retired,
            'the unchanged supplier callback must really exercise the independent retired writer');
    };
    await f.load();
    acceptedScout(f);
    assert.equal(f.storage.getItem(circuitKey), accepted, 'publication restores the accepted snapshot');
    assert.equal(autosave.getCircuitProjectGeneration(), generation, 'commit must not retire a second generation');
});

test('negative control: bypassing only final recommit reproduces the actual Designer overwrite', async t => {
    const f = fixture(t, source, {commit: () => ({outcome: 'loaded'})});
    const timer = pendingDesignerAutosave(f);
    t.after(() => timer.cleanup());
    f.onVmLoad = async () => timer.fire();
    await f.load();
    assert.throws(() => acceptedScout(f), /accepted Scout project must own the displayed board/);
    assert.ok(!JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === 'uno'));
});

test('the actual Designer timer before acceptance preserves ordinary edits and the subsequent load', async t => {
    const f = fixture(t);
    const added = f.model.addPart('led', {color: 'red'}, 25, 25);
    const timer = pendingDesignerAutosave(f);
    t.after(() => timer.cleanup());
    timer.fire();
    assert.ok(JSON.parse(f.storage.getItem(circuitKey)).parts.some(part => part.id === added.id));
    await f.load();
    acceptedScout(f);
});

test('a pending Designer timer after successful adoption saves the current Circuit and later edits', async t => {
    const f = fixture(t);
    const timer = pendingDesignerAutosave(f);
    t.after(() => timer.cleanup());
    await f.load();
    acceptedScout(f);
    const added = f.model.addPart('resistor', {ohms: 6800}, 25, 25);
    timer.fire();
    const saved = JSON.parse(f.storage.getItem(circuitKey));
    assert.ok(['uno', 'left', 'right', added.id].every(id => saved.parts.some(part => part.id === id)));
    assert.equal(f.runtime.circuitModel, f.model, 'the timer uses the adopted live model');
    assert.deepEqual(saved.parts, f.model.toJSON().parts);
});

for (const [name, sidecar] of [
    ['legacy project', undefined],
    ['compatible sidecar without a Circuit', JSON.stringify({format: 'brickwright-state', version: 2, state: {}})]
]) {
    test(`the actual Designer timer cannot revive a Circuit absent from a ${name}`, async t => {
        const f = fixture(t);
        const timer = pendingDesignerAutosave(f);
        t.after(() => timer.cleanup());
        f.onVmLoad = async () => {
            assert.equal(f.storage.getItem(circuitKey), null);
            timer.fire();
            assert.ok(f.storage.getItem(circuitKey), 'the supplier really revived the retired record during loading');
        };
        await f.load(await archive(sidecar));
        assert.equal(f.storage.getItem(circuitKey), null);
        assert.deepEqual(f.model.parts, []);
        assert.deepEqual(f.runtime.circuitBoard.getParts(), []);
    });
}

test('VM rejection after the supplier timer fires restores the original project without a commit or announcement', async t => {
    const f = fixture(t);
    const before = f.storage.dump();
    const generation = autosave.getCircuitProjectGeneration();
    const timer = pendingDesignerAutosave(f);
    t.after(() => timer.cleanup());
    let announcements = 0;
    f.browser.addEventListener('bw-project-bundle-loaded', () => { announcements++; });
    f.onVmLoad = async () => { timer.fire(); throw new Error('VM rejected after timer'); };
    await assert.rejects(f.load(), /VM rejected after timer/);
    assert.deepEqual(f.storage.dump(), before);
    assert.equal(autosave.getCircuitProjectGeneration(), generation);
    assert.equal(announcements, 0);
});

test('final commit preserves session-CAD fallback and live sidecar generations', async t => {
    const f = fixture(t);
    const inspection = await bundle.inspectBrickwrightState(scout);
    const expectedCad = inspection.state[CAD_STORAGE_KEY];
    assert.equal(typeof expectedCad, 'string');
    const originalSet = f.storage.setItem;
    let cadAttempts = 0;
    f.storage.setItem = (key, value) => {
        if (key === CAD_STORAGE_KEY) {
            cadAttempts++;
            const error = new Error('CAD exceeds this storage quota');
            error.name = 'QuotaExceededError';
            throw error;
        }
        originalSet(key, value);
    };
    const timer = pendingDesignerAutosave(f);
    t.after(() => timer.cleanup());
    const workspace = createWorkspace();
    let generations;
    f.onVmLoad = async () => {
        assert.equal(getLiveCadText(), expectedCad);
        assert.equal(f.storage.getItem(CAD_STORAGE_KEY), null);
        setLiveWorkspace(workspace);
        generations = [autosave.getCircuitProjectGeneration(), getCadProjectGeneration(), getWorkspaceGeneration()];
        timer.fire();
    };
    await f.load();
    acceptedScout(f);
    assert.equal(cadAttempts, 1, 'commit must use the effective persistent snapshot, not retry the oversized CAD record');
    assert.equal(getLiveCadText(), expectedCad);
    assert.equal(f.storage.getItem(CAD_STORAGE_KEY), null);
    assert.deepEqual(getLiveWorkspace(), workspace, 'commit must not clear the live Logikus state');
    assert.deepEqual([autosave.getCircuitProjectGeneration(), getCadProjectGeneration(), getWorkspaceGeneration()], generations);
});

for (const rollbackFails of [false, true]) {
    test(`a final storage failure after VM acceptance is explicit when storage rollback ${rollbackFails ? 'also fails' : 'succeeds'}`, async t => {
        const f = fixture(t);
        const retired = f.storage.getItem(circuitKey);
        const generation = autosave.getCircuitProjectGeneration();
        const timer = pendingDesignerAutosave(f);
        t.after(() => timer.cleanup());
        let vmAccepted = false;
        let announcements = 0;
        f.browser.addEventListener('bw-project-bundle-loaded', () => { announcements++; });
        f.onVmLoad = async () => {
            timer.fire();
            vmAccepted = true;
            const originalSet = f.storage.setItem;
            let rejected = false;
            f.storage.setItem = (key, value) => {
                if (key === circuitKey && (rollbackFails || !rejected)) {
                    rejected = true;
                    throw new Error('storage unavailable at final commit');
                }
                originalSet(key, value);
            };
        };
        await assert.rejects(f.load(), error => {
            assert.equal(error.code, 'BRICKWRIGHT_STATE_COMMIT_FAILED');
            assert.equal(error.vmAccepted, true);
            assert.equal(error.storageRolledBack, !rollbackFails);
            assert.match(error.message, /after the Scratch project loaded/);
            if (rollbackFails) assert.match(error.storageRollbackReason, /storage unavailable/);
            return true;
        });
        assert.equal(vmAccepted, true);
        assert.equal(announcements, 0, 'a partial load cannot announce success');
        assert.notEqual(autosave.getCircuitProjectGeneration(), generation, 'do not pretend the accepted VM was rolled back');
        assert.equal(f.host._circuitProjectGeneration, generation, 'the old view cannot adopt a failed commit');
        if (!rollbackFails) assert.equal(f.storage.getItem(circuitKey), retired);
    });
}

test('a successful recommit retains the original rollback preimage and ownership metadata', async t => {
    const f = fixture(t);
    const before = f.storage.dump();
    const generation = autosave.getCircuitProjectGeneration();
    const applied = bundle.applyBrickwrightInspection(await bundle.inspectBrickwrightState(scout), f.storage);
    const originalPrevious = applied.previous;
    const accepted = {...applied.acceptedState};
    const appliedGeneration = autosave.getCircuitProjectGeneration();
    assert.equal(Object.isFrozen(applied.acceptedState), true);
    f.storage.setItem(circuitKey, before[circuitKey]);
    const committed = bundle.commitBrickwrightInspection(applied, f.storage);
    assert.equal(committed.outcome, 'loaded');
    assert.equal(Object.hasOwn(committed, 'previous'), false, 'commit must not create a replacement load rollback preimage');
    assert.equal(applied.previous, originalPrevious);
    assert.deepEqual(applied.acceptedState, accepted);
    assert.equal(autosave.getCircuitProjectGeneration(), appliedGeneration);
    assert.equal(applied.previousCircuitGeneration, generation);
    assert.equal(bundle.rollbackBrickwrightInspection(applied, f.storage).rolledBack, true);
    assert.deepEqual(f.storage.dump(), before);
    assert.equal(autosave.getCircuitProjectGeneration(), generation);
});
