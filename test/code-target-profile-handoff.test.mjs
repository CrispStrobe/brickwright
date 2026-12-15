// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {asmEditorProfiles, asmProfileEnabled} from '../overlay/scratch-gui/src/lib/bw-asm/editor-profiles.js';
import {isSpectrumAssemblyTarget, spectrumAssemblyMedia} from '../overlay/scratch-gui/src/lib/bw-asm/spectrum-assembly.js';
import {basicProfileCompatible, codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {pythonCodeProfiles, pythonCodeProfileAlternatives} from '../overlay/scratch-gui/src/lib/python-code-profiles.js';
import {isArduboySketch} from '../overlay/scratch-gui/src/lib/bw-debug/arduino-sketch.js';
import {showDebuggerOnStage} from '../overlay/scratch-gui/src/lib/bw-debug/show-debugger-on-stage.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {machinePseudocodeProfileFor, nativeBenchBlocksDevice} from '../overlay/scratch-gui/src/lib/machine-pseudocode.js';
import {addCodeProjection} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {planCircuitMachineSwitch, sketchBoardCircuit} from '../overlay/scratch-gui/src/lib/circuit-machine-switch.js';
import {ControllerPanel} from 'bw-board/controller.js';
import {CARDIAC_WORKSPACE_KEY, createCardiacWorkspace} from '../overlay/scratch-gui/src/lib/cardiac-project.js';
import {clearControllerPanel, installControllerLayout, serializeControllerPanel} from '../overlay/scratch-gui/src/lib/controller-inputs.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const signatures = [
    'chooseEditorMachine (device) {',
    'chooseCodeTarget (title, options, preferredId = null) {',
    'async setDevice (deviceId, {freshLanguage = null, pythonProfile = null, basicEditor = null, basicProfile = null} = {}) {',
    'async applyDeviceSelection (deviceId, {preserveHistory = false, keepCircuit = false, preserveWiring = false,\n        keepPythonDraft = false} = {}) {',
    'machineHistorySnapshot ({withCircuit = false, withCp1 = false, withController = false, withCardiac = false} = {}) {',
    'recordMachineHistory (label, before, after) {',
    'replaceCatalogExample (example = null) {',
    'restoreCodeExampleController (runtime, layout) {',
    'async restoreMachineSnapshot (snapshot, vm) {',
    'syncCodeRunRoute () {',
    'runActiveCode = event => {',
    '_onExplicitStopCodeRun = () => {',
    'publishBlocksRunError (message) {',
    'setCodeActionPreference (key, selected) {',
    'arduboySourceMismatch (source, device) {',
    "beginCodeCBuild (readSource = () => this.state.buffers.c || '', options) {",
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    'async runCOn8086 () {',
    'selectAsmRunProfile (id) {',
    'async assembleAndRun (chosenMachine) {',
    'chooseBlinkMachine (family, source, example = null) {',
    'submitBlinkMachine (request) {',
    'captureBlinkCircuitDrawing () {',
    'deliverAssembly (detail, blink, status, runningStatus = null) {',
    'runLibraryProgram = async () => {',
    'async selectBasicProfile (id) {',
    'async runBasicOn8086 (code) {',
    'async runBasicOnRealDos (code) {',
    'async runBasicOnDosInterp (code) {',
    'pythonProfiles (target = this.currentDevice()) {',
    'otherPythonProfiles () {',
    'selectPythonRunProfile (id) {',
    'applyPythonRunProfile (id) {',
    'async runCOnRiscv (forceRoute, sourceOverride, debugOrBlocks = {}) {',
    'runTclOnRiscv () {',
    'async z80SourceDebugInfo (out, rom, editorSource, lang = \'c\', origin = 0) {',
    'captureWiredCodeCircuit (kind) {',
    'activeVisualSketchCircuit () {',
    "async wired6502FirmwareRoute (circuit = this.captureWiredCodeCircuit('w65c02')) {",
    'async runCOnZ80 (eventOrBlocks) {',
    'async runSketchOnAvr (mode) {'
];
const methods = signatures.map(signature => codeEditorMethod(source, signature)).join('\n')
    .replace("import('../../lib/dwarf-line-sites.js')", 'loadRiscvLineSites()')
    .replace("import('../../lib/bw-debug/riscv-source-machine.js')", 'loadRiscvDebugMachine()')
    .replace("import(/* webpackChunkName: \"bw-debug-i8086\" */ 'bw-board/dos-fat-inject.js')", 'loadDosInjector()');
const sketch = '#include <Arduboy2.h>\nArduboy2 console;\nvoid setup() {}\nvoid loop() {}\n';
const c = 'int main(void) { return 0; }\n';

const byteImage = Uint8Array.of(0, 1, 2);
const finished = {
    arduboy: {base64: 'AAEC'}, z80: {base64: 'AAEC'},
    i8086: {bytes: byteImage, target: 'i8086', slotId: 'rom', profile: null, format: 'rom', warnings: [], asm: 'hlt'},
    riscv32: {image: {segments: [{bytes: byteImage}], entry: 0}, route: 'local-wasm'}
};
const launchers = {arduboy: 'runSketchOnAvr', z80: 'runCOnZ80', i8086: 'runCOn8086', riscv32: 'runCOnRiscv'};

function fixture ({device = 'arduboy', code = sketch, dock = 'arduboy', lang = 'c', compile, translate = async () => c, asmFamily = null,
    launchSpectrum, loadRiscvLineSites = async () => ({lineSitesFromDecodedLines: () => []}),
    loadDosInjector = async () => { throw new Error('No DOS injector configured for this test'); },
    fetch, realMachineHistory = false, confirmAsync = async () => true, confirmMachineSwitch = confirmAsync,
    record = () => {}} = {}) {
    const events = [], builds = [], launches = [], history = [];
    const storage = new Map([['bw-debug-dock', dock]]);
    const localStorage = {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value),
        removeItem: key => storage.delete(key)};
    const window = {
        __bwArduboyPending: {hex: 'old', name: 'Arduboy'},
        __TAURI__: {core: {}},
        dispatchEvent(event) { events.push(event); }
    };
    const vm = {runtime: {stc: {device: 'arduboy'}, bwDeviceId: 'arduboy'}, stopAll() {}};
    const Editor = codeDocumentEditorClass(source, methods, {
        isArduboySketch, DEVICE_BY_ID: {
            arduboy: {label: 'Arduboy', core: 'avr'}, z80: {label: 'Z80 bench', core: 'z80'},
            zx48: {label: 'ZX Spectrum 48K', core: 'z80'}, zx128: {label: 'ZX Spectrum 128K', core: 'z80'},
            i8086: {label: '8086 bench', core: 'i8086'}, riscv32: {label: 'RISC-V bench', core: 'riscv32'}, pico: {label: 'Pico', core: 'rp2040'},
            microbit: {label: 'micro:bit', core: 'nrf'}, calliopemini: {label: 'Calliope', core: 'nrf'}
        },
        asmEditorProfiles, asmProfileEnabled, isSpectrumAssemblyTarget, spectrumAssemblyMedia,
        basicProfileCompatible, codeLanguageRoutes, machinePseudocodeProfileFor, nativeBenchBlocksDevice, pythonCodeProfiles, pythonCodeProfileAlternatives,
        planCircuitMachineSwitch: realMachineHistory ? planCircuitMachineSwitch :
            (_circuit, {to}) => to === 'microbit' ? {removed: {parts: []}} : null,
        recordProjectEdit: edit => history.push(edit), sketchBoardCircuit,
        // A sketch, not CrispBASIC: runSketchOnAvr takes the requestSketchBuild path.
        compiledBasicTarget: () => null, requestCompiledBasicBuild: async () => { throw new Error('not a BASIC sketch'); },
        clearControllerPanel, serializeControllerPanel, CARDIAC_WORKSPACE_KEY,
        StorageEvent: class { constructor(type, data) { Object.assign(this, {type}, data); } },
        confirmAsync: confirmMachineSwitch,
        remoteToolchainsAllowed: () => true, remoteMachineImagesAllowed: () => true,
        asmTargetForDevice: device => device, asmRouteFor: () => 'local',
        blinkFamily: () => asmFamily, blinkProgramSource: source => source, blinkChoices: () => [blinkMachine],
        asmBenchLabel: () => 'Bench', blinkMachineLabel: machine => machine.label,
        requestAssembly: options => compile?.('asm', options),
        setCircuitView: detail => events.push({type: 'circuit-view', detail}),
        runMachineConfig: launchSpectrum,
        requestBasicBuild: options => compile?.('basic', options),
        loadDosInjector, fetch,
        loadRiscvLineSites, loadRiscvDebugMachine: async () => ({riscvImageText: () => ''}),
        firmwareLineDebugInfo: () => ({}),
        runDosToolchain: (_tool, source) => compile?.('dos', {source}),
        cRouteFor: () => 'local', RISCV_CC_ENDPOINT: 'example',
        fetchTclProgramC: translate,
        requestCBuild: options => compile?.('i8086', options) ?? finished.i8086,
        requestRiscvCBuild: options => compile?.('riscv32', options) ?? finished.riscv32,
        pickLocale: () => 'en', window,
        localStorage, showDebuggerOnStage: options => showDebuggerOnStage({...options, storage: localStorage}),
        CustomEvent: class { constructor(type, {detail}) { Object.assign(this, {type, detail}); } },
        requestSketchBuild: async ({source, device, compile}) => {
            await compile(source, device, 'hex', 'arduino', {});
            return {kind: device === 'arduboy' ? 'arduboy' : 'avr', target: device,
                hex: 'built', bytes: 42, libraries: [], prototypes: []};
        }, sketchFirmware: () => ({text: 'built'}), recordDiagnostic: record
    });
    const editor = new Editor();
    editor.props = {vm, locale: 'en'};
    editor.L = {noChips: 'Stage', arduboySourceTarget: 'Select Arduboy or open C for this machine.',
        runCZ80Building: 'Building Z80', runCZ80Built: bytes => `Built ${bytes}`,
        runCZ80Refused: String, runCZ80Unavailable: String, runSketchBuilding: 'Building sketch',
        runSketchBuiltArduboy: () => 'Running Arduboy', runSketchRefused: String, runSketchUnavailable: String,
        runC8086Building: 'Building 8086', runC8086Built: () => 'Built 8086', run8086Running: () => 'Running 8086', runC8086Refused: String, runC8086Failed: String,
        asmAssembling: () => 'Assembling', asmBuiltBench: () => 'Built assembly', asmSourceError: (_route, detail) => detail, asmTransportError: (_route, detail) => detail,
        basic8086Building: 'Building 8086 BASIC', basicRealDosBuilding: 'Building DOS BASIC', basicUbasicRunning: 'Running uBASIC',
        basic8086Refused: String, basic8086Failed: String, basicUbasicFailed: String,
        runCRiscvBuilding: 'Building RISC-V', runCRiscvBuilt: () => 'Built RISC-V', runCRiscvRefused: String, runCRiscvUnavailable: String};
    editor.state = {lang, buffers: {[lang]: ''}, riscvCRoute: 'browser', asmDialect: 'auto'};
    Object.assign(editor.state, editor.authoredCodeState(lang, code, device));
    editor.state.ideBreakpoints = new Set();
    editor.codeSourceDebugIdentity = () => ({});
    editor.L.runSketchBuilt = () => 'Built sketch';
    editor.setState = (patch, done) => {
        Object.assign(editor.state, typeof patch === 'function' ? patch(editor.state) : patch);
        editor.syncCodeRunRoute();
        done?.();
    };
    editor._asmDevice = () => editor.codeDevice();
    editor.asmChipsForSource = () => [];
    editor.L.stError = String;
    editor.L.asmBlinkRunning = () => 'Blink running';
    editor.setGenOpt = patch => editor.setState(patch);
    editor.machinePermitsEditorMode = () => true;
    if (realMachineHistory) {
        vm.bwProjectHistory = {};
        editor.publishAppliedDevice = () => {};
    } else {
        editor.machineHistorySnapshot = () => ({editor: {...editor.state}});
        editor.recordMachineHistory = (...args) => history.push(args);
    }
    editor.loadCatalog = editor.stopCodeRun = () => {};
    editor.switchTab = lang => editor.setState({lang});
    editor.activeCode = () => editor.state.buffers[editor.state.lang] || '';
    editor.hostedCompileC = async (...args) => {
        builds.push(args);
        return compile?.(args[1], {source: args[0], signal: args[5]}) ?? finished[args[1]];
    };
    editor.runArduboyProgram = (...args) => launches.push(args);
    editor.syncCodeRunRoute();
    return {editor, vm, window, storage, events, builds, launches, history};
}

test('an ESP8266 machine switch requires consent and undo restores its Circuit and Code target', async () => {
    let confirmed = false;
    const confirmations = [];
    const f = fixture({device: 'esp8266', lang: 'basic', code: 'PRINT 42',
        realMachineHistory: true, confirmMachineSwitch: async message => {
            confirmations.push(message);
            return confirmed;
        }});
    const circuit = {vcc: 3.3, parts: [{id: 'board', kind: 'esp8266'}, {id: 'led', kind: 'led'}], wires: [
        {from: {part: 'board', terminal: 'gpio2'}, to: {part: 'led', terminal: 'anode'}}
    ]};
    const runtime = f.vm.runtime;
    const setCircuit = data => { runtime.circuitModel = {toJSON: () => structuredClone(data)}; };
    setCircuit(circuit);
    f.editor.applyDeviceSelection = async (target, options) => {
        assert.equal(options.keepCircuit, true);
        f.editor.setState(f.editor.authoredCodeState('basic', 'PRINT 42', target));
    };
    f.editor.applyMachineCircuit = async data => { setCircuit(data); };

    await f.editor.setDevice('pico');
    assert.equal(f.editor.codeDevice(), 'esp8266');
    assert.deepEqual(runtime.circuitModel.toJSON(), circuit);
    assert.equal(f.history.length, 0);

    confirmed = true;
    await f.editor.setDevice('pico');
    assert.equal(f.editor.codeDevice(), 'pico');
    assert.deepEqual(runtime.circuitModel.toJSON(), {vcc: 3.3, parts: [circuit.parts[1]], wires: []});
    assert.equal(confirmations.length, 2);
    assert.match(confirmations[0], /removes the old controller and its connected wires/);
    assert.equal(f.history.length, 1);

    const [edit] = f.history;
    await edit.undo();
    assert.equal(f.editor.codeDevice(), 'esp8266');
    assert.deepEqual(runtime.circuitModel.toJSON(), circuit);
    await edit.redo();
    assert.equal(f.editor.codeDevice(), 'pico');
    assert.deepEqual(runtime.circuitModel.toJSON().parts.map(part => part.id), ['led']);
});

test('a machine switch asks about a circuit that arrives while it saves, instead of being dropped', async () => {
    const confirmations = [];
    const f = fixture({device: 'esp8266', lang: 'pseudocode', code: 'DEVICE ESP8266\nWHEN green flag clicked\nEND\n',
        realMachineHistory: true, confirmMachineSwitch: async message => { confirmations.push(message); return true; }});
    const circuit = {vcc: 3.3, parts: [{id: 'board', kind: 'esp8266'}, {id: 'led', kind: 'led'}], wires: [
        {from: {part: 'board', terminal: 'gpio2'}, to: {part: 'led', terminal: 'anode'}}
    ]};
    const runtime = f.vm.runtime;
    const setCircuit = data => { runtime.circuitModel = {toJSON: () => structuredClone(data)}; };
    f.editor.applyMachineCircuit = async data => { setCircuit(data); };
    f.editor.applyDeviceSelection = async (target, options) => {
        assert.equal(options.keepCircuit, true);
        f.editor.setState(f.editor.authoredCodeState('pseudocode', `DEVICE ${target.toUpperCase()}\nWHEN green flag clicked\nEND\n`, target));
    };
    let saves = 0;
    // As a loaded example's circuit does: it is mounted while the switch saves the project.
    f.vm.saveProjectSb3 = async () => {
        if (saves++ === 0) setCircuit(circuit);
        return new Blob([]);
    };

    await f.editor.setDevice('pico');
    assert.equal(f.editor.codeDevice(), 'pico', 'the chosen machine is applied');
    assert.equal(confirmations.length, 1, 'the switch asks about the circuit that arrived');
    assert.deepEqual(runtime.circuitModel.toJSON().parts.map(part => part.id), ['led']);
});

test('a circuit that keeps changing during a machine switch ends the switch after one restart', async () => {
    const f = fixture({device: 'esp8266', lang: 'pseudocode', code: 'DEVICE ESP8266\nWHEN green flag clicked\nEND\n',
        realMachineHistory: true});
    const runtime = f.vm.runtime;
    let saves = 0;
    f.vm.saveProjectSb3 = async () => {
        saves++;
        runtime.circuitModel = {toJSON: () => ({vcc: 3.3, parts: [{id: `part-${saves}`, kind: 'led'}], wires: []})};
        return new Blob([]);
    };
    await f.editor.setDevice('pico');
    assert.equal(saves, 2);
    assert.equal(f.editor.codeDevice(), 'esp8266');
});

test('undo of a KIM-1 switch republishes the exact circuit part for the Controller', async () => {
    const {editor, vm, window, events, history} = fixture({device: 'z80', code: c, realMachineHistory: true});
    const circuit = {vcc: 5, parts: [{id: 'first', kind: 'kim-1'}, {id: 'selected', kind: 'kim-1'}], wires: []};
    const setCircuit = data => { vm.runtime.circuitModel = {toJSON: () => structuredClone(data)}; };
    setCircuit(circuit);
    editor.applyMachineCircuit = async data => { setCircuit(data); };
    editor.setState({kim1Active: true, kim1PartId: 'selected'});
    window.__bwMachineExtracted = {kind: 'kim1', config: {partId: 'selected'}};

    await editor.setDevice('pico');
    await history[0].undo();
    assert.equal(editor.activeCodeMachine(), 'kim1');
    assert.deepEqual(vm.runtime.circuitModel.toJSON(), circuit);
    const selection = events.find(event => event.type === 'bw-kim1-code-selection');
    assert.deepEqual(selection?.detail, {vm, partId: 'selected'});

    await history[0].redo();
    assert.equal(editor.activeCodeMachine(), 'pico');
    assert.deepEqual(events.filter(event => event.type === 'bw-kim1-code-selection').at(-1).detail, {vm, partId: null});
});

test('machine history recovers the selected Microtronic when the circuit has two trainers', async () => {
    const {editor, vm, history} = fixture({device: 'z80', code: c, realMachineHistory: true});
    const circuit = {vcc: 5, parts: ['first', 'selected'].map(id => ({id, kind: 'busch-microtronic'})), wires: []};
    const setCircuit = data => { vm.runtime.circuitModel = {toJSON: () => structuredClone(data)}; };
    setCircuit(circuit);
    editor.applyMachineCircuit = async data => {
        setCircuit(data);
        editor.setState({microtronicPartId: data.parts[0]?.id || null});
    };
    editor.setState({microtronicActive: true, microtronicPartId: 'selected'});

    await editor.setDevice('pico');
    await history[0].undo();
    assert.equal(editor.activeCodeMachine(), 'microtronic');
    assert.equal(editor.state.microtronicPartId, 'selected');
});

test('undo of a CARDIAC machine switch restores the circuit part, draft and accepted image', async () => {
    const {editor, vm, window, events, history, storage} = fixture({device: 'z80', code: c, realMachineHistory: true});
    const circuit = {vcc: 5, parts: [{id: 'mounted-cardiac', kind: 'cardiac'}], wires: []};
    const setCircuit = data => { vm.runtime.circuitModel = {toJSON: () => structuredClone(data)}; };
    setCircuit(circuit);
    editor.applyMachineCircuit = async data => { setCircuit(data); };
    editor.setState({cardiacActive: true});
    window.__bwMachineExtracted = {kind: 'cardiac', config: {partId: 'mounted-cardiac'}};
    const workspace = {...createCardiacWorkspace('ORG 01\nHRS', '042\n'), active: true,
        inputMode: 'circuit', loadedProgram: {entry: 1, words: [{address: 1, value: 900}]}};
    const inactive = {...workspace, active: false};
    storage.set(CARDIAC_WORKSPACE_KEY, JSON.stringify(workspace));
    editor.leaveCardiac = () => {
        if (editor.state.cardiacActive) storage.set(CARDIAC_WORKSPACE_KEY, JSON.stringify(inactive));
        delete window.__bwMachineExtracted;
        editor.setState({cardiacActive: false});
    };

    await editor.setDevice('pico');
    assert.equal(editor.codeDevice(), 'pico');
    assert.deepEqual(vm.runtime.circuitModel.toJSON().parts, []);

    storage.set(CARDIAC_WORKSPACE_KEY, JSON.stringify(createCardiacWorkspace('OTHER', '123\n')));
    await history[0].undo();
    assert.equal(editor.activeCodeMachine(), 'cardiac');
    assert.deepEqual(vm.runtime.circuitModel.toJSON(), circuit);
    assert.deepEqual(events.find(event => event.type === 'bw-cardiac-code-selection').detail,
        {active: true, partId: 'mounted-cardiac'});
    assert.deepEqual(JSON.parse(storage.get(CARDIAC_WORKSPACE_KEY)), workspace);
    const restored = events.find(event => event.type === 'storage' && event.key === CARDIAC_WORKSPACE_KEY);
    assert.deepEqual(JSON.parse(restored.newValue), workspace);
    assert.ok(events.indexOf(restored) < events.findIndex(event => event.type === 'bw-cardiac-code-selection'));

    await history[0].redo();
    assert.equal(editor.codeDevice(), 'pico');
    assert.deepEqual(JSON.parse(storage.get(CARDIAC_WORKSPACE_KEY)), inactive);
});

test('machine history retires an example Controller layout and restores its inputs on undo', async () => {
    const {editor, vm, storage, history} = fixture({device: 'z80', code: c, dock: 'controller', realMachineHistory: true});
    const runtime = vm.runtime;
    const panel = runtime.controllerPanel = new ControllerPanel();
    const slider = panel.addWidget('Speed', 'slider', {min: 0, max: 100, value: 32}, {x: 1, y: 1});
    slider.binding = {target: 'variable', variableName: 'speed'};
    panel.setHideBindings(true);
    panel.setMode('play');
    panel.setSliderInput('Speed', 68);
    const layout = serializeControllerPanel(panel);
    runtime.stc = {device: 'z80', controller: layout};
    const example = {id: 'speed', files: {controller: 'speed.controller.json'}};
    editor._lastCatalogExample = example;
    installControllerLayout(runtime, layout, {example});
    storage.set('bw-ctl-widgets', JSON.stringify(layout));

    await editor.setDevice('pico');
    assert.deepEqual(panel.getWidgetNames(), []);
    assert.equal(storage.has('bw-ctl-widgets'), false);
    assert.equal(runtime.stc.controller, undefined);
    assert.equal(history.length, 1);
    assert.equal(storage.get('bw-debug-dock'), 'controller');

    await history[0].undo();
    assert.equal(editor.codeDevice(), 'z80');
    assert.deepEqual(serializeControllerPanel(panel), layout);
    assert.equal(panel.getWidget('Speed').state.value, 68);
    assert.deepEqual(runtime.stc.controller, layout);
    assert.deepEqual(JSON.parse(storage.get('bw-ctl-widgets')), layout);
    assert.equal(editor._lastCatalogExample, example);

    await history[0].redo();
    assert.equal(editor.codeDevice(), 'pico');
    assert.deepEqual(panel.getWidgetNames(), []);
    assert.equal(storage.has('bw-ctl-widgets'), false);
});

test('a machine switch leaves a project Controller layout without an example owner in place', async () => {
    const {editor, vm, history} = fixture({device: 'z80', code: c, realMachineHistory: true});
    const panel = vm.runtime.controllerPanel = new ControllerPanel();
    const widget = panel.addWidget('Status', 'slider', {}, {});
    await editor.setDevice('pico');
    await history[0].undo();
    assert.equal(panel.getWidget('Status'), widget);
});

test('the ASM profile menu uses the machine switch and keeps the circuit and source in history', async () => {
    const source = 'loop: rjmp loop\n';
    let confirmed = false;
    const confirmations = [];
    const {editor, vm, history} = fixture({device: 'arduino-uno', lang: 'asm', code: source,
        realMachineHistory: true, confirmMachineSwitch: async message => {
            confirmations.push(message);
            return confirmed;
        }});
    const circuit = {vcc: 5, parts: [{id: 'uno', kind: 'arduino_uno'}, {id: 'led', kind: 'led'}], wires: [
        {from: {part: 'uno', terminal: 'd13'}, to: {part: 'led', terminal: 'anode'}}
    ]};
    const setCircuit = data => { vm.runtime.circuitModel = {toJSON: () => structuredClone(data)}; };
    setCircuit(circuit);
    editor.applyMachineCircuit = async data => { setCircuit(data); };

    await editor.selectAsmRunProfile('atmega328p');
    assert.equal(editor.codeDevice(), 'arduino-uno');
    assert.equal(confirmations.length, 0);
    editor.setState({asmProfileOverride: true, asmMode: 'listing', asmListing: 'old listing', asmLineMap: {0: 1}});

    await editor.selectAsmRunProfile('i8086');
    assert.equal(editor.codeDevice(), 'arduino-uno');
    assert.deepEqual(vm.runtime.circuitModel.toJSON(), circuit);
    assert.equal(history.length, 0);

    confirmed = true;
    await editor.selectAsmRunProfile('i8086');
    assert.equal(confirmations.length, 2);
    assert.equal(editor.codeDevice(), 'i8086');
    assert.equal(editor.state.codeDocument.target, 'i8086');
    assert.equal(editor.state.asmMode, 'source');
    assert.equal(editor.state.asmLineMap, null);
    assert.equal(editor.activeCode(), source);
    assert.deepEqual(vm.runtime.circuitModel.toJSON().parts, [circuit.parts[1]]);
    assert.equal(history.length, 1);

    await history[0].undo();
    assert.equal(editor.state.asmListing, 'old listing');
    assert.deepEqual(editor.state.asmLineMap, {0: 1});
    assert.equal(editor.codeDevice(), 'arduino-uno');
    assert.equal(editor.activeCode(), source);
    assert.deepEqual(vm.runtime.circuitModel.toJSON(), circuit);
    await history[0].redo();
    assert.equal(editor.codeDevice(), 'i8086');
    assert.equal(editor.activeCode(), source);
    assert.deepEqual(vm.runtime.circuitModel.toJSON().parts, [circuit.parts[1]]);
});

test('a cross-machine BASIC profile selection survives undo and redo', async () => {
    const source = '10 PRINT 42';
    const {editor, history} = fixture({device: 'i8086', lang: 'basic', code: source, realMachineHistory: true});
    editor.setState({basicProfile: 'i8086-dos', basicFilename: 'START.BAS', basicProfileOverride: true});

    await editor.selectBasicProfile('pico-stefan');
    assert.equal(editor.codeDevice(), 'pico');
    assert.equal(editor.selectedBasicProfile().id, 'pico-stefan');
    assert.equal(history.length, 1);

    const [edit] = history;
    await edit.undo();
    assert.equal(editor.codeDevice(), 'i8086');
    assert.equal(editor.selectedBasicProfile().id, 'i8086-dos');
    assert.equal(editor.state.basicFilename, 'START.BAS');
    assert.equal(editor.activeCode(), source);

    await edit.redo();
    assert.equal(editor.codeDevice(), 'pico');
    assert.equal(editor.selectedBasicProfile().id, 'pico-stefan');
    assert.equal(editor.state.basicFilename, 'editor.bas');
});

test('a delayed BASIC profile selection cannot overwrite a newer trip to the same machine', async () => {
    const {editor, history} = fixture({device: 'i8086', lang: 'basic', code: '10 PRINT 1'});
    const entered = Promise.withResolvers(), resume = Promise.withResolvers();
    let first = true;
    editor.switchTab = async lang => {
        if (first) {
            first = false;
            entered.resolve();
            await resume.promise;
        }
        editor.setState({lang});
    };

    editor.setState({basicProfileOverride: true});
    const old = editor.selectBasicProfile('pico-stefan');
    await entered.promise;
    await editor.setDevice('i8086');
    editor.setState({basicProfileOverride: true});
    await editor.selectBasicProfile('pico-piccolo');
    resume.resolve();
    await old;
    assert.equal(editor.codeDevice(), 'pico');
    assert.equal(editor.selectedBasicProfile().id, 'pico-piccolo');
    assert.equal(history.length, 2);
});

test('Blocks green flag compiles the live Z80 project and keeps the selected right pane', async () => {
    const f = fixture({device: 'z80', code: 'stale text draft'});
    const runtime = f.vm.runtime;
    runtime.stc = {device: 'z80', pins: [{name: 'led0', where: 'OUT0', direction: 'output'}]};
    runtime.targets = [{blocks: {getScripts: () => ['start'], getBlock: () => ({opcode: 'event_whenflagclicked'})}}];
    runtime.circuitModel = {};
    runtime.circuitBoard = {getParts: () => [{kind: 'z80'}]};
    const ports = [{at: 0, kind: 'latch'}];
    f.editor.blinkCircuitConfig = async () => ({ports});
    f.editor.codeProfileEnvironment = () => ({remoteToolchains: true});
    f.vm.toJSON = () => '{"targets":[{"name":"current blocks"}]}';
    f.editor.lowerBenchBlocks = async (snapshot, stc, device, options) => {
        assert.equal(JSON.parse(snapshot).targets[0].name, 'current blocks');
        assert.equal(stc, runtime.stc);
        assert.equal(device, 'z80');
        assert.equal(options.z80Ports, ports);
        return c;
    };
    f.events.length = 0;
    const event = new CustomEvent('bw-run-active-code', {cancelable: true, detail: {editor: 'blocks'}});
    await f.editor.runActiveCode(event);
    assert.ok(event.defaultPrevented, 'the native build owns the flag');
    assert.equal(f.builds[0][0], c);
    assert.equal(f.builds[0][1], 'z80');
    const rom = f.events.find(({type}) => type === 'bw-asm-rom-ready');
    assert.equal(rom.detail.wiredZ80Board, runtime.circuitBoard);
    assert.equal(rom.detail.wiredCircuitCurrent(), true);
    assert.equal(rom.detail.keepCircuitView, true);
    assert.ok(f.events.every(({type}) => type !== 'bw-settings-change'));
    assert.equal(f.editor.activeCode(), 'stale text draft');
});

test('Blocks green flag can start the native RISC-V profile without selecting its terminal', async () => {
    const f = fixture({device: 'riscv32'});
    f.vm.runtime.stc = {device: 'riscv32'};
    f.vm.runtime.targets = [{blocks: {getScripts: () => ['start'], getBlock: () => ({opcode: 'event_whenflagclicked'})}}];
    f.vm.toJSON = () => '{"targets":[]}';
    f.editor.codeProfileEnvironment = () => ({remoteToolchains: true, riscvHosted: true});
    f.editor.lowerBenchBlocks = async () => c;
    f.events.length = 0;
    const event = new CustomEvent('bw-run-active-code', {cancelable: true, detail: {editor: 'blocks'}});
    await f.editor.runActiveCode(event);
    assert.ok(event.defaultPrevented);
    const program = f.events.find(({type}) => type === 'bw-asm-rom-ready');
    assert.equal(program.detail.target, 'riscv32');
    assert.equal(program.detail.keepCircuitView, true);
    assert.ok(f.events.every(({type}) => type !== 'bw-settings-change'));
});

for (const [device, rejects] of [['z80', false], ['riscv32', true]]) {
    test(`Stop cancels a pending ${device} Blocks build and a late ${rejects ? 'error' : 'image'} cannot interrupt a restart`, async () => {
        const started = Promise.withResolvers();
        const restarted = Promise.withResolvers();
        const first = Promise.withResolvers();
        const next = Promise.withResolvers();
        const requests = [];
        const f = fixture({device, compile: (target, options) => {
            assert.equal(target, device);
            requests.push(options);
            if (requests.length === 1) {
                started.resolve();
                return first.promise;
            }
            restarted.resolve();
            return next.promise;
        }});
        const runtime = f.vm.runtime;
        runtime.stc = {device};
        runtime.targets = [{blocks: {getScripts: () => ['start'], getBlock: () => ({opcode: 'event_whenflagclicked'})}}];
        runtime.circuitModel = {};
        runtime.circuitBoard = {getParts: () => [{kind: device}]};
        f.editor.blinkCircuitConfig = async () => ({ports: [{at: 0, kind: 'latch'}]});
        f.editor.codeProfileEnvironment = () => ({remoteToolchains: true, riscvHosted: true});
        f.vm.toJSON = () => '{"targets":[]}';
        f.editor.lowerBenchBlocks = async () => c;
        f.events.length = 0;
        const run = () => f.editor.runActiveCode(new CustomEvent('bw-run-active-code',
            {cancelable: true, detail: {editor: 'blocks'}}));
        const old = run();
        await started.promise;
        assert.equal(requests[0].signal.aborted, false);
        f.editor._onExplicitStopCodeRun();
        assert.equal(requests[0].signal.aborted, true);
        assert.equal(f.editor.state.busy, false);
        const replacement = run();
        await restarted.promise;
        if (rejects) first.reject(new Error('late compiler error'));
        else first.resolve(finished[device]);
        await old;
        assert.equal(f.editor.state.busy, true);
        assert.equal(requests[1].signal.aborted, false);
        assert.equal(f.events.some(({type}) => type === 'bw-asm-rom-ready'), false);
        assert.equal(f.events.some(({type, detail}) => type === 'bw-blocks-run-error' && detail.message), false);
        next.resolve(finished[device]);
        await replacement;
        assert.equal(f.events.filter(({type}) => type === 'bw-asm-rom-ready').length, 1);
        assert.equal(f.editor.state.busy, false);
    });
}

test('Blocks green flag retains Scratch and reports unavailable native compilers', async () => {
    const f = fixture({device: 'z80'});
    f.vm.runtime.targets = [{blocks: {getScripts: () => ['start'], getBlock: () => ({opcode: 'event_whenflagclicked'})}}];
    f.editor.codeProfileEnvironment = () => ({remoteToolchains: false});
    const flag = () => new CustomEvent('bw-run-active-code', {cancelable: true, detail: {editor: 'blocks'}});
    const scratch = flag();
    await f.editor.runActiveCode(scratch);
    assert.equal(scratch.defaultPrevented, false, 'a Scratch project still reaches the VM');
    f.vm.runtime.stc = {device: 'z80'};
    const native = flag();
    await f.editor.runActiveCode(native);
    assert.equal(native.defaultPrevented, true);
    assert.equal(f.builds.length, 0);
    assert.match(f.events.at(-1).detail.message, /compiler.*unavailable/);
});

test('retargeting Arduboy C to Z80 preserves source, clears the simulator, and prevents a wrong compiler request', async () => {
    const f = fixture();
    f.editor.state.output = 'previous compiler output';
    await f.editor.chooseEditorMachine('z80');
    f.editor.setCodeActionPreference('run:c:z80', 'bw-run-c-z80');
    assert.equal(f.editor.codeDevice(), 'z80');
    assert.equal(f.editor.state.buffers.c, sketch);
    assert.deepEqual(f.vm.runtime.bwCodeDebuggerTarget, {device: 'z80', core: 'z80'});
    assert.equal(f.vm.runtime.bwDeviceId, 'arduboy', 'the saved project device remains independent');
    assert.equal(f.vm.runtime.bwCodeRunRoute.profile, 'bw-run-c-z80');
    assert.equal(f.window.__bwArduboyPending, undefined);
    assert.equal(f.storage.get('bw-debug-dock'), 'right');
    assert.ok(f.events.some(event => event.type === 'bw-settings-change' && event.detail.key === 'bw-debug-dock' && event.detail.value === 'right'));
    assert.equal(f.editor.state.output, null);
    await f.editor.runCOnZ80();
    assert.equal(f.editor.state.status, f.editor.L.arduboySourceTarget);
    assert.equal(f.builds.length, 0);
    assert.equal(f.window.__bwPendingMedia, undefined);

    f.editor.setState(f.editor.authoredCodeState('c', c, 'z80'));
    await f.editor.runCOnZ80();
    assert.equal(f.builds.length, 1);
    const [...request] = f.builds[0];
    const signal = request.pop();
    // C on the bench asks for SDCC's line records (Z80 source debugging).
    assert.deepEqual(request, [c, 'z80', 'bin', 'c', {lines: true}]);
    assert.ok(signal instanceof AbortSignal && !signal.aborted);
    assert.deepEqual([...f.window.__bwPendingMedia.detail.rom], [0, 1, 2]);
    assert.equal(f.window.__bwPendingMedia.detail.codeRoute, f.vm.runtime.bwCodeRunRoute);
});

test('a late Arduboy sketch build cannot reopen the console after changing machine', async () => {
    const f = fixture();
    const pending = Promise.withResolvers();
    f.editor.hostedCompileC = () => pending.promise;
    const run = f.editor.runSketchOnAvr();
    assert.equal(f.editor.state.busy, true);
    await f.editor.chooseEditorMachine('z80');
    assert.equal(f.editor.state.busy, false);
    pending.resolve({base64: 'AAEC'});
    await run;
    assert.deepEqual(f.launches, []);
    assert.equal(f.window.__bwArduboyPending, undefined);
    assert.equal(f.storage.get('bw-debug-dock'), 'right');
});

for (const outcome of ['ROM', 'error']) test(`changing the C profile retires a late Z80 ${outcome} without touching the current pane`, async () => {
    const f = fixture({device: 'z80', code: c, dock: 'controller'});
    const pending = Promise.withResolvers();
    f.editor.setCodeActionPreference('run:c:z80', 'bw-run-c-z80');
    f.editor.hostedCompileC = () => pending.promise;
    const run = f.editor.runCOnZ80();
    f.editor.setCodeActionPreference('run:c:z80', 'bw-ack-in-app-cpm-run');
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.storage.get('bw-debug-dock'), 'controller');
    assert.equal(f.events.at(-1).detail.deviceChanged, false);
    if (outcome === 'ROM') pending.resolve({base64: 'AAEC'});
    else pending.reject(new Error('late compiler refusal'));
    await run;
    assert.equal(f.window.__bwPendingMedia, undefined);
    assert.equal(f.editor.state.output, null);
    assert.equal(f.editor.state.status, '');
});

for (const change of ['source', 'netlist']) {
    test(`a late Z80 source map cannot deliver a ROM after the ${change} changes`, async () => {
        const {editor, vm, window, events} = fixture({device: 'z80', code: c, dock: 'controller'});
        let nets = [];
        vm.runtime.circuitBoard = {getParts: () => [{kind: 'z80'}], getNets: () => nets};
        vm.runtime.circuitModel = {};
        editor.blinkCircuitConfig = async () => ({ports: []});
        const entered = Promise.withResolvers(), decoded = Promise.withResolvers();
        editor.z80SourceDebugInfo = () => { entered.resolve(); return decoded.promise; };
        const run = editor.runCOnZ80();
        await entered.promise;
        if (change === 'source') editor.setState(editor.authoredCodeState('c', c.replace('0', '1'), 'z80'));
        else nets = [{}];
        decoded.resolve(null);
        await run;
        assert.equal(window.__bwPendingMedia, undefined);
        assert.equal(events.some(event => event.type === 'bw-asm-rom-ready'), false);
        assert.equal(editor.state.busy, false);
        assert.equal(editor.state.status, change === 'source' ? '' : 'The circuit changed. Run the program again.');
    });
}

test('an unchanged Arduboy route still compiles and launches the original sketch', async () => {
    const f = fixture();
    await f.editor.runSketchOnAvr();
    assert.deepEqual(f.builds.map(args => args.slice(0, 5)), [[sketch, 'arduboy', 'hex', 'arduino', {}]]);
    assert.ok(f.builds[0][5] instanceof AbortSignal);
    assert.deepEqual(f.launches, [['built', 'sketch.hex']]);
});

test('portable C and commented-out includes are allowed to change machine', () => {
    assert.equal(isArduboySketch(c), false);
    assert.equal(isArduboySketch('// #include <Arduboy2.h>\n/*\n#include "Arduboy2.h"\n*/\n' + c), false);
    assert.equal(isArduboySketch('  # include "Arduboy2Core.h"'), true);
    assert.equal(isArduboySketch(sketch), true);
    assert.match(source, /if \(arduboySourceMismatch\) primary\.run\.forEach/);
    assert.match(source, /data-testid="bw-code-source-target-mismatch"/);
});

test('editing the C buffer while its build runs suppresses the obsolete binary and clears its busy state', async () => {
    const f = fixture({device: 'z80', code: c, dock: 'right'});
    const pending = Promise.withResolvers();
    f.editor.hostedCompileC = () => pending.promise;
    const run = f.editor.runCOnZ80();
    f.editor.setState(f.editor.authoredCodeState('c', c.replace('0', '1'), 'z80'));
    pending.resolve({base64: 'AAEC'});
    await run;
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.editor.state.status, '');
    assert.equal(f.window.__bwPendingMedia, undefined);
});

for (const [from, launcher] of Object.entries(launchers)) {
    const code = from === 'arduboy' ? sketch : c;
    for (const to of Object.keys(launchers).filter(device => device !== from)) {
        for (const outcome of ['success', 'failure']) {
            test(`${from} → ${to} ignores a late ${outcome} from the old C build`, async () => {
                const pending = Promise.withResolvers();
                const f = fixture({device: from, code, dock: 'right', compile: () => pending.promise});
                const run = f.editor[launcher]();
                assert.equal(f.editor.state.busy, true);
                await f.editor.chooseEditorMachine(to);
                assert.equal(f.editor.codeDevice(), to);
                assert.equal(f.editor.state.buffers.c, code);
                assert.equal(f.editor.state.busy, false);
                const eventCount = f.events.length;
                if (outcome === 'success') pending.resolve(finished[from]);
                else pending.reject(Object.assign(new Error('late build error'), {reason: 'source'}));
                await run;
                assert.equal(f.events.length, eventCount);
                assert.equal(f.window.__bwPendingMedia, undefined);
                assert.deepEqual(f.launches, []);
                assert.equal(f.editor.state.output, null);
                assert.equal(f.editor.state.status, '');
            });
        }
    }
}

for (const [device, launcher] of [['i8086', 'runCOn8086'], ['riscv32', 'runCOnRiscv']]) {
    test(`${device} still publishes on the unchanged route and retires its queued media on a profile switch`, async () => {
        const f = fixture({device, code: c, dock: 'controller'});
        await f.editor[launcher]();
        assert.equal(f.window.__bwPendingMedia.detail.target, device);
        assert.equal(f.window.__bwPendingMedia.detail.codeRoute, f.vm.runtime.bwCodeRunRoute);
        assert.equal(f.events.filter(event => event.type === 'bw-asm-rom-ready').length, 1);
        assert.equal(f.editor.state.busy, false);
        const dock = f.storage.get('bw-debug-dock');
        f.editor.setCodeActionPreference(`run:c:${device}`, 'bw-ack-in-app-cpm-run');
        assert.equal(f.window.__bwPendingMedia, undefined);
        assert.equal(f.storage.get('bw-debug-dock'), dock);
    });
}

test('changing the RISC-V compiler during a build keeps the newer build busy and owns its image', async () => {
    const browser = Promise.withResolvers(), server = Promise.withResolvers();
    const f = fixture({device: 'riscv32', code: c, dock: 'controller',
        compile: (_device, {route}) => route === 'browser' ? browser.promise : server.promise});
    const old = f.editor.runCOnRiscv();
    f.editor.setState({riscvCRoute: 'server'});
    assert.equal(f.editor.state.busy, false);
    const next = f.editor.runCOnRiscv();
    browser.reject(Object.assign(new Error('late browser refusal'), {reason: 'source'}));
    await old;
    assert.equal(f.editor.state.riscvCanRetryServer, false);
    assert.equal(f.editor.state.busy, true);
    assert.equal(f.window.__bwPendingMedia, undefined);
    server.resolve({...finished.riscv32, route: 'hosted'});
    await next;
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.window.__bwPendingMedia.detail.codeRoute.cToolchain, 'server');
});

test('a Tcl source download that settles after a machine change cannot start a RISC-V build', async () => {
    const pending = Promise.withResolvers();
    const seen = [];
    const f = fixture({device: 'riscv32', code: c, dock: 'right', translate: () => pending.promise,
        compile: (...args) => seen.push(args)});
    f.editor.setState(f.editor.authoredCodeState('tcl', 'puts hello', 'riscv32'));
    const run = f.editor.runTclOnRiscv();
    assert.equal(f.editor.state.busy, true);
    await f.editor.chooseEditorMachine('z80');
    pending.resolve(c);
    await run;
    assert.equal(f.editor.state.busy, false);
    assert.deepEqual(seen, []);
    assert.equal(f.window.__bwPendingMedia, undefined);
});

const dosProfiles = {i8086: 'runBasicOn8086', 'i8086-dos': 'runBasicOnRealDos', 'i8086-ubasic': 'runBasicOnDosInterp'};
for (const [from, launcher] of Object.entries(dosProfiles)) {
    for (const to of Object.keys(dosProfiles).filter(profile => profile !== from).concat('crispbasic')) {
        for (const outcome of ['success', 'failure']) {
            test(`BASIC ${from} → ${to} retires a late ${outcome}`, async () => {
                const pending = Promise.withResolvers();
                const f = fixture({device: 'i8086', lang: 'basic', code: 'PRINT 42', dock: 'right', compile: () => pending.promise});
                f.editor.selectBasicProfile(from);
                const run = f.editor[launcher]();
                assert.equal(f.editor.state.busy, true);
                assert.equal(f.editor.state.running, true);
                if (to === 'crispbasic') await f.editor.selectBasicProfile('__all_profiles__');
                await f.editor.selectBasicProfile(to);
                assert.equal(f.vm.runtime.bwCodeRunRoute.profile, to);
                assert.equal(f.editor.state.busy, false);
                assert.equal(f.editor.state.running, false);
                const count = f.events.length;
                if (outcome === 'success') pending.resolve({...finished.i8086, run: {screen: 'old screen'}});
                else pending.reject(new Error('old error'));
                await run;
                assert.equal(f.events.length, count);
                assert.equal(f.editor.state.output, null);
                assert.equal(f.editor.state.status, '');
                assert.equal(f.window.__bwPendingMedia, undefined);
            });
        }
    }
}

for (const [name, change] of [['dialect', f => f.editor.setState({asmDialect: 'nasm'})],
    ['machine', f => f.editor.chooseEditorMachine('z80')]]) {
    for (const outcome of ['success', 'failure']) {
        test(`changing the ASM ${name} retires a late ${outcome}`, async () => {
            const pending = Promise.withResolvers();
            const f = fixture({device: 'i8086', lang: 'asm', code: 'hlt', dock: 'right', compile: () => pending.promise});
            const run = f.editor.assembleAndRun();
            assert.equal(f.editor.state.busy, true);
            await change(f);
            assert.equal(f.editor.state.busy, false);
            const count = f.events.length;
            if (outcome === 'success') pending.resolve(finished.i8086);
            else pending.reject(new Error('old error'));
            await run;
            assert.equal(f.events.length, count);
            assert.equal(f.editor.state.status, '');
            assert.equal(f.window.__bwPendingMedia, undefined);
        });
    }
}

const pythonMachines = [
    [null, 'skulpt'], ['pico', 'pico-simulator'], ['microbit', 'microbit-simulator'], ['calliopemini', 'calliope-simulator']
];
test('an independent Python draft changes machine profiles without replacing its primary source', async () => {
    const primary = 'CLOCK 11059200\nPIN led1 = P1.0 OUTPUT ACTIVE LOW\n';
    const code = 'print("Independent Python")\r\n';
    const f = fixture({device: null, lang: 'pseudocode', code: primary, dock: 'right'});
    const document = f.editor.state.codeDocument;
    f.editor.setState(f.editor.codeDocumentState(addCodeProjection(document, {lang: 'python', code,
        sourceRevision: document.revision, options: {inAppDraft: true}, runtime: 'skulpt'})));
    await f.editor.selectPythonRunProfile('skulpt');
    for (const [target, profile] of [['pico', 'pico-simulator'], [null, 'skulpt']]) {
        f.editor.selectPythonRunProfile('__all_profiles__');
        await f.editor.selectPythonRunProfile(profile);
        assert.equal(f.editor.codeDevice(), target);
        assert.equal(f.vm.runtime.bwCodeRunRoute.profile, profile);
        assert.equal(f.editor.activeCode(), code);
        assert.equal(f.editor.state.codeDocument.lang, 'pseudocode');
        assert.equal(f.editor.state.codeDocument.code, primary);
        assert.equal(f.editor.state.buffers.pseudocode, primary);
        assert.equal(f.editor.state.codeDocument.projections.python.code, code);
        assert.equal(f.history.at(-1)[2].editor.codeDocument.target, target);
    }
    assert.equal(f.history.length, 2);
    assert.equal(f.history[0][1].editor.codeDocument.target, null);
    assert.equal(f.history[1][1].editor.codeDocument.target, 'pico');
});

for (const [from, fromProfile] of pythonMachines) {
    for (const [to, toProfile] of pythonMachines.filter(([device]) => device !== from)) {
        test(`Python ${fromProfile} → ${toProfile} changes the route and keeps the source`, async () => {
            const code = 'print(42)\n';
            const f = fixture({device: from, lang: 'python', code, dock: 'right'});
            await f.editor.selectPythonRunProfile(fromProfile);
            await f.editor.selectPythonRunProfile(toProfile);
            assert.equal(f.editor.codeDevice(), from);
            f.editor.selectPythonRunProfile('__all_profiles__');
            await f.editor.selectPythonRunProfile(toProfile);
            assert.equal(f.editor.codeDevice(), to);
            assert.equal(f.vm.runtime.bwCodeRunRoute.profile, toProfile);
            assert.equal(f.editor.activeCode(), code);
            assert.equal(f.editor.state.pythonProfileOverride, false);
        });
    }
}

test('Python machine undo and redo restore the running and remembered profile', async () => {
    const code = 'print(42)\n';
    const {editor, vm, storage, history} = fixture({device: null, lang: 'python', code, realMachineHistory: true});
    const preference = 'bw-python-run-profile';
    editor.setState({pythonRunProfile: null, pythonProfileOverride: true});

    await editor.selectPythonRunProfile('pico-simulator');
    assert.equal(storage.get(preference), 'pico-simulator');
    assert.equal(history.length, 1);

    await history[0].undo();
    assert.equal(editor.codeDevice(), null);
    assert.equal(vm.runtime.bwCodeRunRoute.profile, null);
    assert.equal(editor.activeCode(), code);
    assert.equal(storage.has(preference), false);

    await history[0].redo();
    assert.equal(editor.codeDevice(), 'pico');
    assert.equal(vm.runtime.bwCodeRunRoute.profile, 'pico-simulator');
    assert.equal(storage.get(preference), 'pico-simulator');
});

test('undo supersedes a pending Python switch even if its circuit later fails', async () => {
    const {editor, vm, history} = fixture({device: null, lang: 'python', code: 'print(42)', realMachineHistory: true});
    await editor.selectPythonRunProfile('skulpt');
    editor.setState({pythonProfileOverride: true});
    await editor.selectPythonRunProfile('pico-simulator');
    assert.equal(history.length, 1);
    vm.runtime.circuitModel = {toJSON: () => ({vcc: 3.3, parts: [{id: 'pico', kind: 'pi_pico'}], wires: []})};
    const applying = Promise.withResolvers(), replacement = Promise.withResolvers();
    editor.applyMachineCircuit = (_data, options) => {
        applying.resolve(options);
        return replacement.promise;
    };
    editor.setState({pythonProfileOverride: true});
    const pending = editor.selectPythonRunProfile('microbit-simulator');
    await applying.promise;

    await history[0].undo();
    replacement.reject(new Error('old circuit failure'));
    await pending;
    assert.equal(editor.codeDevice(), null);
    assert.equal(vm.runtime.bwCodeRunRoute.profile, 'skulpt');
    assert.equal(editor.state.status, '');
    assert.equal(history.length, 1);
});

for (const outcome of ['success', 'failure']) {
    test(`an older Python machine switch cannot overwrite the newer profile after circuit ${outcome}`, async () => {
        const applying = Promise.withResolvers(), replacement = Promise.withResolvers();
        const f = fixture({device: 'pico', lang: 'python', code: 'print(42)', dock: 'right'});
        f.vm.runtime.circuitModel = {toJSON: () => ({parts: [{id: 'pico'}]})};
        f.editor.applyMachineCircuit = (_data, options) => { applying.resolve(options); return replacement.promise; };
        let rollbacks = 0;
        f.editor.restoreMachineSnapshot = async () => { rollbacks++; };
        f.editor.L.stError = String;
        f.editor.selectPythonRunProfile('__all_profiles__');
        const old = f.editor.selectPythonRunProfile('microbit-simulator');
        const {isCurrent} = await applying.promise;
        assert.equal(isCurrent(), true);
        await f.editor.selectPythonRunProfile('calliope-simulator');
        assert.equal(isCurrent(), false);
        if (outcome === 'success') replacement.resolve();
        else replacement.reject(new Error('old circuit failure'));
        await old;
        assert.equal(f.editor.codeDevice(), 'calliopemini');
        assert.equal(f.vm.runtime.bwCodeRunRoute.profile, 'calliope-simulator');
        assert.equal(rollbacks, 0);
        assert.equal(f.editor.state.status, '');
        assert.equal(f.history.length, 1);
    });
}

for (const mode of ['packaged program', 'DOS source', 'SmallC', 'custom rebuild']) {
    for (const outcome of ['success', 'failure']) {
        test(`switching the Code route retires a ${mode} run with a late ${outcome}`, async () => {
            const f = fixture({device: 'i8086', code: c, dock: 'controller'});
            const pending = Promise.withResolvers();
            let handoff;
            const program = {text: c, language: 'c', run: (_source, options) => {
                handoff = options;
                return pending.promise;
            }};
            if (mode === 'DOS source') program.dosSourceName = 'PROG.C';
            if (mode === 'SmallC') program.compilerTarget = 'i8086-smallc';
            if (mode === 'custom rebuild') program.rebuild = true;
            f.editor.setState({libraryProgram: program});
            const run = f.editor.runLibraryProgram();
            assert.equal(handoff.isCurrent(), true);
            await f.editor.chooseEditorMachine('z80');
            assert.equal(handoff.signal.aborted, true);
            assert.equal(handoff.isCurrent(), false);
            assert.equal(f.editor.state.busy, false);
            f.editor.setState({busy: true, status: 'new work'});
            if (outcome === 'success') pending.resolve();
            else pending.reject(new Error('old guest failure'));
            await run;
            assert.equal(f.editor.state.busy, true);
            assert.equal(f.editor.state.status, 'new work');
        });
    }
}

const blinkMachine = {id: 'blink-8086', device: 'i8086', family: '8086', circuit: 'test/circuit.json', label: '8086 · Blink'};
for (const stage of ['board lookup', 'assembly', 'circuit load']) {
    test(`switching machines during ASM Blink ${stage} leaves the new route alone`, async () => {
        const pending = Promise.withResolvers(), entered = Promise.withResolvers();
        let compiles = 0, loads = 0;
        const f = fixture({device: 'i8086', code: 'hlt', lang: 'asm', dock: 'right', asmFamily: '8086',
            compile: () => {
                compiles++;
                if (stage === 'assembly') { entered.resolve(); return pending.promise; }
                return finished.i8086;
            }});
        f.editor.activeBlinkMachine = () => { entered.resolve(); return pending.promise; };
        f.editor.prepareBlinkCircuit = (_machine, isCurrent) => {
            loads++;
            assert.equal(isCurrent(), true);
            entered.resolve();
            return pending.promise;
        };
        const run = f.editor.assembleAndRun(stage === 'board lookup' ? undefined : blinkMachine);
        await entered.promise;
        await f.editor.chooseEditorMachine('z80');
        f.editor.setState({busy: true, status: 'new work'});
        pending.resolve(stage === 'board lookup' ? {machine: blinkMachine} : finished.i8086);
        await run;
        assert.equal(compiles, stage === 'board lookup' ? 0 : 1);
        assert.equal(loads, stage === 'circuit load' ? 1 : 0);
        assert.equal(f.window.__bwPendingMedia, undefined);
        assert.equal(f.editor.state.busy, true);
        assert.equal(f.editor.state.status, 'new work');
    });
}

for (const [mode, device, family, kind] of [
    ['plain assembly', 'eater6502', null, 'w65c02'],
    ['current Blink circuit', 'z80', 'z80', 'z80'],
    ['fresh Blink circuit', 'z80', 'z80', 'z80']
]) {
    test(`replacing the board during ${mode} prevents ASM firmware delivery`, async () => {
        const entered = Promise.withResolvers(), pending = Promise.withResolvers();
        const machine = {id: 'blink', device, family, circuit: 'bench.json', label: 'Bench · Blink'};
        const {editor, vm, window} = fixture({device, code: 'nop', lang: 'asm', asmFamily: family,
            compile: () => {
                if (mode === 'fresh Blink circuit') return {...finished.i8086, target: device};
                entered.resolve();
                return pending.promise;
            }});
        const board = () => ({getParts: () => [{kind}]});
        const original = board();
        vm.runtime.circuitBoard = original;
        vm.runtime.circuitModel = {};
        const config = {regions: [], ports: [], chips: []};
        editor.activeBlinkMachine = async () => ({machine, board: original, config});
        editor.prepareBlinkCircuit = async () => original;
        editor.blinkCircuitConfig = async () => {
            if (mode !== 'fresh Blink circuit') return config;
            entered.resolve();
            return pending.promise;
        };

        const run = editor.assembleAndRun(mode === 'fresh Blink circuit' ? machine : undefined);
        await entered.promise;
        vm.runtime.circuitBoard = board();
        vm.runtime.circuitModel = {};
        pending.resolve(mode === 'fresh Blink circuit' ? config : {...finished.i8086, target: device});
        await run;
        window.__bwPendingMedia?.detail.bootCompletion?.cancel();
        assert.equal(window.__bwPendingMedia, undefined);
        assert.equal(editor.state.busy, false);
        assert.equal(editor.state.status, 'The circuit changed. Run the program again.');
    });
}

for (const [family, device, kind, boardKey, configKey] of [
    ['6502', 'eater6502', 'w65c02', 'wired6502Board', 'machineConfig6502'],
    ['z80', 'z80', 'z80', 'wiredZ80Board', 'machineConfigZ80']
]) {
    test(`wired ${family} Blink hands the Debugger the original board, map and wiring check`, async () => {
        const {editor, vm, window} = fixture({device, code: 'nop', lang: 'asm', asmFamily: family,
            compile: () => ({...finished.i8086, target: device})});
        const machine = {id: 'blink', device, family, label: 'Bench · Blink'};
        let nets = [];
        const board = {getParts: () => [{kind}], getNets: () => nets};
        const config = {regions: [], chips: [], ports: []};
        vm.runtime.circuitBoard = board;
        vm.runtime.circuitModel = {};
        editor.activeBlinkMachine = async () => ({machine, board, config});

        await editor.assembleAndRun();
        const detail = window.__bwPendingMedia.detail;
        try {
            assert.equal(detail[boardKey], board);
            assert.equal(detail[configKey], config);
            assert.equal(detail.wiredCircuitCurrent(), true);
            nets = [{}];
            assert.equal(detail.wiredCircuitCurrent(), false);
        } finally {
            detail.bootCompletion.cancel();
        }
    });
}

test('cancelling the current ASM Blink boot releases the Code editor without a late error', () => {
    const f = fixture({device: 'i8086', code: 'hlt', lang: 'asm', dock: 'right'});
    f.editor.setState({busy: true, status: 'Boot pending'});
    const detail = {target: 'i8086'};
    f.editor.deliverAssembly(detail, {id: 'blink'}, 'Old Blink');
    detail.bootCompletion.cancel();
    assert.equal(f.editor._asmBlinkBoot, null);
    assert.equal(f.editor.state.busy, false);
    // A cancelled boot clears its pending status; a late rejection adds no error.
    assert.equal(f.editor.state.status, '');
    detail.bootCompletion.reject(new Error('old timeout'));
    assert.equal(f.editor.state.status, '');
});

test('a late ASM Blink boot callback cannot affect the new machine', async () => {
    const f = fixture({device: 'i8086', code: 'hlt', lang: 'asm', dock: 'right'});
    f.editor.setState({busy: true});
    const detail = {target: 'i8086'};
    f.editor.deliverAssembly(detail, {id: 'blink'}, 'Old Blink');
    await f.editor.chooseEditorMachine('z80');
    assert.equal(f.window.__bwPendingMedia, undefined);
    assert.equal(f.editor.state.busy, false);
    f.editor.setState({busy: true, status: 'new work'});
    detail.bootCompletion.reject(new Error('old boot failure'));
    detail.bootCompletion.resolve();
    assert.equal(f.editor.state.busy, true);
    assert.equal(f.editor.state.status, 'new work');
});

test('ASM Blink can deliberately retarget to its chosen machine and acknowledge that boot', async () => {
    const f = fixture({device: 'z80', code: 'hlt', lang: 'asm', dock: 'right', asmFamily: '8086',
        compile: async () => finished.i8086});
    f.editor.prepareBlinkCircuit = async () => ({});
    await f.editor.assembleAndRun(blinkMachine);
    const detail = f.window.__bwPendingMedia.detail;
    assert.equal(detail.codeRoute, f.vm.runtime.bwCodeRunRoute);
    assert.equal(detail.codeRoute.machine, 'i8086');
    assert.equal(detail.asmBlink.id, blinkMachine.id);
    detail.bootCompletion.resolve();
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.editor.state.status, 'Blink running');
});

test('editing guest source while a run prepares removes its old busy status without launching it', async () => {
    const f = fixture({device: 'i8086', code: c, dock: 'right'});
    const pending = Promise.withResolvers();
    let owned;
    const program = {text: c, compilerTarget: 'i8086-smallc', language: 'c', run: (_source, options) => {
        owned = options.isCurrent;
        return pending.promise;
    }};
    f.editor.L.smallCRunHint = 'Preparing';
    f.editor.setState({libraryProgram: program});
    const run = f.editor.runLibraryProgram();
    assert.equal(f.editor.state.status, 'Preparing');
    f.editor.setState(f.editor.authoredCodeState('c', c.replace('0', '1'), 'i8086'));
    assert.equal(owned(), false);
    pending.resolve();
    await run;
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.editor.state.status, '');
});

for (const machine of ['zx48', 'zx128']) {
    test(`Code SDCC Run boots ${machine} in Controller without delivering a Z80 bench image`, async () => {
        const launches = [];
        const compile = async () => ({base64: 'wwAC'});
        const launchSpectrum = async (config, options) => {
            assert.equal(options.isCurrent(), true);
            assert.equal(options.awaitBoot, true);
            const reference = config.slots[config.bootOrder[0]];
            const rom = await options.fetcher(reference);
            assert.equal(rom.bytes.length, 0x4000);
            assert.deepEqual([...rom.bytes.subarray(0, 3)], [0xc3, 0x00, 0x02]);
            // An image built without SDCC line records boots without a source map.
            assert.equal(options.romDebugInfo, undefined);
            launches.push({config, route: options.codeRoute});
        };
        const f = fixture({device: machine, code: c, dock: 'right', compile, launchSpectrum});
        await f.editor.runCOnZ80();
        assert.equal(f.editor.codeDevice(), machine);
        assert.equal(f.editor.state.busy, false);
        assert.equal(f.builds[0][1], 'z80');
        assert.deepEqual(f.builds[0][4], {lines: true}, 'Spectrum C asks for SDCC line records too');
        assert.equal(launches.length, 1);
        assert.equal(launches[0].config.machine, machine);
        assert.equal(launches[0].route, f.vm.runtime.bwCodeRunRoute);
        assert.ok(f.events.some(event => event.type === 'circuit-view' && event.detail.dock === 'controller'));
        assert.equal(f.window.__bwPendingMedia, undefined);
    });
}

const targetOptions = [{id: 'z80', label: 'Z80'}, {id: '', label: 'Scratch stage'}];

for (const [label, change] of [
    ['source edit', ({editor}) => { editor.state.buffers = {...editor.state.buffers, c: 'new draft'}; }],
    ['profile change', ({editor}) => { editor._codeRunRoute = {...editor._codeRunRoute, profile: 'new profile'}; }],
    ['VM replacement', ({editor}) => { editor.props = {...editor.props, vm: {runtime: {}}}; }],
    ['hidden Code tab', ({editor}) => { editor.props = {...editor.props, isVisible: false}; }]
]) {
    test(`a Code target selection is discarded after a ${label}`, async () => {
        const f = fixture();
        const selection = f.editor.chooseCodeTarget('Choose a machine', targetOptions);
        const {finish} = f.editor.state.codeTargetDialog;
        change(f);
        finish('z80');
        assert.equal(await selection, null);
        assert.equal(f.editor.state.codeTargetDialog, null);
    });
}

test('a saved target is preselected only when the picker offers it', async () => {
    const {editor} = fixture();
    const options = [{id: 'stm32f030-l293d'}, {id: 'stm32f030-lcd20'}];
    const saved = editor.chooseCodeTarget('Choose a firmware recipe', options, 'stm32f030-lcd20');
    assert.equal(editor.state.codeTargetDialog.initialId, 'stm32f030-lcd20');
    const fallback = editor.chooseCodeTarget('Choose a firmware recipe', options, 'pico-lcd20');
    assert.equal(await saved, null);
    assert.equal(editor.state.codeTargetDialog.initialId, 'stm32f030-l293d');
    editor.state.codeTargetDialog.finish(editor.state.codeTargetDialog.initialId);
    assert.equal(await fallback, 'stm32f030-l293d');
});

test('a replaced Code target dialog cannot settle or close its successor', async () => {
    const {editor} = fixture();
    const first = editor.chooseCodeTarget('First', targetOptions);
    const old = editor.state.codeTargetDialog;
    const second = editor.chooseCodeTarget('Second', targetOptions);
    const current = editor.state.codeTargetDialog;
    old.finish('z80');
    assert.equal(await first, null);
    assert.equal(editor.state.codeTargetDialog, current);
    current.finish('');
    assert.equal(await second, '', 'the empty Scratch Stage option is a valid target');
});

test('an unoffered target and a target prompt opened while Code is hidden both cancel', async () => {
    const {editor} = fixture();
    const selection = editor.chooseCodeTarget('Choose a machine', targetOptions);
    editor.state.codeTargetDialog.finish('commodore64');
    assert.equal(await selection, null);
    editor.props.isVisible = false;
    assert.equal(await editor.chooseCodeTarget('Choose a machine', targetOptions), null);
    assert.equal(editor.state.codeTargetDialog, null);
});

for (const [label, invalidate] of [
    ['reselecting the original machine', editor => editor.setDevice('arduboy')],
    ['changing the active profile', editor => { editor._codeRunRoute = {...editor._codeRunRoute, profile: 'other'}; }]
]) {
    test(`${label} cancels a pending circuit removal prompt`, async () => {
        const answer = Promise.withResolvers();
        const asked = Promise.withResolvers();
        const {editor, vm, history} = fixture({confirmAsync: () => { asked.resolve(); return answer.promise; }});
        vm.runtime.circuitModel = {toJSON: () => ({parts: [{kind: 'arduboy'}]})};
        editor.applyMachineCircuit = () => assert.fail('superseded machine selection replaced the circuit');
        const pending = editor.setDevice('microbit');
        await asked.promise;
        await invalidate(editor);
        answer.resolve(true);
        await pending;
        assert.equal(editor.activeCodeMachine(), 'arduboy');
        assert.deepEqual(history, []);
    });
}

test('Stop retires a delivered Blink boot and prevents its retained image from replaying', () => {
    const f = fixture({device: 'i8086', code: 'hlt', lang: 'asm', dock: 'right'});
    f.editor.setState({busy: true, status: 'Boot pending'});
    const detail = {target: 'i8086'};
    f.editor.deliverAssembly(detail, {id: 'blink'}, 'Old Blink');
    assert.equal(detail.bootCompletion.isCurrent(), true);
    f.editor._onExplicitStopCodeRun();
    assert.equal(detail.bootCompletion.isCurrent(), false);
    assert.equal(f.window.__bwPendingMedia, undefined);
    assert.equal(f.editor.state.busy, false);
    f.editor.setState({status: 'New work'});
    detail.bootCompletion.resolve();
    assert.equal(f.editor.state.status, 'New work');
});

test('a machine change dismisses the Blink chooser and rejects its old submit callback', async () => {
    const f = fixture({device: 'i8086', code: 'hlt', lang: 'asm', dock: 'right'});
    f.editor.chooseBlinkMachine('8086', 'hlt');
    const old = f.editor.state.blinkChoice;
    await f.editor.chooseEditorMachine('z80');
    assert.equal(f.editor.state.blinkChoice, null);
    f.editor.assembleAndRun = () => assert.fail('superseded choice ran');
    f.editor.submitBlinkMachine(old);
    assert.equal(f.window.__bwPendingMedia, undefined);
});

test('a Blink chooser only runs against the original live circuit', () => {
    const f = fixture({device: 'i8086', code: 'hlt', lang: 'asm', dock: 'right'});
    f.vm.runtime.circuitModel = {};
    f.vm.runtime.circuitBoard = {};
    f.editor.chooseBlinkMachine('8086', 'hlt');
    f.vm.runtime.circuitBoard = {};
    f.editor.assembleAndRun = () => assert.fail('stale choice ran');
    f.editor.submitBlinkMachine(f.editor.state.blinkChoice);
    assert.match(f.editor.state.status, /circuit changed/i);
    assert.equal(f.editor.state.blinkChoice, null);
});

test('Stop during RISC-V line-map loading cannot switch panes or publish stale firmware', async () => {
    const entered = Promise.withResolvers(), lines = Promise.withResolvers();
    const f = fixture({device: 'riscv32', code: c, dock: 'controller',
        compile: () => ({...finished.riscv32, lineTable: {file: 'main.c', decodedLine: []}}),
        loadRiscvLineSites: () => { entered.resolve(); return lines.promise; }});
    const old = f.editor.runCOnRiscv();
    await entered.promise;
    f.editor._onExplicitStopCodeRun();
    assert.equal(f.editor.state.busy, false);
    const count = f.events.length;
    lines.resolve({lineSitesFromDecodedLines: () => []});
    await old;
    assert.equal(f.events.length, count);
    assert.equal(f.window.__bwPendingMedia, undefined);
});

test('a wired AVR sketch cannot boot after the circuit changes during compilation', async () => {
    const output = Promise.withResolvers();
    const f = fixture({device: 'attiny85', code: c, dock: 'right', compile: () => output.promise});
    const parts = [{kind: 'attiny85'}];
    f.vm.runtime.circuitModel = {toJSON: () => ({parts, wires: [{}]})};
    f.vm.runtime.circuitBoard = {parts, getParts: () => parts};
    const run = f.editor.runSketchOnAvr();
    f.vm.runtime.circuitBoard.parts = [...parts];
    output.resolve();
    await run;
    assert.match(f.editor.state.status, /circuit changed/i);
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.window.__bwPendingMedia, undefined);
});

test('DOS BASIC stops fetching the disk and skips injection when the disk body arrives late', async () => {
    const entered = Promise.withResolvers(), body = Promise.withResolvers();
    let signal, injected = false;
    const f = fixture({device: 'i8086', lang: 'basic', code: 'PRINT 42', dock: 'right',
        compile: () => finished.i8086, loadDosInjector: async () => ({injectFile: () => { injected = true; }}),
        fetch: async (_url, options) => {
            signal = options?.signal;
            return {ok: true, arrayBuffer: () => { entered.resolve(); return body.promise; }};
        }});
    const old = f.editor.runBasicOnRealDos();
    await entered.promise;
    f.editor._onExplicitStopCodeRun();
    body.resolve(new Uint8Array(32).buffer);
    await old;
    assert.equal(signal.aborted, true);
    assert.equal(injected, false);
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.window.__bwPendingMedia, undefined);
});

for (const stage of ['move a part', 'draw a new circuit']) {
    test(`Assembly Blink leaves the drawing alone when the user can ${stage} during compilation`, async () => {
        const built = Promise.withResolvers();
        const f = fixture({device: 'i8086', code: 'hlt', lang: 'asm', dock: 'right', asmFamily: '8086',
            compile: () => built.promise});
        const data = {parts: [{x: 10, y: 20}]};
        if (stage === 'move a part') f.vm.runtime.circuitModel = {toJSON: () => data};
        f.editor.prepareBlinkCircuit = () => assert.fail('would replace the edited drawing');
        const run = f.editor.assembleAndRun(blinkMachine);
        if (stage === 'move a part') data.parts[0].x++;
        else f.vm.runtime.circuitModel = {toJSON: () => data};
        built.resolve(finished.i8086);
        await run;
        assert.match(f.editor.state.status, /circuit changed/i);
        assert.equal(f.window.__bwPendingMedia, undefined);
        assert.equal(f.editor.state.busy, false);
    });
}

test('a late Blink callback cannot discard an already accepted image', () => {
    const f = fixture({device: 'i8086', code: 'hlt', lang: 'asm', dock: 'right'});
    const detail = {target: 'i8086'};
    f.editor.deliverAssembly(detail, {id: 'blink'}, 'Blink running');
    detail.bootCompletion.resolve();
    detail.bootCompletion.cancel();
    detail.bootCompletion.reject(new Error('late error'));
    assert.equal(detail.bootCompletion.isCurrent(), true);
    assert.equal(f.window.__bwPendingMedia.detail, detail);
    assert.equal(f.editor.state.status, 'Blink running');
});

test('a failed retarget preflight preserves the current editor and records a correlated diagnostic', async () => {
    const trace = [];
    const {editor, vm, history} = fixture({
        device: 'pico', lang: 'pseudocode', code: 'DEVICE PICO\nPIN lamp = GP0 OUTPUT',
        record: (area, event, fields) => trace.push({area, event, fields})
    });
    const drawing = {parts: [{id: 'pico', kind: 'pi_pico'}], wires: []};
    const board = vm.runtime.circuitModel = {toJSON: () => drawing};
    editor.lib = async () => { throw new Error('Retarget module unavailable'); };
    const source = editor.activeCode();
    await editor.setDevice('z80');
    assert.equal(editor.activeCodeMachine(), 'pico');
    assert.equal(editor.activeCode(), source);
    assert.equal(vm.runtime.circuitModel, board);
    assert.equal(history.length, 0);
    assert.match(editor.state.status, /Retarget module unavailable/);
    const started = trace.findIndex(entry => entry.event === 'machine switch started') + 1;
    assert.ok(started > 0);
    assert.deepEqual(trace.at(-1), {area: 'code', event: 'machine switch settled', fields: {operation: started, outcome: 'failed'}});
    assert.doesNotMatch(JSON.stringify(trace), /Retarget module unavailable|PIN lamp/);
});

test('declining circuit changes records cancellation and keeps the selected machine', async () => {
    const events = [];
    const {editor, vm} = fixture({device: 'pico', lang: 'c', code: c,
        confirmMachineSwitch: async () => false,
        record: (_area, event, fields) => events.push({event, fields})});
    vm.runtime.circuitModel = {toJSON: () => ({parts: [{kind: 'pi_pico'}], wires: []})};
    await editor.setDevice('microbit');
    const operation = events.findIndex(entry => entry.event === 'machine switch started') + 1;
    assert.ok(operation > 0);
    assert.equal(editor.activeCodeMachine(), 'pico');
    assert.ok(events.some(entry => entry.event === 'machine switch circuit consent requested' &&
        entry.fields.operation === operation));
    assert.deepEqual(events.at(-1), {event: 'machine switch settled', fields: {operation, outcome: 'cancelled'}});
});
