// SPDX-License-Identifier: BSD-3-Clause
// Execute the actual autosave, file loader and archive modules. The VM and
// persistence boundaries expose deterministic pauses; no sleeps select races.
import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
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
    const controls = {written: deferred(), holdWrite: null, writeError: null, read: deferred(), holdRead: null};
    let nextId = 1;
    const db = {objectStoreNames: {contains: name => stores.has(name)},
        createObjectStore: name => stores.set(name, new Map()),
        transaction(name, mode) {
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
                delete: key => ({result: values.delete(key)}),
                put: (value, key) => ({result: values.set(key, value)})
            });
            queueMicrotask(async () => {
                if (mode === 'readonly' && name === 'versions' && controls.holdRead) {
                    controls.read.resolve();
                    await controls.holdRead.promise;
                }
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
    return {db, controls, records: () => [...(stores.get('versions')?.values() || [])],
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
async function fixture(t, {uncleanAt} = {}) {
    const previous = Object.fromEntries(['localStorage', 'indexedDB', 'window', 'document'].map(key =>
        [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    const values = new Map([['bw-autosave-settings', JSON.stringify({enabled: false})]]);
    if (uncleanAt) values.set('bw-autosave-unclean', String(uncleanAt));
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
    const runtime = Object.assign(new EventEmitter(), {targets: [], getTargetForStage() { return this.targets[0]; }});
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
    const initial = applyBrickwrightInspection(parseBundleDocument(JSON.stringify(sidecar('old'))), storage);
    assert.equal(bundle.commitBrickwrightInspection(initial, storage).outcome, 'loaded');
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
         return async (vm, input, filename, options) => ${scopeAfter(source, 'const loadProjectFile = async (vm, input, filename, options) => {')};`)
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

for (const [outcome, sidecar] of [['invalid', '{invalid'], ['future', {version: 999, state: {}}]]) {
    test(`${outcome} preflight releases a queued autosave without invoking the VM`, async t => {
        const f = await fixture(t);
        const loading = f.load(await archive('new', sidecar));
        const rejection = assert.rejects(loading, new RegExp(`project state ${outcome}`));
        const saving = f.autosave.saveNow('manual');
        await rejection;
        assert.equal(await saving, true);
        assert.equal(f.loadCalls, 0);
        assert.deepEqual(await f.saved(), [{scratch: 'old', circuit: 'old', title: 'old'}]);
    });
}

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

test('a final sidecar commit failure blocks queued autosave, retains dirty work and recovers only after a successful load', async t => {
    const f = await fixture(t);
    const circuitKey = 'bw-circuit-autosave';
    const retired = f.storage.getItem(circuitKey);
    const originalSet = f.storage.setItem;
    f.setChanged(true);
    f.holdLoad = deferred();
    let collections = 0;
    let status;
    window.addEventListener('bw-project-bundle-collect', () => { collections++; });
    const unsubscribe = f.autosave.subscribeAutosave(next => { status = next; });
    t.after(unsubscribe);
    const loading = f.load(await archive('new'));
    const rejected = assert.rejects(loading, error => error.code === 'BRICKWRIGHT_STATE_COMMIT_FAILED' &&
        error.vmAccepted === true && error.storageRolledBack === true);
    await f.loadEntered.promise;
    assert.equal(JSON.parse(f.storage.getItem(circuitKey)).parts[0].id, 'new');
    // The real Designer callback's independent old write is covered by the
    // ownership suite. Here control its storage effect while exercising the
    // actual autosave queue, serializer, attachment and persistence modules.
    f.storage.setItem(circuitKey, retired);
    let rejectCommit = true;
    f.storage.setItem = (key, value) => {
        if (key === circuitKey && rejectCommit) {
            rejectCommit = false;
            throw new Error('final sidecar write refused');
        }
        originalSet(key, value);
    };
    const saving = f.autosave.saveNow('manual');
    assert.equal(f.saveCalls, 0, 'the queued save still waits for the whole load');
    f.holdLoad.resolve();
    await rejected;
    assert.equal(f.current.targets[0].variables.marker[1], 'new', 'Scratch already accepted the replacement');
    assert.equal(f.storage.getItem(circuitKey), retired, 'commit rollback can restore the retired sidecar');
    assert.equal(await saving, false);
    assert.equal(f.saveCalls, 1);
    assert.deepEqual(f.disk.records(), [], 'the mixed project must never reach version persistence');
    assert.equal(collections, 0, 'unsafe attachment must refuse before collecting live tabs');
    assert.match(status.lastError, /tab state failed to commit after Scratch loaded/);

    const refuseSave = async () => {
        let mutated = false;
        await assert.rejects(bundle.attachBrickwrightState(new Blob(['not a ZIP']), {
            mutateZip: () => { mutated = true; }
        }), error => error.code === 'BRICKWRIGHT_STATE_COMMIT_FAILED');
        assert.equal(mutated, false, 'the archive fallback must not turn refusal into a Scratch-only save');
    };
    await refuseSave();
    f.autosave.writeSettings({enabled: true});
    let observedSaving = false;
    const idle = deferred();
    const stop = f.autosave.subscribeAutosave(next => {
        if (next.saving) observedSaving = true;
        else if (observedSaving) idle.resolve();
    });
    document.visibilityState = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    await runProjectOperation(f.vm, () => {});
    await idle.promise;
    stop();
    assert.equal(f.saveCalls, 2, 'failed attachment must retain the pending hidden-page save');
    assert.deepEqual(f.disk.records(), []);
    f.autosave.writeSettings({enabled: false});

    f.holdLoad = null;
    await assert.rejects(f.load(await archive('later', '{invalid')), /project state invalid/);
    await refuseSave();
    await assert.rejects(f.load(await archive('later', {version: 999, state: {}})), /project state future/);
    await refuseSave();
    rejectCommit = true;
    const calls = f.loadCalls;
    await assert.rejects(f.load(await archive('later')), /project state storage failed/);
    assert.equal(f.loadCalls, calls, 'initial storage refusal must not invoke the VM');
    await refuseSave();
    f.loadError = new Error('later VM rejection');
    await assert.rejects(f.load(await archive('later')), /later VM rejection/);
    assert.equal(f.storage.getItem(circuitKey), retired);
    await refuseSave();

    f.storage.setItem = originalSet;
    f.loadError = null;
    await f.load(await archive('recovered'), 'recovered');
    assert.equal(await f.autosave.saveNow('manual'), true);
    assert.deepEqual(await f.saved(), [{scratch: 'recovered', circuit: 'recovered', title: 'recovered'}]);
    assert.equal(status.lastError, '');
    assert.equal(collections, 1);
});

for (const access of ['key method', 'global getter']) {
    test(`storage access failure in its ${access} after VM acceptance blocks attachment until a successful commit`, async t => {
        const f = await fixture(t);
        f.holdLoad = deferred();
        const loading = f.load(await archive('new'));
        const rejected = assert.rejects(loading, error => error.code === 'BRICKWRIGHT_STATE_COMMIT_FAILED' &&
            error.vmAccepted === true && error.storageRolledBack === false && /storage access revoked/.test(error.message));
        await f.loadEntered.promise;
        const originalKey = f.storage.key;
        const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
        const refused = () => { throw new Error('storage access revoked'); };
        if (access === 'key method') f.storage.key = refused;
        else Object.defineProperty(globalThis, 'localStorage', {configurable: true, get: refused});
        try {
            f.holdLoad.resolve();
            await rejected;
        } finally {
            f.storage.key = originalKey;
            Object.defineProperty(globalThis, 'localStorage', originalStorage);
        }
        assert.equal(f.current.targets[0].variables.marker[1], 'new');
        await assert.rejects(bundle.attachBrickwrightState(new Blob()), error =>
            error.code === 'BRICKWRIGHT_STATE_COMMIT_FAILED');
        f.holdLoad = null;
        await f.load(await archive('recovered'), 'recovered');
        assert.equal(await f.autosave.saveNow('manual'), true);
        assert.deepEqual(await f.saved(), [{scratch: 'recovered', circuit: 'recovered', title: 'recovered'}]);
    });
}

for (const step of ['restorePicoFlashProject', 'applyArtwork', 'clearActiveLms', 'setActiveLms']) {
    test(`post-VM ${step} failure preserves its cause and blocks queued autosave until a successful retry`, async t => {
        const f = await fixture(t);
        const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-project-load.js', import.meta.url), 'utf8');
        const cause = new Error('underlying restoration failure');
        const failure = new Error(`controlled ${step} failure`, {cause});
        failure.code = 'RESTORATION_TEST_FAILURE';
        const dependencies = {...bundle, inspectArtwork, applyArtwork, restorePicoFlashProject,
            unpackLms, setActiveLms, clearActiveLms, runProjectOperation,
            [step]: () => { throw failure; }};
        // The wrapper bytes are irrelevant to this late failure: exercise the
        // actual .lms branch with its Scratch archive and fail only restoration.
        if (step === 'setActiveLms') dependencies.unpackLms = async bytes => ({scratch: bytes});
        const load = new Function(...Object.keys(dependencies),
            `const announce = detail => ${scopeAfter(source, 'const announce = detail => {')};
             return async (vm, input, filename, options) => ${scopeAfter(source, 'const loadProjectFile = async (vm, input, filename, options) => {')};`)
            (...Object.values(dependencies));
        f.setChanged(true);
        f.holdLoad = deferred();
        const retired = f.storage.getItem('bw-circuit-autosave');
        let announcements = 0;
        let collections = 0;
        window.addEventListener('bw-project-bundle-loaded', () => { announcements++; });
        window.addEventListener('bw-project-bundle-collect', () => { collections++; });
        const loading = load(f.vm, await archive('new'), step === 'setActiveLms' ? 'new.lms' : 'new.sb3');
        const rejected = assert.rejects(loading, error => {
            assert.equal(error, failure, 'the loader must preserve the original restoration error');
            assert.equal(error.cause, cause);
            assert.equal(error.code, 'RESTORATION_TEST_FAILURE');
            assert.equal(error.vmAccepted, true);
            return true;
        });
        await f.loadEntered.promise;
        f.storage.setItem('bw-circuit-autosave', retired);
        const saving = f.autosave.saveNow('manual');
        assert.equal(f.saveCalls, 0);
        f.holdLoad.resolve();
        await rejected;
        assert.equal(f.current.targets[0].variables.marker[1], 'new');
        assert.equal(f.storage.getItem('bw-circuit-autosave'), retired);
        assert.equal(await saving, false);
        assert.equal(announcements, 0);
        assert.equal(collections, 0);
        assert.deepEqual(f.disk.records(), [], 'post-VM restoration failure must never persist a mixed archive');
        await assert.rejects(bundle.attachBrickwrightState(new Blob()), error =>
            error.code === 'BRICKWRIGHT_STATE_COMMIT_FAILED');
        f.holdLoad = null;
        await f.load(await archive('recovered'), 'recovered');
        assert.equal(await f.autosave.saveNow('manual'), true);
        assert.deepEqual(await f.saved(), [{scratch: 'recovered', circuit: 'recovered', title: 'recovered'}]);
        assert.equal(announcements, 1);
        assert.equal(collections, 1);
    });
}

test('autosave coordination sources remain exact overlay mirrors', () => {
    for (const name of ['bw-project-operation.js', 'bw-project-load.js']) {
        assert.equal(readFileSync(new URL(`../overlay/scratch-gui/src/lib/${name}`, import.meta.url), 'utf8'),
            readFileSync(new URL(`../packages/scratch-gui/src/lib/${name}`, import.meta.url), 'utf8'), name);
    }
});

test('restore stops before replacing the project if its backup fails', async t => {
    const f = await fixture(t);
    assert.equal(await f.autosave.saveNow(), true);
    await f.load(await archive('live'), 'live');
    f.disk.controls.writeError = new Error('version storage failed');
    await assert.rejects(f.autosave.restoreVersion(1), /version storage failed/);
    assert.equal(f.loadCalls, 1);
    assert.equal(f.current.targets[0].variables.marker[1], 'live');
    f.disk.controls.writeError = null;
    await f.autosave.restoreVersion(1);
    assert.equal(f.current.targets[0].variables.marker[1], 'old');
    assert.equal(f.disk.records().at(-1).reason, 'before-restore');
    assert.equal((await f.saved()).at(-1).scratch, 'live');
});

test('restore waits for an active save, blocks overlapping restores, and durably backs up before load', async t => {
    const f = await fixture(t);
    await f.autosave.saveNow();
    await f.load(await archive('live'), 'live');
    f.disk.controls.written = deferred();
    f.disk.controls.holdWrite = deferred();
    const saving = f.autosave.saveNow();
    await f.disk.controls.written.promise;
    const restoring = f.autosave.restoreVersion(1);
    await assert.rejects(f.autosave.restoreVersion(1), /already being restored/);
    assert.equal(await f.autosave.saveNow(), false);
    assert.equal(f.loadCalls, 1);
    f.disk.controls.holdWrite.resolve();
    assert.equal(await saving, true);
    await restoring;
    assert.equal(f.current.targets[0].variables.marker[1], 'old');
    assert.deepEqual(f.disk.records().map(record => record.reason), ['manual', 'manual', 'before-restore']);
});

test('restore leaves a newer edit in place when the project changes while the backup is written', async t => {
    const f = await fixture(t);
    await f.autosave.saveNow();
    await f.load(await archive('live'), 'live');
    f.disk.controls.written = deferred();
    f.disk.controls.holdWrite = deferred();
    const restoring = f.autosave.restoreVersion(1);
    await f.disk.controls.written.promise;
    f.current.targets[0].variables.marker[1] = 'later edit';
    f.setChanged(true);
    f.disk.controls.holdWrite.resolve();
    await assert.rejects(restoring, /changed during backup/);
    assert.equal(f.loadCalls, 1);
    assert.equal(f.current.targets[0].variables.marker[1], 'later edit');
    assert.equal((await f.saved()).at(-1).scratch, 'live');
});

test('identical timestamps retain newest versions and give folder copies distinct native-safe names', async t => {
    const f = await fixture(t);
    const files = [];
    globalThis.window.__TAURI__ = {core: {invoke: async (method, options) => {
        if (method === 'autosave_folder') return '/Autosave';
        if (method === 'write_autosave') files.push(options.filename);
    }}};
    t.mock.method(Date, 'now', () => 1800000000000);
    f.state.projectTitle = '..' + '視'.repeat(90);
    f.autosave.writeSettings({keep: 1});
    await f.autosave.saveNow();
    await f.autosave.saveNow();
    assert.deepEqual((await f.autosave.listVersions()).map(record => record.id), [2]);
    assert.equal(files.length, 2);
    assert.ok(files[0] < files[1]);
    for (const filename of files) {
        assert.match(filename, /^視+ autosave .*\.sb3$/);
        assert.ok(Buffer.byteLength(filename) <= 160);
    }
});

test('retention keeps the chosen version available to retry when the loader fails', async t => {
    const f = await fixture(t);
    await f.autosave.saveNow();
    await f.load(await archive('live'), 'live');
    f.autosave.writeSettings({keep: 1});
    f.loadError = new Error('test load failure');
    await assert.rejects(f.autosave.restoreVersion(1), /test load failure/);
    assert.ok(await f.autosave.readVersion(1), 'the chosen version remains available');
    f.loadError = null;
    await f.autosave.restoreVersion(1);
    assert.equal(f.current.targets[0].variables.marker[1], 'old');
    assert.equal((await f.autosave.listVersions()).length, 1, 'retention is reapplied after success');
});

test('a project guard runs inside the VM queue and can refuse before touching Scratch or sidecars', async t => {
    const f = await fixture(t);
    const incoming = await archive('new');
    const blocked = deferred();
    const earlier = runProjectOperation(f.vm, () => blocked.promise);
    let current = true;
    const calls = [];
    const wanted = loadProjectFile(f.vm, incoming, 'new.sb3', {beforeCommit () {
        calls.push(f.current.targets[0].variables.marker[1]);
        if (!current) throw new DOMException('retired', 'AbortError');
    }});
    const rejected = assert.rejects(wanted, {name: 'AbortError'});
    await Promise.resolve();
    assert.deepEqual(calls, []);
    current = false;
    blocked.resolve();
    await earlier;
    await rejected;
    assert.deepEqual(calls, ['old']);
    assert.equal(f.loadCalls, 0);
    assert.equal(JSON.parse(f.storage.getItem('bw-circuit-autosave')).parts[0].id, 'old');
    await f.load(incoming);
    assert.equal(f.current.targets[0].variables.marker[1], 'new', 'refusing the guarded load leaves the queue usable');
});

test('restore protects edits made while the old version bytes are still being read', async t => {
    const f = await fixture(t);
    await f.autosave.saveNow();
    await f.load(await archive('live'), 'live');
    f.disk.controls.holdRead = deferred();
    const restoring = f.autosave.restoreVersion(1);
    const rejected = assert.rejects(restoring, /current project changed/);
    await f.disk.controls.read.promise;
    f.current.targets[0].variables.marker[1] = 'edit during read';
    f.setChanged(true);
    f.disk.controls.holdRead.resolve();
    await rejected;
    assert.equal(f.current.targets[0].variables.marker[1], 'edit during read');
    assert.equal(f.loadCalls, 1);
    assert.equal(f.disk.records().length, 1, 'a stale request cannot create a redundant backup');
});

test('restore checks again inside the VM queue, including Scratch edits while the Redux dirty flag stays true', async t => {
    const f = await fixture(t);
    await f.autosave.saveNow();
    await f.load(await archive('live'), 'live');
    f.setChanged(true);
    const writingFolder = deferred(), folderDone = deferred(), releaseQueue = deferred();
    globalThis.window.__TAURI__ = {core: {invoke: async method => {
        if (method === 'autosave_folder') return '/Autosave';
        if (method === 'write_autosave') { writingFolder.resolve(); await folderDone.promise; }
    }}};
    const restoring = f.autosave.restoreVersion(1);
    const rejected = assert.rejects(restoring, /current project changed/);
    await writingFolder.promise;
    const blocking = runProjectOperation(f.vm, () => releaseQueue.promise);
    folderDone.resolve();
    await new Promise(resolve => setImmediate(resolve));
    f.current.targets[0].variables.marker[1] = 'edit after backup';
    f.vm.runtime.emit('PROJECT_CHANGED');
    releaseQueue.resolve();
    await blocking;
    await rejected;
    assert.equal(f.current.targets[0].variables.marker[1], 'edit after backup');
    assert.equal(f.loadCalls, 1);
    assert.equal((await f.saved()).at(-1).scratch, 'live', 'the saved backup remains usable');
});

test('recovery skips a before-restore backup to offer the last ordinary autosave of the same project', async t => {
    const f = await fixture(t, {uncleanAt: Date.now()});
    await f.autosave.saveNow();
    await f.load(await archive('live'), 'another project');
    await f.autosave.saveNow();
    await f.load(await archive('later'), 'old');
    f.loadError = new Error('test load failure');
    await assert.rejects(f.autosave.restoreVersion(1), /test load failure/);
    assert.equal((await f.autosave.listVersions())[0].reason, 'before-restore');
    assert.equal((await f.autosave.recoveryCandidate())?.id, 1);
});

test('a closed IndexedDB connection is released so a later save can reopen it', async t => {
    const f = await fixture(t);
    let opens = 0, closed = 0;
    const open = f.disk.indexedDB.open;
    f.disk.indexedDB.open = (...args) => { opens++; return open(...args); };
    f.disk.db.close = () => { closed++; };
    await f.autosave.saveNow();
    f.disk.db.onversionchange?.();
    await f.autosave.saveNow();
    assert.equal(closed, 1);
    assert.equal(opens, 1);
    assert.equal(f.disk.records().length, 2);
});

test('a blocked IndexedDB open reports a retryable failure and closes a late connection', async t => {
    const f = await fixture(t);
    // Drain the fixture's initial folder lookup before substituting the next open.
    await new Promise(resolve => setImmediate(resolve));
    f.disk.db.close = () => {};
    assert.equal(typeof f.disk.db.onversionchange, 'function');
    f.disk.db.onversionchange();
    const previousOpen = f.disk.indexedDB.open;
    const opening = deferred();
    let request, closed = 0;
    f.disk.indexedDB.open = () => {
        request = {};
        opening.resolve();
        queueMicrotask(() => request.onblocked?.());
        return request;
    };
    const pending = f.autosave.saveNow();
    await opening.promise;
    const result = await Promise.race([pending, new Promise(resolve => setImmediate(() => resolve('blocked forever')))]);
    assert.equal(result, false);
    request.result = {close () { closed++; }};
    request.onsuccess();
    assert.equal(closed, 1);
    f.disk.indexedDB.open = previousOpen;
    assert.equal(await f.autosave.saveNow(), true);
});

function browserFolder ({entries = [], write} = {}) {
    const files = new Map(entries);
    const calls = [];
    const folder = {
        name: 'Autosave',
        queryPermission: async () => 'granted',
        async getFileHandle (name) {
            return {createWritable: async () => ({
                async write (blob) { calls.push('write'); await write?.(blob); },
                async close () { files.set(name, {kind: 'file'}); calls.push('close'); },
                async abort () { calls.push('abort'); }
            })};
        },
        entries: async function * () { yield * files.entries(); },
        async removeEntry (name) { calls.push(name); files.delete(name); }
    };
    return {folder, files, calls};
}

test('browser retention prunes generated versions but preserves similarly named project files and directories', async t => {
    const f = await fixture(t);
    const manual = ['old autosave 2020 review.sb3', 'old autosave 2020-01-02T03-04-05_notes.sb3',
        'another autosave 2020-01-02T03-04-05.sb3'];
    const first = 'old autosave 2020-01-01T04-05-06.sb3';
    const second = 'old autosave 2020-01-02T03-04-05_001_000000000002.sb3';
    const directory = 'old autosave 2020-01-02T03-04-05.sb3';
    const {folder, calls, files} = browserFolder({entries: [
        ...[first, second, ...manual].map(name => [name, {kind: 'file'}]), [directory, {kind: 'directory'}]
    ]});
    globalThis.window.showDirectoryPicker = async () => folder;
    await f.autosave.chooseFolder();
    f.autosave.writeSettings({keep: 1});
    await f.autosave.saveNow();
    assert.deepEqual(calls, ['write', 'close', second, first]);
    assert.ok([...manual, directory].every(name => files.has(name)));
});

test('forgetting a folder during a browser write aborts the optional copy and preserves the in-app version', async t => {
    const f = await fixture(t);
    const started = deferred(), resume = deferred();
    const {folder, calls} = browserFolder({write: () => { started.resolve(); return resume.promise; }});
    globalThis.window.showDirectoryPicker = async () => folder;
    await f.autosave.chooseFolder();
    const saving = f.autosave.saveNow();
    await started.promise;
    await f.autosave.clearFolder();
    resume.resolve();
    assert.equal(await saving, true);
    assert.equal(f.disk.records().length, 1);
    assert.deepEqual(calls, ['write', 'abort']);
});

test('a browser picker result cannot reselect a folder after a more recent clear', async t => {
    const f = await fixture(t);
    const answer = deferred();
    const {folder, calls} = browserFolder();
    globalThis.window.showDirectoryPicker = () => answer.promise;
    const choosing = f.autosave.chooseFolder();
    await f.autosave.clearFolder();
    answer.resolve(folder);
    assert.equal(await choosing, null);
    await f.autosave.saveNow();
    assert.deepEqual(calls, []);
});

test('native folder changes preserve the last requested setting even when the chooser is slow', async t => {
    const f = await fixture(t);
    const calls = [], answer = deferred(), picking = deferred();
    let folder = null;
    globalThis.window.__TAURI__ = {core: {invoke: async method => {
        if (method === 'autosave_folder') return folder;
        calls.push(method);
        if (method === 'choose_autosave_folder') { picking.resolve(); folder = await answer.promise; return folder; }
        if (method === 'clear_autosave_folder') folder = null;
    }}};
    const choosing = f.autosave.chooseFolder();
    await picking.promise;
    const clearing = f.autosave.clearFolder();
    answer.resolve('/Chosen');
    await Promise.all([choosing, clearing]);
    assert.deepEqual(calls, ['choose_autosave_folder', 'clear_autosave_folder']);
    assert.equal(folder, null);
});
