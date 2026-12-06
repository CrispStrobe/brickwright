// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {compileMakeCode, compileMakeCodeForEmulator} from '../overlay/scratch-gui/src/lib/bw-makecode/pxt-runtime.js';
import {driveMakeCodeOutput} from '../overlay/scratch-gui/src/lib/bw-makecode/pin-drive.js';

const read = file => readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${file}.jsx`,
    import.meta.url), 'utf8');
const importer = read('pseudocode-importer');
const methods = [
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    'beginMakeCodeBuild (readSource = () => this.state.buffers.pseudocode || \'\') {',
    'syncCodeRunRoute () {',
    'setCodeActionPreference (key, selected) {',
    'publishMakeCodeProgram (program) {',
    'clearCodeMakeCodeProgram () {',
    'async runInMakeCode () {',
    'async runBoardsInMakeCode (source) {',
    'async runOnEmulatedMicrobit () {',
    'async downloadMakeCodeFirmware () {',
    'async downloadBoardsFirmware (source) {',
    'async runAsArcade () {',
    'hasBoards (source) {',
    'beginArcadeReport () {'
].map(signature => codeEditorMethod(importer, signature)).join('\n').replace(
    /\bimport\(\s*(?:\/\*[\s\S]*?\*\/\s*)?(['"])(?:\.\.\/\.\.\/lib\/)?([^'"]+)\1\s*\)/g,
    (_match, _quote, name) => `loadModule(${JSON.stringify(name)})`
);

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

const boardCode = 'DEVICE MICROBIT AS A:\nDEVICE CALLIOPEMINI AS B:\n';
const files = {'pxt.json': '{}', 'main.ts': 'basic.showNumber(42)'};
const subject = {name: 'Code', target: 'microbit', files};
const successful = {success: true, outfiles: {'binary.hex': 'hex', 'binary.js': 'sim program'}};

function editorFixture ({code = 'DEVICE MICROBIT', state = {}, target = 'microbit', subjectLoader, compile} = {}) {
    const window = {};
    const events = [], built = [], downloads = [], reports = [];
    const storage = new Map();
    const pxt = {firmwareFile: () => ({bytes: Uint8Array.of(42)}),
        compileMakeCode: async options => {
            built.push(options);
            return compile ? compile(options) : successful;
        }};
    pxt.compileMakeCodeForEmulator = pxt.compileMakeCode;
    const Editor = codeDocumentEditorClass(importer, methods, {
        window, CustomEvent: class { constructor(type, {detail}) { Object.assign(this, {type, detail}); } },
        localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)},
        loadModule: async name => ({
            'bw-makecode/pxt-runtime.js': pxt,
            'bw-board/hex-app-region.js': {hexToSegments: () => [{addr: 0, data: Uint8Array.of(1)}]},
            'bw-board/bin-to-elf.js': {binToElf: () => Uint8Array.of(0x7f, 0x45, 0x4c, 0x46)}
        }[name]),
        // The emulator converts the built hex through the shared micro:bit V2 helper.
        microbitV2HexToElf: async () => Uint8Array.of(0x7f, 0x45, 0x4c, 0x46),
        showDebuggerOnStage: () => events.push({type: 'show-debugger'}),
        MAKECODE_FIRMWARE: {microbit: 'hex', calliopemini: 'hex'},
        MAKECODE_EDITOR: {},
        arcadeBoardKey: item => item.variant,
        downloadBlob: async (name, blob) => downloads.push({name, blob})
    });
    window.dispatchEvent = event => events.push(event);
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, isVisible: false};
    editor.state = {lang: 'pseudocode', libraryTarget: target, buffers: {pseudocode: code}, ...state};
    editor.L = {mcNothingToRun: 'Nothing to run', mcBoardNone: 'Select a board', mcRunCompiling: String,
        mcEmulateBuilding: String, mcFirmwareBuilding: String, mcEmulateStarted: String, mcFirmwareDone: String,
        mcBoardFirmwareDone: String, mcBoardCompileErrors: String, mcBoardsCompiling: String,
        mcBoardsFirmwareBuilding: String, mcBoardsFirmwareDone: String, mcBoardsStarted: String,
        mcRunStarted: name => `Running ${name}`, arcStarted: () => 'Arcade running'};
    editor.makeCodeSubject = subjectLoader || (async () => subject);
    editor.boardSubjects = async () => ({name: 'Pair', subjects: [
        {...subject, name: 'A'}, {...subject, name: 'B', target: 'calliopemini'}
    ]});
    editor.arcadeFromStage = async () => ({files, unsupported: []});
    editor.publishArcadeReport = (...args) => reports.push(args);
    editor.fetchedNote = () => '';
    editor.boardsFailure = editor.makeCodeFailure = error => error.message;
    editor.setState = update => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
    };
    editor.syncCodeRunRoute();
    return {editor, window, storage, events, built, downloads, reports};
}

test('changing machine during MakeCode subject preparation prevents the compiler from starting', async () => {
    const pending = deferred();
    const {editor, built, events} = editorFixture({subjectLoader: () => pending.promise});
    const old = editor.runInMakeCode();
    assert.equal(editor.state.busy, true);
    editor.setState({libraryTarget: 'z80'});
    editor.setState({status: 'Z80 ready'});
    pending.resolve(subject);
    await old;
    assert.deepEqual(built, []);
    assert.deepEqual(events, []);
    assert.equal(editor.state.busy, false);
    assert.equal(editor.state.status, 'Z80 ready');
});

test('both current single-board and Arcade runs publish a route-owned program and retire it on a profile switch', async () => {
    for (const action of ['runInMakeCode', 'runAsArcade']) {
        const {editor, window, storage, events} = editorFixture();
        await editor[action]();
        const program = window.__bwMakeCodePending;
        assert.ok(program, editor.state.status);
        assert.equal(program.codeRoute, editor._codeRunRoute);
        assert.equal(events.at(-1).detail, program);
        assert.equal(storage.get('bw-debug-dock'), 'makecode');
        editor.setCodeActionPreference('run:pseudocode:microbit', 'bw-run-other');
        assert.equal(window.__bwMakeCodePending, undefined);
        assert.equal(storage.get('bw-debug-dock'), 'right');
        assert.equal(events.find(event => event.type === 'bw-makecode-unload').detail, program);
    }
});

for (const action of ['runInMakeCode', 'downloadMakeCodeFirmware']) {
    test(`multi-board ${action} cannot publish a partial pair after switching during the second compile`, async () => {
        const entered = deferred();
        const pending = deferred();
        const {editor, built, events, downloads} = editorFixture({code: boardCode, compile: options => {
            if (options.target === 'microbit') return successful;
            entered.resolve(options);
            return pending.promise;
        }});
        const old = editor[action]();
        const second = await entered.promise;
        assert.equal(built.length, 2);
        assert.equal(built[0].signal, second.signal);
        editor.setState({libraryTarget: 'z80'});
        assert.equal(second.signal.aborted, true);
        editor.setState({busy: true, status: 'Next machine compiling'});
        pending.resolve(successful);
        await old;
        assert.deepEqual(events, []);
        assert.deepEqual(downloads, []);
        assert.equal(editor.state.busy, true);
        assert.equal(editor.state.status, 'Next machine compiling');
    });
}

test('emulated micro:bit dispatches only the current route’s ELF image', async () => {
    const reached = deferred();
    const pending = deferred();
    const {editor, events} = editorFixture({compile: options => {
        reached.resolve(options.signal);
        return pending.promise;
    }});
    const old = editor.runOnEmulatedMicrobit();
    const signal = await reached.promise;
    editor.setState({libraryTarget: 'z80'});
    assert.equal(signal.aborted, true);
    pending.resolve(successful);
    await old;
    assert.deepEqual(events, []);
    editor.setState({libraryTarget: 'microbit'});
    await editor.runOnEmulatedMicrobit();
    assert.deepEqual(events.map(event => event.type), ['show-debugger', 'bw-asm-rom-ready']);
    const {detail} = events.at(-1);
    assert.equal(detail.codeRoute, editor._codeRunRoute);
    assert.equal(detail.labwiredChip, 'board:microbit-v2');
    assert.deepEqual(detail.firmware.bytes, Uint8Array.of(0x7f, 0x45, 0x4c, 0x46));
});

test('Arcade firmware requires a board and cannot download firmware built for a replaced board choice', async () => {
    const reached = deferred();
    const pending = deferred();
    const {editor, built, downloads} = editorFixture({
        subjectLoader: async () => ({...subject, target: 'arcade'}),
        state: {arcadeBoards: [{variant: 'a', ext: 'uf2'}, {variant: 'b', ext: 'uf2'}]},
        compile: options => { reached.resolve(options); return pending.promise; }
    });
    await editor.downloadMakeCodeFirmware();
    assert.equal(editor.state.status, 'Select a board');
    assert.deepEqual(built, []);
    editor.setState({arcadeBoard: 'a'});
    const old = editor.downloadMakeCodeFirmware();
    assert.equal((await reached.promise).hwVariant, 'a');
    editor.setState({arcadeBoard: 'b'});
    pending.resolve(successful);
    await old;
    assert.deepEqual(downloads, []);
    assert.equal(editor.state.busy, false);
});

test('editing the source project while Arcade compiles suppresses the obsolete run and report', async () => {
    const pending = deferred();
    const entered = deferred();
    const {editor, events, reports} = editorFixture({compile: options => {
        entered.resolve(options);
        return pending.promise;
    }});
    const old = editor.runAsArcade();
    assert.equal((await entered.promise).target, 'arcade');
    editor._arcadeReportRevision = 1;
    pending.resolve(successful);
    await old;
    assert.deepEqual(events, []);
    assert.deepEqual(reports, []);
    assert.equal(editor.state.busy, false);
});

for (const [factory, operation] of [[compileMakeCode, 'init'], [compileMakeCodeForEmulator, 'compile']]) {
    test(`route cancellation disposes the PXT ${factory.name} worker during ${operation}`, async context => {
        const previous = globalThis.Worker;
        const reached = deferred();
        let terminations = 0;
        globalThis.Worker = class {
            postMessage (request) {
                if (request.op === operation) reached.resolve();
                else queueMicrotask(() => this.onmessage({data: {id: request.id, ok: true, result: {}}}));
            }
            terminate () { terminations++; }
        };
        context.after(() => {
            if (previous === undefined) delete globalThis.Worker;
            else globalThis.Worker = previous;
        });
        const controller = new AbortController();
        const compilation = factory({target: 'microbit', files, baseUrl: 'https://example.invalid/', signal: controller.signal});
        await reached.promise;
        const stopped = assert.rejects(compilation, {name: 'AbortError'});
        controller.abort();
        await stopped;
        assert.equal(terminations, 1);
    });
}

function paneFixture () {
    const source = read('makecode-sim-pane');
    const methods = source.slice(source.indexOf('    onLoad (event)'), source.indexOf('    render () {'));
    const window = {};
    const Pane = new Function('window', 'driveMakeCodeOutput', `return class {${methods}}`)(window, driveMakeCodeOutput);
    const pane = new Pane();
    const frame = {}, writes = [], messages = [];
    const board = {setPin: (...args) => writes.push(args)};
    Object.assign(pane, {
        _frame: {current: {contentWindow: frame}}, inputs: new Map(), outputs: new Map(), state: {runId: 0},
        props: {vm: {runtime: {circuitBoard: board}}}, post: message => messages.push(message),
        setState (update, done) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); done?.(); }
    });
    const send = data => pane.onMessage({source: frame, data});
    return {pane, window, writes, messages, send};
}

test('unloading a MakeCode route stops the frame, releases the old board and ignores stale GPIO', () => {
    const {pane, window, writes, messages, send} = paneFixture();
    const codeRoute = {};
    const program = {target: 'microbit', js: 'old', codeRoute};
    pane.props.vm.runtime.bwCodeRunRoute = codeRoute;
    window.__bwMakeCodePending = program;
    pane.take(program);
    send({type: 'bw-makecode-host-ready'});
    send({type: 'bw-makecode-pins', pins: {p0: {out: true, value: 1023}}});
    const newBoard = {setPin: () => assert.fail('stale simulator drove the replacement board')};
    pane.props.vm.runtime = {circuitBoard: newBoard, bwCodeRunRoute: {}};
    send({type: 'bw-makecode-pins', pins: {p1: {out: true, value: 1023}}});
    pane.onUnload({detail: program});
    pane.take(program);
    send({type: 'bw-makecode-host-ready'});
    assert.deepEqual(writes, [['p0', 'pushpull', true], ['p0', 'input', false]]);
    assert.deepEqual(messages, [{type: 'bw-makecode-run', js: 'old'}, {type: 'bw-makecode-stop'}]);
    assert.equal(pane.state.program, null);
});

test('obsolete multi-board frames cannot start another board or relay a radio packet', () => {
    const source = read('makecode-multi-pane');
    const methods = ['run (index) {', 'onMessage (event) {'].map(signature => codeEditorMethod(source, signature)).join('\n');
    const Pane = new Function('radioPeers', `return class {${methods}}`)(() => [1]);
    const pane = new Pane();
    const sourceFrame = {};
    pane.frames = [{contentWindow: sourceFrame}, {}];
    pane.props = {isCurrent: () => false, program: {boards: [{js: 'old'}, {js: 'older'}]}};
    pane.post = () => assert.fail('obsolete radio command');
    pane.setState = () => assert.fail('obsolete frame published state');
    pane.run(0);
    pane.onMessage({source: sourceFrame, data: {type: 'bw-makecode-host-ready'}});
    pane.onMessage({source: sourceFrame, data: {type: 'radiopacket'}});
});
