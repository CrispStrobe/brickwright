// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {CRISPBASIC_CPM_PROFILE, crispBasicEmTargets} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {circuitGalleryExample} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {codeExampleStage, crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import retroExamples, {compactLogoExamples} from '../overlay/scratch-gui/src/lib/code-example-retro.js';
import {logoEmTargets} from '../overlay/scratch-gui/src/lib/logo-compact-compiler.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {machinePseudocodeProfileFor} from '../overlay/scratch-gui/src/lib/machine-pseudocode.js';
import {CRISPBASIC_CIRCUIT_PROFILE} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

const read = file => readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${file}.jsx`,
    import.meta.url), 'utf8');
const importer = read('pseudocode-importer');
const methods = [
    'async chooseCodeExample (example, selectedMachine, circuitRequest) {',
    'allowsCodeLanguage (lang) {',
    'replaceCatalogExample (example = null) {', 'async retireStaleTrainers (machine, isCurrent = () => true) {',
    'revealCodeExampleOutput (language, source, hasBench = false, hasController = false) {',
    'async loadCatalogExample (ex, deviceOverride, {useAuthoredTarget = false} = {}) {',
    'async applyCodeExampleController (example, request) {',
    'restoreCodeExampleController (runtime, layout) {',
    'async loadExample (key, {useAuthoredTarget = false} = {}) {',
    'async restoreMachineSnapshot (snapshot, vm) {',
    'syncCodeRunRoute () {',
    'setCodeActionPreference (key, selected) {'
].map(signature => codeEditorMethod(importer, signature)).join('\n');

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

function fixture (bindings = {}) {
    const titles = [], events = [], controls = [];
    const storage = new Map();
    const window = {dispatchEvent: event => { events.push(event); return true; }};
    const Editor = codeDocumentEditorClass(importer, methods, {
        pickLocale: () => 'en', confirmAsync: async () => true, machinePseudocodeProfileFor,
        setProjectTitle: title => ({title}), resolveExampleBench: example => ({path: example.files.circuit}),
        GROUPS: [{items: [['game', 'Game']]}],
        clearControllerPanel: panel => panel.clear(),
        hasArcadeConsole: device => ['arcade', 'pybadge', 'pybadge-lc', 'samd51'].includes(device),
        setCircuitView: detail => events.push({type: 'circuit-view', detail}),
        window, CustomEvent: class { constructor(type, {detail}) { Object.assign(this, {type, detail}); } },
        localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value),
            removeItem: key => storage.delete(key)},
        ...bindings
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, dispatch: action => titles.push(action.title), isVisible: false};
    editor.state = {lang: 'pseudocode', buffers: {pseudocode: 'DEVICE Z80'},
        codeExampleLibrary: {codeExampleBasicProfile: () => null, codeExampleMachines: () => [],
            resolveCodeExampleTarget: example => example.machine}};
    editor.L = {noChips: 'Stage', stError: String};
    editor.publishGameControls = game => controls.push(game);
    editor._normDevice = id => id?.toLowerCase();
    editor.compile = async () => ({isCurrent: () => true});
    editor.stopCodeRun = () => {};
    editor.setState = (update, done) => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
        done?.();
    };
    editor.syncCodeRunRoute();
    return {editor, titles, events, controls, window};
}

for (const {codeExample} of crispLibCircuitExamples().find(example => example.id === 'crisplib-gpio').variants) {
    test(`a wired ${codeExample.language} example keeps its authored source on the Uno`, async () => {
        const {editor} = fixture({fetch: async () => ({ok: true, json: async () => ({parts: [], wires: []})})});
        editor.applyMachineCircuit = async () => {};
        editor.codeModeSupported = () => false;
        assert.equal(await editor.chooseCodeExample(codeExample, 'arduino-uno', {isCurrent: () => true}), true);
        assert.equal(editor.state.lang, codeExample.language);
        assert.equal(editor.codeDocumentSnapshot().target, 'arduino-uno');
        assert.equal(editor.codeDocumentSnapshot().code, codeExample.source);
        assert.equal(editor.codeDocumentSnapshot().runtime, 'crisplib-circuit');
        assert.equal(editor.allowsCodeLanguage(codeExample.language), true);
        editor.state.buffers[codeExample.language] += '\n';
        assert.equal(editor.codeDocumentSnapshot().code, codeExample.source + '\n');
        assert.equal(editor.codeDocumentSnapshot().runtime, 'crisplib-circuit');
    });
}

test('a CrispBASIC Circuit example reseats and rebinds the source for the selected ESP8266', async () => {
    const lesson = codeExampleStage.find(row => row.language === 'basic' && row.crispLibCircuitBench === 'pwm');
    const data = JSON.parse(readFileSync(new URL(
        `../overlay/scratch-gui/static/code-examples/${lesson.circuitPath}`, import.meta.url), 'utf8'));
    const {editor} = fixture({fetch: async () => ({ok: true, json: async () => data})});
    const applied = [];
    editor.applyMachineCircuit = async circuit => { applied.push(circuit); return () => true; };
    editor.setState({lang: 'basic', libraryTarget: 'esp8266', basicProfile: CRISPBASIC_CIRCUIT_PROFILE});
    editor.state.codeExampleLibrary.codeExampleBasicProfile = example => example.profile;
    editor.state.codeExampleLibrary.resolveCodeExampleTarget = (_example, target) => target;
    assert.equal(await editor.chooseCodeExample(lesson, 'esp8266'), true);
    assert.equal(editor.selectedBasicProfile().id, CRISPBASIC_CIRCUIT_PROFILE);
    assert.equal(editor.activeCodeMachine(), 'esp8266');
    assert.equal(editor.state.codeDocument.runtime, 'crisplib-circuit');
    assert.equal(editor.state.basicConnectCircuit, true);
    assert.equal(applied.length, 1);
    assert.ok(applied[0].parts.some(part => part.id === 'uno' && part.kind === 'esp8266'));
    assert.match(editor.state.buffers.basic, /PROCpinMode\(14,/);
});

for (const [currentProfile, attachedDosGuest, expectedProfile] of [
    ['logo-em22', false, 'logo-em22'],
    ['berkeley-dos', true, 'logo-em44']
]) {
    test(`loading a Compact Logo lesson from ${currentProfile} selects ${expectedProfile}`, async () => {
        const {editor, titles} = fixture({logoEmTargets});
        editor.setState({lang: 'logo', logoProfile: currentProfile,
            libraryProgram: attachedDosGuest ? {language: 'logo'} : null});
        const [lesson] = compactLogoExamples;
        await editor.chooseCodeExample(lesson, 'stage');
        assert.equal(editor.selectedLogoProfile(), expectedProfile);
        assert.equal(editor.activeCodeMachine(), null);
        assert.equal(editor.state.libraryProgram, null);
        assert.equal(editor.state.buffers.logo, lesson.source);
        assert.deepEqual(titles, [lesson.title.en]);
    });
}

test('loading a DOS Logo lesson from EM22 selects Berkeley Logo', async () => {
    const {editor} = fixture({logoEmTargets});
    editor.setState({lang: 'logo', logoProfile: 'logo-em22'});
    const lesson = retroExamples.find(example => example.id === 'logo-square');
    await editor.chooseCodeExample(lesson, 'i8086');
    assert.equal(editor.selectedLogoProfile(), 'berkeley-dos');
    assert.equal(editor.activeCodeMachine(), 'i8086');
    assert.equal(editor.state.buffers.logo, lesson.source);
});

test('a CrispBASIC CP/M lesson replaces the attached BBC BASIC profile without changing machines', async () => {
    const {editor} = fixture({confirmAsync: async prompt => {
        assert.match(prompt, /uses the CrispBASIC · CP\/M \(8080\) profile/);
        return true;
    }});
    const lesson = codeExampleStage.find(row => row.profile === CRISPBASIC_CPM_PROFILE);
    editor.basicProfileLabel = id => id === CRISPBASIC_CPM_PROFILE ? 'CrispBASIC · CP/M (8080)' : id;
    editor.setState({lang: 'basic', libraryTarget: 'z80', basicProfile: 'bbc',
        libraryProgram: {language: 'basic', machine: 'z80', basicProfile: {id: 'bbc'}}});
    editor.state.codeExampleLibrary.codeExampleBasicProfile = example => example.profile;
    assert.equal(await editor.chooseCodeExample(lesson, 'z80'), true);
    assert.equal(editor.selectedBasicProfile().id, CRISPBASIC_CPM_PROFILE);
    assert.equal(editor.activeCodeMachine(), 'z80');
    assert.equal(editor.state.libraryProgram, null);
    assert.equal(editor.state.buffers.basic, lesson.source);
});

test('an older machine-change confirmation cannot replace a newer example on the original machine', async () => {
    const decision = deferred();
    const {editor, titles} = fixture({confirmAsync: () => decision.promise});
    const old = editor.chooseCodeExample({id: 'old', title: 'Old', language: 'c', machine: 'i8086',
        source: 'old C'}, 'i8086');
    await editor.chooseCodeExample({id: 'new', title: 'New', language: 'pseudocode', machine: 'z80',
        source: 'DEVICE Z80\nprint "new"'}, 'z80');
    decision.resolve(true);
    await old;
    assert.deepEqual(titles, ['New']);
    assert.equal(editor.state.codeDocument.code, 'DEVICE Z80\nprint "new"');
});

test('a same-machine profile switch revokes a pending example profile confirmation', async () => {
    const decision = deferred();
    const {editor, titles} = fixture({confirmAsync: () => decision.promise});
    editor.setCodeActionPreference('run:pseudocode:z80', 'current-profile');
    const old = editor.chooseCodeExample({id: 'old', title: 'Old', language: 'pseudocode', machine: 'z80',
        runProfile: 'old-profile', source: 'DEVICE Z80\nprint "old"'}, 'z80');
    editor.setCodeActionPreference('run:pseudocode:z80', 'new-profile');
    decision.resolve(true);
    await old;
    assert.deepEqual(titles, []);
    assert.equal(editor.state.buffers.pseudocode, 'DEVICE Z80');
});

test('a failed catalog download leaves the active machine and trainer alone', async () => {
    const {editor, titles, controls} = fixture({fetch: async () => ({ok: false, status: 503})});
    editor.setState({libraryTarget: 'z80', cardiacActive: true});
    await editor.chooseCodeExample({id: 'same', title: 'Same route', machine: editor.activeCodeMachine(),
        files: {program: 'missing.bw'}});
    assert.equal(editor.state.libraryTarget, 'z80');
    assert.equal(editor.state.cardiacActive, true);
    assert.deepEqual(titles, []);
    assert.deepEqual(controls, []);
    assert.match(editor.state.status, /HTTP 503/);
});

test('a superseded catalog download cannot set its title, circuit or game controls', async () => {
    const download = deferred();
    let signal;
    const {editor, titles, events, controls} = fixture({fetch: (_url, options) => {
        signal = options.signal;
        return download.promise;
    }});
    const old = editor.loadCatalogExample({id: 'old', files: {program: 'old.bw', circuit: 'old.json'}}, 'z80');
    assert.equal(editor.state.busy, true);
    editor.setState({libraryTarget: 'pico'});
    assert.equal(signal.aborted, true);
    assert.equal(editor.state.busy, false);
    download.resolve({ok: true, text: async () => 'DEVICE Z80'});
    await old;
    assert.deepEqual(titles, []);
    assert.deepEqual(events, []);
    assert.deepEqual(controls, []);
});

for (const outcome of ['install', 'switch']) {
    test(`the catalog controller waits for the matching project compile and respects a late ${outcome}`, async () => {
        const compilation = deferred(), waiting = deferred(), loaded = deferred(), controller = deferred();
        const calls = [];
        const {editor, events} = fixture({fetch: async url => {
            calls.push(url);
            if (url.endsWith('controller.json')) { loaded.resolve(); return controller.promise; }
            return {ok: true, text: async () => 'DEVICE PICO'};
        }});
        editor.compile = () => { waiting.resolve(); return compilation.promise; };
        const ex = {id: 'part', files: {program: 'part.bw', controller: 'controller.json', circuit: 'part.json'}};
        const run = editor.loadCatalogExample(ex, 'pico');
        await waiting.promise;
        assert.deepEqual(calls, ['examples/part.bw']);
        assert.equal(events.some(event => event.type === 'bw-example-bench'), false);
        assert.equal(editor.codeDevice(), 'pico', 'the example may intentionally change its own route');
        const widgets = [];
        editor.props.vm.runtime.controllerPanel = {clear: () => widgets.push('cleared'),
            addWidget: name => { widgets.push(name); return {}; }, setMode: mode => widgets.push(mode)};
        compilation.resolve({isCurrent: () => true});
        await loaded.promise;
        const bench = events.find(event => event.type === 'bw-example-bench');
        assert.equal(bench.detail.isCurrent(), true);
        if (outcome === 'switch') editor.setState({libraryTarget: 'z80'});
        controller.resolve({ok: true, json: async () => ({widgets: [{name: 'new face'}], mode: 'play'})});
        await run;
        assert.deepEqual(widgets, outcome === 'switch' ? [] : ['cleared', 'new face', 'play']);
        assert.equal(editor.state.busy, false);
        assert.deepEqual(events.filter(event => event.type === 'circuit-view').map(event => event.detail),
            outcome === 'switch' ? [] : [{fullWidth: false, dock: 'controller'}]);
    });
}

test('Arcade examples select the console widget when loaded', async () => {
    const {editor, events} = fixture();
    await editor.chooseCodeExample({
        id: 'welcome', title: 'Welcome', machine: 'arcade', language: 'pseudocode',
        source: 'DEVICE ARCADE'
    });
    assert.deepEqual(events.filter(event => event.type === 'circuit-view').map(event => event.detail),
        [{fullWidth: true, dock: 'arcade'}]);
});

test('a bundled pin example opens the Circuit Designer after successful compilation', async () => {
    const {editor, events} = fixture();
    editor._loadBundledExamples = async () => ({'night-light': 'DEVICE STM32F030\nPIN led = PA0 OUTPUT'});
    await editor.loadExample('night-light', {useAuthoredTarget: true});
    assert.deepEqual(events.filter(event => event.type === 'circuit-view').map(event => event.detail),
        [{fullWidth: true, dock: 'off'}]);
});

test('a source pin example prepares its circuit declarations before revealing the designer', async () => {
    const {editor, events, titles} = fixture();
    editor.compile = async options => {
        assert.deepEqual(options, {preserveHistory: true});
        assert.match(editor.state.codeDocument.code, /PIN led = PA0 OUTPUT/);
        assert.equal(events.some(event => event.type === 'circuit-view'), false);
        return {isCurrent: () => true};
    };
    await editor.chooseCodeExample({
        id: 'night-light', title: 'Night light', machine: 'stm32f030', language: 'pseudocode',
        source: 'DEVICE STM32F030\nPIN led = PA0 OUTPUT'
    });
    assert.deepEqual(events.filter(event => event.type === 'circuit-view').map(event => event.detail),
        [{fullWidth: true, dock: 'off'}]);
    assert.deepEqual(titles, ['Night light']);
});

test('a stage-only source example keeps its current right pane', async () => {
    const {editor, events} = fixture();
    await editor.chooseCodeExample({id: 'hello', title: 'Hello', language: 'pseudocode', machine: 'z80',
        source: 'DEVICE Z80\nprint "hello"'}, 'z80');
    assert.equal(events.some(event => event.type === 'circuit-view'), false);
});

test('a delayed bundled example does not replace a newer catalog selection', async () => {
    const bundle = deferred();
    const {editor, titles, controls} = fixture({fetch: async () => ({ok: true, text: async () => 'DEVICE Z80\nprint "catalog"'})});
    editor._loadBundledExamples = () => bundle.promise;
    const old = editor.loadExample('game');
    await editor.loadCatalogExample({id: 'catalog', files: {program: 'catalog.bw'}}, 'z80');
    bundle.resolve({game: 'print "game"'});
    await old;
    assert.deepEqual(titles, ['catalog']);
    assert.deepEqual(controls, [null]);
    assert.match(editor.state.buffers.pseudocode, /catalog/);
});

test('machine history restores a parked CP1 circuit without selecting it', async () => {
    const {editor} = fixture();
    editor.publishAppliedDevice = () => {};
    const data = {parts: [{id: 'parked', kind: 'kosmos-cp1'}], wires: []};
    const loaded = [];
    editor.applyMachineCircuit = async (circuit, options) => { loaded.push({circuit, syncTrainer: options.syncTrainer}); };
    await editor.restoreMachineSnapshot({editor: {lang: 'pseudocode', buffers: {pseudocode: 'DEVICE Z80'},
        cp1Active: false}, circuit: data, stc: {device: 'z80'}}, editor.props.vm);
    assert.deepEqual(loaded, [{circuit: data, syncTrainer: false}]);
    assert.equal(editor.state.cp1Active, false);
});

test('machine history skips a delayed circuit after the editor moves to another route', async () => {
    const ready = deferred(), circuit = deferred();
    const {editor, titles} = fixture();
    editor.applyMachineCircuit = (_data, options) => { ready.resolve(options); return circuit.promise; };
    const vm = editor.props.vm;
    const snapshot = {editor: {lang: 'pseudocode', buffers: {pseudocode: 'DEVICE I8086'}},
        circuit: {parts: []}, title: 'Old machine', stc: {device: 'i8086'}};
    const old = editor.restoreMachineSnapshot(snapshot, vm);
    const {isCurrent} = await ready.promise;
    editor.setState({libraryTarget: 'pico', status: 'Pico ready'});
    assert.equal(isCurrent(), false);
    circuit.resolve();
    await old;
    assert.deepEqual(titles, []);
    assert.equal(editor.state.status, 'Pico ready');
    assert.equal(vm.runtime.stc, undefined);
});

test('the Circuit bench handler refuses a delayed replacement from an earlier request', async () => {
    const source = read('circuit-tab');
    const methods = source.slice(source.indexOf('        this._benchHandler ='),
        source.indexOf("        window.addEventListener('bw-example-bench'"));
    const old = deferred(), patches = [];
    let retired = 0;
    const install = new Function('fetch', 'normalizeDeviceId', 'window', methods);
    const circuit = {_markReactUpdate () {}, setState: update => {
        const patch = typeof update === 'function' ? update({}) : update;
        if (patch) patches.push(patch);
    }, retireCircuitDebugger () { retired++; }, _firmwareCircuitRequest: {}};
    const data = id => ({ok: true, json: async () => ({parts: [{id}], wires: []})});
    install.call(circuit, url => url.endsWith('old.json') ? old.promise : data('new'), value => value, {});
    const earlier = circuit._benchHandler({detail: {benchPath: 'old.json', device: 'z80'}});
    await circuit._benchHandler({detail: {benchPath: 'new.json', device: 'pico'}});
    old.resolve(data('old'));
    await earlier;
    assert.deepEqual(patches.map(patch => patch.circuitData.parts[0].id), ['new']);
    assert.equal(retired, 1);
    assert.equal(circuit._firmwareCircuitRequest, null);
});

test('a late Circuit gallery confirmation cannot start loading a superseded project', async () => {
    const source = read('circuit-tab');
    const loadExample = codeEditorMethod(source, 'async loadExample (ex, opts) {');
    const earlier = deferred(), later = deferred();
    const dialogs = [earlier, later], retrievals = [];
    const Gallery = new Function('confirmAsync', 'normalizeDeviceId', 'navigator', 'fetch', 'circuitGalleryExample',
        `return class { ${loadExample} };`)(() => dialogs.shift().promise, value => value,
        {language: 'en'}, url => retrievals.push(url), circuitGalleryExample);
    const gallery = new Gallery();
    const old = gallery.loadExample({id: 'old', files: {program: 'old.bw', circuit: 'old.json'}});
    const next = gallery.loadExample({id: 'new', files: {program: 'new.bw', circuit: 'new.json'}});
    gallery.state = {loadingExample: 'superseded load'};
    gallery.setState = patch => Object.assign(gallery.state, patch);
    later.resolve(false);
    assert.deepEqual(await next, {ok: false, cancelled: true});
    earlier.resolve(true);
    assert.deepEqual(await old, {ok: false, cancelled: true});
    assert.equal(gallery.state.loadingExample, null);
    assert.deepEqual(retrievals, []);
});

test('a wired example is cancelled if Code switches routes before Circuit reads its board', async () => {
    const loadExample = codeEditorMethod(read('circuit-tab'), 'async loadExample (ex, opts) {');
    const download = deferred(), waiting = deferred();
    const Gallery = new Function('confirmAsync', 'normalizeDeviceId', 'navigator', 'fetch', 'circuitGalleryExample',
        `return class { ${loadExample} };`)(async () => true, value => value, {language: 'en'},
        () => { waiting.resolve(); return download.promise; }, circuitGalleryExample);
    const gallery = new Gallery();
    const changes = [];
    gallery.setState = patch => changes.push(patch);
    let codeRouteCurrent = true;
    const run = gallery.loadExample({id: 'wired', files: {program: 'wired.bw', circuit: 'wired.json', rom: 'wired.bin'}},
        {canStart: () => codeRouteCurrent});
    await waiting.promise;
    codeRouteCurrent = false;
    download.resolve({ok: true, json: async () => ({parts: [], wires: []})});
    assert.deepEqual(await run, {ok: false, cancelled: true});
    assert.deepEqual(changes, [{loadingExample: 'wired', examplesError: null}, {loadingExample: null}]);
});

for (const target of crispBasicEmTargets) {
    const runProfile = `bw-basic-${target}-compiled-run`;
    test(`a regular BASIC example leaves the ${target} Run action`, async () => {
        const {editor} = fixture();
        editor.setState(editor.authoredCodeState('basic', 'PRINT ;42', null));
        editor.setCodeActionPreference('run:basic:', runProfile);
        const source = 'PRINT 1.5';
        await editor.chooseCodeExample({id: 'fraction', title: 'Print a fraction', language: 'basic', source}, null);
        assert.equal(editor.state.codeDocument.code, source);
        assert.equal(editor.codeActionPreference('run:basic:'), 'bw-basic-run');
    });

    test(`a compiled ${target} example leaves the wired BASIC route for In-app`, async () => {
        const prompts = [];
        const {editor} = fixture({confirmAsync: async prompt => { prompts.push(prompt); return true; }});
        editor.setState(editor.authoredCodeState('basic', 'PRINT 1.5', 'z80'));
        editor.selectedBasicProfile = () => ({id: 'crispbasic', browser: true});
        editor.state.codeExampleLibrary.codeExampleBasicProfile = () => 'crispbasic';
        editor.state.codeExampleLibrary.resolveCodeExampleTarget = () => null;
        const source = '10 PRINT ;42\n20 END\n';
        assert.equal(editor.activeCodeMachine(), 'z80');
        await editor.chooseCodeExample({id: target, title: target, language: 'basic', runProfile, source}, null);
        assert.match(prompts[0], /switch from/);
        assert.equal(editor.activeCodeMachine(), null);
        assert.equal(editor.state.codeDocument.code, source);
        assert.equal(editor.codeActionPreference('run:basic:'), runProfile);
    });
}

test('loading an EM22 example keeps the separate EM44 BASIC draft', async () => {
    const {editor} = fixture();
    const em44Draft = '10 PRINT "EM44 draft"';
    const em22Example = '10 PRINT "EM22 example"';
    editor.setState({...editor.authoredCodeState('basic', '', null), basicProfile: 'crispbasic-em22'});
    editor.setState(state => ({buffers: {...state.buffers, 'crispbasic-em44': em44Draft}}));
    editor.selectedBasicProfile = () => ({id: 'crispbasic-em22'});
    editor.state.codeExampleLibrary.codeExampleBasicProfile = example => example.profile;
    editor.state.codeExampleLibrary.resolveCodeExampleTarget = () => null;
    await editor.chooseCodeExample({
        id: 'em22', title: 'EM22', language: 'basic', profile: 'crispbasic-em22', source: em22Example
    }, 'stage');
    assert.equal(editor.state.codeDocument.code, em22Example);
    assert.equal(editor.state.buffers['crispbasic-em22'], em22Example);
    assert.equal(editor.state.buffers['crispbasic-em44'], em44Draft);
});
