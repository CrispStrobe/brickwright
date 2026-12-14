// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {createFrameChannel} from '../overlay/scratch-gui/src/lib/screen-session.js';

const source = readPseudocodeImporterSource();
const machineMethods = source.slice(source.indexOf('    closeRetroScreen () {'), source.indexOf('    renderCpcRomDialog () {'));
const screenKeyMethod = source.slice(source.indexOf('    handleCpcBasicScreenKey ('),
    source.indexOf('    async runCpcBasicSession ('));
const runBasic = source.indexOf('    async runBasic () {');
const workerRoute = source.slice(source.indexOf("        if (profile === 'cpcbasic') {", runBasic),
    source.indexOf('        if (selection.openSe)', runBasic));

function fixture() {
    const events = [];
    let active;
    const window = {bwMountScreenSession: face => {
        active = face;
        return () => { if (active === face) active = null; };
    }};
    const bindings = {
        window, createFrameChannel, RETRO_PROFILES: {'c64-basic': {machine: 'c64', open: true}},
        loadOpenC64Roms: async () => ({}), pickLocale: () => 'en', recordDiagnostic: () => {},
        SCREEN_FACE_KEYS: {c64: []}, joystickPorts: () => [2], retroErrorMessage: String,
        createRetroSession: async ({onFrame}) => {
            const frame = {width: 320, height: 200};
            onFrame(frame);
            return {
                promise: Promise.resolve(), stop() {}, keyDown(key) { events.push(key); }
            };
        }
    };
    const Editor = new Function(...Object.keys(bindings), `return class {
        ${machineMethods}
        ${codeEditorMethod(source, 'beginCodeConsoleRun () {')}
        ${codeEditorMethod(source, 'ownsCodeConsole (request) {')}
        ${screenKeyMethod}
        async runWorker (profile, selection, code) { ${workerRoute} }
    }`)(...Object.values(bindings));
    const editor = Object.assign(new Editor(), {
        props: {vm: {}}, state: {}, L: {stError: String}, basicProfileLabel: id => id,
        setState(patch) { Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch); },
        disposeCodeRun() { this.stopRetroMachine(); this._codeRunRequest = null; }
    });
    return {editor, events, window, active: () => active};
}

test('a completed emulated machine retains its final frame but releases its keyboard and closes on Stop', async () => {
    const {editor, events, active} = fixture();
    await editor.runRetroMachine('c64-basic', '10 END');
    assert.equal(editor.state.running, false);
    assert.equal(active().frames.latest.width, 320);
    active().keyDown('Enter');
    assert.deepEqual(events, []);
    editor.stopRetroMachine();
    assert.equal(active(), null);
});

test('CPCBasic retains its final frame, clears it on a route change, and ignores a replaced completion', async () => {
    const {editor, active} = fixture();
    let finish;
    let publish;
    editor.runCpcBasicSession = (_request, _code, onFrame) => {
        publish = onFrame;
        return new Promise(resolve => { finish = resolve; });
    };
    const old = editor.runWorker('cpcbasic', {}, '10 END');
    const finishOld = finish;
    const publishOld = publish;
    const current = editor.runWorker('cpcbasic', {}, '10 PLOT 10,10');
    const face = active();
    publishOld({width: 1});
    finishOld();
    await old;
    assert.equal(active(), face);
    assert.equal(face.frames.latest, null);

    publish({width: 640});
    finish();
    await current;
    assert.equal(active().frames.latest.width, 640);
    editor.disposeCodeRun();
    assert.equal(active(), null);
});

test('CPCBasic releases a face when the worker fails before producing a frame', async () => {
    const {editor, active} = fixture();
    editor.runCpcBasicSession = async () => {};
    await editor.runWorker('cpcbasic', {}, 'bad source');
    assert.equal(active(), null);
});

test('CPCBasic edits the same input line from Controller and rejects an old face', async () => {
    const {editor, active} = fixture();
    const chars = [];
    editor.runCpcBasicSession = request => {
        editor._codeSession = {id: 'worker', sendKey: key => chars.push(key)};
        editor._codeRunRequest = request;
        return Promise.resolve();
    };
    editor.submitCodeInput = (_event, input) => chars.push([input.requestId, editor.state.codeInputValue]);
    const running = editor.runWorker('cpcbasic', {}, '10 INPUT N$');
    const face = active();
    face.keyDown('K');
    face.keyUp('K');
    editor.state.codeInput = {runId: 'worker', requestId: 1};
    for (const key of ['4', '3', 'Backspace', '2', 'Enter']) face.keyDown(key);
    editor.disposeCodeRun();
    face.keyDown('X');
    await running;
    assert.deepEqual(chars, ['K', [1, '42']]);
});

test('CPCBasic ignores old Controller keys and frames after an in-place runtime replacement', async () => {
    const {editor, active} = fixture();
    const chars = [];
    let emitFrame;
    let finish;
    editor.props.vm.runtime = {};
    editor.runCpcBasicSession = (_request, _code, onFrame) => {
        editor._codeSession = {id: 'worker', sendKey: key => chars.push(key)};
        emitFrame = onFrame;
        return new Promise(resolve => { finish = resolve; });
    };
    const pending = editor.runWorker('cpcbasic', {}, '10 INPUT N$');
    const face = active();
    face.keyDown('A');
    emitFrame({width: 320});
    editor.props.vm.runtime = {};
    face.keyDown('B');
    emitFrame({width: 640});
    finish();
    await pending;
    assert.deepEqual(chars, ['A']);
    assert.equal(face.frames.latest.width, 320);
});

test('CPCBasic rechecks a queued Controller keystroke when React applies it', async () => {
    const {editor, active} = fixture();
    let update;
    editor.runCpcBasicSession = async () => {
        editor._codeSession = {id: 'worker'};
        editor.state.codeInput = {runId: 'worker', requestId: 1};
    };
    const pending = editor.runWorker('cpcbasic', {}, '10 INPUT N$');
    editor.setState = patch => { update = patch; };
    active().keyDown('X');
    editor._codeRunRoute = {};
    assert.equal(update(editor.state), null);
    await pending;
});

test('CPCBasic releases a mounted Controller face when the runtime changes during mounting', async () => {
    const {editor, window, active} = fixture();
    const mount = window.bwMountScreenSession;
    window.bwMountScreenSession = face => {
        const release = mount(face);
        editor.props.vm.runtime = {};
        return release;
    };
    editor.runCpcBasicSession = () => assert.fail('The retired Controller must not start a worker');
    await editor.runWorker('cpcbasic', {}, '10 END');
    assert.equal(active(), null);
});
