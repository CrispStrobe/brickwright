// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {compileMakeCode, compileMakeCodeForEmulator} from '../overlay/scratch-gui/src/lib/bw-makecode/pxt-runtime.js';
import JSZip from 'jszip';
import {makeCodeProjectFile} from '../overlay/scratch-gui/src/lib/bw-makecode/project-file.js';
import {driveMakeCodeOutput} from '../overlay/scratch-gui/src/lib/bw-makecode/pin-drive.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const read = file => readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${file}.jsx`,
    import.meta.url), 'utf8');
const importer = readPseudocodeImporterSource();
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
    'async exportArcade () {',
    "async exportPlayableGame (target, sourceKind = 'blocks') {",
    'async exportMakeCodeSource () {',
    'async exportBoardsMakeCode (source) {',
    'async makeCodeSubject () {',
    'async loadArcadeBoards () {',
    'makeCodeRunOffered (target) {',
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
const files = {'pxt.json': '{"name":"Code"}', 'main.ts': 'basic.showNumber(42)'};
const subject = {name: 'Code', target: 'microbit', files};
const successful = {success: true, outfiles: {'binary.hex': 'hex', 'binary.js': 'sim program'}};

function editorFixture ({code = 'DEVICE MICROBIT', state = {}, target = 'microbit', subjectLoader, compile, save, modules = {}, fetch} = {}) {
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
        fetch,
        loadModule: async name => ({
            'bw-makecode/pxt-runtime.js': pxt,
            'bw-makecode/index.js': {makeCodeProjectFile, exportToMakeCode: project => ({files: project.files})},
            jszip: {default: JSZip},
            ...modules,
            'bw-board/hex-app-region.js': {hexToSegments: () => [{addr: 0, data: Uint8Array.of(1)}]},
            'bw-board/bin-to-elf.js': {binToElf: () => Uint8Array.of(0x7f, 0x45, 0x4c, 0x46)}
        }[name]),
        // The emulator converts the built hex through the shared micro:bit V2 helper.
        microbitV2HexToElf: async () => Uint8Array.of(0x7f, 0x45, 0x4c, 0x46),
        showDebuggerOnStage: () => events.push({type: 'show-debugger'}),
        MAKECODE_FIRMWARE: {microbit: 'hex', calliopemini: 'hex'},
        MAKECODE_EDITOR: {},
        arcadeBoardKey: item => item.variant,
        downloadBlob: save || (async (name, blob, options) => downloads.push({name, blob, options}))
    });
    window.dispatchEvent = event => events.push(event);
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, isVisible: false};
    editor.state = {lang: 'pseudocode', libraryTarget: target, buffers: {pseudocode: code}, ...state};
    editor.L = {mcNothingToRun: 'Nothing to run', mcBoardNone: 'Select a board', mcRunCompiling: String,
        mcEmulateBuilding: String, mcFirmwareBuilding: String, mcEmulateStarted: String, mcFirmwareDone: String,
        mcBoardFirmwareDone: String, mcBoardCompileErrors: String, mcBoardsCompiling: String,
        mcBoardsFirmwareBuilding: String, mcBoardsFirmwareDone: String, mcBoardsStarted: String,
        mcRunStarted: name => `Running ${name}`, arcStarted: () => 'Arcade running',
        arcDone: String, mcFailed: (action, message) => `${action}: ${message}`, mcBoardsExportDone: String,
        gameDone: String, gameRefused: String};
    editor.makeCodeSubject = subjectLoader || (async () => subject);
    editor.boardSubjects = async () => ({name: 'Pair', subjects: [
        {...subject, name: 'A'}, {...subject, name: 'B', target: 'calliopemini'}
    ]});
    editor.arcadeFromStage = async () => ({files, unsupported: []});
    editor.publishArcadeReport = (...args) => reports.push(args);
    editor.makeCodeOriginalStatus = () => ({status: 'none'});
    editor.lib = async () => ({default: class { parse (text) { return {files: {...files, 'main.ts': text}}; } }});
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

for (const [action, multi, expected] of [
    ['downloadMakeCodeFirmware', false, 'microbit-code.hex'],
    ['downloadMakeCodeFirmware', true, 'microbit-pair-a.hex'],
    ['exportBoardsMakeCode', true, 'pair-a.mkcd'],
    ['exportArcade', false, 'arcade-code.mkcd'],
    ['exportMakeCodeSource', false, 'Code.zip']
]) {
    test(`${action} ${multi ? '(multiple boards)' : ''} withdraws its deferred save after a machine switch`, async () => {
        const saveStarted = deferred();
        const release = deferred();
        const attempts = [];
        const {editor, reports} = editorFixture({code: multi ? boardCode : undefined, save: async (name, blob, options) => {
            attempts.push(name);
            saveStarted.resolve({name, blob, options});
            await release.promise;
        }});
        editor._makeCodeProject = subject;
        const old = editor[action](boardCode);
        const saving = await saveStarted.promise;
        try {
            assert.equal(saving.name, expected);
            assert.equal(saving.options.isCurrent(), true);
            editor.setState({libraryTarget: 'z80'});
            editor.setState({status: 'New Z80 session'});
            assert.equal(saving.options.isCurrent(), false);
            if (action === 'exportArcade') assert.equal(saving.options.allowBrowserShare, false);
        } finally {
            release.resolve();
            await old;
        }
        assert.deepEqual(attempts, [expected]);
        assert.deepEqual(reports, []);
        assert.equal(editor.state.status, 'New Z80 session');
        assert.equal(editor.state.busy, false);
    });
}

for (const target of ['web', 'pygame']) {
    for (const change of ['revision', 'stage', 'title']) {
        test(`standalone ${target} export stops when the ${change} changes during ZIP generation`, async () => {
            const entered = deferred();
            const pending = deferred();
            const {editor, downloads} = editorFixture({modules: {
                'sb3-creator-game-export.js': {
                    loadSb3: async bytes => bytes,
                    exportGame: async (_snapshot, options) => {
                        assert.equal(options.target, target);
                        return {ok: true, name: 'game', files, report: {approximate: {}}};
                    },
                    zipExport: () => { entered.resolve(); return pending.promise; }
                },
                'sb3-creator-game-raster.js': {rasterizeInPage: () => {}},
                'standalone-game-source.js': {recordStandaloneGameSource: () => {}}
            }});
            let stage = {};
            editor.props.vm.runtime.getTargetForStage = () => stage;
            editor.props.vm.saveProjectSb3 = async () => new Blob(['snapshot']);
            const exportJob = editor.exportPlayableGame(target);
            await entered.promise;
            if (change === 'revision') editor._arcadeReportRevision = 1;
            if (change === 'stage') stage = {};
            if (change === 'title') editor.props.projectTitle = 'New title';
            pending.resolve(Uint8Array.of(42));
            await exportJob;
            assert.deepEqual(downloads, []);
            assert.equal(editor.state.busy, false);
        });
    }
}

test('an authored Pseudocode edit withdraws its still-pending standalone export', async () => {
    const entered = deferred();
    const pending = deferred();
    const code = 'STAGE:';
    const {editor, downloads} = editorFixture({code, target: null, modules: {
        'pseudocode-game-source.js': {
            buildPseudocodeGameSource: async source => {
                assert.equal(source, code);
                entered.resolve();
                return pending.promise;
            }
        },
        'sb3-creator-game-export.js': {
            loadSb3: async bytes => bytes,
            exportGame: () => assert.fail('The obsolete source must not reach the writer.')
        },
        'sb3-creator-game-raster.js': {},
        'standalone-game-source.js': {}
    }});
    editor.codeDocumentSnapshot = () => ({lang: 'pseudocode', code, target: null, revision: 1, runtime: null});
    editor.props.vm.saveProjectSb3 = async () => new Blob(['snapshot']);
    const job = editor.exportPlayableGame('web', 'pseudocode');
    await entered.promise;
    editor.state.buffers = {pseudocode: 'New code'};
    pending.resolve({project: {}, files: {}});
    await job;
    assert.deepEqual(downloads, []);
    assert.equal(editor.state.busy, false);
});

test('recovered source ZIP labels a changed listing even before it has been built into Blocks', async () => {
    const {editor, downloads} = editorFixture({code: 'DEVICE MICROBIT\n# edited'});
    editor._makeCodeProject = subject;
    editor._makeCodeImportedCode = 'DEVICE MICROBIT\n# imported';
    await editor.exportMakeCodeSource();
    assert.equal(downloads.length, 1);
    const zip = await JSZip.loadAsync(await downloads[0].blob.arrayBuffer());
    assert.match(await zip.file('BRICKWRIGHT-IMPORT.txt').async('string'), /changed since it was imported/);
    assert.equal(await zip.file('main.ts').async('string'), files['main.ts']);
});

test('Run compiles an edited import even when the translation has never been sent to Blocks', async () => {
    const code = 'DEVICE MICROBIT\n# edited source';
    const {editor, built} = editorFixture({code});
    delete editor.makeCodeSubject;
    editor._makeCodeProject = subject;
    editor._makeCodeImportedCode = 'DEVICE MICROBIT\n# earlier version';
    await editor.runInMakeCode();
    assert.equal(built.length, 1);
    assert.equal(built[0].files['main.ts'], code);
});

for (const [action, code] of [
    ['runInMakeCode', 'DEVICE MICROBIT'],
    ['runInMakeCode', boardCode],
    ['runAsArcade', 'DEVICE ARCADE']
]) {
    test(`${action} refuses a missing simulator program for ${code.includes(' AS ') ? 'multiple boards' : code}`, async () => {
        const {editor, events} = editorFixture({code, compile: async () => ({success: true, outfiles: {'binary.js': ' '}})});
        await editor[action]();
        assert.match(editor.state.status, /returned no .*simulator program/);
        assert.equal(editor.state.busy, false);
        assert.deepEqual(events, []);
    });
}

test('the Arcade board list shares one load and can retry a failure', async () => {
    const entered = deferred();
    const failing = deferred();
    let calls = 0;
    const {editor} = editorFixture({modules: {'bw-makecode/pxt-runtime.js': {arcadeBoards: () => {
        if (++calls === 1) { entered.resolve(); return failing.promise; }
        return [{variant: 'pybadge'}];
    }}}});
    const first = editor.loadArcadeBoards();
    const second = editor.loadArcadeBoards();
    await entered.promise;
    assert.equal(calls, 1);
    failing.reject(new Error('temporary error'));
    await Promise.all([first, second]);
    assert.deepEqual(editor.state.arcadeBoards, []);
    await editor.loadArcadeBoards();
    assert.deepEqual(editor.state.arcadeBoards, [{variant: 'pybadge'}]);
    assert.equal(calls, 2);
});

test('a successful HTML fallback is not a MakeCode runtime', async () => {
    const hit = deferred();
    const {editor} = editorFixture({fetch: async (url, init) => {
        hit.resolve();
        assert.equal(url, 'static/makecode/microbit/target.json');
        assert.equal(init.method, 'HEAD');
        return {ok: true, headers: new Headers({'Content-Type': 'text/html; charset=utf-8'})};
    }});
    assert.equal(editor.makeCodeRunOffered('microbit'), true);
    await hit.promise;
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(editor.makeCodeRunOffered('microbit'), false);
});

test('switching to Calliope cannot execute the original micro:bit project on the old target', async () => {
    const code = 'DEVICE CALLIOPEMINI\n# retargeted';
    const {editor, built} = editorFixture({code, target: 'calliopemini'});
    delete editor.makeCodeSubject;
    editor._makeCodeProject = subject;
    editor._makeCodeImportedCode = code;
    editor.makeCodeOriginalStatus = () => ({...subject, status: 'current'});
    await editor.runInMakeCode();
    assert.equal(built.length, 1);
    assert.equal(built[0].target, 'calliopemini');
    assert.equal(built[0].files['main.ts'], code);
});

test('MakeCode reports source preparation failure rather than treating the program as empty', async () => {
    const {editor, built, events} = editorFixture({
        subjectLoader: async () => { throw new Error('Named parse failure'); }
    });
    await editor.runInMakeCode();
    assert.equal(editor.state.status, 'Named parse failure');
    assert.equal(editor.state.busy, false);
    assert.deepEqual(built, []);
    assert.deepEqual(events, []);
});

test('fresh Arcade imports export the contained files before building any Scratch blocks', async () => {
    const code = 'DEVICE ARCADE\n# freshly imported';
    const {editor, downloads, reports} = editorFixture({code, target: 'arcade'});
    editor._makeCodeProject = {name: 'Code', target: 'arcade', files};
    editor._makeCodeImportedCode = code;
    editor.arcadeFromStage = () => assert.fail('an untouched import does not need to be regenerated from Blocks');
    await editor.exportArcade();
    assert.equal(downloads[0].name, 'arcade-code.mkcd');
    assert.deepEqual(JSON.parse(JSON.parse(await downloads[0].blob.text()).source), files);
    assert.match(reports[0].at(-1), /Recovered original/);
});
