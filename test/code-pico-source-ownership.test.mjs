// SPDX-License-Identifier: BSD-3-Clause
// Run the actual importer methods and document model. Only firmware loading and
// the Pico startup boundary are controlled here; pico-sim-run-ownership.test.mjs
// exercises the production helper's cancellation/cleanup, and the browser gate
// retains the actual firmware/GPIO qualification.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {createCodeDocument, addCodeProjection} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {pythonCodeProfiles, pythonCodeProfileAlternatives, selectedPythonCodeProfile, usesMicrobitPythonSimulator} from '../overlay/scratch-gui/src/lib/python-code-profiles.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const signatures = [
    'async run () {', 'async runPicoSim (pythonSource = null) {', 'stopPicoSim () {',
    'pythonProfiles (target = this.currentDevice()) {', 'otherPythonProfiles () {',
    'selectPythonRunProfile (id) {', 'applyPythonRunProfile (id) {',
    'async deployToPico (pythonSource = null) {',
    'async writePicoProgram (build, transport, createPicoRepl, source) {',
    'async writeFirmwareWhenAvailable (build, write) {',
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    'stopCodeRun () {', 'disposeCodeRun ({retainBbcScreen = false, consoleAdmission} = {}) {', 'closeBbcZ80Screen () {', 'bindCodeStopRuntime () {',
    'activeCode () {', 'setActiveCode (text, onChange) {', 'currentStc () {',
    'async applyDeviceSelection (deviceId, {preserveHistory = false, keepCircuit = false, preserveWiring = false,\n' +
        '        keepPythonDraft = false} = {}) {', 'componentDidUpdate (prevProps, prevState) {', 'syncCodeRunRoute () {',
    'componentWillUnmount () {',
    // componentDidUpdate keeps the micro:bit sensor source in step (7098f7dbe); a no-op for the Pico.
    'syncMicrobitSensorSource () {'
];
const actualMethods = signatures.map(signature => codeEditorMethod(source, signature)).join('\n');
let substitutedImports = 0;
const methods = actualMethods.replace(
    /\bimport\(\s*(?:\/\*[\s\S]*?\*\/\s*)?(['"])\.\.\/\.\.\/lib\/(pico-sim-run|pico-firmware|pico-tauri-transport|pico-repl)\.js\1\s*\)/g,
    (_match, _quote, name) => { substitutedImports++; return `loadPicoBoundary(${JSON.stringify(name)})`; }
);
assert.equal(substitutedImports, 5, 'control only the simulator, firmware and USB boundaries');

const authoredPython = '# Keep the exact visible source — including comments.\n' +
    'total = -3 // 2\nfor value in [1, 2]:\n    if value == 2:\n        break\nprint(total)\n';
const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
const deferred = () => {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {promise, resolve};
};
const runtime = () => ({stc: {device: 'pico', pins: [{name: 'led', pin: 'GP25'}]},
    on () {}, removeListener () {}});

function fixture ({lang = 'python', waitForFirmware = false, usbAvailable = false} = {}) {
    const usbWrites = [];
    const persisted = new Map();
    let usbCloses = 0;
    const requests = [];
    const publications = [];
    const updates = [];
    const pendingTimers = new Map();
    const firmware = {image: new Uint8Array([1, 2, 3])};
    const firmwareGate = deferred();
    let firmwareLoads = 0;
    let timerId = 0;
    const abortError = () => Object.assign(new Error('controlled Pico startup aborted'), {name: 'AbortError'});
    // This boundary records the signal the real importer passes. A held startup
    // can publish only when explicitly released before that signal is aborted.
    const startPicoSimRun = args => {
        assert.ok(args.signal instanceof AbortSignal, 'the existing helper receives a real owner AbortSignal');
        const request = {args, board: {}, stops: 0, aborted: false, settled: false};
        requests.push(request);
        return new Promise((resolve, reject) => {
            const abort = () => {
                request.aborted = true;
                request.settled = true;
                reject(abortError());
            };
            args.signal.addEventListener('abort', abort, {once: true});
            request.release = () => {
                if (request.settled || args.signal.aborted) return;
                request.settled = true;
                args.signal.removeEventListener('abort', abort);
                args.vm.runtime.bwRunBoard = request.board;
                publications.push(request);
                args.onStatus('controlled Pico running');
                resolve({stop: () => {
                    request.stops++;
                    if (args.vm.runtime.bwRunBoard === request.board) delete args.vm.runtime.bwRunBoard;
                }});
            };
            if (args.signal.aborted) abort();
        });
    };
    const Editor = codeDocumentEditorClass(source, methods, {
        AbortController,
        window: {removeEventListener () {}, dispatchEvent () {},
            ...(usbAvailable ? {__TAURI__: {core: {}}} : {})},
        localStorage: {setItem: (key, value) => persisted.set(key, value)},
        pythonCodeProfiles,
        pythonCodeProfileAlternatives,
        selectedPythonCodeProfile,
        usesMicrobitPythonSimulator,
        DEVICE_BY_ID: {pico: {}, microbit: {}},
        notifyEditorMenuActions () {},
        setTimeout: callback => { const id = ++timerId; pendingTimers.set(id, callback); return id; },
        clearTimeout: id => pendingTimers.delete(id),
        loadPicoBoundary: async name => {
            if (name === 'pico-sim-run') return {startPicoSimRun};
            if (name === 'pico-firmware') return {loadPicoFirmware: async () => {
                firmwareLoads++;
                return waitForFirmware ? firmwareGate.promise : firmware;
            }};
            if (name === 'pico-tauri-transport') return {
                available: () => usbAvailable,
                listPorts: async () => ['/dev/cu.usbmodem1'],
                openTransport: async path => ({
                    path,
                    close: async () => { usbCloses++; }
                })
            };
            assert.equal(name, 'pico-repl');
            return {createPicoRepl: transport => ({
                deployMainPy: async code => usbWrites.push({path: transport.path, code})
            })};
        },
        createCodeExecutionSession () { throw new Error('Pico source must not fall through to the generic worker'); }
    });
    const editor = new Editor();
    Object.assign(editor, {
        _unmounted: false,
        _autosaveTimer: null,
        props: {vm: {runtime: runtime()}, isVisible: false},
        state: {busy: false, running: false, picoSimRunning: false, asmMode: 'source', revealed: true,
            actionsOpen: false, bundledExamplesStatus: 'idle', driverMode: 'shim', asyncMode: false,
            eventsMode: false, basicProfile: 'bbc', basicLineNumbers: true, jsExecution: 'classic',
            status: '', output: null},
        L: {picoSimStopped: 'Pico stopped', picoSimNoFirmware: 'No Pico firmware',
            deployPicoDone: 'Pico deployed', deployPicoFail: message => `Pico failed: ${message}`},
        lib () { throw new Error('Running visible authored Python must not regenerate Pseudo'); },
        invalidateArcadeReport () {},
        loadCatalog () {},
        writeAutosave () { this.savedDocument = this.codeDocumentSnapshot(); return true; },
        setState (update, done) {
            assert.equal(this._unmounted, false, 'a disposed Pico owner cannot publish React state');
            const previous = this.state;
            const patch = typeof update === 'function' ? update(previous) : update;
            if (patch) {
                this.state = {...previous, ...patch};
                updates.push(patch);
                this.componentDidUpdate(this.props, previous);
            }
            done?.();
        }
    });
    const document = createCodeDocument({lang: 'pseudocode', code: 'DEVICE PICO\nWHEN flag clicked:\n  say 1\n',
        generationOptions: editor.codeGenerationOptions()});
    const projection = addCodeProjection(document, {lang, code: 'print(1)\n', sourceRevision: document.revision,
        runtime: 'pico-micropython', options: editor.genOpts(lang)});
    editor.state = {...editor.state, ...editor.codeDocumentState(projection)};
    editor.setActiveCode(authoredPython);
    return {editor, requests, publications, updates, firmware, firmwareGate, persisted, usbWrites,
        get usbCloses () { return usbCloses; },
        get firmwareLoads () { return firmwareLoads; }};
}

for (const lang of ['python', 'micropython']) {
    test(`Run forwards exact authored ${lang} after editing removed Pseudo, retaining the Pico target`, async () => {
        const f = fixture({lang});
        const {editor} = f;
        assert.equal(editor.state.buffers.pseudocode, '');
        assert.equal(editor.state.codeDocument.lang, lang);
        assert.equal(editor.state.codeTarget, 'pico');
        assert.equal(editor.state.codeRuntime, 'pico-micropython');
        const run = editor.run();
        await flush();
        assert.equal(f.requests.length, 1);
        const request = f.requests[0];
        assert.equal(request.args.py, authoredPython);
        assert.equal(request.args.vm, editor.props.vm);
        assert.equal(request.args.stc, editor.props.vm.runtime.stc);
        assert.equal(request.args.image, f.firmware.image);
        assert.equal(request.args.signal.aborted, false);
        request.release();
        await run;
        assert.equal(editor.state.picoSimRunning, true);
        assert.equal(editor.props.vm.runtime.bwRunBoard, request.board);
        assert.equal(editor.activeCode(), authoredPython);
        assert.equal(editor.state.codeDocument.target, 'pico');
        editor.stopCodeRun();
        assert.equal(request.args.signal.aborted, true);
        assert.equal(request.stops, 1);
        assert.equal(editor.props.vm.runtime.bwRunBoard, undefined);
    });
}

test('Python profile choices follow the owning machine and USB transport availability', () => {
    const ids = profiles => profiles.map(profile => profile.id);
    assert.deepEqual(ids(pythonCodeProfiles('python', null, true)), ['skulpt']);
    assert.deepEqual(ids(pythonCodeProfiles('python', 'spike', true)), ['skulpt']);
    assert.deepEqual(ids(pythonCodeProfiles('python', 'pico', true)), ['pico-simulator', 'pico-usb']);
    const simulatorOnly = pythonCodeProfiles('micropython', 'pico', false);
    assert.deepEqual(ids(simulatorOnly), ['pico-simulator']);
    assert.equal(selectedPythonCodeProfile(simulatorOnly, 'pico-usb').id, 'pico-simulator');
    assert.deepEqual(ids(pythonCodeProfiles('javascript', 'pico', true)), []);
    assert.deepEqual(ids(pythonCodeProfiles('micropython', 'microbit', true)), ['microbit-simulator']);
    assert.deepEqual(ids(pythonCodeProfiles('python', 'calliopemini', true)), ['calliope-simulator']);
});

test('Python selects a cross-machine profile only after allowing other machines', async () => {
    const {editor} = fixture({usbAvailable: true});
    const switches = [];
    editor.setDevice = (device, options) => switches.push({device, options});

    editor.selectPythonRunProfile('skulpt');
    assert.deepEqual(switches, []);
    editor.selectPythonRunProfile('__all_profiles__');
    assert.equal(editor.state.pythonProfileOverride, true);
    editor.selectPythonRunProfile('__all_profiles__');
    assert.equal(editor.state.pythonProfileOverride, false);
    editor.selectPythonRunProfile('__all_profiles__');
    editor.selectPythonRunProfile('skulpt');
    assert.deepEqual(switches, [{device: null, options: {pythonProfile: 'skulpt'}}]);

    await editor.applyPythonRunProfile('pico-usb');
    assert.equal(editor.state.pythonRunProfile, 'pico-usb');
    assert.equal(editor.state.pythonProfileOverride, false);
    assert.equal(editor.activeCode(), authoredPython);
});

test('the Pico USB profile runs the authored Python buffer and preserves the target', async () => {
    const f = fixture({usbAvailable: true});
    const {editor} = f;
    editor.selectPythonRunProfile('skulpt');
    assert.equal(editor.state.pythonRunProfile, undefined);
    editor.selectPythonRunProfile('pico-usb');
    assert.equal(f.persisted.get('bw-python-run-profile'), 'pico-usb');
    await editor.run();
    assert.deepEqual(f.usbWrites, [{path: '/dev/cu.usbmodem1', code: authoredPython}]);
    assert.equal(f.usbCloses, 1);
    assert.equal(f.firmwareLoads, 0);
    assert.equal(editor.state.status, 'Pico deployed');
    assert.equal(editor.state.codeDocument.target, 'pico');
    assert.equal(editor.state.codeDocument.runtime, 'pico-micropython');
});

for (const action of ['Stop', 'unmount', 'target replacement', 'VM replacement']) {
    test(`${action} aborts the actual importer's pending Pico helper before it can publish`, async () => {
        const f = fixture();
        const {editor} = f;
        const oldVm = editor.props.vm;
        const run = editor.run();
        await flush();
        assert.equal(f.requests.length, 1);
        const request = f.requests[0];
        assert.equal(request.args.signal.aborted, false);
        assert.equal(f.publications.length, 0);
        if (action === 'Stop') editor.stopCodeRun();
        else if (action === 'unmount') editor.componentWillUnmount();
        else if (action === 'target replacement') await editor.applyDeviceSelection('microbit');
        else {
            const props = editor.props;
            const state = editor.state;
            editor.props = {...props, vm: {runtime: runtime()}};
            // The IDE session rebind on a new VM is covered by the IDE tests.
            editor.bindCodeIde = () => {};
            editor.componentDidUpdate(props, state);
        }
        assert.equal(request.args.signal.aborted, true, 'owner revocation must reach the pending helper immediately');
        assert.equal(request.aborted, true);
        await run;
        const beforeLateCallbacks = editor.state;
        const updateCount = f.updates.length;
        request.release();
        request.args.onStatus('stale helper status');
        request.args.onError(new Error('stale helper error'));
        await flush();
        assert.equal(f.publications.length, 0);
        assert.equal(oldVm.runtime.bwRunBoard, undefined);
        assert.equal(editor.props.vm.runtime.bwRunBoard, undefined);
        assert.equal(editor.state, beforeLateCallbacks);
        assert.equal(f.updates.length, updateCount);
        assert.equal(editor.activeCode(), authoredPython);
        if (action === 'target replacement') {
            assert.equal(editor.state.codeDocument.target, 'microbit');
            assert.equal(editor.state.codeRuntime, 'microbit-micropython');
        }
    });
}

test('Run replacement aborts the pending Pico source before starting the newer visible source', async () => {
    const f = fixture();
    const {editor} = f;
    const first = editor.run();
    await flush();
    editor.setActiveCode('# replacement source\nprint(42)\n');
    const second = editor.run();
    await flush();
    assert.equal(f.requests.length, 2);
    assert.equal(f.requests[0].args.py, authoredPython);
    assert.equal(f.requests[0].args.signal.aborted, true);
    assert.equal(f.requests[1].args.py, '# replacement source\nprint(42)\n');
    assert.equal(f.requests[1].args.signal.aborted, false);
    f.requests[0].release();
    f.requests[1].release();
    await Promise.all([first, second]);
    assert.deepEqual(f.publications, [f.requests[1]]);
    const status = editor.state.status;
    f.requests[0].args.onStatus('old status after replacement');
    assert.equal(editor.state.status, status);
    assert.equal(editor.props.vm.runtime.bwRunBoard, f.requests[1].board);
    editor.stopPicoSim();
});

test('Stop while loading Pico firmware aborts the owner and never starts the helper', async () => {
    const f = fixture({waitForFirmware: true});
    const run = f.editor.run();
    await flush();
    assert.equal(f.firmwareLoads, 1);
    const signal = f.editor._picoSimAbort.signal;
    f.editor.stopCodeRun();
    assert.equal(signal.aborted, true);
    f.firmwareGate.resolve(f.firmware);
    await run;
    assert.equal(f.requests.length, 0);
    assert.equal(f.publications.length, 0);
    assert.equal(f.editor.state.running, false);
    assert.equal(f.editor.activeCode(), authoredPython);
    assert.equal(f.editor.state.codeDocument.target, 'pico');
});
