import {codeExampleAcceptsTarget, codeExampleBasicProfile, codeExampleMachines, examplesForCode, resolveCodeExampleTarget} from '../overlay/scratch-gui/src/lib/code-example-library.js';
// SPDX-License-Identifier: BSD-3-Clause
// Exercise the actual importer methods and durable document adapters together.
// Only compiler, VM and browser-storage edges are controlled here; rendered UI,
// worker execution and physical-device qualifications have separate controls.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PYBADGE_UART_SIM} from '../overlay/scratch-gui/src/lib/bw-debug/pybadge-compile.js';
import {CALLIOPE_BASIC_PROFILE} from '../overlay/scratch-gui/src/lib/bw-debug/calliope-basic-firmware.js';
import {readFileSync} from 'node:fs';
import {hardwareCodeExamples} from '../overlay/scratch-gui/src/lib/code-example-hardware.js';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import readCowgol from '../overlay/scratch-gui/src/lib/sb3-creator-cowgol-reader.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {createCodeDocument, selectCodeDocumentLanguage, selectPascalEngine, addCodeProjection,
    CODE_DOCUMENT_MAX_BYTES, OWNED_CONSOLE_EXECUTION} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const methods = [
    'activeCode () {', 'setActiveCode (text, onChange) {', 'convertedSource ({pseudocode, warnings = []}) {',
    'async deriveBuffer (src, from, to) {',
    'async switchTab (to) {', 'openEmptyTab (to) {', 'setGenOpt (patch, {quiet = false} = {}) {',
    'async applyDeviceSelection (deviceId, {preserveHistory = false, keepCircuit = false, preserveWiring = false,\n' +
        '        keepPythonDraft = false} = {}) {',
    'readAutosave () {', 'writeAutosave () {', 'selectedSqlProfile () {', 'async fromBlocks () {',
    'async compile ({strict = false, pseudocode = null, scratchExample = false, preserveHistory = false, sourceIsCurrent} = {}) {'
].map(signature => codeEditorMethod(source, signature)).join('\n');
const exampleMethods = [
    'async chooseCodeExample (example, selectedMachine, circuitRequest, fromPicker = false) {',
    'replaceCatalogExample (example = null) {', 'async retireStaleTrainers (machine, isCurrent = () => true) {',
    'revealCodeExampleOutput (language, source, hasBench = false, hasController = false, idle = null) {'
].map(signature => codeEditorMethod(source, signature)).join('\n');
const turn = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {promise, resolve};
};
const ownedJS = '// owned-console-v1: registered async tasks.\n' +
    'registerTask(async () => { console.log(42); });\n';
const defaultSource = 'DEVICE pico\n# keep this authored comment\nWHEN flag clicked:\n  say 42\n';

function applyEditorState (update, done) {
    const patch = typeof update === 'function' ? update(this.state) : update;
    if (patch) this.state = {...this.state, ...patch};
    done?.();
}

function fixture ({lang = 'pseudocode', code = defaultSource, target = 'pico', owned = false,
    generatedJavaScript = null, storage = new Map()} = {}) {
    const generators = [];
    const parsed = [];
    const queued = [];
    const localStorage = {
        getItem: key => storage.get(key) ?? null,
        setItem: (key, value) => {
            if (editor.storageFailure) throw new Error('storage unavailable');
            storage.set(key, value);
        }
    };
    const Editor = codeDocumentEditorClass(source, methods, {
        localStorage, BW_AUTOSAVE_KEY: 'bw-code-autosave',
        DOS_LANG: {cowgol: {load: async () => ({default: readCowgol})}},
        TWO_WAY: new Set(['pseudocode', 'python', 'javascript', 'cowgol']),
        DEVICE_BY_ID: {pico: {label: 'Pico', core: 'rp2040'}, i8086: {label: '8086', core: 'i8086'},
            'arduino-uno': {label: 'Arduino Uno', core: 'avr8js'}, calliopemini: {label: 'Calliope mini'}},
        classifyConversionWarnings: warnings => ({changed: warnings, unsupported: []}),
        conversionFailure: error => ({message: error.message, issues: []}),
        captureCodeArtwork: () => null,
        dosLangBuffersFor: async () => ({})
    });
    const editor = new Editor();
    let project = {targets: [{isStage: true, name: 'Stage', comments: {}}]};
    const stage = {isStage: true, id: 'stage'};
    const vm = {runtime: {targets: [stage], getTargetForStage: () => stage},
        toJSON: () => JSON.stringify(project)};
    const apply = applyEditorState.bind(editor);
    Object.assign(editor, {
        props: {vm}, _unmounted: false,
        state: {lang, buffers: {}, busy: false, asmMode: 'source', uploads: [], importedPython: false,
            driverMode: 'simulator', asyncMode: false, eventsMode: true, basicProfile: 'bbc',
            basicLineNumbers: true, jsExecution: owned ? OWNED_CONSOLE_EXECUTION : 'classic',
            status: '', output: null, conversionReport: null, emptyTabOffer: null},
        L: {stReading: 'Reading blocks', stRegen: 'Regenerating', stCompiling: 'Compiling',
            stConverting: to => `Converting to ${to}`, stCantShow: (to, message) => `${to}: ${message}`,
            stOpenUnconvertedTab: to => `Opened ${to} without conversion`,
            stError: message => `error: ${message}`, stCOneWay: 'one-way language'},
        leaveCp1 () {}, invalidateArcadeReport () {}, loadCatalog () {}, publishAppliedDevice () {},
        canLiftAsm: () => false,
        setState (update, done) {
            if (this.deferUpdates) queued.push({update, done});
            else apply(update, done);
        },
        flushUpdates () {
            this.deferUpdates = false;
            for (const {update, done} of queued.splice(0)) apply(update, done);
        }
    });
    let libraries = 0;
    class Builder {
        // The compiler's Stage-comment device reader: these projects carry none.
        static readStc () { return null; }
        constructor () { this.project = {targets: []}; this.warnings = []; }
        parse (text) { parsed.push(text); this.project.source = text; }
        decompile () { return editor.blockSource ?? defaultSource; }
        generatePython (_project, options) {
            generators.push({lang: 'python', options}); return '# generated Python\nprint(42)\n';
        }
        generateJavaScript (_project, options) {
            generators.push({lang: 'javascript', options});
            return generatedJavaScript ?? (options.execution === OWNED_CONSOLE_EXECUTION ? ownedJS : 'console.log(42);\n');
        }
        generateC () { return 'int main(void) { return 0; }'; }
        generateBASIC (_project, options) {
            generators.push({lang: 'basic', options}); return {ok: true, basic: '10 PRINT 42'};
        }
        generateMicroPython () { return {ok: true, py: 'print(42)\n'}; }
    }
    editor.lib = async () => { libraries++; return {default: Builder}; };
    const document = createCodeDocument({lang, code, target, runtime: editor.codeRuntimeFor(lang, target),
        generationOptions: editor.codeGenerationOptions()});
    Object.assign(editor.state, editor.codeDocumentState(document));
    return {editor, storage, generators, parsed, queued,
        get libraryCalls () { return libraries; },
        replaceProject () { project = {...project, changed: true}; }
    };
}

test('loading a Code example replaces the old project title with the localized example title', async () => {
    const Editor = codeDocumentEditorClass(source, exampleMethods, {
        pickLocale: locale => locale,
        setProjectTitle: title => ({type: 'projectTitle/SET_PROJECT_TITLE', title}),
        confirmAsync: async () => true, DEVICE_BY_ID: {}, window: {}, setCircuitView: () => {}
    });
    const editor = new Editor();
    let title = 'micro:bit Pin I/O';
    editor.props = {locale: 'de', dispatch: action => { title = action.title; }};
    editor.state = {buffers: {}, codeExampleLibrary: {
        codeExampleAcceptsTarget, codeExampleMachines, resolveCodeExampleTarget, codeExampleBasicProfile: () => null
    }};
    editor.publishGameControls = () => {};
    editor.L = {stError: message => `Error: ${message}`};
    editor.setState = applyEditorState;
    const example = {
        id: 'c-rectangle', title: {en: 'Rectangle area', de: 'Rechteckfläche'},
        language: 'c', machine: 'i8086', source: 'int main(void) { return 6 * 7; }'
    };
    await editor.chooseCodeExample(example, 'i8086');
    assert.equal(editor.state.codeDocument.code, example.source);
    assert.equal(title, 'Rechteckfläche');
    await editor.chooseCodeExample({id: 'table', title: 'Table worksheet', language: 'sql',
        machine: 'i80386', source: 'SELECT 42;'}, 'i80386');
    assert.equal(editor.state.buffers.sql, 'SELECT 42;');
    assert.equal(title, 'Table worksheet');
});

for (const outcome of ['install', 'supersede', 'cancel', 'gallery-superseded-before-commit']) {
    test(`opening the STM32 C example handles a delayed PA5 bench fetch (${outcome})`, async () => {
        const pause = deferred();
        const example = hardwareCodeExamples.find(item => item.id === 'stm32f030-starter-pa5');
        let circuitSignal;
        const views = [];
        const benchWindow = new EventTarget();
        let focuses = 0;
        benchWindow.addEventListener('bw-focus-example-canvas', () => { focuses++; });
        const Editor = codeDocumentEditorClass(source, exampleMethods, {
            pickLocale: () => 'en', confirmAsync: async () => true, setProjectTitle: title => ({title}),
            setCircuitView: view => views.push(view),
            fetch: (url, {signal}) => {
                assert.equal(url, 'static/code-examples/stm32f030-pa5-c.json');
                circuitSignal = signal;
                return pause.promise;
            },
            window: benchWindow
        });
        const editor = new Editor();
        const applied = [], titles = [];
        const galleryRequest = {};
        let galleryCurrent = true;
        const gallerySuperseded = outcome === 'gallery-superseded-before-commit';
        editor.props = {vm: {runtime: {}}, dispatch: action => titles.push(action.title)};
        const program = {language: 'c', machine: 'i8086'};
        editor.state = {lang: 'c', libraryTarget: 'i8086', libraryProgram: program, buffers: {c: 'old'},
            codeExampleLibrary: {codeExampleAcceptsTarget, codeExampleMachines, resolveCodeExampleTarget, codeExampleBasicProfile: () => null}};
        editor.L = {stError: String};
        editor.setState = function (update, done) {
            if (gallerySuperseded && typeof update === 'function' && done) galleryCurrent = false;
            applyEditorState.call(this, update, done);
        };
        editor.publishGameControls = () => {};
        editor.applyMachineCircuit = async (data, {isCurrent, galleryRequest: owner}) => {
            assert.equal(isCurrent(), true);
            assert.equal(owner, gallerySuperseded ? galleryRequest : undefined);
            assert.equal(editor.state.buffers.c, 'old');
            applied.push(data);
        };
        const selection = editor.chooseCodeExample(example, 'stm32f030',
            gallerySuperseded ? {galleryRequest, isCurrent: () => galleryCurrent} : undefined);
        await turn();
        assert.equal(circuitSignal.aborted, false);
        if (outcome === 'supersede') editor._codeRunRoute = {};
        if (outcome === 'cancel') {
            editor.cancelCodeExampleSelection();
            assert.equal(circuitSignal.aborted, true);
        }
        const data = JSON.parse(readFileSync(new URL(`../overlay/scratch-gui/static/code-examples/${example.circuitPath}`, import.meta.url)));
        pause.resolve({ok: true, json: async () => data});
        await selection;
        assert.equal(focuses, outcome === 'install' ? 1 : 0);
        if (outcome !== 'install') {
            assert.deepEqual(applied, gallerySuperseded ? [data] : []);
            assert.deepEqual(titles, []);
            assert.deepEqual(views, []);
            assert.equal(editor.state.libraryProgram, program);
            assert.equal(editor.state.buffers.c, 'old');
        } else {
            assert.deepEqual(applied, [data]);
            assert.deepEqual(titles, [example.title.en]);
            assert.deepEqual(views, [{fullWidth: true, dock: 'off'}]);
            assert.equal(editor.state.libraryProgram, null);
            assert.equal(editor.state.buffers.c, example.source);
            assert.equal(editor.codeDevice(), 'stm32f030');
            assert.equal(editor.state['run:c:stm32f030'], 'bw-run-direct-c');
        }
    });
}

test('selecting a fallback example never changes the active machine when the user cancels', async () => {
    const prompts = [];
    const Editor = codeDocumentEditorClass(source, exampleMethods, {
        pickLocale: () => 'en', DEVICE_BY_ID: {'arduino-nano': {label: 'Arduino Nano'}},
        confirmAsync: async prompt => { prompts.push(prompt); return false; }
    });
    const editor = new Editor();
    editor.props = {dispatch: () => assert.fail('cancelled example changed the project title')};
    editor.L = {noChips: 'Scratch stage'};
    editor.codeDevice = () => 'arduino-nano';
    const original = editor.state = {lang: 'cowgol', codeExampleLibrary: {
        codeExampleAcceptsTarget, codeExampleMachines, resolveCodeExampleTarget, codeExampleBasicProfile: () => null
    }};
    editor.setState = () => assert.fail('cancelled example changed Code state');
    await editor.chooseCodeExample({id: 'cowgol-branch', title: 'Choose a response', language: 'cowgol',
        source: 'bw_print_text("below limit");'}, null);
    assert.equal(editor.state, original);
    assert.equal(prompts.length, 1);
    assert.match(prompts[0], /Scratch stage.*Arduino Nano/);
});

test('a CP1 example keeps the active trainer even when the underlying document names an STC', async () => {
    const Editor = codeDocumentEditorClass(source, exampleMethods, {
        pickLocale: () => 'en', confirmAsync: () => assert.fail('same trainer should not prompt'),
        setProjectTitle: title => ({title})
    });
    const editor = new Editor();
    const opened = [];
    editor.props = {dispatch: action => opened.push(action.title)};
    editor.state = {lang: 'pseudocode', cp1Active: true, codeExampleLibrary: {
        codeExampleAcceptsTarget, codeExampleMachines, resolveCodeExampleTarget, codeExampleBasicProfile: () => null
    }};
    editor.codeDevice = () => 'stc89c52rc';
    editor.setState = applyEditorState;
    editor.openTrainerCodeExample = example => { opened.push(example.id); return true; };
    await editor.chooseCodeExample({
        id: 'cp1-double', title: 'Double a number by adding it to itself', language: 'cp1',
        machine: 'kosmos-cp1', source: 'LDA value'
    }, 'kosmos-cp1');
    assert.deepEqual(opened, ['cp1-double', 'Double a number by adding it to itself']);
    assert.equal(editor.activeCodeMachine(), 'kosmos-cp1');
});

test('a Code target change releases the DOS runner and selects the Pico debugger', () => {
    const debugSource = readFileSync(new URL(
        '../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx', import.meta.url), 'utf8');
    const Debugger = new Function('window', 'localStorage', 'PYBADGE_UART_SIM', `return class {
        ${codeEditorMethod(debugSource, '_onCodeRunRouteChange = ({detail}) => {')}
        ${codeEditorMethod(debugSource, 'syncDeviceKind () {')}
    }`)({}, {getItem: () => null}, PYBADGE_UART_SIM);
    const vm = {runtime: {bwDeviceCore: 'i8086', bwDeviceId: 'i8086'}};
    const debuggerPanel = new Debugger();
    debuggerPanel.props = {vm};
    debuggerPanel.state = {kind: 'i8086', runner: {}, machineConfig: {name: 'DOS bench'}};
    debuggerPanel._bootMedia = {codeRoute: true};
    let releases = 0;
    debuggerPanel._teardownRunner = () => { releases++; };
    debuggerPanel.setState = (patch, done) => { Object.assign(debuggerPanel.state, patch); done?.(); };
    const Editor = codeDocumentEditorClass(source, codeEditorMethod(source, 'syncCodeRunRoute () {'), {
        DEVICE_BY_ID: {i8086: {core: 'i8086'}, pico: {core: 'rp2040'}},
        CustomEvent: class { constructor (_type, option) { this.detail = option.detail; } },
        window: {dispatchEvent: event => debuggerPanel._onCodeRunRouteChange(event)}
    });
    const editor = new Editor();
    editor.props = {vm};
    editor.state = {lang: 'c', output: '42'};
    let device = 'i8086';
    editor.codeDevice = () => device;
    editor.setState = update => Object.assign(editor.state, update(editor.state));
    editor.syncCodeRunRoute();
    assert.equal(releases, 0);
    device = 'pico';
    editor.state.lang = 'python';
    editor.syncCodeRunRoute();
    assert.equal(releases, 1);
    assert.equal(editor.state.output, null);
    assert.equal(debuggerPanel._bootMedia, null);
    assert.equal(debuggerPanel.state.machineConfig, null);
    assert.equal(debuggerPanel.state.kind, 'rp2040js');
    assert.equal(vm.runtime.bwDeviceId, 'i8086', 'the saved project hardware stays intact');
    debuggerPanel._bootMedia = {manual: true};
    editor.state.lang = 'c';
    editor.syncCodeRunRoute();
    assert.equal(releases, 1, 'a language change preserves independently opened media');

    const media = {slot: 'floppy'};
    const screenRunner = {};
    debuggerPanel._bootMedia = media;
    debuggerPanel._lastMediaDetail = {kind: 'i80386'};
    debuggerPanel.state.kind = 'i80386';
    debuggerPanel.state.runner = screenRunner;
    device = 'i80386';
    editor.syncCodeRunRoute();
    assert.equal(releases, 1, 'publishing the mounted Machines target preserves its guest');
    assert.equal(debuggerPanel.state.runner, screenRunner);
    assert.equal(debuggerPanel._bootMedia, media);
    device = 'pico';
    editor.syncCodeRunRoute();
    assert.equal(releases, 2, 'a genuinely different Code target releases the old guest');
    assert.equal(debuggerPanel.state.kind, 'rp2040js');
});

test('unchecking an already unnumbered BASIC draft still allows adding line numbers', () => {
    const Editor = codeDocumentEditorClass(source, codeEditorMethod(source, 'changeBasicLineNumbers (enabled) {'));
    const editor = new Editor();
    let code = 'PRINT "Hallo"';
    editor.codeDocumentSnapshot = () => ({lang: 'basic'});
    editor.activeCode = () => code;
    editor.setGenOpt = () => {};
    editor.setActiveCode = (text, callback) => { code = text; callback(); };
    editor.changeBasicLineNumbers(false);
    assert.equal(code, 'PRINT "Hallo"');
    editor.changeBasicLineNumbers(true);
    assert.equal(code, '1 PRINT "Hallo"');
    editor.changeBasicLineNumbers(false);
    assert.equal(code, 'PRINT "Hallo"');
});

test('Pico Python shows executable MicroPython and preserves active-low GPIO', async () => {
    const code = 'DEVICE PICO\nPIN led1 = GP25 OUTPUT ACTIVE LOW\nWHEN flag clicked:\n  turn on led1\n';
    const {editor} = fixture({code, target: 'pico'});
    editor.lib = async () => ({default: SB3Creator});
    await editor.switchTab('python');
    await turn();
    assert.equal(editor.state.lang, 'python');
    assert.match(editor.activeCode(), /from machine import Pin/);
    assert.match(editor.activeCode(), /_pin_led1 = Pin\(25, Pin.OUT\)/);
    assert.match(editor.activeCode(), /_pin_led1.value\(0\)/);
    assert.doesNotMatch(editor.activeCode(), /class _Stc12Driver|scratch\.device/);
    assert.equal(editor.state.codeDocument.code, code);
});

test('owned JavaScript is selected explicitly and remains a projection of its untouched author', async () => {
    const f = fixture({owned: true});
    const original = f.editor.state.codeDocument;
    f.editor.switchTab('javascript');
    await turn();
    assert.equal(f.editor.state.lang, 'javascript');
    assert.equal(f.editor.activeCode(), ownedJS);
    assert.deepEqual(f.generators.find(call => call.lang === 'javascript').options,
        {driver: 'shim', async: true, events: false, execution: OWNED_CONSOLE_EXECUTION});
    assert.equal(f.editor.state.codeDocument.lang, 'pseudocode');
    assert.equal(f.editor.state.codeDocument.code, defaultSource);
    assert.equal(f.editor.state.codeDocument.revision, original.revision);
    assert.equal(f.editor.state.codeDocument.projections.javascript.execution, OWNED_CONSOLE_EXECUTION);
    assert.equal(f.editor.currentDevice(), 'pico');
    assert.equal(f.editor.state.codeDocument.runtime, 'javascript');

    const calls = f.libraryCalls;
    f.editor.switchTab('pseudocode');
    assert.equal(f.libraryCalls, calls, 'Returning to the author does not reverse-read generated JavaScript');
    assert.equal(f.editor.activeCode(), defaultSource);
    assert.equal(f.editor.state.codeDocument.runtime, null);
    f.editor.switchTab('javascript');
    assert.equal(f.libraryCalls, calls, 'An unchanged generated view can be reused');
    f.editor.switchTab('python');
    await turn();
    assert.equal(f.editor.state.lang, 'python');
    assert.equal(f.parsed.at(-1), defaultSource, 'A second view is derived from its authored source');
    assert.equal(f.editor.state.codeDocument.runtime, 'pico-micropython');
});

test('changing the selected JavaScript mode regenerates its view with owned options only for JavaScript', async () => {
    const f = fixture();
    f.editor.switchTab('javascript'); await turn();
    const revision = f.editor.state.codeDocument.revision;
    f.editor.setGenOpt({jsExecution: OWNED_CONSOLE_EXECUTION}); await turn();
    assert.equal(f.editor.activeCode(), ownedJS);
    assert.equal(f.editor.state.codeDocument.code, defaultSource);
    assert.equal(f.editor.state.codeDocument.revision, revision);
    assert.deepEqual(f.generators.at(-1).options,
        {driver: 'shim', async: true, events: false, execution: OWNED_CONSOLE_EXECUTION});
    assert.deepEqual(f.editor.genOpts('python'), {driver: 'simulator', async: false, events: true});
    assert.equal(f.editor.state.codeDocument.generationOptions.execution, OWNED_CONSOLE_EXECUTION);
});

test('editing generated owned JavaScript keeps provenance and refuses both reverse routes before a reader runs', async () => {
    const f = fixture({owned: true});
    f.editor.switchTab('javascript'); await turn();
    const revision = f.editor.state.codeDocument.revision;
    const edit = 'registerTask(async () => { console.log("edited without the marker"); });';
    f.editor.setActiveCode(edit);
    assert.equal(f.editor.state.codeDocument.lang, 'javascript');
    assert.equal(f.editor.state.codeDocument.code, edit);
    assert.equal(f.editor.state.codeDocument.revision, revision + 1);
    assert.equal(f.editor.state.codeDocument.execution, OWNED_CONSOLE_EXECUTION);
    assert.equal(f.editor.currentDevice(), 'pico');
    assert.deepEqual(f.editor.state.codeDocument.projections, {});
    const document = f.editor.state.codeDocument;
    const calls = f.libraryCalls;
    const derived = await f.editor.deriveBuffer(edit, 'javascript', 'pseudocode');
    assert.match(derived.error, /owned|console|async/i);
    assert.equal(derived.diagnostics.preserved, false);
    await assert.rejects(f.editor.compile({strict: true}), /owned|console|async/i);
    assert.equal(f.libraryCalls, calls, 'Neither reverse path should invoke the supplier');
    assert.equal(f.editor.state.codeDocument, document);
    assert.equal(f.editor.activeCode(), edit);
    assert.equal(f.editor.state.conversionReport.preserved, false);
    assert.equal(f.editor.state.busy, false);
});

test('generator controls retain authored JavaScript and BASIC instead of regenerating them', async () => {
    for (const [lang, code, patch] of [
        ['javascript', '// learner comment\nconsole.log(1);', {jsExecution: OWNED_CONSOLE_EXECUTION}],
        ['basic', 'REM learner comment\n10 PRINT 1', {basicProfile: 'ms', basicLineNumbers: false}]
    ]) {
        const f = fixture({lang, code, target: null});
        const revision = f.editor.state.codeDocument.revision;
        f.editor.setGenOpt(patch); await turn();
        assert.equal(f.libraryCalls, 0);
        assert.equal(f.editor.activeCode(), code);
        assert.equal(f.editor.state.codeDocument.lang, lang);
        assert.equal(f.editor.state.codeDocument.revision, revision);
        assert.equal(f.editor.writeAutosave(), true);
        const saved = JSON.parse(f.storage.get('bw-code-autosave'));
        if (lang === 'basic') {
            assert.equal(saved.generationOptions.basicProfile, 'ms');
            assert.equal(saved.generationOptions.basicLineNumbers, false);
        } else assert.equal(saved.generationOptions.execution, OWNED_CONSOLE_EXECUTION);
    }
});

for (const initial of ['basic', 'ack-basic']) {
    test(`BBC BASIC and ACK BASIC keep independent authored source when starting in ${initial}`, async () => {
        const programs = {
            basic: 'REM authored BBC program\r\nPROChello\r\nEND\r\nDEF PROChello\r\nPRINT "BBC"\r\nENDPROC',
            'ack-basic': '10 REM authored ACK program\n20 PRINT "ACK"\n30 END'
        };
        const other = initial === 'basic' ? 'ack-basic' : 'basic';
        let f = fixture({lang: initial, code: programs[initial], target: null});
        await f.editor.switchTab(other);
        assert.equal(f.editor.activeCode(), '', 'opening a different dialect does not copy or translate source');
        assert.equal(f.editor.state.buffers[initial], programs[initial]);
        f.editor.setActiveCode(programs[other]);
        assert.equal(f.editor.activeCode(), programs[other]);
        for (const language of [initial, other, initial]) {
            await f.editor.switchTab(language);
            assert.equal(f.editor.state.lang, language);
            assert.equal(f.editor.activeCode(), programs[language]);
            assert.equal(f.editor.state.buffers[language === 'basic' ? 'ack-basic' : 'basic'],
                programs[language === 'basic' ? 'ack-basic' : 'basic']);
            programs[language] += language === 'basic' ? '\r\nREM revised BBC draft' : '\n40 REM revised ACK draft';
            const revision = f.editor.state.codeDocument.revision;
            f.editor.setActiveCode(programs[language]);
            assert.equal(f.editor.state.codeDocument.revision, revision + 1);
            assert.equal(f.editor.writeAutosave(), true);
            const fresh = fixture({storage: f.storage, target: null});
            Object.assign(fresh.editor.state, fresh.editor.codeDocumentState(fresh.editor.readAutosave()));
            assert.equal(fresh.editor.state.lang, language);
            assert.equal(fresh.editor.activeCode(), programs[language]);
            assert.equal(fresh.editor.state.buffers.basic, programs.basic);
            assert.equal(fresh.editor.state.buffers['ack-basic'], programs['ack-basic']);
            assert.equal(f.libraryCalls, 0, 'dialect switches never call a generator or reverse reader');
            f = fresh;
        }
        assert.equal(f.libraryCalls, 0, 'dialect switches never call a generator or reverse reader');
    });
}

test('a retargeted independent Python draft keeps its runtime across editing, tabs and fresh restore', async () => {
    const primary = 'say "primary source"\r\n';
    const python = 'print("Independent Python")\n';
    const ack = '10 PRINT "separate ACK"\r\n';
    let f = fixture({lang: 'pseudocode', code: primary, target: null});
    let document = f.editor.state.codeDocument;
    document = addCodeProjection(document, {lang: 'ack-basic', code: ack,
        sourceRevision: document.revision, options: {inAppDraft: true}});
    document = addCodeProjection(document, {lang: 'python', code: python,
        sourceRevision: document.revision, options: {inAppDraft: true}, runtime: 'skulpt'});
    f.editor.setState(f.editor.codeDocumentState(document));
    await f.editor.applyDeviceSelection('pico', {keepPythonDraft: true});
    assert.equal(f.editor.state.codeDocument.runtime, 'pico-micropython');
    const edited = python + 'print("edited on Pico")\n';
    f.editor.setActiveCode(edited);
    assert.equal(f.editor.state.codeDocument.runtime, 'pico-micropython');
    await f.editor.switchTab('pseudocode');
    await f.editor.switchTab('python');
    assert.equal(f.editor.state.codeDocument.runtime, 'pico-micropython');
    assert.equal(f.editor.writeAutosave(), true);
    const fresh = fixture({storage: f.storage, target: null});
    fresh.editor.setState(fresh.editor.codeDocumentState(fresh.editor.readAutosave()));
    f = fresh;
    assert.equal(f.editor.state.codeDocument.target, 'pico');
    assert.equal(f.editor.state.codeDocument.runtime, 'pico-micropython');
    assert.equal(f.editor.activeCode(), edited);
    assert.equal(f.editor.state.buffers.pseudocode, primary);
    assert.equal(f.editor.state.buffers['ack-basic'], ack);
    await f.editor.applyDeviceSelection(null, {keepPythonDraft: true});
    f.editor.setActiveCode(edited + 'print("back in app")\n');
    await f.editor.switchTab('pseudocode');
    await f.editor.switchTab('python');
    assert.equal(f.editor.state.codeDocument.target, null);
    assert.equal(f.editor.state.codeDocument.runtime, 'skulpt');
    assert.equal(f.editor.state.buffers.pseudocode, primary);
    assert.equal(f.editor.state.buffers['ack-basic'], ack);
    assert.equal(f.libraryCalls, 0, 'draft retargeting and switching must not regenerate primary source');
});

const nativeCowgol = readFileSync(new URL('./fixtures/cowgol-wasi/embedded-console.cow', import.meta.url), 'utf8');

test('unsupported native Cowgol opens Python on the first click and keeps both editable drafts', async () => {
    const f = fixture({lang: 'cowgol', code: nativeCowgol, target: null});
    const {editor} = f;
    const refusal = await editor.deriveBuffer(nativeCowgol, 'cowgol', 'python');
    assert.match(refusal.error, /unsupported token/i);
    editor.state.output = 'Cowgol embedded console';
    await editor.switchTab('python');
    await turn();
    assert.equal(editor.state.lang, 'python');
    assert.equal(editor.activeCode(), '');
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.output, null);
    assert.equal(editor.state.emptyTabOffer, null);
    assert.match(editor.state.status, /Opened Python without conversion/i);
    assert.equal(editor.state.conversionReport.preserved, false);
    assert.match(editor.state.conversionReport.direction, /Cowgol → Python/i);
    assert.equal(editor.state.codeDocument.lang, 'cowgol');
    assert.equal(editor.state.codeDocument.code, nativeCowgol);
    assert.equal(editor.state.codeDocument.runtime, 'skulpt');
    assert.equal(editor.state.codeDocument.projections.python.options.inAppDraft, true);

    const python = '# authored after opening Python\r\nprint(7)\r\n';
    editor.setActiveCode(python);
    await editor.switchTab('cowgol');
    assert.equal(editor.activeCode(), nativeCowgol);
    await editor.switchTab('python');
    assert.equal(editor.activeCode(), python);
    assert.equal(editor.writeAutosave(), true);
    const {editor: restored} = fixture({storage: f.storage, target: null});
    restored.setState(restored.codeDocumentState(restored.readAutosave()));
    assert.equal(restored.activeCode(), python);
    await restored.switchTab('cowgol');
    assert.equal(restored.activeCode(), nativeCowgol);
    assert.equal(f.libraryCalls, 0, 'unsupported source is refused before a generator receives it');
});

test('a failed Cowgol conversion preserves authored Python instead of reusing a stale generated view', async () => {
    const {editor} = fixture({lang: 'cowgol', code: nativeCowgol, target: null});
    const python = '# independent Python draft\nprint("keep me")\n';
    const document = editor.state.codeDocument;
    const stale = addCodeProjection(document, {lang: 'python', code: 'print("stale projection")\n',
        sourceRevision: document.revision, options: {driver: 'stale'}});
    editor.setState({...editor.codeDocumentState(selectCodeDocumentLanguage(stale, 'cowgol')),
        authoredSources: {python}});
    await editor.switchTab('python');
    await turn();
    assert.equal(editor.state.lang, 'python');
    assert.equal(editor.activeCode(), python);
    assert.equal(editor.state.codeDocument.projections.python.options.inAppDraft, true);
    assert.equal(editor.state.conversionReport.preserved, false);
    assert.equal(editor.state.buffers.cowgol, nativeCowgol);
});

test('a rejected Cowgol derivation still opens the destination and releases the busy guard', async () => {
    const {editor} = fixture({lang: 'cowgol', code: nativeCowgol, target: null});
    editor.deriveBuffer = async () => { throw new Error('Reader did not load'); };
    await editor.switchTab('python');
    await turn();
    assert.equal(editor.state.lang, 'python');
    assert.equal(editor.state.busy, false);
    assert.equal(editor.activeCode(), '');
    assert.equal(editor.state.buffers.cowgol, nativeCowgol);
    assert.equal(editor.state.conversionReport.preserved, false);
});

test('an older supplier cannot silently replace a requested owned JavaScript view with classic output', async () => {
    const f = fixture({owned: true, generatedJavaScript: 'console.log("old compiler");'});
    const document = f.editor.state.codeDocument;
    f.editor.switchTab('javascript'); await turn();
    assert.equal(f.editor.state.codeDocument, document);
    assert.equal(f.editor.state.lang, 'pseudocode');
    assert.equal(f.editor.activeCode(), defaultSource);
    assert.match(f.editor.state.status, /compiler revision does not support console programs/);
    assert.equal(f.editor.state.emptyTabOffer, 'javascript');
    assert.equal(f.editor.state.busy, false);
});

test('actual source edits and an undo revoke a pending derivation even when source text returns', async () => {
    const f = fixture({owned: true});
    const gate = deferred();
    const lib = f.editor.lib;
    f.editor.lib = async () => { await gate.promise; return lib(); };
    f.editor.switchTab('javascript');
    const revision = f.editor.state.codeDocument.revision;
    f.editor.setActiveCode('DEVICE pico\nSAY "temporary edit"');
    f.editor.setActiveCode(defaultSource);
    const document = f.editor.state.codeDocument;
    assert.equal(document.revision, revision + 2);
    gate.resolve(); await turn();
    assert.equal(f.editor.state.codeDocument, document);
    assert.equal(f.editor.state.lang, 'pseudocode');
    assert.deepEqual(document.projections, {});
    assert.equal(f.editor.activeCode(), defaultSource);
    assert.equal(f.editor.state.busy, false);
});

test('Logo and SQL save their own source and machine through Code autosave', () => {
    for (const [language, target, code] of [
        ['logo', 'i8086', 'repeat 4 [fd 40 rt 90]\n'],
        ['sql', 'i80386', 'SELECT 42;\n'],
        ['sql', null, 'SELECT 84;\n']
    ]) {
        const f = fixture();
        f.editor.state.lang = language;
        if (language === 'sql') f.editor.state.sqlProfile = target ? 'sqlite-dos' : 'sqlite-in-app';
        f.editor.setActiveCode(code);
        assert.equal(f.editor.state.codeDocument.lang, 'pseudocode', 'the guest draft leaves the prior author intact');
        assert.equal(f.editor.writeAutosave(), true);
        const reopened = fixture({storage: f.storage});
        const saved = reopened.editor.readAutosave();
        assert.equal(saved.lang, language);
        assert.equal(saved.target, target);
        assert.equal(saved.code, code);
    }
});

test('authored Python keeps explicit target and runtime through editing, saving and reopening', async () => {
    const f = fixture({lang: 'python', code: '# authored Python\nprint(1)\n', target: 'pico'});
    f.editor.setActiveCode('# authored Python\nprint(2)\n');
    assert.equal(f.editor.state.buffers.pseudocode, '');
    assert.equal(f.editor.currentDevice(), 'pico');
    assert.equal(f.editor.state.codeDocument.runtime, 'pico-micropython');
    assert.equal(f.editor.writeAutosave(), true);
    const reopen = fixture({storage: f.storage});
    Object.assign(reopen.editor.state, reopen.editor.codeDocumentState(reopen.editor.readAutosave()));
    assert.equal(reopen.editor.activeCode(), '# authored Python\nprint(2)\n');
    assert.equal(reopen.editor.state.lang, 'python');
    assert.equal(reopen.editor.currentDevice(), 'pico');
    assert.equal(reopen.editor.state.codeDocument.runtime, 'pico-micropython');

    await reopen.editor.applyDeviceSelection('');
    assert.equal(reopen.editor.currentDevice(), null);
    assert.equal(reopen.editor.state.codeDocument.runtime, 'skulpt');
    assert.equal(reopen.editor.activeCode(), '# authored Python\nprint(2)\n');
    assert.equal(reopen.editor.writeAutosave(), true);
    assert.equal(JSON.parse(f.storage.get('bw-code-autosave')).target, null);
    assert.equal(reopen.libraryCalls, 0, 'Changing an authored Python target does not roundtrip through Pseudocode');
});

test('editing Pico Python keeps a hidden Tcl draft through consecutive edits', () => {
    const {editor} = fixture({lang: 'python', code: 'print(1)\n', target: 'pico'});
    const tcl = 'puts "DOS worksheet"\n';
    editor.state.buffers.tcl = tcl;
    editor.state.authoredSources = {tcl};

    editor.setActiveCode('print(2)\n');
    assert.equal(editor.state.buffers.pseudocode, '');
    assert.equal(editor.state.authoredSources.tcl, tcl);

    editor.setActiveCode('print(3)\n');
    assert.equal(editor.currentDevice(), 'pico');
    assert.equal(editor.activeCode(), 'print(3)\n');
    assert.equal(editor.state.buffers.tcl, tcl);
});

test('retargeting Pseudocode while a generated tab is selected changes source and target atomically', async () => {
    const f = fixture();
    f.editor.switchTab('javascript'); await turn();
    const compiled = [];
    f.editor.compile = async options => { compiled.push(options); };
    await f.editor.applyDeviceSelection('i8086');
    assert.equal(f.editor.state.codeDocument.lang, 'pseudocode');
    assert.equal(f.editor.state.codeDocument.target, 'i8086');
    assert.equal(f.editor.state.codeDocument.selectedLang, 'javascript');
    assert.equal(f.editor.state.buffers.javascript, '', 'A generated view for the old device is invalidated');
    assert.equal(f.editor.state.codeDocument.code, defaultSource.replace('DEVICE pico', 'DEVICE I8086'));
    assert.deepEqual(compiled, [{pseudocode: f.editor.state.codeDocument.code}]);
    await f.editor.applyDeviceSelection('');
    assert.equal(f.editor.currentDevice(), null);
    assert.equal(f.editor.state.codeDocument.runtime, null);
    assert.equal(f.editor.state.codeDocument.code, defaultSource.replace('DEVICE pico\n', ''));
    assert.equal(f.editor.state.lang, 'pseudocode');
});

test('changing machines from a BASIC view leaves BAS selected even when ASM owns the document', async () => {
    const f = fixture({lang: 'asm', code: 'nop', target: null});
    await f.editor.switchTab('basic');
    assert.equal(f.editor.state.lang, 'basic');
    await f.editor.applyDeviceSelection('arduino-uno');
    assert.equal(f.editor.state.lang, 'basic');
    assert.equal(f.editor.state.codeDocument.selectedLang, 'basic');
    assert.equal(f.editor.currentDevice(), 'arduino-uno');
    assert.equal(f.editor.state.basicProfile, 'bbc-c99');
    assert.equal(f.editor.activeCode(), '');
    assert.equal(f.editor.state.buffers.asm, 'nop');
});

test('retargeting a BASIC draft clears source attached to the old dialect', async () => {
    const f = fixture({lang: 'basic', code: '10 PRINT "Z80"', target: 'z80'});
    f.editor.state.basicProfile = 'bbc';
    await f.editor.applyDeviceSelection('arduino-uno');
    assert.equal(f.editor.state.lang, 'basic');
    assert.equal(f.editor.state.basicProfile, 'bbc-c99');
    assert.equal(f.editor.activeCode(), '');
});

test('switching from in-app BASIC to Calliope keeps BAS without choosing an unsupported profile', async () => {
    const f = fixture({lang: 'basic', code: 'PRINT "host only"', target: null});
    f.editor.state.basicProfile = 'crispbasic';
    f.editor.codeModeSupported = () => false;
    await f.editor.applyDeviceSelection('calliopemini');
    assert.equal(f.editor.state.lang, 'basic');
    assert.equal(f.editor.codeDevice(), 'calliopemini');
    // The Calliope mini has its own compiled CrispBASIC profile, which is
    // supported there; the host-only in-app profile is not carried over.
    assert.equal(f.editor.selectedBasicProfile()?.id, CALLIOPE_BASIC_PROFILE);
    assert.equal(f.editor.activeCode(), '');
});

for (const lang of ['python', 'pseudocode']) {
    test(`switching from Pico ${lang} restores the hidden Tcl draft`, async () => {
        const code = lang === 'python' ? 'print(1)\n' : defaultSource;
        const {editor, storage} = fixture({lang, code, target: 'pico'});
        const tcl = 'puts "DOS worksheet"\n';
        editor.state.buffers.tcl = tcl;
        editor.state.authoredSources = {tcl};

        await editor.applyDeviceSelection('');
        assert.equal(editor.currentDevice(), null);
        const primarySource = editor.activeCode();
        await editor.switchTab('tcl');
        assert.equal(editor.activeCode(), tcl);
        assert.equal(editor.state.codeDocument.lang, lang);

        const edited = 'puts "Edited worksheet"\n';
        editor.setActiveCode(edited);
        assert.equal(editor.writeAutosave(), true);
        const reopened = fixture({storage, target: null}).editor;
        reopened.setState(reopened.codeDocumentState(reopened.readAutosave()));
        assert.equal(reopened.activeCode(), edited);
        await reopened.switchTab(lang);
        assert.equal(reopened.activeCode(), primarySource);
    });
}

test('oversized live edits remain visible while autosave refuses without replacing the last good record', () => {
    const f = fixture();
    assert.equal(f.editor.writeAutosave(), true);
    const saved = f.storage.get('bw-code-autosave');
    const large = '# '.repeat(CODE_DOCUMENT_MAX_BYTES);
    assert.doesNotThrow(() => f.editor.setActiveCode(large));
    assert.equal(f.editor.activeCode(), large);
    assert.equal(f.editor.state.codeDocument.code, large);
    assert.equal(f.editor.writeAutosave(), false);
    assert.equal(f.storage.get('bw-code-autosave'), saved);
    assert.match(f.editor._codeSaveError, /could not be saved/);
    assert.equal(f.editor.state.status, f.editor._codeSaveError);
    f.editor.setActiveCode('SAY "small enough"');
    assert.equal(f.editor.writeAutosave(), true);
    assert.equal(f.editor._codeSaveError, null);
    assert.equal(JSON.parse(f.storage.get('bw-code-autosave')).code, 'SAY "small enough"');
});

test('future autosave versions remain untouched until an explicit authored replacement', () => {
    const f = fixture();
    const future = JSON.stringify({version: 999, lang: 'python', code: 'future source'});
    f.storage.set('bw-code-autosave', future);
    const document = f.editor.state.codeDocument;
    assert.equal(f.editor.readAutosave(), null);
    assert.match(f.editor._codeRestoreError, /saved source is retained/);
    assert.equal(f.editor.writeAutosave(), false);
    assert.equal(f.storage.get('bw-code-autosave'), future);
    assert.equal(f.editor.state.codeDocument, document);
    f.editor.setActiveCode('SAY "explicit replacement"');
    assert.equal(f.editor.writeAutosave(), true);
    assert.equal(JSON.parse(f.storage.get('bw-code-autosave')).code, 'SAY "explicit replacement"');
});

test('From blocks records canonical source, owned JavaScript provenance and retained diagnostics', async () => {
    const f = fixture({lang: 'javascript', code: 'console.log("old author");', owned: true});
    f.editor.blockSource = defaultSource + '  # unsupported: custom extension command\n';
    await f.editor.fromBlocks();
    assert.equal(f.editor.state.codeDocument.lang, 'pseudocode');
    assert.equal(f.editor.state.codeDocument.code, f.editor.blockSource);
    assert.equal(f.editor.state.codeDocument.selectedLang, 'javascript');
    assert.equal(f.editor.activeCode(), ownedJS);
    assert.equal(f.editor.state.codeDocument.target, 'pico');
    assert.equal(f.editor.state.codeDocument.runtime, 'javascript');
    assert.equal(f.editor.state.codeDocument.projections.javascript.execution, OWNED_CONSOLE_EXECUTION);
    assert.deepEqual(f.editor.state.conversionReport.unsupported, ['custom extension command']);
    assert.deepEqual(f.editor.state.codeDocument.projections.javascript.diagnostics.unsupported,
        ['custom extension command']);
    assert.equal(f.editor.state.busy, false);
});

test('From blocks preserves independent drafts and refreshes the generated views', async () => {
    const generatedJavaScript = 'console.log(42);\n';
    const {editor} = fixture({target: null, generatedJavaScript});
    let document = selectPascalEngine(selectCodeDocumentLanguage(editor.state.codeDocument, 'pascal'), 'pascal-p5');
    const python = 'print("Separate Python worksheet")\n';
    const tcl = 'puts "Separate Tcl worksheet"\n';
    document = addCodeProjection(document, {lang: 'python', code: python, sourceRevision: document.revision,
        options: {inAppDraft: true}});
    document = addCodeProjection(document, {lang: 'tcl', code: tcl, sourceRevision: document.revision,
        options: {inAppDraft: true}});
    document = addCodeProjection(document, {lang: 'pascal', code: 'program Separate; begin end.',
        sourceRevision: document.revision, options: {inAppDraft: true}});
    document = addCodeProjection(document, {lang: 'javascript', code: 'stale generated JS',
        sourceRevision: document.revision});
    editor.setState(editor.codeDocumentState(selectCodeDocumentLanguage(document, 'pseudocode')));
    editor.blockSource = 'WHEN flag clicked:\n  say "Read from the current project"\n';

    await editor.fromBlocks();

    assert.equal(editor.activeCode(), editor.blockSource);
    assert.equal(editor.state.buffers.python, python);
    assert.equal(editor.state.buffers.tcl, tcl);
    assert.equal(editor.state.buffers.javascript, generatedJavaScript);
    assert.deepEqual(editor.state.codeDocument.pascal, document.pascal);
    assert.equal(editor.state.buffers.pascal, 'program Separate; begin end.');
    await editor.switchTab('python');
    assert.equal(editor.activeCode(), python);
    await editor.switchTab('tcl');
    assert.equal(editor.activeCode(), tcl);
});

test('Blocks conversion publication retains an empty independent view and its source revision', () => {
    const {editor} = fixture();
    editor.setActiveCode(defaultSource + '  say "revised"\n');
    const current = editor.state.codeDocument;
    const authored = addCodeProjection(current, {lang: 'python', code: '', sourceRevision: current.revision,
        options: {inAppDraft: true}});
    const generated = editor.codeDocumentWithBuffers(
        {pseudocode: authored.code, python: 'generated Python', javascript: 'generated JS'},
        'pseudocode', 'pseudocode', null, authored);
    assert.deepEqual(generated.projections.python, authored.projections.python);
    assert.equal(generated.projections.javascript.sourceRevision, authored.revision);
    assert.equal(generated.projections.javascript.code, 'generated JS');
});

test('From blocks with another selected language leaves owned JavaScript lazy', async () => {
    const f = fixture({owned: true, generatedJavaScript: 'old compiler cannot make owned JavaScript'});
    await f.editor.fromBlocks();
    assert.equal(f.editor.state.conversionReport.preserved, true);
    assert.equal(f.editor.state.buffers.javascript, '');
    assert.equal(f.generators.some(call => call.lang === 'javascript'), false);
    assert.equal(f.editor.state.codeDocument.code, defaultSource);
});

test('From blocks refuses unsupported owned JavaScript generation and keeps the existing document', async () => {
    const f = fixture({lang: 'javascript', code: 'console.log("retained");', owned: true,
        generatedJavaScript: 'console.log("unsupported old compiler");'});
    const document = f.editor.state.codeDocument;
    const buffers = f.editor.state.buffers;
    await f.editor.fromBlocks();
    assert.equal(f.editor.state.codeDocument, document);
    assert.equal(f.editor.state.buffers, buffers);
    assert.match(f.editor.state.status, /compiler revision does not support console programs/);
    assert.equal(f.editor.state.conversionReport.preserved, false);
    assert.equal(f.editor.state.busy, false);
});

for (const boundary of ['edit', 'edit-and-undo', 'vm', 'project', 'language', 'unmount']) {
    test(`From blocks cannot replace a newer ${boundary} while its compiler loads`, async () => {
        const f = fixture();
        const gate = deferred();
        const lib = f.editor.lib;
        f.editor.lib = async () => { await gate.promise; return lib(); };
        const pending = f.editor.fromBlocks();
        if (boundary === 'edit' || boundary === 'edit-and-undo') {
            f.editor.setActiveCode('SAY "newer source"');
            if (boundary === 'edit-and-undo') f.editor.setActiveCode(defaultSource);
        } else if (boundary === 'vm') f.editor.props = {vm: {...f.editor.props.vm}};
        else if (boundary === 'project') f.replaceProject();
        else if (boundary === 'language') {
            Object.assign(f.editor.state, f.editor.codeDocumentState(selectCodeDocumentLanguage(
                f.editor.state.codeDocument, 'asm')));
        } else f.editor._unmounted = true;
        f.editor.state.status = 'newer operation owns feedback';
        const document = f.editor.state.codeDocument;
        const buffers = f.editor.state.buffers;
        gate.resolve(); await pending;
        assert.equal(f.editor.state.codeDocument, document);
        assert.equal(f.editor.state.buffers, buffers);
        assert.equal(f.editor.state.status, 'newer operation owns feedback');
        assert.equal(f.editor.state.conversionReport, null);
    });
}

test('queued From blocks publication rechecks the latest editor when React applies its updater', async () => {
    const f = fixture();
    const gate = deferred();
    const lib = f.editor.lib;
    f.editor.lib = async () => { await gate.promise; return lib(); };
    const pending = f.editor.fromBlocks();
    f.editor.deferUpdates = true;
    gate.resolve(); await pending;
    assert.ok(f.queued.length >= 2, 'Publication and busy cleanup are deferred');
    f.editor.deferUpdates = false;
    f.editor.setActiveCode('SAY "typed after the result was queued"');
    f.editor.state.status = 'newer editor owns feedback';
    const document = f.editor.state.codeDocument;
    const buffers = f.editor.state.buffers;
    f.editor.flushUpdates();
    assert.equal(f.editor.state.codeDocument, document);
    assert.equal(f.editor.state.buffers, buffers);
    assert.equal(f.editor.state.status, 'newer editor owns feedback');
    assert.equal(f.editor.state.busy, false);
});

test('machine-generated assembly registers a view without replacing an authored document', () => {
    const f = fixture();
    const document = f.editor.state.codeDocument;
    const buffers = f.editor.state.buffers;
    Object.assign(f.editor.state, f.editor.codeProjectionState(f.editor.state, document, buffers, 'asm', 'MOV AX, 42'));
    assert.equal(f.editor.state.codeDocument.code, defaultSource);
    assert.equal(f.editor.state.codeDocument.lang, 'pseudocode');
    assert.equal(f.editor.state.codeDocument.projections.asm.code, 'MOV AX, 42');
    assert.equal(f.editor.state.lang, 'pseudocode');
    f.editor.setActiveCode('SAY "newer author"');
    assert.deepEqual(f.editor.codeProjectionState(f.editor.state, document, buffers, 'asm', 'MOV AX, 1'), {});
    const own = fixture({lang: 'asm', code: '; authored assembly\nMOV AX, 7'});
    assert.deepEqual(own.editor.codeProjectionState(own.editor.state, own.editor.state.codeDocument,
        own.editor.state.buffers, 'asm', 'generated replacement'), {});
});


test('a guest worksheet keeps the canonical Code document and its own draft', async () => {
    const {editor} = fixture();
    const original = editor.state.codeDocument;
    for (const [lang, source] of [['sql', 'SELECT 42;'], ['logo', 'repeat 4 [fd 20 rt 90]']]) {
        editor.setState({lang});
        editor.setActiveCode(source);
        assert.equal(editor.codeDocumentSnapshot(), original);
        assert.equal(editor.activeCode(), source);
        await editor.switchTab('pseudocode');
        assert.equal(editor.state.lang, 'pseudocode');
        assert.equal(editor.state.buffers[lang], source);
        assert.equal(editor.codeDocumentSnapshot(), original);
    }
});

test('opening the generic 8052 gallery example selects its UART machine and ACK Run action', async () => {
    const Editor = codeDocumentEditorClass(source, exampleMethods, {
        pickLocale: locale => locale,
        setProjectTitle: title => ({title}),
        confirmAsync: async () => true,
        DEVICE_BY_ID: {},
        window: {}, setCircuitView: () => {}
    });
    const editor = new Editor();
    const titles = [];
    editor.props = {locale: 'en', dispatch: action => titles.push(action.title)};
    editor.state = {lang: 'c', buffers: {c: 'return 0;'}, codeExampleLibrary: {
        codeExampleAcceptsTarget, codeExampleBasicProfile, codeExampleMachines, resolveCodeExampleTarget
    }};
    editor.publishGameControls = () => {};
    editor.L = {noChips: 'Scratch stage', stError: message => `Error: ${message}`};
    editor.setState = applyEditorState;
    const example = examplesForCode.find(item => item.language === 'c' && item.routes?.includes('ack:mcs51'));
    await editor.chooseCodeExample(example, 'generic-8052');
    assert.equal(editor.codeDevice(), 'generic-8052');
    assert.equal(editor.state.codeDocument.code, example.source);
    assert.equal(editor.state['run:c:generic-8052'], 'bw-ack-run');
    assert.deepEqual(titles, [example.title.en]);
});

test('Spectrum Assembly drafts resolve their machine without re-entering the BASIC profile lookup', () => {
    const Editor = codeDocumentEditorClass(source, '');
    const editor = new Editor();
    const asm = 'ld a, #2\nout (0xfe), a\n';
    for (const target of ['zx48', 'zx128']) {
        const pseudocode = 'DEVICE ' + target + '\n';
        const document = createCodeDocument({lang: 'pseudocode', code: pseudocode, target});
        editor.state = {
            lang: 'asm', codeDocument: document, buffers: {pseudocode, asm},
            basicProfile: 'crispbasic', basicPortableLibrary: true
        };
        const snapshot = editor.codeDocumentSnapshot();
        assert.equal(editor.currentDevice(), target);
        assert.equal(editor.codeDevice(), target);
        assert.equal(snapshot.code, asm);
        assert.equal(snapshot.generationOptions.basicMode, undefined);
        assert.equal(editor.state.codeDocument, document);
    }
});

test('gallery replacements and machine switches retain other Pascal dialect drafts in the saved project', async () => {
    const records = new Map();
    const Editor = codeDocumentEditorClass(source, methods + '\n' + exampleMethods, {
        pickLocale: () => 'en', confirmAsync: async () => true, setProjectTitle: title => ({title}),
        DEVICE_BY_ID: {i8086: {}}, window: {}, BW_AUTOSAVE_KEY: 'bw-code-autosave',
        DOS_SOURCE_LANGUAGES: {sql: 'i80386', logo: 'i8086'},
        localStorage: {getItem: key => records.get(key), setItem: (key, value) => records.set(key, value)}
    });
    const makeEditor = () => {
        const e = new Editor();
        e.props = {locale: 'en', vm: {runtime: {}}, dispatch () {}};
        e.state = {buffers: {}, codeExampleLibrary: {codeExampleAcceptsTarget, codeExampleMachines, resolveCodeExampleTarget, codeExampleBasicProfile}};
        e.setState = applyEditorState;
        e.publishGameControls = () => {};
        e.L = {stError: String};
        return e;
    };
    const previous = 'program Future;\r\n{ Größe Δ } begin end.\r\n';
    const pascal = createCodeDocument({lang: 'pascal', code: previous,
        pascal: {engine: 'future-dialect', provider: 'future-provider', profiles: {'scratch-stage': 'future-action'}}});
    const e = makeEditor();
    e.setState(e.codeDocumentState(pascal));
    const ackSource = 'program New;\r\n{ Prüfsumme } begin end.\r\n';
    await e.chooseCodeExample({id: 'next', title: 'Next', language: 'pascal', source: ackSource}, null);
    assert.equal(e.activeCode(), ackSource);
    assert.equal(e.state.codeDocument.pascal.drafts['future-dialect'].code, previous);
    await e.chooseCodeExample({id: 'cross', title: 'Cross', language: 'c', machine: 'i8086', source: 'int x;'}, 'i8086');
    assert.equal(e.state.codeDocument.code, 'int x;');
    assert.equal(e.state.codeDocument.target, 'i8086');
    await e.switchTab('pascal');
    assert.equal(e.activeCode(), ackSource);
    assert.equal(e.writeAutosave(), true);
    const reopened = makeEditor();
    reopened.setState(reopened.codeDocumentState(reopened.readAutosave()));
    assert.equal(reopened.codeDevice(), 'i8086');
    assert.equal(reopened.activeCode(), ackSource);
    openedFuture(reopened);

    await e.chooseCodeExample({id: 'worksheet', title: 'SQL', language: 'sql', machine: 'i80386', source: 'SELECT 42;'}, 'i80386');
    assert.equal(e.writeAutosave(), true);
    const guest = makeEditor();
    guest.setState(guest.codeDocumentState(guest.readAutosave()));
    assert.equal(guest.activeCode(), 'SELECT 42;');
    await guest.switchTab('pascal');
    assert.equal(guest.activeCode(), ackSource);
    openedFuture(guest);

    function openedFuture (pane) {
        pane.setState(pane.codeDocumentState(selectPascalEngine(pane.codeDocumentSnapshot(), 'future-dialect')));
        assert.equal(pane.activeCode(), previous);
        assert.equal(pane.state.codeDocument.pascal.provider, 'future-provider');
    }
});

test('opening the P5 checksum uses its Stage profile and restores the original ACK source separately', async () => {
    const Editor = codeDocumentEditorClass(source, methods + '\n' + exampleMethods, {
        pickLocale: () => 'en', confirmAsync: async () => true, setProjectTitle: title => ({title}),
        window: {}, localStorage: {getItem: () => null}
    });
    const pane = new Editor();
    pane.props = {locale: 'en', vm: {runtime: {}}, dispatch () {}};
    pane.state = {buffers: {}, codeExampleLibrary: {codeExampleAcceptsTarget, codeExampleMachines, resolveCodeExampleTarget, codeExampleBasicProfile}};
    pane.setState = applyEditorState;
    pane.publishGameControls = () => {};
    pane.L = {stError: String};
    const original = 'program Prior;\r\n{ Ä } begin end.\r\n';
    pane.setState(pane.codeDocumentState(createCodeDocument({lang: 'pascal', code: original,
        pascal: {engine: 'ack', provider: null, profiles: {'scratch-stage': 'bw-ack-in-app-em44-run'}}})));
    const lesson = examplesForCode.find(item => item.id === 'pascal-crisplib-crc16-p5');
    await pane.chooseCodeExample(lesson, null);
    assert.equal(pane.activeCode(), lesson.source);
    assert.equal(pane.codeDevice(), null);
    assert.equal(pane.codeActionPreference('run:pascal:'), lesson.runProfile);
    assert.equal(pane.state.codeDocument.pascal.engine, 'pascal-p5');
    assert.equal(pane.state.codeDocument.pascal.provider, 'standalone-pascal');
    assert.equal(selectPascalEngine(pane.codeDocumentSnapshot(), 'ack').code, original);
});

test('reopening an in-app BASIC autosave restores the standalone buffer without inventing a machine', () => {
    const listing = '10 REM INTRO\n20 PRINT "PIANO"\n';
    // CrispBASIC CPC and the C64 BASIC profiles live under their simulated
    // machines since #2638/#2647; only device-less in-app profiles restore here.
    for (const basicProfile of ['crispbasic-sdl']) {
        for (const remote of [true, false]) {
            const Editor = codeDocumentEditorClass(source, codeEditorMethod(source, 'activeCode () {'), {
                remoteMachineImagesAllowed: () => remote
            });
            const editor = new Editor();
            const saved = createCodeDocument({lang: 'basic', code: listing, target: null, generationOptions: {basicProfile}});
            const state = editor.codeDocumentState(saved);
            const buffers = {...state.buffers, pseudocode: '# learner draft\n', 'pico-crispbasic': 'REM Pico'};
            editor.state = {...state, ...editor.restoreStandaloneBasic({...state, buffers, libraryTarget: 'pico'}, saved)};
            assert.equal(editor.codeDevice(), null);
            assert.equal(editor.selectedBasicProfile().id, basicProfile);
            assert.equal(editor.activeCode(), listing);
            assert.equal(editor.state.buffers.pseudocode, buffers.pseudocode);
            assert.equal(editor.state.buffers['pico-crispbasic'], 'REM Pico');

            const pico = editor.restoreCodeBuffer({buffers}, {lang: 'basic', profile: 'pico-crispbasic', code: listing});
            assert.equal(pico.basicProfile, remote ? 'pico-crispbasic' : undefined);
            assert.equal(pico.buffers.pseudocode, (remote ? 'DEVICE PICO\n' : '') + buffers.pseudocode);
        }
    }
});

test('a BASIC machine change detaches the previous gallery edition from the new draft', async () => {
    const {editor} = fixture({lang: 'basic', code: '10 PRINT "Z80"', target: 'z80'});
    const exampleId = 'electron-piano-bbc-z80-en';
    Object.assign(editor.state.codeDocument.generationOptions, {basicProfile: 'bbc', exampleId});
    Object.assign(editor.state, {basicProfile: 'bbc', basicEdition: {key: exampleId}});
    await editor.applyDeviceSelection('arduino-uno');
    assert.equal(editor.state.basicProfile, 'bbc-c99');
    assert.equal(editor.state.codeDocument.generationOptions.exampleId, undefined);
    assert.equal(editor.state.basicEdition, null);
    assert.equal(editor.activeCode(), '');
});
