// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createIndexedDbMachineStore, createMemoryMachineStore} from '../overlay/scratch-gui/src/lib/bw-machines/machine-store.js';
import {getMachineStore, _resetMachineStore} from '../overlay/scratch-gui/src/lib/bw-machines/machine-store-instance.js';

const machine = (id, title = id) => ({id, title, machine: 'i80386',
    executionMode: 'functional', bios: {kind: 'bochs-lgpl'},
    slots: {hdd: {url: `${id}.img`}}});

for (const envelope of [false, true]) {
    test(`failed ${envelope ? 'envelope' : 'array'} import preserves the entire saved library`, async () => {
        const store = createMemoryMachineStore([machine('saved', 'Original'), machine('other')]);
        const before = await store.export();
        const incoming = [machine('saved', 'Replacement'), machine('new'),
            {...machine('broken'), machine: 'unknown-cpu'}];
        await assert.rejects(store.import(envelope ? {version: 1, machines: incoming} : incoming),
            /unknown machine kind/);
        assert.deepEqual(await store.export(), before);
        assert.equal(await store.get('new'), null);
    });
}

test('failure to clone an imported config also leaves the library unchanged', async () => {
    const store = createMemoryMachineStore([machine('saved', 'Original')]);
    const before = await store.export();
    await assert.rejects(store.import([machine('saved', 'Replacement'),
        {...machine('bad-json'), provenance: {unsupported: 1n}}]), /BigInt/);
    assert.deepEqual(await store.export(), before);
});

test('a sparse input cannot commit an earlier replacement', async () => {
    const store = createMemoryMachineStore([machine('saved', 'Original')]);
    const before = await store.export();
    const incoming = [machine('saved', 'Replacement')];
    incoming.length = 2;
    await assert.rejects(store.import(incoming), /invalid machine config/);
    assert.deepEqual(await store.export(), before);
});

test('successful import preserves last-entry-wins order and detached return values', async () => {
    const store = createMemoryMachineStore([machine('saved', 'Original'), machine('other')]);
    const incoming = [machine('saved', 'First'), machine('new'), machine('saved', 'Last')];
    const imported = await store.import({version: 1, machines: incoming});
    assert.deepEqual(imported.map(row => row.title), ['First', 'new', 'Last']);
    assert.equal((await store.get('saved')).title, 'Last');
    assert.equal((await store.get('other')).title, 'other');
    imported[2].title = 'Changed';
    imported[2].slots.hdd.url = 'changed.img';
    assert.equal((await store.get('saved')).title, 'Last');
    assert.equal((await store.get('saved')).slots.hdd.url, 'saved.img');
    const before = await store.export();
    assert.deepEqual(await store.import([]), []);
    assert.deepEqual(await store.export(), before);
});

test('machine store source and package mirror agree', () => {
    const path = 'scratch-gui/src/lib/bw-machines/machine-store.js';
    assert.equal(readFileSync(new URL(`../overlay/${path}`, import.meta.url), 'utf8'),
        readFileSync(new URL(`../packages/${path}`, import.meta.url), 'utf8'));
});

test('saved library: a seed never lends nested machine settings to the store', async () => {
    const source = {...machine('saved'), machineConfig: {regions: [{start: 0}]}, provenance: {program: {name: 'OLD.EXE'}}};
    const store = createMemoryMachineStore([source]);
    source.machineConfig.regions[0].start = 42;
    source.provenance.program.name = 'NEW.EXE';
    assert.equal((await store.get('saved')).machineConfig.regions[0].start, 0);
    assert.equal((await store.get('saved')).provenance.program.name, 'OLD.EXE');
});

test('saved library: imports own nested settings from their source envelope', async () => {
    const stored = createMemoryMachineStore();
    const source = {version: 1, machines: [{...machine('new'), provenance: {program: {name: 'ORIGINAL'}}}]};
    await stored.import(source);
    source.machines[0].provenance.program.name = 'EDITED';
    assert.equal((await stored.get('new')).provenance.program.name, 'ORIGINAL');
});

test('saved library: a failed replacement cannot poison a valid memory entry', async () => {
    const store = createMemoryMachineStore([machine('saved', 'Original')]);
    await assert.rejects(store.put({...machine('saved', 'Replacement'), provenance: {notJson: 1n}}), /BigInt/);
    assert.equal((await store.get('saved')).title, 'Original');
    assert.equal((await store.export()).machines.length, 1);
});

test('saved library: duplicate always gets a new identity even with colliding overrides', async () => {
    const store = createMemoryMachineStore([machine('saved', 'Original'), machine('other')]);
    const copy = await store.duplicate('saved', {id: 'other', title: 'Edited copy'});
    assert.notEqual(copy.id, 'other');
    assert.notEqual(copy.id, 'saved');
    assert.equal((await store.get('other')).title, 'other');
    assert.equal((await store.get(copy.id)).title, 'Edited copy');
});

test('saved library: a generated duplicate ID collision leaves the original intact', async t => {
    const store = createMemoryMachineStore([machine('saved', 'Original')]);
    t.mock.method(globalThis.crypto, 'randomUUID', () => 'saved');
    await assert.rejects(store.duplicate('saved'), /unique machine ID/);
    assert.equal((await store.get('saved')).title, 'Original');
});

test('saved library: duplicate validates its edits before writing a new profile', async () => {
    const store = createMemoryMachineStore([machine('saved')]);
    await assert.rejects(store.duplicate('saved', {machine: 'unknown-cpu'}), /unknown machine kind/);
    assert.deepEqual((await store.list()).map(row => row.id), ['saved']);
});

test('saved library: future backup versions fail before replacing data and versionless backups still open', async () => {
    const store = createMemoryMachineStore([machine('saved', 'Original')]);
    await assert.rejects(store.import({version: 2, machines: [machine('saved', 'Replacement')]}),
        /Unsupported machine library version: 2/);
    assert.equal((await store.get('saved')).title, 'Original');
    assert.equal((await store.import({machines: [machine('new')]}))[0].id, 'new');
});

test('saved library: IndexedDB rejects a non-JSON row before opening a write transaction', async () => {
    const store = createIndexedDbMachineStore({indexedDB: {open: () => assert.fail('invalid config began I/O')}});
    await assert.rejects(store.put({...machine('new'), provenance: {notJson: 1n}}), /BigInt/);
});

test('saved library: a denied IndexedDB property can fall back to the shared in-memory store', async t => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB');
    _resetMachineStore();
    t.after(() => {
        _resetMachineStore();
        if (original) Object.defineProperty(globalThis, 'indexedDB', original);
        else delete globalThis.indexedDB;
    });
    Object.defineProperty(globalThis, 'indexedDB', {configurable: true, get () {
        throw new DOMException('storage denied', 'SecurityError');
    }});
    t.mock.method(console, 'warn', () => {});
    const store = getMachineStore();
    assert.equal(store.kind, 'memory');
    await store.put(machine('new'));
    assert.equal((await getMachineStore().get('new')).id, 'new');
});

function openFixture () {
    const requests = [];
    const marker = new Error('test reached transaction');
    const store = createIndexedDbMachineStore({indexedDB: {open (...args) {
        const request = {};
        requests.push({request, args});
        return request;
    }}});
    const database = {
        closed: 0, close () { this.closed++; },
        objectStoreNames: {contains: name => name === 'machines'},
        transaction () { throw marker; }
    };
    return {store, requests, database, marker};
}

test('saved library: a failed IndexedDB open can be retried', async () => {
    const {store, requests, database, marker} = openFixture();
    const first = store.list();
    const failure = new DOMException('storage is temporarily unavailable', 'UnknownError');
    requests[0].request.error = failure;
    requests[0].request.onerror();
    await assert.rejects(first, error => error === failure);
    const second = store.list();
    assert.equal(requests.length, 2);
    requests[1].request.result = database;
    requests[1].request.onsuccess();
    await assert.rejects(second, error => error === marker);
});

test('saved library: a blocked IndexedDB open reports a retryable error and closes a late connection', async () => {
    const {store, requests, database} = openFixture();
    const pending = store.list();
    const failed = assert.rejects(pending, /blocked.*retry/i);
    assert.equal(typeof requests[0].request.onblocked, 'function');
    requests[0].request.onblocked();
    await failed;
    requests[0].request.result = database;
    requests[0].request.onsuccess();
    assert.equal(database.closed, 1);
    const next = store.list();
    assert.equal(requests.length, 2);
    const error = new Error('end of check');
    requests[1].request.error = error;
    requests[1].request.onerror();
    await assert.rejects(next, error);
});

test('saved library: a schema change closes the cached connection and opens the upgraded version', async () => {
    const {store, requests, database, marker} = openFixture();
    const first = store.list();
    assert.deepEqual(requests[0].args, ['brickwright-machines']);
    requests[0].request.result = database;
    requests[0].request.onsuccess();
    await assert.rejects(first, error => error === marker);
    database.onversionchange();
    assert.equal(database.closed, 1);
    const next = store.list();
    assert.equal(requests.length, 2);
    requests[1].request.result = database;
    requests[1].request.onsuccess();
    await assert.rejects(next, error => error === marker);
});

test('saved library: an unrelated existing database reports its missing store before any transaction', async () => {
    const {store, requests, database} = openFixture();
    const first = store.list();
    database.objectStoreNames.contains = () => false;
    requests[0].request.result = database;
    requests[0].request.onsuccess();
    await assert.rejects(first, /missing its machines store/);
    assert.equal(database.closed, 1);
});

// Use a spec-level IndexedDB implementation when supplied by the headless
// qualification environment. The open lifecycle controls above need no extras.
const idbModule = process.env.BW_TEST_INDEXEDDB_MODULE;
const idbTest = (label, run) => test(label, {skip: !idbModule && 'Set BW_TEST_INDEXEDDB_MODULE'}, async t => {
    const {IDBFactory, IDBObjectStore} = await import(idbModule);
    const indexedDB = new IDBFactory();
    const store = createIndexedDbMachineStore({indexedDB});
    await store.put(machine('saved', 'Original'));
    await run({store, indexedDB, IDBObjectStore}, t);
});

idbTest('saved library: parallel IndexedDB removals can delete a row only once', async ({store}) => {
    assert.deepEqual(await Promise.all([store.remove('saved'), store.remove('saved')]), [true, false]);
    assert.deepEqual(await store.list(), []);
});

idbTest('saved library: an IndexedDB duplicate queued after deletion cannot revive the old profile', async ({store}) => {
    const deleting = store.remove('saved');
    const copying = assert.rejects(store.duplicate('saved'), /no machine "saved"/);
    assert.equal(await deleting, true);
    await copying;
    assert.deepEqual(await store.list(), []);
});

idbTest('saved library: a synchronous IndexedDB write failure aborts all earlier queued writes', async ({store, IDBObjectStore}, t) => {
    const put = IDBObjectStore.prototype.put;
    const failure = new DOMException('injected rejection after first write', 'DataError');
    t.mock.method(IDBObjectStore.prototype, 'put', function (value) {
        if (value.id === 'invalid') throw failure;
        return put.call(this, value);
    });
    await assert.rejects(store.import([machine('saved', 'Overwrite'), machine('invalid')]),
        error => error === failure);
    assert.deepEqual((await store.list()).map(row => row.title), ['Original']);
});

idbTest('saved library: sparse IndexedDB import fails before committing an earlier row', async ({store}) => {
    const incoming = [machine('saved', 'Overwrite')];
    incoming.length = 2;
    await assert.rejects(store.import(incoming), /invalid machine config/);
    assert.equal((await store.get('saved')).title, 'Original');
});

idbTest('saved library: existing profiles remain readable after a second connection upgrades the schema', async ({store, indexedDB}) => {
    const upgraded = await new Promise((resolve, reject) => {
        const request = indexedDB.open('brickwright-machines', 2);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('old library connection blocked the upgrade'));
    });
    try {
        assert.equal(upgraded.version, 2);
        assert.equal((await store.get('saved')).title, 'Original');
    } finally { upgraded.close(); }
});

idbTest('saved library: a queued IndexedDB duplicate captures its proposed edits before waiting for I/O', async ({store}) => {
    const overrides = {provenance: {program: {name: 'SAVED.EXE'}}};
    const copying = store.duplicate('saved', overrides);
    overrides.provenance.program.name = 'LATER.EXE';
    const copy = await copying;
    assert.equal(copy.provenance.program.name, 'SAVED.EXE');
    assert.equal((await store.get(copy.id)).provenance.program.name, 'SAVED.EXE');
});

const mediaNumbers = [
    ['non-finite HDD byte count', () => ({slots: {hdd: {url: 'disk.img', bytes: Infinity}}})],
    ['non-finite ROM address', () => ({slots: {bios: {url: 'bios.rom', romAt: NaN}}})],
    ['non-finite geometry dimension', () => ({slots: {hdd: {url: 'disk.img', geometry: {heads: -Infinity}}}})],
    ['non-finite nested timing', () => ({machineConfig: {clockHz: Infinity}})]
];
const nonJsonMetadata = [
    ['typed bytes', () => new Uint8Array([0x42])],
    ['raw ArrayBuffer', () => new ArrayBuffer(16)],
    ['Blob', () => new Blob(['media'])],
    ['shared ArrayBuffer', () => new SharedArrayBuffer(16)],
    ['Node Buffer', () => Buffer.from([0x42])],
    ['Map', () => new Map([['adapter', 'vga']])],
    ['Set', () => new Set(['vga'])]
];

for (const [label, fields] of mediaNumbers) {
    test(`the machine library refuses a ${label} without replacing the saved profile`, async () => {
        const store = createMemoryMachineStore([machine('saved', 'Original')]);
        await assert.rejects(store.put({...machine('saved', 'Overwrite'), ...fields()}), /non-finite/);
        assert.equal((await store.get('saved')).title, 'Original');
    });
}

for (const [label, sample] of nonJsonMetadata) {
    test(`a machine backup refuses ${label} instead of storing a lossy substitute`, async () => {
        const store = createMemoryMachineStore([machine('saved', 'Original')]);
        const before = await store.export();
        const incoming = [machine('saved', 'Overwrite'), {...machine('new'), provenance: {sample: sample()}}];
        await assert.rejects(store.import(incoming), /machine library.*JSON/i);
        assert.deepEqual(await store.export(), before);
    });
}

test('backups sort IDs deterministically while the in-memory list keeps its insertion order', async () => {
    const store = createMemoryMachineStore(['uno-b', 'z80', 'Uno-A', '6502'].map(id => machine(id)));
    assert.deepEqual((await store.export()).machines.map(row => row.id), ['6502', 'Uno-A', 'uno-b', 'z80']);
    assert.deepEqual((await store.list()).map(row => row.id), ['uno-b', 'z80', 'Uno-A', '6502']);
});

idbTest('IndexedDB and memory export the same bytes from equivalent imported profiles', async ({store}) => {
    const memory = createMemoryMachineStore([machine('saved', 'Original')]);
    const incoming = ['z80', '6502', 'Uno-A'].map(id => machine(id));
    await store.import(incoming);
    await memory.import(incoming);
    assert.equal(JSON.stringify(await store.export()), JSON.stringify(await memory.export()));
});

idbTest('an invalid duplicate override is rejected before the IndexedDB write', async ({store}) => {
    const before = await store.export();
    await assert.rejects(store.duplicate('saved', {slots: {hdd: {url: 'copy.img', bytes: Infinity}}}), /non-finite/);
    assert.deepEqual(await store.export(), before);
});
