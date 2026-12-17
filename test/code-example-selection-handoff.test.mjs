// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {CRISPBASIC_CPM_PROFILE, crispBasicEmTargets} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {circuitGalleryExample, isAtmega328pCircuitFirmware, fetchExampleBench, requestExampleHandoff} from '../overlay/scratch-gui/src/lib/example-bench.js';
import * as codeExampleLibrary from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {codeExampleStage, crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import retroExamples, {compactLogoExamples} from '../overlay/scratch-gui/src/lib/code-example-retro.js';
import {logoEmTargets} from '../overlay/scratch-gui/src/lib/logo-compact-compiler.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {machinePseudocodeProfileFor} from '../overlay/scratch-gui/src/lib/machine-pseudocode.js';
import {CRISPBASIC_CIRCUIT_PROFILE} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {CP1_WORKSPACE_KEY, cp1WorkspaceWithSource, readCp1Workspace} from '../overlay/scratch-gui/src/lib/cp1-project.js';
import {CARDIAC_WORKSPACE_KEY, createCardiacWorkspace, serializeCardiacWorkspace}
    from '../overlay/scratch-gui/src/lib/cardiac-project.js';
import {confirmTrainerDraftReplacement} from '../overlay/scratch-gui/src/lib/trainer-draft-replacement.js';
import {deliverTrainerExample} from '../overlay/scratch-gui/src/lib/trainer-example-input.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const read = file => readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${file}.jsx`,
    import.meta.url), 'utf8');
const importer = readPseudocodeImporterSource();
const {codeExampleMachines, resolveCodeExampleTarget} = codeExampleLibrary;
const methods = [
    'activeCode () {',
    'loadCatalog () {',
    'async runViaBlocksOnDevice () {',
    '_publishControlsFor (source) {',
    'async chooseCodeExample (example, selectedMachine, circuitRequest, fromPicker = false) {',
    'async openTrainerCodeExample (example, {isCurrent, signal, galleryRequest, onBench}) {',
    'allowsCodeLanguage (lang) {',
    'replaceCatalogExample (example = null) {', 'async retireStaleTrainers (machine, isCurrent = () => true) {',
    'revealCodeExampleOutput (language, source, hasBench = false, hasController = false, idle = null) {',
    'async loadCatalogExample (ex, deviceOverride, options = {}) {',
    'async applyCodeExampleController (example, request) {',
    'restoreCodeExampleController (runtime, layout) {',
    'async loadExample (key, options = {}) {',
    'async restoreMachineSnapshot (snapshot, vm) {',
    'syncCodeRunRoute () {',
    'setCodeActionPreference (key, selected) {',
    'cancelCatalogPick () {'
].map(signature => codeEditorMethod(importer, signature)).join('\n');

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

function fixture (bindings = {}) {
    const titles = [], events = [], controls = [];
    const storage = new Map();
    const window = {dispatchEvent: event => {
        events.push(event);
        if (event.type === 'bw-example-bench') {
            event.detail.onResult({ok: true});
            return false;
        }
        return true;
    }};
    const Editor = codeDocumentEditorClass(importer, methods, {
        fetchExampleBench, requestExampleHandoff,
        pickLocale: () => 'en', confirmAsync: async () => true, machinePseudocodeProfileFor,
        setProjectTitle: title => ({title}), resolveExampleBench: example => ({path: example.files.circuit}),
        GROUPS: [{items: [['game', 'Game']]}],
        clearControllerPanel: panel => panel.clear(),
        CP1_WORKSPACE_KEY, cp1WorkspaceWithSource, readCp1Workspace,
        CARDIAC_WORKSPACE_KEY, createCardiacWorkspace, serializeCardiacWorkspace, confirmTrainerDraftReplacement,
        hasArcadeConsole: device => ['arcade', 'pybadge', 'pybadge-lc', 'samd51'].includes(device),
        setCircuitView: detail => events.push({type: 'circuit-view', detail}),
        window, CustomEvent: class { constructor(type, {detail} = {}) { Object.assign(this, {type, detail}); } },
        localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value),
            removeItem: key => storage.delete(key)},
        ...bindings
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, dispatch: action => titles.push(action.title), isVisible: false};
    editor.state = {lang: 'pseudocode', buffers: {pseudocode: 'DEVICE Z80'},
        codeExampleLibrary: {codeExampleAcceptsTarget: codeExampleLibrary.codeExampleAcceptsTarget, codeExampleBasicProfile: () => null, codeExampleMachines: () => [],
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
    return {editor, titles, events, controls, window, storage};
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

test('all Electron Starter selections preserve the exact source used by Open and play', async () => {
    const library = await import('../overlay/scratch-gui/src/lib/code-example-library.js');
    const {editor} = fixture();
    editor.basicProfileLabel = id => id;
    editor.setState({lang: 'basic', basicProfile: 'electron6502', libraryTarget: null, codeExampleLibrary: library});
    const lessons = library.examplesForCode.filter(item => item.id.startsWith('basic-electron6502-starter-'));
    assert.equal(lessons.length, 76);
    for (const lesson of lessons) {
        assert.equal(await editor.chooseCodeExample(lesson, 'stage'), true, lesson.id);
        assert.equal(editor.selectedBasicProfile().id, 'electron6502');
        // A whitespace change here would disable the live launcher for a pristine draft.
        assert.equal(editor.activeCode(), lesson.source, lesson.id);
        assert.equal(editor.state.assemblyExampleInput.value, lesson.assemblyInput, lesson.id);
    }
});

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
    assert.match(editor.state.buffers.basic, /FNCircuitGpioOutput\(14\)/);
    assert.match(editor.state.buffers.basic, /FNCircuitLedPulse\(14,/);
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

test('cancelling the Circuit handoff aborts a catalog download delegated to Code', async () => {
    const caller = new AbortController();
    let downloadSignal;
    const {editor, titles, events} = fixture({fetch: (_url, {signal}) => {
        downloadSignal = signal;
        return new Promise((resolve, reject) => {
            signal.addEventListener('abort', () => reject(signal.reason), {once: true});
        });
    }});
    const loading = editor.chooseCodeExample({id: 'catalog', machine: 'z80', files: {program: 'catalog.bw'}},
        'z80', {signal: caller.signal, isCurrent: () => !caller.signal.aborted});
    assert.equal(editor.state.busy, true);
    caller.abort();
    assert.equal(downloadSignal?.aborted, true);
    assert.equal(await loading, undefined);
    assert.equal(editor.state.busy, false);
    assert.deepEqual(titles, []);
    assert.deepEqual(events, []);
});

for (const bundled of [false, true]) {
    test(`a delegated ${bundled ? 'bundled' : 'catalog'} selection keeps the Circuit owner and reports success`, async () => {
        const download = deferred();
        const {editor, titles} = fixture({fetch: () => download.promise});
        editor._loadBundledExamples = () => download.promise;
        const example = bundled ? {id: 'game', origin: 'bundled', machine: 'z80'} :
            {id: 'catalog', machine: 'z80', files: {program: 'catalog.bw'}};
        let current = true;
        const ownership = {isCurrent: () => current};
        const reply = bundled ? {game: 'DEVICE Z80\nprint "game"'} :
            {ok: true, text: async () => 'DEVICE Z80\nprint "catalog"'};
        const stale = editor.chooseCodeExample(example, 'z80', ownership);
        current = false;
        download.resolve(reply);
        assert.equal(await stale, undefined);
        assert.deepEqual(titles, []);

        current = true;
        assert.equal(await editor.chooseCodeExample(example, 'z80', ownership), true);
        assert.deepEqual(titles, [bundled ? 'Game' : 'catalog']);
    });
}

test('cancelling a Code catalog selection aborts its wired Circuit handoff', async () => {
    const caller = new AbortController();
    const handoff = deferred();
    const {editor, titles} = fixture({
        fetch: async () => ({ok: true, text: async () => 'DEVICE EATER6502'}),
        window: {dispatchEvent: event => {
            assert.equal(event.type, 'bw-open-wired-machine-example');
            const {signal, complete} = event.detail;
            signal?.addEventListener('abort', () => complete({ok: false, cancelled: true}), {once: true});
            handoff.resolve(event.detail);
            return false;
        }}
    });
    const example = {id: 'wired-6502', machine: 'eater6502', files: {
        program: 'example.bw', rom: 'example.bin', circuit: 'example.json'
    }};
    const loading = editor.chooseCodeExample(example, 'eater6502',
        {signal: caller.signal, isCurrent: () => !caller.signal.aborted});
    const detail = await Promise.race([handoff.promise, loading.then(() => assert.fail('wired handoff did not start'))]);
    caller.abort();
    assert.equal(detail.signal?.aborted, true);
    assert.equal(await loading, false);
    assert.equal(editor.state.busy, false);
    assert.deepEqual(titles, []);
});

for (const outcome of ['cold', 'switch', 'cancel']) {
    test(`a CP1 example preserves launch ownership for a ${outcome} request`, async () => {
        const caller = new AbortController();
        const bench = deferred();
        const sources = [];
        const browser = {dispatchEvent(event) {
            if (event.type === 'bw-start-journey') { bench.resolve(event.detail); return false; }
            if (event.type === 'bw-cp1-source-load') {
                sources.push(event.detail.source);
                assert.equal(JSON.parse(storage.get(CP1_WORKSPACE_KEY)).source, event.detail.source);
            }
            return true;
        }};
        const {editor, titles, storage} = fixture({window: browser});
        const previous = cp1WorkspaceWithSource(null, {source: 'Previous draft', expansion: true, clockHz: 4000000});
        previous.rom = {sha256: 'a'.repeat(64), byteLength: 2048};
        storage.set(CP1_WORKSPACE_KEY, JSON.stringify(previous));
        if (outcome === 'switch') editor.setState({cardiacActive: true});
        const galleryRequest = {};
        const result = editor.chooseCodeExample({
            id: 'double', title: 'Double', language: 'cp1', machine: 'kosmos-cp1', source: 'LDA value'
        }, 'kosmos-cp1', {signal: caller.signal, galleryRequest, isCurrent: () => !caller.signal.aborted});
        const handoff = await Promise.race([bench.promise, result.then(() => assert.fail('trainer bench did not start'))]);
        assert.equal(handoff.exampleId, 'cp1-first-display');
        assert.equal(handoff.galleryRequest, galleryRequest);
        assert.equal(handoff.keepCp1Draft, true);
        const cancel = outcome === 'cancel';
        if (cancel) caller.abort();
        else {
            if (outcome === 'switch') {
                editor.setState({cardiacActive: false});
                assert.equal(handoff.isCurrent(), true);
            }
            editor.setState({cp1Active: true});
        }
        assert.equal(handoff.signal.aborted, cancel);
        handoff.onResult({ok: true});
        assert.equal(await result, cancel ? undefined : true);
        assert.deepEqual(sources, cancel ? [] : ['LDA value']);
        assert.deepEqual(titles, cancel ? [] : ['Double']);
        assert.deepEqual(JSON.parse(storage.get(CP1_WORKSPACE_KEY)), {
            ...previous, source: cancel ? previous.source : 'LDA value'
        });
    });
}

for (const language of ['kim1', 'microtronic']) {
    for (const cancelled of [false, true]) {
        test(`a late ${language} panel ${cancelled ? 'ignores a cancelled' : 'receives the current'} listing once`, async t => {
            const enqueued = deferred();
            const part = {id: 'trainer', kind: language === 'kim1' ? 'kim-1' : 'busch-microtronic'};
            const other = {id: 'first', kind: part.kind};
            const parts = [other, part];
            const board = {getParts: () => parts};
            const {editor, titles} = fixture();
            editor.props.vm.runtime = {circuitBoard: board, circuitModel: {getPart: id => parts.find(item => item.id === id)}};
            editor.syncCodeRunRoute();
            editor.state.kim1PartId = part.id;
            editor.state.microtronicPartId = part.id;
            editor.selectKim1 = () => editor.setState({kim1Active: true});
            editor.selectMicrotronic = ({detail}) => {
                editor.setState({microtronicActive: true, microtronicPartId: detail.partId});
                return true;
            };
            const apply = editor.setState;
            editor.setState = (patch, done) => {
                apply(patch, done);
                if (editor.state.trainerExampleRequest) enqueued.resolve(editor.state.trainerExampleRequest);
            };
            const result = editor.chooseCodeExample({id: 'trainer-program', machine: language, language, source: '01'},
                language);
            const request = await Promise.race([enqueued.promise, result.then(() => assert.fail('trainer source was not queued'))]);
            const extension = language === 'kim1' ? 'kim' : 'mic';
            const target = {machine: language, extension, board, part};
            const files = [];
            const input = {
                dispatchEvent (event) {
                    assert.equal(event.type, 'change');
                    files.push(this.files[0]);
                }
            };
            const root = {querySelector: () => input};
            const original = Object.getOwnPropertyDescriptor(globalThis, 'DataTransfer');
            Object.defineProperty(globalThis, 'DataTransfer', {configurable: true, value: class {
                files = [];
                items = {add: file => this.files.push(file)};
            }});
            t.after(() => {
                if (original) Object.defineProperty(globalThis, 'DataTransfer', original);
                else delete globalThis.DataTransfer;
            });
            try {
                assert.equal(request.partId, part.id);
                deliverTrainerExample(root, request, {...target, part: other});
                deliverTrainerExample(root, request, {...target, part: {id: part.id}});
                deliverTrainerExample(root, request, {...target, board: {}});
                assert.deepEqual(files, []);
                if (cancelled) editor.setState({kim1Active: false, microtronicActive: false});
                deliverTrainerExample(root, request, target);
                deliverTrainerExample(root, request, target);
                assert.equal(await result, cancelled ? undefined : true);
                assert.deepEqual(titles, cancelled ? [] : ['trainer-program']);
                assert.equal(editor.state.trainerExampleRequest, null);
                assert.equal(files.length, cancelled ? 0 : 1);
                if (!cancelled) {
                    assert.equal(files[0].name, `trainer-program.${extension}`);
                    assert.equal(await files[0].text(), '01');
                }
            } finally { request.complete(false); }
        });
    }
}

test('a late CARDIAC activation cannot publish a listing after another Code example starts', async () => {
    const opening = deferred(), started = deferred();
    const {editor, events, titles, storage} = fixture();
    editor.openCardiacLanguage = () => { started.resolve(); return opening.promise; };
    const old = editor.chooseCodeExample({id: 'old', machine: 'cardiac', language: 'cardiac', source: '000'},
        'cardiac');
    await Promise.race([started.promise, old.then(() => assert.fail('CARDIAC did not start'))]);
    await editor.chooseCodeExample({id: 'new', title: 'New', machine: 'z80', language: 'pseudocode', source: 'DEVICE Z80'},
        'z80');
    opening.resolve();
    await old;
    assert.deepEqual(titles, ['New']);
    assert.ok(!events.some(event => event.type === 'bw-cardiac-source-load'));
    assert.equal(storage.has(CARDIAC_WORKSPACE_KEY), false);
});

test('a CARDIAC listing and deck are available before the lazy host sees the source event', async () => {
    const example = {id: 'deck-demo', machine: 'cardiac', language: 'cardiac',
        source: 'ORG 01\nHRS', inputDeck: '042\n'};
    const browser = {dispatchEvent(event) {
        assert.equal(event.type, 'bw-cardiac-source-load');
        assert.equal(event.detail.exampleId, example.id);
        assert.deepEqual(JSON.parse(storage.get(CARDIAC_WORKSPACE_KEY)),
            createCardiacWorkspace(example.source, example.inputDeck));
        return true;
    }};
    const {editor, storage, titles} = fixture({window: browser});
    editor.openCardiacLanguage = async () => editor.setState({cardiacActive: true});
    assert.equal(await editor.chooseCodeExample(example, 'cardiac'), true);
    assert.deepEqual(titles, [example.id]);
});

for (const language of ['cp1', 'cardiac']) {
    test(`cancelling the ${language} draft confirmation preserves its source and deck`, async () => {
        const machine = language === 'cp1' ? 'kosmos-cp1' : 'cardiac';
        const prompts = [];
        const {editor, storage, titles, window, events} = fixture({confirmAsync: async prompt => {
            prompts.push(prompt);
            return false;
        }});
        editor.setState(language === 'cp1' ? {cp1Active: true} : {cardiacActive: true});
        window.__bwMachineExtracted = {kind: language};
        const key = language === 'cp1' ? CP1_WORKSPACE_KEY : CARDIAC_WORKSPACE_KEY;
        const previous = language === 'cp1' ? cp1WorkspaceWithSource(null, {source: 'My draft'}) :
            createCardiacWorkspace('My draft', '042');
        storage.set(key, JSON.stringify(previous));
        editor.openCardiacLanguage = () => assert.fail('cancelled example activated CARDIAC');
        assert.equal(await editor.chooseCodeExample({id: 'replace', machine, language, source: 'Example'}, machine), undefined);
        assert.deepEqual(prompts, ['Replace the current trainer draft with this example?']);
        assert.deepEqual(JSON.parse(storage.get(key)), previous);
        assert.deepEqual(titles, []);
        assert.deepEqual(events, []);
    });
}

test('a KIM-1 example picked on the stage survives its bench deselecting the trainer while it attaches', async () => {
    // Browser sequence (matrix harness, Dec 10): the bench load selects the
    // KIM-1, the new board's first board-ready has no KIM-1 part and
    // deselects it, then the next one selects it again.
    const bench = deferred();
    const enqueued = deferred();
    const browser = {dispatchEvent (event) {
        if (event.type === 'bw-start-journey') { bench.resolve(event.detail); return false; }
        return true;
    }};
    const {editor} = fixture({window: browser});
    const part = {id: 'kim', kind: 'kim-1'};
    editor.selectKim1 = ({detail}) => editor.setState({kim1PartId: detail.partId, kim1Active: true});
    const apply = editor.setState;
    editor.setState = (patch, done) => {
        apply(patch, done);
        if (editor.state.trainerExampleRequest) enqueued.resolve(editor.state.trainerExampleRequest);
    };
    const result = editor.chooseCodeExample({id: 'kim1-starter-memory', machine: 'kim1', language: 'kim1',
        source: '0200: A9 2A 85 10 00'}, 'kim1');
    const handoff = await Promise.race([bench.promise, result.then(() => assert.fail('the KIM-1 bench did not start'))]);
    assert.equal(handoff.exampleId, 'kim1-wired-io');
    editor.props.vm.runtime = {circuitBoard: {getParts: () => [part]}, circuitModel: {getPart: id => id === part.id ? part : null}};
    editor.setState({kim1PartId: part.id, kim1Active: true});
    editor.setState({kim1PartId: null, kim1Active: false});
    assert.equal(handoff.isCurrent(), true, 'the bench\'s own deselect does not disown the pick');
    editor.setState({kim1PartId: part.id, kim1Active: true, buffers: {pseudocode: 'DEVICE KIM1'}});
    handoff.onResult({ok: true});
    const request = await Promise.race([enqueued.promise, result.then(() => assert.fail('the KIM-1 source was not queued'))]);
    assert.equal(request.partId, part.id);
    assert.equal(request.source, '0200: A9 2A 85 10 00');
    request.complete(false);
    assert.equal(await result, undefined);
});

test('a trainer example cannot replace an edit made while the replacement prompt waits', async () => {
    const prompt = deferred();
    const opened = deferred();
    const {editor, storage, titles} = fixture({confirmAsync: () => { opened.resolve(); return prompt.promise; }});
    editor.setState({cardiacActive: true});
    editor.openCardiacLanguage = () => assert.fail('stale confirmation activated CARDIAC');
    storage.set(CARDIAC_WORKSPACE_KEY, serializeCardiacWorkspace(createCardiacWorkspace('Before prompt')));
    const pending = editor.chooseCodeExample({id: 'replace', machine: 'cardiac', language: 'cardiac', source: 'Example'},
        'cardiac');
    await Promise.race([opened.promise, pending.then(() => assert.fail('the draft was not confirmed'))]);
    const edited = serializeCardiacWorkspace(createCardiacWorkspace('While prompt was open'));
    storage.set(CARDIAC_WORKSPACE_KEY, edited);
    prompt.resolve(true);
    assert.equal(await pending, undefined);
    assert.equal(storage.get(CARDIAC_WORKSPACE_KEY), edited);
    assert.deepEqual(titles, []);
});

for (const outcome of ['install', 'switch']) {
    test(`the catalog controller waits for the matching project compile and respects a late ${outcome}`, async () => {
        const compilation = deferred(), waiting = deferred(), loaded = deferred(), controller = deferred();
        const calls = [];
        const {editor, events} = fixture({fetch: async url => {
            calls.push(url);
            if (url.endsWith('controller.json')) { loaded.resolve(); return controller.promise; }
            if (url.endsWith('part.json')) return {ok: true, json: async () => ({parts: [], wires: []})};
            return {ok: true, text: async () => 'DEVICE PICO'};
        }});
        editor.compile = () => { waiting.resolve(); return compilation.promise; };
        const ex = {id: 'part', files: {program: 'part.bw', controller: 'controller.json', circuit: 'part.json'}};
        const run = editor.loadCatalogExample(ex, 'pico');
        await waiting.promise;
        assert.deepEqual(calls, ['examples/part.bw', 'examples/part.json']);
        assert.equal(events.some(event => event.type === 'bw-example-bench'), false);
        assert.equal(editor.codeDevice(), 'pico', 'the example may intentionally change its own route');
        const widgets = [];
        editor.props.vm.runtime.controllerPanel = {getWidgets: () => [], getWidgetNames: () => [],
            addWidget: name => { widgets.push(name); return {}; }, setMode: mode => widgets.push(mode)};
        compilation.resolve({isCurrent: () => true});
        await loaded.promise;
        const bench = events.find(event => event.type === 'bw-example-bench');
        assert.equal(bench.detail.isCurrent(), true);
        if (outcome === 'switch') editor.setState({libraryTarget: 'z80'});
        controller.resolve({ok: true, json: async () => ({widgets: [{name: 'new face', type: 'text'}], mode: 'play'})});
        await run;
        assert.deepEqual(widgets, outcome === 'switch' ? [] : ['edit', 'new face', 'play']);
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

test('a machine example with no circuit, controller or stage closes the right pane', async () => {
    const {editor, events} = fixture();
    await editor.chooseCodeExample({id: 'hello', title: 'Hello', language: 'pseudocode', machine: 'z80',
        source: 'DEVICE Z80\nprint "hello"'}, 'z80');
    assert.deepEqual(events.filter(event => event.type === 'circuit-view').map(event => event.detail),
        [{fullWidth: false, dock: 'off', rightPaneVisible: false}]);
});

test('a stage example with no circuit keeps the right pane, without circuit or instruments', async () => {
    const {editor, events} = fixture();
    await editor.chooseCodeExample({id: 'cat', title: 'Cat', language: 'pseudocode', machine: null,
        source: 'WHEN flag clicked:\n  say "hi"'}, null);
    assert.deepEqual(events.filter(event => event.type === 'circuit-view').map(event => event.detail),
        // f43b94ca8: an idle stage example docks the Scratch stage on top, so Run shows it.
        [{fullWidth: false, dock: 'top', rightPaneVisible: true}]);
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
    const install = new Function('fetchExampleBench', 'normalizeDeviceId', 'window', methods);
    const runtime = {};
    const circuit = {props: {vm: {runtime}}, state: {}, load: async () => {},
        _markReactUpdate () {}, _Circuit: {fromJSON: data => ({data, board: {engine: true}})},
        setState: (update, done) => {
            const patch = typeof update === 'function' ? update(circuit.state) : update;
            if (patch) { patches.push(patch); Object.assign(circuit.state, patch); }
            done?.();
        }, retireCircuitDebugger () { retired++; }, _firmwareCircuitRequest: {}};
    const data = id => ({parts: [{id}], wires: []});
    install.call(circuit, url => url === 'old.json' ? old.promise : data('new'), value => value, {dispatchEvent() {}});
    const earlier = circuit._benchHandler({detail: {benchPath: 'old.json', device: 'z80'}});
    await circuit._benchHandler({detail: {benchPath: 'new.json', device: 'pico'}});
    old.resolve(data('old'));
    await earlier;
    assert.deepEqual(patches.map(patch => patch.circuitData.parts[0].id), ['new']);
    assert.equal(retired, 1);
    assert.equal(runtime.circuitModel.data.parts[0].id, 'new');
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
        'isAtmega328pCircuitFirmware', `return class { ${loadExample} };`)(
        async () => true, value => value, {language: 'en'}, () => {
            waiting.resolve();
            return download.promise;
        }, circuitGalleryExample, isAtmega328pCircuitFirmware);
    const gallery = new Gallery();
    const changes = [];
    gallery.setState = patch => changes.push(patch);
    let codeRouteCurrent = true;
    const run = gallery.loadExample({id: 'wired', files: {program: 'wired.bw', circuit: 'wired.json', rom: 'wired.bin'}},
        {canStart: () => codeRouteCurrent});
    await Promise.race([
        waiting.promise,
        run.then(result => assert.fail(`Circuit loader returned before fetching the board: ${JSON.stringify(result)}`))
    ]);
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

test('an invalid CARDIAC lesson leaves the active machine selected', async () => {
    const {editor, events, storage} = fixture();
    editor.openCardiacLanguage = () => assert.fail('invalid lesson activated CARDIAC');
    await assert.rejects(editor.openTrainerCodeExample({language: 'cardiac', source: 'HRS', inputDeck: '1'.repeat(32769)},
        {isCurrent: () => true}), /Input deck must be text of at most 32 KB/);
    assert.deepEqual(events, []);
    assert.equal(storage.has(CARDIAC_WORKSPACE_KEY), false);
});

test('concurrent catalog opens share one validated fetch and can retry a malformed response', async () => {
    let count = 0;
    const {editor} = fixture({fetch: async () => {
        const response = ++count === 1 ? {examples: null} :
            {examples: [null, {}, {id: 'wired', files: {circuit: 'wired.json'}}]};
        return {ok: true, json: async () => response};
    }});
    const first = editor.loadCatalog();
    assert.equal(editor.loadCatalog(), first);
    assert.equal(await first, null);
    assert.match(editor.state.catalogError, /Invalid example catalog/);
    const entries = await editor.loadCatalog();
    assert.deepEqual(entries.map(row => row.id), ['wired']);
    assert.equal(editor.state.catalogError, null);
    assert.equal(count, 2);
});

test('a missing bench leaves the current example source and title in place', async () => {
    let count = 0;
    const {editor, titles, events} = fixture({fetch: async () => ++count === 1 ?
        {ok: true, text: async () => 'DEVICE Z80\nprint "new"'} : {ok: false, status: 404}});
    const source = editor.state.buffers.pseudocode;
    const result = await editor.loadCatalogExample({id: 'incomplete', files: {program: 'new.bw', circuit: 'missing.json'}}, 'z80');
    assert.equal(result, undefined);
    assert.equal(editor.state.buffers.pseudocode, source);
    assert.deepEqual(titles, []);
    assert.deepEqual(events, []);
    assert.match(editor.state.status, /Circuit HTTP 404/);
    assert.equal(editor.state.busy, false);
});

test('the bench handoff holds Run until the Circuit panel commits its board', async () => {
    const accepted = deferred();
    const browser = {dispatchEvent(event) {
        if (event.type !== 'bw-example-bench') return true;
        accepted.resolve(event.detail);
        return false;
    }};
    const {editor} = fixture({window: browser, fetch: async url => url.endsWith('.bw') ?
        {ok: true, text: async () => 'DEVICE Z80\nprint "new"'} :
        {ok: true, json: async () => ({parts: [], nets: []})}});
    const loading = editor.loadCatalogExample({id: 'bench', files: {program: 'new.bw', circuit: 'new.json'}}, 'z80');
    const handoff = await Promise.race([accepted.promise, loading.then(() => assert.fail('Circuit handoff missing'))]);
    assert.equal(editor.state.busy, true);
    assert.equal(browser.__bwExampleBench, undefined);
    handoff.onResult({ok: true});
    assert.equal(await loading, true);
    assert.equal(browser.__bwExampleBench.benchPath, 'new.json');
    assert.equal(editor.state.busy, false);
});

test('a pinned bundled lesson keeps its original machine without a pin map', async () => {
    const {editor} = fixture();
    const source = 'DEVICE PICO\nPIN led = GP0 OUTPUT';
    editor.currentDevice = () => 'z80';
    editor._loadBundledExamples = async () => ({game: source});
    editor.lib = async () => ({default: {RETARGET_POOLS: {}}});
    await editor.loadExample('game');
    assert.equal(editor.state.buffers.pseudocode, source);
    assert.match(editor.state.status, /No compatible pin mapping/);
});

test('a cancelled Blocks conversion cannot open a debugger from an older successful report', async () => {
    const {editor} = fixture({showCircuitDebugger: () => assert.fail('stale debugger opened')});
    editor.state.conversionReport = {preserved: true};
    editor.compile = async () => ({isCurrent: () => false});
    await editor.runViaBlocksOnDevice();
});

test('an older game lookup cannot replace controls for the newer source', async () => {
    const old = deferred();
    const current = deferred();
    const pending = [old, current];
    const {editor, controls} = fixture({loadExamples: () => pending.shift().promise});
    editor.gameKeyForSource = source => source;
    editor._publishControlsFor('old');
    editor._publishControlsFor('new');
    current.resolve();
    await current.promise;
    old.resolve();
    await old.promise;
    assert.deepEqual(controls, ['new']);
});

test('Circuit handoffs settle on abort or when no panel handles them', async () => {
    const host = new EventTarget();
    assert.match((await requestExampleHandoff(host, 'load', {})).error, /unavailable/);
    host.addEventListener('load', event => event.preventDefault());
    const controller = new AbortController();
    const waiting = requestExampleHandoff(host, 'load', {signal: controller.signal});
    controller.abort();
    assert.deepEqual(await waiting, {ok: false, cancelled: true});
});

test('a failed live bench install cancels a green flag queued during compile', async () => {
    const accepted = deferred();
    const browser = {dispatchEvent(event) {
        if (event.type !== 'bw-example-bench') return true;
        accepted.resolve(event.detail);
        return false;
    }};
    const {editor} = fixture({window: browser, fetch: async url => url.endsWith('.bw') ?
        {ok: true, text: async () => 'DEVICE Z80'} :
        {ok: true, json: async () => ({parts: [], wires: []})}});
    const request = editor.beginCodeExampleSelection();
    editor.runActiveCode = () => assert.fail('green flag replay targeted the wrong physical board');
    const loading = editor.loadCatalogExample({id: 'bad-bench', files: {program: 'new.bw', circuit: 'new.json'}},
        'z80', {request});
    const handoff = await Promise.race([accepted.promise, loading.then(() => assert.fail('Circuit handoff missing'))]);
    request.runAfterLoad = true;
    handoff.onResult({ok: false, error: 'invalid bench'});
    await loading;
    assert.equal(request.runAfterLoad, false);
    assert.equal(editor.state.busy, false);
    assert.match(editor.state.status, /invalid bench/);
});

test('a late Controller fetch failure cannot leave notices on a replacement panel', async () => {
    const download = deferred();
    const {editor} = fixture({fetch: () => download.promise});
    const runtime = editor.props.vm.runtime;
    runtime.controllerPanel = {};
    const request = editor.beginCodeExampleSelection();
    const pending = editor.applyCodeExampleController({files: {controller: 'old.json'}}, request);
    runtime.controllerPanel = {};
    editor.setState({status: 'New panel ready'});
    download.resolve({ok: false, status: 404});
    assert.equal(await pending, false);
    assert.equal(editor.state.status, 'New panel ready');
});

test('a missing Code Controller asset reports its HTTP failure without touching the live widgets', async () => {
    const {editor} = fixture({fetch: async () => ({ok: false, status: 404})});
    const panel = {getWidgets: () => assert.fail('Failed HTTP response touched the live panel')};
    editor.props.vm.runtime.controllerPanel = panel;
    const request = editor.beginCodeExampleSelection();
    assert.equal(await editor.applyCodeExampleController({files: {controller: 'gone.json'}}, request), false);
    assert.match(editor.state.status, /Controller layout HTTP 404/);
});

test('a passive catalog selection opens the right Circuit pane without touching the Code draft', async () => {
    let target;
    const browser = new EventTarget();
    browser.addEventListener('bw-start-journey', event => {
        event.preventDefault();
        target = event.detail;
        target.onResult({ok: true});
    });
    // A real EventTarget needs real events (revealCodeExampleOutput dispatches one).
    const isolated = fixture({window: browser, CustomEvent: globalThis.CustomEvent,
        fetch: () => assert.fail('a passive placeholder was fetched')});
    isolated.editor.activeCodeMachine = () => 'pico';
    const source = isolated.editor.state.buffers.pseudocode;
    isolated.editor.state.codeExampleLibrary.codeExampleMachines = codeExampleMachines;
    isolated.editor.state.codeExampleLibrary.resolveCodeExampleTarget = resolveCodeExampleTarget;
    assert.equal(await isolated.editor.chooseCodeExample({
        id: 'passive', kind: 'circuit', files: {program: 'notes.bw', circuit: 'bench.json'}
    }, null, undefined, true), true);
    assert.equal(target.mode, 'circuit-only');
    assert.equal(isolated.editor.state.buffers.pseudocode, source);
    assert.deepEqual(isolated.events.at(-1), {type: 'circuit-view', detail: {fullWidth: true, dock: 'off'}});
});

test('a now-unsupported explicit machine choice preserves the draft instead of selecting another machine', async () => {
    const {editor} = fixture({fetch: () => assert.fail('the unavailable example tried to load')});
    editor.state.codeExampleLibrary.codeExampleMachines = codeExampleMachines;
    editor.state.codeExampleLibrary.resolveCodeExampleTarget = resolveCodeExampleTarget;
    const before = editor.state.buffers;
    assert.equal(await editor.chooseCodeExample({id: 'led', language: 'pseudocode', machine: 'pico',
        files: {program: 'led.bw'}}, 'attiny85'), false);
    assert.equal(editor.state.buffers, before);
    assert.match(editor.state.status, /unavailable for the selected machine/);
});

test('closing the examples picker cancels a pick only before its source is applied', async () => {
    const {editor} = fixture();
    const early = editor.beginCodeExampleSelection();
    Object.assign(early, {fromPicker: true, busy: true});
    editor._catalogPicking = true;
    editor.setState({busy: true});
    editor.cancelCatalogPick();
    assert.equal(editor._codeExampleSelection, null, 'a close before the source lands cancels the pick');
    assert.equal(early.controller.signal.aborted, true);
    assert.equal(editor.state.busy, false);

    const request = editor.beginCodeExampleSelection();
    request.fromPicker = true;
    assert.equal(await editor.applyCodeExamplePatch(request,
        editor.authoredCodeState('pseudocode', 'STAGE:\n  WHEN flag clicked:\n    say "new"')), true);
    assert.equal(request.sourceApplied, true);
    request.busy = true;
    editor.setState({busy: true});
    // An outside click such as the green flag closes the picker mid-compile.
    editor.cancelCatalogPick();
    assert.equal(editor._codeExampleSelection, request, 'the applied example keeps loading');
    assert.equal(request.controller.signal.aborted, false);
    assert.equal(editor.state.busy, true);

    // The green flag pressed meanwhile is queued and runs the new program once loaded.
    const runs = [];
    editor.runActiveCode = event => runs.push(event.type);
    request.runAfterLoad = true;
    request.applied = {isCurrent: () => true};
    editor.finishCodeExampleSelection(request);
    assert.equal(editor.state.busy, false);
    assert.deepEqual(runs, ['bw-run-active-code']);
});

test('the picker retargets a bundled example to the board named in the confirmation', async () => {
    const {editor} = fixture();
    editor.state.codeExampleLibrary = codeExampleLibrary;
    editor._loadBundledExamples = async () => ({sample: 'DEVICE Z80'});
    editor.lib = async () => ({default: {}});
    const result = await editor.chooseCodeExample({
        id: 'sample', origin: 'bundled', language: 'pseudocode', machine: 'z80', machines: ['pico']
    }, 'pico', undefined, true);
    assert.equal(result, true);
    assert.match(editor.state.codeDocument.code, /^DEVICE PICO/i);
});

test('a bundled retarget refusal leaves the current document intact and reaches the picker', async () => {
    const {editor} = fixture();
    editor.state.codeExampleLibrary = codeExampleLibrary;
    editor._loadBundledExamples = async () => ({sample: 'DEVICE Z80\nPIN led = P0 OUTPUT'});
    editor.lib = async () => ({default: {retargetPseudocode: () => ({ok: false, reasons: ['pin mapping refused']})}});
    const buffers = editor.state.buffers;
    await assert.rejects(editor.chooseCodeExample({
        id: 'sample', origin: 'bundled', language: 'pseudocode', machine: 'z80', machines: ['pico']
    }, 'pico', undefined, true), /pin mapping refused/);
    assert.equal(editor.state.buffers, buffers);
});

test('a missing bundled program reports a picker error instead of doing nothing', async () => {
    const {editor} = fixture();
    editor.state.codeExampleLibrary = codeExampleLibrary;
    editor._loadBundledExamples = async () => ({});
    await assert.rejects(editor.chooseCodeExample({
        id: 'missing', origin: 'bundled', language: 'pseudocode', kind: 'stage'
    }, 'stage', undefined, true), /could not be loaded/);
});

test('a catalog program with a DEVICE cannot be opened as a Scratch-stage example', async () => {
    const {editor} = fixture({fetch: async () => ({ok: true, text: async () => 'DEVICE PICO'})});
    editor.state.codeExampleLibrary = codeExampleLibrary;
    const buffers = editor.state.buffers;
    await assert.rejects(editor.chooseCodeExample({
        id: 'mislabelled', kind: 'stage', files: {program: 'demo.bw'}
    }, 'scratch-stage', undefined, true), /requires PICO/);
    assert.equal(editor.state.buffers, buffers);
});

test('the loader refuses a stage-only source sent to a concrete machine', async () => {
    const {editor} = fixture();
    editor.state.codeExampleLibrary = codeExampleLibrary;
    const buffers = editor.state.buffers;
    await assert.rejects(editor.chooseCodeExample({
        id: 'console', kind: 'stage', language: 'python', source: 'print(42)'
    }, 'pico', undefined, true), /unavailable for the selected machine/);
    assert.equal(editor.state.buffers, buffers);
});

for (const [format, metadata, machine] of [
    ['bundled', {machine: 'pico'}, 'pico'],
    ['catalog', {machine: 'z80'}, 'z80'],
    ['catalog', {device: 'pico'}, 'pico'],
    ['catalog', {authored: 'arduino-uno'}, 'arduino-uno'],
    ['catalog', {devices: ['i8086']}, 'i8086']
]) {
    test(`a ${format} program without DEVICE keeps its selected ${machine} destination`, async () => {
        const source = 'print "Hello"';
        const {editor} = fixture({fetch: async () => ({ok: true, text: async () => source})});
        editor.state.codeExampleLibrary = codeExampleLibrary;
        editor._loadBundledExamples = async () => ({demo: source});
        const entry = format === 'bundled' ? {origin: 'bundled'} : {files: {program: 'demo.bw'}};
        assert.equal(await editor.chooseCodeExample({
            id: 'demo', language: 'pseudocode', ...metadata, ...entry
        }, machine, undefined, true), true);
        const document = editor.state.codeDocument;
        assert.equal(document.target, machine);
        assert.equal(document.code, `DEVICE ${machine.toUpperCase()}\n${source}`);
    });
}

for (const [source, machine] of [
    ['  device pico\n', 'pico'],
    ['\tDEVICE Uno:\r\n', 'arduino-uno'],
    ['\tDEVICE 8088\n', 'i8086'],
    ['# Board\n DEVICE RISC-V\n', 'riscv32']
]) {
    test(`catalog source preserves the ${machine} spelling without retargeting the same board`, async () => {
        const {editor} = fixture({fetch: async () => ({ok: true, text: async () => source})});
        editor.state.codeExampleLibrary = codeExampleLibrary;
        editor.lib = async () => assert.fail('same board was sent through retargeting');
        assert.equal(await editor.chooseCodeExample({
            id: 'demo', machine, files: {program: 'demo.bw'}
        }, machine, undefined, true), true);
        assert.equal(editor.state.codeDocument.target, machine);
        assert.equal(editor.state.codeDocument.code, source);
    });
}

test('a Scratch-stage selection rejects an indented hardware header before preparing the document', async () => {
    const {editor} = fixture({fetch: async () => ({ok: true, text: async () => '  DEVICE PICO\r\n'})});
    editor.state.codeExampleLibrary = codeExampleLibrary;
    const buffers = editor.state.buffers;
    await assert.rejects(editor.chooseCodeExample({
        id: 'wrong-board', kind: 'stage', files: {program: 'demo.bw'}
    }, 'stage', undefined, true), /requires PICO/);
    assert.equal(editor.state.buffers, buffers);
});

test('All machines cannot open a refused authored variant as a Stage program', async () => {
    const {editor} = fixture({fetch: async () => assert.fail('refused example was downloaded')});
    editor.state.codeExampleLibrary = codeExampleLibrary;
    const buffers = editor.state.buffers;
    await assert.rejects(editor.chooseCodeExample({
        id: 'blocked', authored: 'pico', transformRefused: {pico: 'Unsupported'}, files: {program: 'demo.bw'}
    }, null, undefined, true), /unavailable for the selected machine/);
    assert.equal(editor.state.buffers, buffers);
});

for (const outcome of ['success', 'failure', 'cancelled', 'missing loader']) {
    test(`the Code picker ${outcome === 'success' ? 'keeps the Code tab and docks Robots after selecting the example' : `stays put on Robot Lab ${outcome}`}`, async () => {
        const {editor, window} = fixture();
        editor.state.codeExampleLibrary = codeExampleLibrary;
        editor.state.libraryTarget = 'z80';
        const requested = deferred();
        let navigations = 0;
        window.dispatchEvent = event => {
            if (event.type !== 'bw-open-robot-lab') return true;
            if (!event.detail) {
                navigations++;
                return true;
            }
            requested.resolve(event.detail);
            return outcome === 'missing loader';
        };
        const previous = editor.state.buffers;
        const loading = editor.chooseCodeExample({
            id: 'driving-base.ldr', origin: 'robots', language: 'pseudocode', machine: 'spike'
        }, 'spike', undefined, true);
        const detail = await requested.promise;
        assert.equal(detail.dock, 'robots');
        assert.equal(navigations, 0);
        assert.equal(editor.state.buffers, previous);
        if (outcome === 'missing loader') {
            await assert.rejects(loading, /Robot Lab example loader is unavailable/);
        } else if (outcome === 'failure') {
            detail.onResult({ok: false, error: 'Could not load the robot program'});
            await assert.rejects(loading, /Could not load the robot program/);
        } else if (outcome === 'cancelled') {
            editor.cancelCodeExampleSelection();
            assert.equal(detail.signal.aborted, true);
            detail.onResult({ok: true});
            assert.equal(await loading, false);
        } else {
            const patch = editor.authoredCodeState('pseudocode', 'DEVICE SPIKE\nWHEN flag clicked:');
            assert.equal(await detail.applySource(patch, () => true), true);
            assert.equal(detail.isCurrent(), true);
            assert.equal(editor.state.codeDocument.target, 'spike');
            assert.equal(editor.activeCodeMachine(), 'spike');
            assert.equal(editor.state.libraryTarget, null);
            detail.onResult({ok: true});
            assert.equal(await loading, true);
        }
        assert.equal(navigations, 0);
        assert.equal(editor._robotLabCodeExample?.id, outcome === 'success' ? 'driving-base.ldr' : undefined);
        if (outcome !== 'success') assert.equal(editor.state.buffers, previous);
    });
}

test('the CAD Code picker waits for a successful project open and keeps the picker on cancellation', async () => {
    const browser = new EventTarget();
    const cad = {id: 'rover', origin: 'cad', language: 'pseudocode', title: 'Rover'};
    let handoff;
    browser.addEventListener('bw-open-cad-code-example', event => { event.preventDefault(); handoff = event.detail; });
    const {editor} = fixture({window: browser, CustomEvent: globalThis.CustomEvent});
    let settled = false;
    const work = editor.chooseCodeExample(cad, null, null, true).then(result => { settled = true; return result; });
    await Promise.resolve();
    assert.equal(settled, false);
    assert.equal(handoff.id, 'rover');
    handoff.onResult({ok: false, cancelled: true});
    assert.equal(await work, false);
    const retry = editor.chooseCodeExample(cad, null, null, true);
    await Promise.resolve();
    handoff.onCommit();
    editor.setState({buffers: {pseudocode: 'new CAD project'}});
    assert.equal(handoff.isCurrent(), true);
    handoff.onResult({ok: true});
    assert.equal(await retry, true);
});

test('the CAD Code picker rejects a missing CAD loader as an actionable failure', async () => {
    const {editor} = fixture({window: new EventTarget(), CustomEvent: globalThis.CustomEvent});
    await assert.rejects(editor.chooseCodeExample({id: 'rover', origin: 'cad', language: 'pseudocode'},
        null, null, true), /CAD robot project loader is unavailable/);
});
