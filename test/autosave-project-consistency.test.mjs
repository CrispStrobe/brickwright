// SPDX-License-Identifier: BSD-3-Clause
// Execute the actual autosave, file loader and archive modules. The VM and
// persistence boundaries expose deterministic pauses; no sleeps select races.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {webcrypto} from 'node:crypto';
import JSZip from 'jszip';
import loadProjectFile from '../overlay/scratch-gui/src/lib/bw-project-load.js';
import {runProjectOperation} from '../overlay/scratch-gui/src/lib/bw-project-operation.js';
import {applyBrickwrightInspection, parseBundleDocument} from '../overlay/scratch-gui/src/lib/bw-project-bundle.js';
import * as bundle from '../overlay/scratch-gui/src/lib/bw-project-bundle.js';
import {inspectArtwork, applyArtwork} from '../overlay/scratch-gui/src/lib/bw-artwork-bundle.js';
import {restorePicoFlashProject} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-flash.js';
import {unpackLms, setActiveLms, clearActiveLms} from '../overlay/scratch-gui/src/lib/mindstorms-lms.js';
import {scopeAfter} from './helpers/js-scope.mjs';

const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return {promise, resolve, reject};
};
const circuit = marker => ({version: 1, parts: [{id: marker, kind: 'resistor', x: 0, y: 0,
    params: {ohms: 1000}}], wires: []});
const project = marker => ({targets: [{isStage: true, name: 'Stage',
    variables: {marker: ['marker', marker]}, lists: {}, broadcasts: {}, blocks: {}, comments: {},
    currentCostume: 0, costumes: [], sounds: [], volume: 100, layerOrder: 0, tempo: 60,
    videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null}],
    monitors: [], extensions: [], meta: {semver: '3.0.0', vm: 'test'}});
const sidecar = marker => ({format: 'brickwright-state', version: 2, state: {circuit: circuit(marker)}});
const archive = async (marker, state = sidecar(marker)) => {
    const zip = new JSZip();
    zip.file('project.json', JSON.stringify(project(marker)));
    zip.file('brickwright/state.json', typeof state === 'string' ? state : JSON.stringify(state));
    return zip.generateAsync({type: 'arraybuffer'});
};
const readSnapshot = async record => {
    const zip = await JSZip.loadAsync(await record.blob.arrayBuffer());
    const scratch = JSON.parse(await zip.file('project.json').async('text'));
    const tabs = JSON.parse(await zip.file('brickwright/state.json').async('text'));
    return {scratch: scratch.targets[0].variables.marker[1], circuit: tabs.state.circuit.parts[0].id,
        title: record.title};
};

// This storage seam records the real Blob submitted by saveNow and can hold
// transaction completion. Serialization, collection and operation ordering
// remain the application implementations under test.
const persistence = () => {
    const stores = new Map();
    const controls = {written: deferred(), holdWrite: null, writeError: null};
    let nextId = 1;
    const db = {objectStoreNames: {contains: name => stores.has(name)},
        createObjectStore: name => stores.set(name, new Map()),
        transaction(name) {
            const transaction = {};
            const values = stores.get(name);
            let wrote = false;
            let writtenId;
            transaction.objectStore = () => ({
                add(record) {
                    const id = nextId++;
                    values.set(id, {...record, id});
                    wrote = true;
                    writtenId = id;
                    controls.written.resolve(record);
                    return {result: id};
                },
                get: key => ({result: values.get(key)}),
                getAll: () => ({result: [...values.values()]}),
                delete: key => ({result: values.delete(key)})
            });
            queueMicrotask(async () => {
                if (wrote && controls.holdWrite) await controls.holdWrite.promise;
                if (wrote && controls.writeError) {
                    values.delete(writtenId);
                    transaction.error = controls.writeError;
                    transaction.onerror?.();
                    return;
                }
                transaction.oncomplete?.();
            });
            return transaction;
        }};
    return {controls, records: () => [...(stores.get('versions')?.values() || [])],
        indexedDB: {open() {
            const request = {};
            queueMicrotask(() => {
                request.result = db;
                request.onupgradeneeded?.();
                request.onsuccess();
            });
            return request;
        }}};
};

let nextFixture = 0;
async function fixture(t) {
    const previous = Object.fromEntries(['localStorage', 'indexedDB', 'window', 'document'].map(key =>
        [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    const values = new Map([['bw-autosave-settings', JSON.stringify({enabled: false})]]);
    const storage = {get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
        getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
        removeItem: key => values.delete(key)};
    const disk = persistence();
    globalThis.localStorage = storage;
    globalThis.indexedDB = disk.indexedDB;
    globalThis.window = new EventTarget();
    globalThis.document = Object.assign(new EventTarget(), {visibilityState: 'visible'});
    const autosave = await import(`../overlay/scratch-gui/src/lib/bw-autosave.js?consistency=${nextFixture++}`);
    const state = {projectTitle: 'old', projectChanged: false};
    const subscribers = [];
    const f = {storage, disk, autosave, state, current: project('old'), saveCalls: 0, loadCalls: 0,
        saveEntered: deferred(), loadEntered: deferred(), holdSave: null, holdLoad: null,
        saveError: null, loadError: null};
    const runtime = {targets: [], getTargetForStage() { return this.targets[0]; }};
    const installTargets = () => {
        runtime.targets = f.current.targets.map(target => ({...target, isOriginal: true,
            sprite: {name: target.name, costumes: [], sounds: []}}));
    };
    installTargets();
    f.vm = {runtime,
        async saveProjectSb3() {
            f.saveCalls++;
            // The real VM captures toJSON before asynchronous ZIP compression.
            const source = JSON.stringify(f.current);
            f.saveEntered.resolve();
            if (f.holdSave) await f.holdSave.promise;
            if (f.saveError) throw f.saveError;
            const zip = new JSZip();
            zip.file('project.json', source);
            return zip.generateAsync({type: 'blob', compression: 'DEFLATE'});
        },
        async loadProject(bytes) {
            f.loadCalls++;
            f.loadEntered.resolve();
            if (f.holdLoad) await f.holdLoad.promise;
            if (f.loadError) throw f.loadError;
            const zip = await JSZip.loadAsync(bytes);
            f.current = JSON.parse(await zip.file('project.json').async('text'));
            installTargets();
        }};
    applyBrickwrightInspection(parseBundleDocument(JSON.stringify(sidecar('old'))), storage);
    autosave.startAutosave(f.vm, {getState: () => ({scratchGui: state}), subscribe: fn => subscribers.push(fn)});
    f.setChanged = changed => { state.projectChanged = changed; subscribers.forEach(fn => fn()); };
    f.load = async (bytes, title = 'new') => {
        await loadProjectFile(f.vm, bytes, `${title}.sb3`);
        state.projectTitle = title;
    };
    f.saved = async () => Promise.all(disk.records().map(readSnapshot));
    t.after(() => {
        autosave.writeSettings({enabled: false});
        for (const [key, descriptor] of Object.entries(previous)) {
            if (descriptor) Object.defineProperty(globalThis, key, descriptor);
            else delete globalThis[key];
        }
    });
    return f;
}

test('autosave queued during replacement captures the new Scratch and sidecar together', async t => {
    const f = await fixture(t);
    f.holdLoad = deferred();
    const loading = f.load(await archive('new'));
    await f.loadEntered.promise;
    const saving = f.autosave.saveNow('manual');
    assert.equal(f.saveCalls, 0, 'serialization must wait for the pending replacement');
    f.holdLoad.resolve();
    await loading;
    assert.equal(await saving, true);
    assert.deepEqual(await f.saved(), [{scratch: 'new', circuit: 'new', title: 'new'}]);
});

test('replacement queued during serialization cannot change the pending autosave sidecar', async t => {
    const f = await fixture(t);
    const incoming = await archive('new');
    f.holdSave = deferred();
    const saving = f.autosave.saveNow('manual');
    await f.saveEntered.promise;
    const loading = f.load(incoming);
    assert.equal(f.loadCalls, 0);
    assert.equal(JSON.parse(f.storage.getItem('bw-circuit-autosave')).parts[0].id, 'old');
    f.holdSave.resolve();
    assert.equal(await saving, true);
    await loading;
    assert.deepEqual(await f.saved(), [{scratch: 'old', circuit: 'old', title: 'old'}]);
    assert.equal(f.current.targets[0].variables.marker[1], 'new');
    assert.equal(JSON.parse(f.storage.getItem('bw-circuit-autosave')).parts[0].id, 'new');
});

test('negative control: bypassing only loader coordination produces a mixed autosave', async t => {
    const f = await fixture(t);
    const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-project-load.js', import.meta.url), 'utf8');
    // Keep the actual preflight, replacement, rollback and announcement. Only
    // this negative control substitutes immediate execution for the queue.
    const dependencies = {...bundle, inspectArtwork, applyArtwork, restorePicoFlashProject,
        unpackLms, setActiveLms, clearActiveLms, runProjectOperation: (_vm, operation) => operation()};
    const uncoordinated = new Function(...Object.keys(dependencies),
        `const announce = detail => ${scopeAfter(source, 'const announce = detail => {')};
         return async (vm, input, filename) => ${scopeAfter(source, 'const loadProjectFile = async (vm, input, filename) => {')};`)
        (...Object.values(dependencies));
    const incoming = await archive('new');
    f.holdSave = deferred();
    const saving = f.autosave.saveNow('manual');
    await f.saveEntered.promise;
    await uncoordinated(f.vm, incoming, 'new.sb3');
    f.state.projectTitle = 'new';
    assert.equal(f.current.targets[0].variables.marker[1], 'new');
    assert.equal(JSON.parse(f.storage.getItem('bw-circuit-autosave')).parts[0].id, 'new');
    f.holdSave.resolve();
    assert.equal(await saving, true);
    assert.deepEqual(await f.saved(), [{scratch: 'old', circuit: 'new', title: 'new'}]);
});

test('VM rejection rolls back before a queued autosave and does not poison later operations', async t => {
    const f = await fixture(t);
    f.holdLoad = deferred();
    f.loadError = new Error('VM rejected replacement');
    const loading = f.load(await archive('new'));
    const rejection = assert.rejects(loading, /VM rejected replacement/);
    await f.loadEntered.promise;
    const saving = f.autosave.saveNow('manual');
    f.holdLoad.resolve();
    await rejection;
    assert.equal(await saving, true);
    assert.deepEqual(await f.saved(), [{scratch: 'old', circuit: 'old', title: 'old'}]);
    f.loadError = null;
    f.holdLoad = null;
    await f.load(await archive('new'));
    assert.equal(await f.autosave.saveNow('manual'), true);
    assert.deepEqual((await f.saved())[1], {scratch: 'new', circuit: 'new', title: 'new'});
});

test('invalid preflight releases a queued autosave without invoking the VM', async t => {
    const f = await fixture(t);
    const loading = f.load(await archive('new', '{invalid'));
    const rejection = assert.rejects(loading, /project state invalid/);
    const saving = f.autosave.saveNow('manual');
    await rejection;
    assert.equal(await saving, true);
    assert.equal(f.loadCalls, 0);
    assert.deepEqual(await f.saved(), [{scratch: 'old', circuit: 'old', title: 'old'}]);
});

for (const failure of ['serialization', 'sidecar']) {
    test(`failed ${failure} releases a queued replacement and later autosave`, async t => {
        const f = await fixture(t);
        const incoming = await archive('new');
        if (failure === 'serialization') f.saveError = new Error('serialization failed');
        else f.storage.setItem('bw-code-autosave', '{invalid');
        const saving = f.autosave.saveNow('manual');
        const loading = f.load(incoming);
        assert.equal(await saving, false);
        assert.deepEqual(f.disk.records(), []);
        await loading;
        f.saveError = null;
        assert.equal(await f.autosave.saveNow('manual'), true);
        assert.deepEqual(await f.saved(), [{scratch: 'new', circuit: 'new', title: 'new'}]);
    });
}

test('completed snapshot releases replacement before slow version persistence finishes', async t => {
    const f = await fixture(t);
    f.disk.controls.holdWrite = deferred();
    const saving = f.autosave.saveNow('manual');
    await f.disk.controls.written.promise;
    await f.load(await archive('new'));
    assert.equal(f.current.targets[0].variables.marker[1], 'new');
    assert.deepEqual(await f.saved(), [{scratch: 'old', circuit: 'old', title: 'old'}]);
    f.disk.controls.holdWrite.resolve();
    assert.equal(await saving, true);
});

for (const edit of [false, true]) {
    test(`later project ${edit ? 'edit' : 'replacement'} remains dirty during an earlier snapshot digest`, async t => {
        const f = await fixture(t);
        const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
        const digestEntered = deferred(), finishDigest = deferred();
        Object.defineProperty(globalThis, 'crypto', {configurable: true, value: {subtle: {
            digest: async (...args) => {
                digestEntered.resolve();
                await finishDigest.promise;
                return webcrypto.subtle.digest(...args);
            }
        }}});
        t.after(() => {
            if (originalCrypto) Object.defineProperty(globalThis, 'crypto', originalCrypto);
            else delete globalThis.crypto;
        });
        const saving = f.autosave.saveNow('manual');
        await digestEntered.promise;
        await f.load(await archive('new'));
        if (edit) f.setChanged(true);
        finishDigest.resolve();
        assert.equal(await saving, true);
        f.autosave.writeSettings({enabled: true});
        let observedSaving = false;
        const idle = deferred();
        const unsubscribe = f.autosave.subscribeAutosave(status => {
            if (status.saving) observedSaving = true;
            else if (observedSaving) idle.resolve();
        });
        document.visibilityState = 'hidden';
        document.dispatchEvent(new Event('visibilitychange'));
        await runProjectOperation(f.vm, () => {});
        assert.equal(f.saveCalls, 2, 'the later edit must still trigger hidden-page autosave');
        await idle.promise;
        unsubscribe();
        assert.deepEqual(await f.saved(), [{scratch: 'old', circuit: 'old', title: 'old'},
            {scratch: 'new', circuit: 'new', title: 'new'}]);
    });
}

test('operation queues keep independent VMs moving and recover from synchronous failure', async () => {
    const first = {}, second = {}, release = deferred(), entered = deferred();
    const waiting = runProjectOperation(first, async () => { entered.resolve(); await release.promise; });
    await entered.promise;
    assert.equal(await runProjectOperation(second, () => 'independent'), 'independent');
    release.resolve();
    await waiting;
    const failed = runProjectOperation(first, () => { throw new Error('operation failed'); });
    const rejection = assert.rejects(failed, /operation failed/);
    const next = runProjectOperation(first, () => 'recovered');
    await rejection;
    assert.equal(await next, 'recovered');
});

test('failed version persistence retains the pending autosave signal', async t => {
    const f = await fixture(t);
    f.setChanged(true);
    f.disk.controls.writeError = new Error('version storage failed');
    assert.equal(await f.autosave.saveNow('manual'), false);
    assert.deepEqual(f.disk.records(), []);
    f.disk.controls.writeError = null;
    f.autosave.writeSettings({enabled: true});
    let observedSaving = false;
    const idle = deferred();
    const unsubscribe = f.autosave.subscribeAutosave(status => {
        if (status.saving) observedSaving = true;
        else if (observedSaving) idle.resolve();
    });
    document.visibilityState = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    await runProjectOperation(f.vm, () => {});
    assert.equal(f.saveCalls, 2, 'a failed write cannot clear the pending save');
    await idle.promise;
    unsubscribe();
    assert.deepEqual(await f.saved(), [{scratch: 'old', circuit: 'old', title: 'old'}]);
});

test('autosave coordination sources remain exact overlay mirrors', () => {
    for (const name of ['bw-project-operation.js', 'bw-project-load.js']) {
        assert.equal(readFileSync(new URL(`../overlay/scratch-gui/src/lib/${name}`, import.meta.url), 'utf8'),
            readFileSync(new URL(`../packages/scratch-gui/src/lib/${name}`, import.meta.url), 'utf8'), name);
    }
});
