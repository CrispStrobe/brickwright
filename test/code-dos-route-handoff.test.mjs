// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const methods = [
    'syncCodeRunRoute () {',
    'setCodeActionPreference (key, selected) {',
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    'async runDosInterpreter (route, source, {loading, failed, fetchToolchain, maxSteps, onPortAccess}) {',
    'runFeOnDosInterp (code) {',
    'runForthOnDosInterp (code) {',
    'runTclOnDosInterp (code) {',
    'async runPseudocodeOn8086 () {',
    'deliverAssembly (detail, blink, status, runningStatus = null) {',
    'async exportI8086 (kind) {',
    '_programName () {'
].map(signature => codeEditorMethod(source, signature)).join('\n');

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

function fixture (lang, code, bindings = {}) {
    const events = [], downloads = [];
    const storage = new Map();
    const window = {dispatchEvent: event => events.push(event)};
    const Editor = codeDocumentEditorClass(source, methods, {
        window, CustomEvent: class { constructor(type, {detail}) { Object.assign(this, {type, detail}); } },
        localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)},
        // deliverAssembly opens the debugger for an 8086 image.
        stcRunFor: () => null, showDebuggerOnStage: ({dispatch}) => dispatch('bw-debug-dock', 'top'),
        ...bindings
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, isVisible: false, projectTitle: 'DOS demo'};
    editor.L = {feRunning: 'Running fe', forthRunning: 'Running Forth', tclRunning: 'Running Tcl',
        feFailed: String, forthFailed: String, tclFailed: String,
        run8086Building: 'Building 8086', run8086Refused: String, run8086Failed: String,
        run8086Built: size => `Built ${size}`, run8086Running: size => `Running ${size}`, asmWarnings: () => '', export8086ComDone: size => `Saved COM ${size}`,
        export8086ImgDone: size => `Saved floppy ${size}`};
    editor.state = {lang, libraryTarget: 'i8086', buffers: {[lang]: code},
        driverMode: 'shim', asyncMode: false, eventsMode: false};
    editor.activeCode = () => editor.state.buffers[editor.state.lang];
    editor.setState = update => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
    };
    editor._download = (name, bytes, type) => downloads.push({name, bytes, type});
    editor.syncCodeRunRoute();
    return {editor, events, downloads, window};
}

const interpreters = [
    ['fe', 'fe', 'runFeOnDosInterp', ['fe.exe']],
    ['forth', 'forth', 'runForthOnDosInterp', ['forth.exe']],
    ['tcl', 'jim', 'runTclOnDosInterp', ['jim.exe', 'jimlib.tcl']]
];
for (const [language, tool, launch, files] of interpreters) {
    test(`${language} revokes its old DOS ROM fetch and only the active run publishes`, async () => {
        const requests = [];
        const loaded = [];
        const {editor} = fixture(language, 'old program', {
            fetch: (url, {signal}) => {
                const request = {...deferred(), signal, url};
                requests.push(request);
                return request.promise;
            },
            runDosToolchain: async (route, text, {fetchToolchain, signal, yieldEvery}) => {
                assert.equal(route, tool);
                assert.equal(signal instanceof AbortSignal, true);
                assert.equal(yieldEvery, 32_768);
                const payload = await fetchToolchain();
                loaded.push(payload);
                return {compile: {screen: `${text}\r\n`}};
            }
        });
        const old = editor[launch]();
        assert.equal(editor.state.busy, true);
        assert.equal(editor.state.running, true);
        editor.setState({libraryTarget: 'riscv32'});
        assert.deepEqual(requests.map(request => request.url), files.map(file => `static/roms/${file}`));
        assert.ok(requests.every(request => request.signal.aborted));
        assert.equal(editor.state.busy, false);
        assert.equal(editor.state.running, false);
        editor.setState({libraryTarget: 'i8086', buffers: {[language]: 'new program'}});
        const current = editor[launch]();
        const response = {ok: true, arrayBuffer: async () => Uint8Array.of(1).buffer};
        for (const request of requests.slice(0, files.length)) request.resolve(response);
        await old;
        assert.equal(loaded.length, 0);
        assert.equal(editor.state.output, '');
        assert.equal(editor.state.running, true);
        for (const request of requests.slice(files.length)) request.resolve(response);
        await current;
        assert.equal(loaded.length, 1);
        assert.deepEqual(loaded[0].compiler, Uint8Array.of(1));
        if (language === 'tcl') assert.deepEqual(loaded[0].support['JIMLIB.TCL'], Uint8Array.of(1));
        assert.equal(editor.state.output, 'new program');
        assert.equal(editor.state.busy, false);
    });
}

test('Forth cannot drive GPIO or report a stale interpreter error after a same-machine action switch', async () => {
    const pending = deferred();
    let port;
    const {editor, events} = fixture('forth', '1 0 pin!', {
        runDosToolchain: (_tool, _text, {onPortAccess}) => {
            port = onPortAccess;
            return pending.promise;
        }
    });
    const run = editor.runForthOnDosInterp();
    port({dir: 'in', port: 0x378, value: 1});
    port({dir: 'out', port: 0x380, value: 1});
    assert.equal(events.length, 0);
    port({dir: 'out', port: 0x378, value: 1});
    assert.deepEqual(events.map(event => [event.type, event.detail]), [
        ['bw-fpga-leds', {pins: [0]}],
        ['bw-fpga-output', {leds: [{pin: 0, high: true}]}]
    ]);
    editor.setCodeActionPreference('run:forth:i8086', 'other-forth-action');
    editor.setState({status: 'Current profile'});
    port({dir: 'out', port: 0x379, value: 1});
    pending.reject(new Error('old interpreter failed'));
    await run;
    assert.equal(events.length, 2);
    assert.equal(editor.state.status, 'Current profile');
    assert.equal(editor.state.running, false);
});

const listing = 'DEVICE i8086\nWHEN flag clicked:\n  print "DOS"\n';
for (const format of ['run', 'com', 'img']) {
    test(`Pseudocode 8086 ${format} discards a build from a machine that was left and reselected`, async () => {
        const loader = deferred();
        const {editor, events, downloads} = fixture('pseudocode', listing);
        editor.lib = () => loader.promise;
        const old = format === 'run' ? editor.runPseudocodeOn8086() : editor.exportI8086(format);
        assert.equal(editor.state.busy, true);
        editor.setState({libraryTarget: 'z80'});
        assert.equal(editor.state.busy, false);
        editor.setState({libraryTarget: 'i8086', status: 'Current machine'});
        loader.resolve({default: SB3Creator});
        await old;
        assert.equal(editor.state.status, 'Current machine');
        assert.deepEqual(events, []);
        assert.deepEqual(downloads, []);
        assert.equal(editor.state.buffers.asm, undefined);
    });
}

test('Pseudocode 8086 hands off a current COM and exports both formats', async () => {
    const {editor, events, downloads, window} = fixture('pseudocode', listing);
    editor.lib = async () => ({default: SB3Creator});
    await editor.runPseudocodeOn8086();
    const detail = events.find(event => event.type === 'bw-asm-rom-ready')?.detail;
    assert.ok(detail, editor.state.status);
    assert.equal(detail.codeRoute, editor._codeRunRoute);
    assert.equal(detail.slotId, 'com');
    assert.equal(window.__bwPendingMedia.detail, detail);
    assert.ok(events.some(event => event.type === 'bw-settings-change' && event.detail.key === 'bw-debug-dock'),
        'the debugger that runs the image is opened');
    assert.match(editor.state.buffers.asm, /ORG 100h/);
    // The debugger starts the machine: "booting…" becomes "running".
    assert.match(editor.state.status, /^Built /);
    detail.bootCompletion.resolve();
    assert.equal(editor.state.status, `Running ${detail.rom.length}`);
    await editor.exportI8086('com');
    await editor.exportI8086('img');
    assert.deepEqual(downloads.map(download => download.name), ['dos-demo.com', 'dos-demo.img']);
    assert.deepEqual(downloads[0].bytes, detail.rom);
    assert.equal(downloads[1].bytes.length, 1440 * 1024);
    assert.equal(editor.state.busy, false);
});
