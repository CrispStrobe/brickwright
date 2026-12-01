// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createCodeRunFeedback} from '../overlay/scratch-gui/src/lib/spike-arena/code-run-feedback.js';
import {encodeSource} from '../overlay/scratch-gui/src/lib/spike-micropython/raw-repl.js';
import {isSpike3Program, runSpike3OnVirtualHub} from '../overlay/scratch-gui/src/lib/spike3-python-run.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {spikeCodeMethods} from './helpers/spike-code-dispatcher.mjs';

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const paneSource = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/spike-arena-pane.jsx',
    import.meta.url), 'utf8');
const turn = () => new Promise(resolve => setImmediate(resolve));

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

function codeFixture ({lang = 'python', pane = {}, launch = runSpike3OnVirtualHub} = {}) {
    const bridge = {};
    const calls = [];
    const window = {__bwSpikeArena: {bridge, _pane: Object.assign({
        bridge, state: {topology: 'default'},
        setState (patch, done) { Object.assign(this.state, patch); done?.(); },
        async stopProgram () { calls.push('stop'); },
        async startFirmware (_program, options) {
            calls.push(['start', options.source]);
            this.firmwareSession = {};
            options.onStopReady(() => this.stopProgram());
        }
    }, pane)}};
    const methods = spikeCodeMethods(importer).replace(
        "const {readPython} = await import(/* webpackChunkName: \"sb3-creator-readers\" */ '../../lib/robot-lab-pseudocode.js');", '') +
        '\n' + codeEditorMethod(importer, 'syncCodeRunRoute () {') +
        '\n' + codeEditorMethod(importer, 'setCodeActionPreference (key, selected) {');
    const Editor = codeDocumentEditorClass(importer, methods, {
        window, createCodeRunFeedback, encodeSource, isSpike3Program,
        readPython: () => ({}), runSpike3OnVirtualHub: launch
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, isVisible: false};
    editor.L = {spike3Stopped: 'Stopped', spike3Running: 'SPIKE running'};
    editor.state = {lang, pythonRunProfile: 'skulpt', libraryTarget: 'spike', buffers: {[lang]: 'import motor\n'}};
    editor.activeCode = () => editor.state.buffers[editor.state.lang];
    editor.openSpikeArena = () => {};
    editor.setState = patch => {
        Object.assign(editor.state, typeof patch === 'function' ? patch(editor.state) : patch);
        editor.syncCodeRunRoute();
    };
    editor.compile = async () => ({isCurrent: () => true});
    editor.syncCodeRunRoute();
    return {editor, pane: window.__bwSpikeArena._pane, calls};
}

test('changing NuttX action on the same machine prevents an older Arena state callback from starting firmware', async () => {
    const changed = deferred();
    const {editor, calls} = codeFixture({pane: {setState: (_patch, done) => changed.resolve(done)}});
    const old = editor.runOnNuttxPython();
    const release = await changed.promise;
    editor.setCodeActionPreference('run:python:spike', 'bw-spike-micropython-run');
    assert.equal(editor.state.busy, false);
    editor.setState({status: 'New profile'});
    release();
    await old;
    assert.deepEqual(calls, []);
    assert.equal(editor.state.status, 'New profile');
});

test('obsolete MicroPython chooser results cannot start a second firmware or clear current busy', async () => {
    const picked = deferred();
    const choosing = deferred();
    const {editor, calls} = codeFixture({pane: {
        chooseMicroPythonImage (options) { choosing.resolve(options); return picked.promise; }
    }});
    const old = editor.runOnMicroPythonImage();
    const {isCurrent} = await choosing.promise;
    editor.setState({libraryTarget: 'pico'});
    assert.equal(isCurrent(), false);
    assert.equal(editor.state.busy, false);
    editor.setState({busy: true, status: 'Pico loading'});
    picked.resolve(true);
    await old;
    assert.deepEqual(calls, ['stop']);
    assert.equal(editor.state.busy, true);
    assert.equal(editor.state.status, 'Pico loading');
});

test('switching away from the compiled SPIKE profile revokes its pending VM conversion and native boot', async () => {
    const compilation = deferred();
    const {editor, calls} = codeFixture({lang: 'pseudocode'});
    const conversion = {};
    editor.compile = () => {
        editor._conversionRequest = conversion;
        editor._conversionProjectLoad = conversion;
        return compilation.promise;
    };
    const old = editor.runOnSpikeFirmware();
    editor.setState({libraryTarget: 'z80'});
    assert.equal(editor._conversionRequest, null);
    assert.equal(editor._conversionProjectLoad, null);
    compilation.resolve({isCurrent: () => true});
    await old;
    assert.deepEqual(calls, []);
    assert.equal(editor.state.busy, false);
});

test('switching from SPIKE App 3 stops its acquired run and ignores late console callbacks', async () => {
    const handoff = deferred();
    const completed = deferred();
    let stops = 0;
    const {editor} = codeFixture({launch: (_vm, options) => {
        options.onStopReady(() => { stops++; }, true);
        handoff.resolve(options);
        return completed.promise;
    }});
    const old = editor.runOnSpike3();
    const options = await handoff.promise;
    options.onPrint('old SPIKE log');
    assert.equal(editor.state.spike3Log[0].text, 'old SPIKE log');
    editor.setState({libraryTarget: 'pico'});
    assert.equal(options.isCurrent(), false);
    assert.equal(stops, 1);
    options.onPrint('late SPIKE log');
    options.onCompleted();
    completed.resolve({ok: true});
    await old;
    assert.deepEqual(editor.state.spike3Log, []);
    assert.equal(editor.state.status, '');
    assert.equal(editor.state.spike3Running, false);
});

test('the real virtual hub launcher cannot green-flag a revoked Code run after connecting', async () => {
    const connected = deferred();
    const started = deferred();
    const runtime = new EventEmitter();
    let current = true, greenFlags = 0, paired = false;
    const existing = () => {};
    runtime.on('SAY', existing);
    const hubState = {};
    const window = {__brickwrightVirtualSpike: {hubState, enable () {}}};
    runtime._primitives = {
        spikeprime_isConnected: () => paired,
        spikeprime_setConnectionMode () {},
        spikeprime_connectHub: async () => {
            window.__brickwrightChooseVirtualBluetooth([{hubState}]);
            started.resolve();
            await connected.promise;
            paired = true;
        }
    };
    const run = runSpike3OnVirtualHub({runtime, greenFlag () { greenFlags++; }},
        {window, isCurrent: () => current});
    await started.promise;
    current = false;
    connected.resolve();
    assert.deepEqual(await run, {ok: false, reason: 'cancelled'});
    assert.equal(greenFlags, 0);
    assert.deepEqual(runtime.listeners('SAY'), [existing]);
    assert.equal(window.__brickwrightChooseVirtualBluetooth, undefined);
});

const arenaMethods = paneSource.slice(paneSource.indexOf('    async startFirmware ('),
    paneSource.indexOf('    async programStorage ('));
function arenaFixture () {
    class Session {
        async start () {}
    }
    const Pane = new Function('encodePython', 'RenodeArenaSession', `return class {${arenaMethods}}`)(() => {}, Session);
    const pane = new Pane();
    const stops = [];
    Object.assign(pane, {
        bridge: {reset () {}}, state: {execution: 'nuttx', topology: 'default'},
        hubState: {setSimulationEnabled () {}}, nativeCapabilities () {}, firmwareStartedState () {},
        firmwareProgramObserver () {}, firmwareStoppedObserver () {}, firmwareErrorObserver () {},
        setState (patch) { Object.assign(this.state, patch); },
        stopProgram () {
            this.programIntent = {};
            this.firmwareSession = null;
            const stop = deferred();
            stops.push(stop);
            return stop.promise;
        }
    });
    return {pane, stops};
}

test('a later Arena Stop invalidates a native boot waiting on the previous simulator teardown', async () => {
    const {pane, stops} = arenaFixture();
    let registered = false;
    const starting = pane.startFirmware(null, {source: 'pass', onStopReady: () => { registered = true; }});
    const stopping = pane.stopProgram();
    stops[0].resolve();
    stops[1].resolve();
    await Promise.all([starting, stopping]);
    assert.equal(registered, false);
    assert.equal(pane.firmwareSession, null);
});

test('a Stop from an obsolete Code upload cannot close the same firmware session after reupload', async () => {
    const {pane, stops} = arenaFixture();
    const first = deferred();
    const second = deferred();
    const handles = [];
    const uploads = [first, second];
    const session = {storageSupported: true, uploadProgram: () => uploads.shift().promise};
    pane.firmwareSession = session;
    const onStopReady = stop => handles.push(stop);
    const old = pane.startFirmware(null, {source: 'old', onStopReady});
    const current = pane.startFirmware(null, {source: 'new', onStopReady});
    const staleStop = handles[0]();
    assert.deepEqual(stops, []);
    await staleStop;
    assert.equal(pane.firmwareSession, session);
    const stopped = handles[1]();
    assert.equal(stops.length, 1);
    stops[0].resolve();
    first.resolve();
    second.resolve();
    await Promise.all([old, current, stopped]);
    assert.equal(pane.firmwareSession, null);
});

test('an Arena boot superseded inside the same pane cannot report its replacement as the Code run', async () => {
    const {editor} = codeFixture({pane: {
        async startFirmware (_program, options) {
            this.firmwareSession = {replacement: true};
            options.onStarting('Starting old firmware');
            return false;
        }
    }});
    await editor.runOnNuttxPython();
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.spike3Running, false);
    assert.equal(editor.state.status, 'Stopped');
});
