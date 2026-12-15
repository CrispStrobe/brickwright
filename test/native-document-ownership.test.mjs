// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {runProjectOperation} from '../overlay/scratch-gui/src/lib/bw-project-operation.js';
import {scopeAfter} from './helpers/js-scope.mjs';

const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = require('react');
const gui = new URL('../overlay/scratch-gui/src/', import.meta.url);
const read = file => readFileSync(new URL(file, gui), 'utf8');
const transform = file => require('@babel/core').transformSync(read(file), {
    filename: file, babelrc: false, configFile: false,
    presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]],
    plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')]
}).code;
const bindBridge = new Function('require', 'exports', 'window', 'document', transform('lib/tauri-bridge.js'));
const bindDownloader = new Function('require', 'exports', transform('containers/sb3-downloader.jsx'));

function deferred () {
    let resolve;
    const promise = new Promise(settle => { resolve = settle; });
    return {promise, resolve};
}
const tick = () => new Promise(resolve => setImmediate(resolve));

function fixture (options = {}) {
    const stage = {label: 'current'};
    const runtime = Object.assign(new EventEmitter(), {stage, getTargetForStage () { return this.stage; }});
    const loads = [];
    const vm = {runtime, async loadProject (bytes) {
        const label = new Uint8Array(bytes)[0];
        loads.push(label);
        await options.raw?.(label);
        runtime.stage = {label};
    }};
    const current = {vm, projectChanged: Boolean(options.changed), projectTitle: 'Original'};
    const messages = [];
    const store = {getState: () => ({scratchGui: current}), dispatch (action) {
        if (action.type === 'title') current.projectTitle = action.value;
        if (action.type === 'unchanged') current.projectChanged = false;
    }};
    let active = 'initial.sb3';
    let revision = 0;
    const calls = [];
    const tickets = new Map();
    const browser = Object.assign(new EventTarget(), {
        __brickwrightStore: store,
        __TAURI__: {core: {invoke: async (method, args) => {
            calls.push([method, args]);
            if (method === 'is_mobile') return options.mobile ? options.mobile() : false;
            if (method === 'clear_project_document') {
                await options.clear?.();
                active = null;
                return ++revision;
            }
            if (method === 'activate_project_document') {
                assert.equal(tickets.get(args.ticket), args.path);
                await options.activate?.();
                active = args.path;
                tickets.delete(args.ticket);
                return ++revision;
            }
            if (method === 'discard_open_project') tickets.delete(args.ticket);
            if (method === 'save_project_document') return options.save?.(args) ||
                {saved: true, name: args.filename, revision: ++revision};
            if (method === 'pending_project') return options.pending?.();
            return null;
        }}, event: options.event}
    });
    const document = new EventTarget();
    const modules = {
        './download-blob': () => {},
        './bw-project-load': (target, bytes, _filename, hooks) => runProjectOperation(target, async () => {
            await options.inspect?.(new Uint8Array(bytes)[0]);
            hooks?.beforeCommit?.();
            await (hooks?.loadScratch ? hooks.loadScratch(bytes) : target.loadProject(bytes));
            await options.sidecars?.();
            await hooks?.afterCommit?.();
        }),
        '../reducers/project-title': {setProjectTitle: value => ({type: 'title', value})},
        '../reducers/project-changed': {setProjectUnchanged: () => ({type: 'unchanged'})},
        './global-undo.js': {subscribeUndoState: listener => { listener(); }},
        './native-dialog': {nativeMessage: async (message, confirm) => {
            messages.push(message);
            return options.message ? options.message(confirm) : true;
        }}
    };
    const bridge = {};
    bindBridge(name => modules[name] || require(name), bridge, browser, document);
    return {bridge, current, store, calls, loads, vm, messages, tickets, browser,
        get active () { return active; },
        get methods () { return calls.map(([method]) => method); },
        offer (ticket, label, name = 'project.sb3') {
            const path = `/documents/${name}`;
            tickets.set(ticket, path);
            return {ticket, bytes: [label], name, path};
        },
        edit () { current.projectChanged = true; vm.runtime.emit('PROJECT_CHANGED'); }
    };
}

test('reopening the same path and file byte length is a new native document request', async () => {
    const f = fixture();
    assert.equal(await f.bridge.loadNativeProject(f.offer(1, 10)), true);
    assert.equal(await f.bridge.loadNativeProject(f.offer(2, 20)), true);
    assert.deepEqual(f.loads, [10, 20]);
    assert.deepEqual(f.calls.filter(([name]) => name === 'activate_project_document').map(([, args]) => args.ticket), [1, 2]);
});

test('the event and cold-launch deliveries of the same ticket prompt only once', async () => {
    const prompt = deferred();
    const answer = deferred();
    const f = fixture({changed: true, message: () => { prompt.resolve(); return answer.promise; }});
    const payload = f.offer(1, 12);
    const loading = f.bridge.loadNativeProject(payload);
    await Promise.race([prompt.promise, loading.then(() => assert.fail('open did not prompt'))]);
    const repeated = f.bridge.loadNativeProject(payload);
    answer.resolve(true);
    assert.equal(await loading, true);
    assert.equal(await repeated, false);
    assert.equal(f.messages.length, 1);
    assert.deepEqual(f.loads, [12]);
});

test('a late answer for an older file neither opens it nor discards the newer ticket', async () => {
    const prompt = deferred();
    const answer = deferred();
    let count = 0;
    const f = fixture({changed: true, message: () => {
        if (count++) return true;
        prompt.resolve();
        return answer.promise;
    }});
    const old = f.bridge.loadNativeProject(f.offer(1, 7, 'old.sb3'));
    await prompt.promise;
    const latest = f.bridge.loadNativeProject(f.offer(2, 9, 'new.sb3'));
    answer.resolve(false);
    assert.equal(await old, false);
    assert.equal(await latest, true);
    assert.deepEqual(f.loads, [9]);
    assert.equal(f.active, '/documents/new.sb3');
    assert.deepEqual(f.calls.filter(([name]) => name === 'discard_open_project').map(([, args]) => args.ticket), [1]);
});

test('a duplicate event cannot discard an open that has already started installing its archive', async () => {
    const raw = deferred();
    const entered = deferred();
    const f = fixture({raw: label => { if (label === 5) { entered.resolve(); return raw.promise; } }});
    const payload = f.offer(1, 5, 'first.sb3');
    const first = f.bridge.loadNativeProject(payload);
    await entered.promise;
    const second = f.bridge.loadNativeProject(f.offer(2, 8, 'second.sb3'));
    const repeated = f.bridge.loadNativeProject(payload);
    raw.resolve();
    assert.equal(await repeated, false);
    assert.equal(await first, true);
    assert.equal(await second, true);
    assert.deepEqual(f.loads, [5, 8]);
    assert.equal(f.active, '/documents/second.sb3');
});

test('an edit during project preflight protects the live project even after a confirmation', async () => {
    const inspecting = deferred();
    const inspected = deferred();
    const f = fixture({changed: true, inspect: () => { inspecting.resolve(); return inspected.promise; }});
    const pending = f.bridge.loadNativeProject(f.offer(1, 42));
    const rejected = assert.rejects(pending, /current project changed/);
    await inspecting.promise;
    f.edit();
    inspected.resolve();
    await rejected;
    assert.deepEqual(f.loads, []);
    assert.equal(f.active, 'initial.sb3');
    assert.equal(f.tickets.size, 0);
});

test('a regular VM load waiting for a native prompt unlinks the old file and stays independent', async () => {
    const prompt = deferred(), answer = deferred();
    const f = fixture({changed: true, message: () => { prompt.resolve(); return answer.promise; }});
    const pending = f.bridge.loadNativeProject(f.offer(1, 5, 'first.sb3'));
    const rejected = assert.rejects(pending, /current project changed/);
    await prompt.promise;
    await f.vm.loadProject(Uint8Array.of(9).buffer);
    answer.resolve(true);
    await rejected;
    assert.deepEqual(f.loads, [9]);
    assert.equal(f.active, null);
});

test('a package whose Scratch bytes installed but whose sidecars fail clears the old backing file', async () => {
    const f = fixture({sidecars: async () => { throw new Error('sidecar failure'); }});
    await assert.rejects(f.bridge.loadNativeProject(f.offer(1, 7)), /sidecar failure/);
    assert.deepEqual(f.loads, [7]);
    assert.equal(f.active, null);
    assert.equal(f.tickets.size, 0);
});

test('a native acknowledgement cannot overwrite a more recent project title or clear its dirty flag', async () => {
    const acknowledging = deferred(), reply = deferred();
    const f = fixture({activate: () => { acknowledging.resolve(); return reply.promise; }});
    const pending = f.bridge.loadNativeProject(f.offer(1, 6, 'external.sb3'));
    await acknowledging.promise;
    f.current.projectTitle = 'My newer title';
    f.edit();
    reply.resolve();
    assert.equal(await pending, true);
    assert.equal(f.current.projectTitle, 'My newer title');
    assert.equal(f.current.projectChanged, true);
});

test('a save snapshot that loses its project while reading its bytes is never sent to the desktop writer', async () => {
    const f = fixture();
    const bytes = deferred();
    const capture = f.bridge.captureNativeSave?.(f.vm);
    const pending = f.bridge.saveNativeProject('Original.sb3', {arrayBuffer: () => bytes.promise}, 'save', capture);
    await f.vm.loadProject(Uint8Array.of(9).buffer);
    bytes.resolve(Uint8Array.of(2).buffer);
    assert.equal((await pending).saved, false);
    assert.ok(!f.methods.includes('save_project_document'));
});

test('the conflict dialog cannot save a stale snapshot as a newly opened project document', async () => {
    const prompt = deferred(), answer = deferred();
    const f = fixture({message: () => { prompt.resolve(); return answer.promise; }, save: args =>
        args.mode === 'save' ? {conflict: true, name: 'other.sb3'} : {saved: true, name: 'separate.sb3'}});
    await f.bridge.loadNativeProject(f.offer(1, 5));
    const capture = f.bridge.captureNativeSave?.(f.vm);
    const pending = f.bridge.saveNativeProject('Original.sb3', new Blob(['project']), 'save', capture);
    await prompt.promise;
    await f.vm.loadProject(Uint8Array.of(9).buffer);
    answer.resolve();
    assert.equal((await pending).saved, false);
    assert.equal(f.methods.filter(name => name === 'save_project_document').length, 1);
});

test('a failed native unlink forces the next save through Save As', async () => {
    const f = fixture({clear: () => { throw new Error('simulated unlink failure'); }});
    await f.bridge.loadNativeProject(f.offer(1, 2));
    await f.vm.loadProject(Uint8Array.of(7).buffer);
    const capture = f.bridge.captureNativeSave?.(f.vm);
    await f.bridge.saveNativeProject('fresh.sb3', new Blob(['scratch']), 'save', capture);
    assert.equal(f.calls.filter(([name]) => name === 'save_project_document').at(-1)[1].mode, 'saveAs');
});

test('an initial capability probe failure can retry', async () => {
    let called = 0;
    const f = fixture({mobile: () => {
        if (++called === 1) throw new Error('startup bridge unavailable');
        return false;
    }});
    assert.equal(await f.bridge.nativeDocumentsAvailable(), false);
    assert.equal(await f.bridge.nativeDocumentsAvailable(), true);
});

test('cold launch reads its pending project only after the native listener is installed', async () => {
    const install = deferred();
    const f = fixture({event: {listen: () => install.promise}});
    f.bridge.default();
    await tick();
    assert.ok(!f.methods.includes('pending_project'));
    install.resolve(() => {});
    await tick();
    assert.ok(f.methods.includes('pending_project'));
});

function downloader (f, options = {}) {
    const modules = {
        'react': React,
        'react-redux': {connect: () => component => component},
        '../lib/tauri-bridge': f.bridge,
        '../lib/bw-project-operation': {runProjectOperation},
        '../lib/bw-project-bundle': {attachBrickwrightState: blob => blob},
        '../lib/bw-artwork-bundle': {writeArtworkToZip () {}},
        '../lib/mindstorms-lms': {packActiveLms: blob => blob},
        '../lib/download-blob': () => null,
        '../reducers/project-title': {},
        '../reducers/project-changed': {},
        '../reducers/alerts': {}
    };
    const exports = {};
    bindDownloader(name => modules[name] || require(name), exports);
    return new exports.default({vm: f.vm, projectFilename: 'scene.sb3', format: 'sb3',
        saveProjectSb3: async () => new Blob(['file']), ...options});
}

test('a successful native Save As leaves subsequent edits marked unsaved', async () => {
    const writing = deferred(), answer = deferred();
    const f = fixture({save: () => { writing.resolve(); return answer.promise; }});
    const saved = [];
    const down = downloader(f, {onDocumentSaved: name => saved.push(name)});
    const pending = down.downloadProject('saveAs');
    await writing.promise;
    f.edit();
    answer.resolve({saved: true, name: 'saved.sb3'});
    await pending;
    await tick();
    assert.deepEqual(saved, []);
});

test('native Save waits for the VM project operation queue before taking its snapshot', async () => {
    const f = fixture();
    const waiting = deferred();
    const operation = runProjectOperation(f.vm, () => waiting.promise);
    let snapshots = 0;
    const down = downloader(f, {saveProjectSb3: async () => { snapshots++; return new Blob(['file']); }});
    const pending = down.downloadProject('save');
    await tick();
    const whileBlocked = snapshots;
    waiting.resolve();
    await operation;
    await pending;
    assert.equal(whileBlocked, 0);
    assert.equal(snapshots, 1);
});

test('a stale Recent Projects reply cannot replace the list from a newer opening', async () => {
    const first = deferred(), second = deferred();
    const host = {props: {onClickFile () {}}, state: {nativeDocuments: true}, _mounted: true,
        setState (state) { Object.assign(this.state, state); }};
    const run = new Function('recentNativeProjects', scopeAfter(read('components/menu-bar/menu-bar.jsx'),
        'handleOpenFileMenu () {').slice(1, -1));
    run.call(host, () => first.promise);
    run.call(host, () => second.promise);
    second.resolve([{name: 'newest'}]);
    await tick();
    first.resolve([{name: 'older reply'}]);
    await tick();
    assert.deepEqual(host.state.recentProjects, [{name: 'newest'}]);
});

test('native saves carry the revision of the document that produced their bytes', async () => {
    const f = fixture();
    await f.bridge.loadNativeProject(f.offer(1, 4));
    const capture = f.bridge.captureNativeSave?.(f.vm);
    await f.bridge.saveNativeProject('Original.sb3', new Blob(['project']), 'save', capture);
    const [, args] = f.calls.find(([operation]) => operation === 'save_project_document');
    assert.equal(args.mode, 'save');
    assert.ok(args.expectedRevision > 0);
    const retry = f.bridge.captureNativeSave(f.vm);
    assert.ok(retry.documentRevision > args.expectedRevision);
});

test('a session without a confirmed backing document uses the native picker', async () => {
    const f = fixture();
    const capture = f.bridge.captureNativeSave?.(f.vm);
    await f.bridge.saveNativeProject('Original.sb3', new Blob(['project']), 'save', capture);
    const [, args] = f.calls.find(([operation]) => operation === 'save_project_document');
    assert.equal(args.mode, 'saveAs');
    assert.equal(args.expectedRevision, null);
});

test('saving a copy does not establish a backing document for the editor', async () => {
    const f = fixture();
    const capture = f.bridge.captureNativeSave?.(f.vm);
    await f.bridge.saveNativeProject('Original.sb3', new Blob(['project']), 'copy', capture);
    const next = f.bridge.captureNativeSave?.(f.vm);
    await f.bridge.saveNativeProject('Original.sb3', new Blob(['project']), 'save', next);
    const modes = f.calls.filter(([operation]) => operation === 'save_project_document').map(([, args]) => args.mode);
    assert.deepEqual(modes, ['copy', 'saveAs']);
});
