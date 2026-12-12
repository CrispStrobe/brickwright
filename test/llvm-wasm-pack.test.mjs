import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolveObjectURL} from 'node:buffer';
import {LLVM_PACKAGE_ID, LlvmPackError, llvmPackRecord, openInstallation, llvmPackIdentity, loadLlvmAdapter, inspectLlvmPack,
    installLlvmPack, removeLlvmPack, createLlvmCompiler} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';
import {validateRuntimePackageInventory} from '../scripts/lib/runtime-package-inventory.mjs';

const enc = new TextEncoder();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

// A pack whose adapter is a tiny module recording how it was used.
const adapterSource = `
export const ADAPTER_VERSION = 'test';
export const calls = [];
export function createCompiler (source, options) { calls.push(['createCompiler', source, options]); return {source}; }
export async function inspectPackage (cacheName) { calls.push(['inspect', cacheName]); return {installed: true, complete: true}; }
export async function installPackage (url, options) { calls.push(['install', url, options]); return {cacheName: options.cacheName}; }
export async function removePackage (name, options) { calls.push(['remove', name, options]); return true; }
`;
const adapterBytes = enc.encode(adapterSource);
const manifestBytes = enc.encode(JSON.stringify({schema: 'crispllvm-package/1', name: 'crispllvm-wasm-minimal', version: '0.1.0',
    files: [{path: 'crispllvm-adapter.js', bytes: adapterBytes.byteLength, sha256: sha(adapterBytes)}]}));
const origin = 'https://crispstrobe.github.io/CrispLLVM/packs/0.1.0/';

const record = (overrides = {}) => ({
    id: LLVM_PACKAGE_ID, name: 'CrispLLVM Clang/LLD WebAssembly pack', version: '0.1.0', kind: 'compiler-toolchain',
    targets: ['wasm32-unknown-unknown'],
    compilerLicense: {declaredSpdx: 'Apache-2.0 WITH LLVM-exception', status: 'reviewed-permissive',
        licenseUrl: 'https://github.com/llvm/llvm-project/blob/6532c21545b74e8dbc62183785d397da73e2442e/llvm/LICENSE.TXT',
        sourceUrl: 'https://github.com/llvm/llvm-project/releases/tag/llvmorg-23.1.7'},
    delivery: 'optional-user-download', bundled: false, origin, cacheName: 'bw-llvm-wasm-v1',
    files: ['manifest.json', 'crispllvm-adapter.js'],
    integrity: {status: 'manifest-pinned', algorithm: 'SHA-256', sourceRevision: 'a'.repeat(40), release: 'v0.1.0',
        releaseUrl: 'https://github.com/CrispStrobe/CrispLLVM/releases/tag/v0.1.0',
        manifest: {sha256: sha(manifestBytes), bytes: manifestBytes.byteLength}},
    buildExclusions: {directories: ['crispllvm'], filenames: ['crispllvm-adapter.js']},
    ...overrides
});

const network = (files, log = []) => async url => {
    log.push(url);
    const path = url.slice(origin.length);
    return files[path] ? new Response(files[path]) : new Response('missing', {status: 404});
};
// openStore fakes: an installation is {record, read(path), close()} or null.
const noInstallation = async () => null;
const installation = (files, record = {manifestSha256: sha(manifestBytes)}) => {
    const opened = [];
    const openStore = async name => {
        if (name !== 'bw-llvm-wasm-v1') return null;
        const handle = {record, read: async path => files[path] || null, closed: false, close () { this.closed = true; }};
        opened.push(handle);
        return handle;
    };
    openStore.opened = opened;
    return openStore;
};
// Node cannot import blob: URLs; read the verified Blob and import it as data:.
const importModule = async url => import('data:text/javascript;base64,' +
    Buffer.from(await resolveObjectURL(url).arrayBuffer()).toString('base64'));
const installed = (extra = {}) => installation({'manifest.json': manifestBytes, 'crispllvm-adapter.js': adapterBytes, ...extra});

test('the inventory validator accepts a manifest-pinned record and rejects incomplete pins', () => {
    const inventory = pkg => ({schema: 1, scope: 'selected-runtime-packages', packages: [pkg]});
    assert.doesNotThrow(() => validateRuntimePackageInventory(inventory(record())));
    assert.doesNotThrow(() => validateRuntimePackageInventory(inventory(record({storage: 'indexeddb'}))));
    for (const [label, broken] of [
        ['no manifest digest', record({integrity: {...record().integrity, manifest: {bytes: 1}}})],
        ['unversioned origin', record({origin: 'https://crispstrobe.github.io/CrispLLVM/packs/latest/'})],
        ['manifest not declared', record({files: ['crispllvm-adapter.js']})],
        ['mutable revision', record({integrity: {...record().integrity, sourceRevision: 'main'}})],
        ['unknown storage', record({storage: 'opfs'})]
    ]) assert.throws(() => validateRuntimePackageInventory(inventory(broken)), /Runtime package inventory/, label);
});

test('llvmPackRecord finds only a manifest-pinned record', () => {
    assert.equal(llvmPackRecord({packages: []}), null);
    assert.equal(llvmPackRecord({packages: [record()]}).cacheName, 'bw-llvm-wasm-v1');
    assert.throws(() => llvmPackRecord({packages: [record({integrity: {status: 'unverified'}})]}), LlvmPackError);
    assert.deepEqual({...llvmPackIdentity(record())},
        {packageId: LLVM_PACKAGE_ID, version: '0.1.0', manifestSha256: sha(manifestBytes)});
});

test('the adapter is imported only after the pin chain verifies', async () => {
    const files = {'manifest.json': manifestBytes, 'crispllvm-adapter.js': adapterBytes};
    const ok = await loadLlvmAdapter({record: record(), from: 'network', fetchImpl: network(files), importModule});
    assert.equal(ok.source, 'network');
    assert.equal(ok.adapter.ADAPTER_VERSION, 'test');

    const imported = [];
    const spy = async url => { imported.push(url); return importModule(url); };
    const otherManifest = enc.encode(String.fromCharCode(...manifestBytes) + ' ');
    await assert.rejects(loadLlvmAdapter({record: record(), from: 'network', importModule: spy,
        fetchImpl: network({...files, 'manifest.json': otherManifest})}), e => e.code === 'integrity' && e.file === 'manifest.json');
    const tampered = enc.encode(adapterSource.replace("'test'", "'evil'"));
    await assert.rejects(loadLlvmAdapter({record: record(), from: 'network', importModule: spy,
        fetchImpl: network({...files, 'crispllvm-adapter.js': tampered})}), e => e.code === 'integrity' && e.file === 'crispllvm-adapter.js');
    assert.deepEqual(imported, [], 'nothing unverified was imported');
});

test('cache-only loading never touches the network; a damaged install falls back only when allowed', async () => {
    const log = [];
    const fetchImpl = network({'manifest.json': manifestBytes, 'crispllvm-adapter.js': adapterBytes}, log);
    const store = installed();
    const fromCache = await loadLlvmAdapter({record: record(), from: 'cache', openStore: store, fetchImpl, importModule});
    assert.equal(fromCache.source, 'cache');
    assert.ok(store.opened.every(handle => handle.closed), 'the bootstrap closes its connection');
    await assert.rejects(loadLlvmAdapter({record: record(), from: 'cache', openStore: noInstallation, fetchImpl, importModule}),
        e => e.code === 'not-installed');
    const damaged = installed({'crispllvm-adapter.js': enc.encode('export const x = 1;')});
    await assert.rejects(loadLlvmAdapter({record: record(), from: 'cache', openStore: damaged, fetchImpl, importModule}),
        e => e.code === 'integrity');
    assert.deepEqual(log, []);
    const repaired = await loadLlvmAdapter({record: record(), openStore: damaged, fetchImpl, importModule});
    assert.equal(repaired.source, 'network');
});

test('inspect reports not installed, stale and complete installations', async () => {
    assert.deepEqual(await inspectLlvmPack({record: null}), {available: false, installed: false, complete: false});
    assert.equal((await inspectLlvmPack({record: record(), openStore: noInstallation})).installed, false);
    const stale = installation({}, {manifestSha256: 'b'.repeat(64)});
    assert.equal((await inspectLlvmPack({record: record(), openStore: stale})).stale, true);
    const state = await inspectLlvmPack({record: record(), openStore: installed(), importModule});
    assert.equal(state.complete, true);
});

test('install pins cache name and manifest; compilers come from the installation only', async () => {
    const files = {'manifest.json': manifestBytes, 'crispllvm-adapter.js': adapterBytes};
    const result = await installLlvmPack({record: record(), fetchImpl: network(files), importModule});
    assert.equal(result.cacheName, 'bw-llvm-wasm-v1');
    const log = [];
    const {adapter, compiler} = await createLlvmCompiler({record: record(), openStore: installed(), importModule,
        fetchImpl: network(files, log)});
    assert.deepEqual(compiler.source, {cacheName: 'bw-llvm-wasm-v1', storage: 'indexeddb', manifestSha256: sha(manifestBytes)});
    assert.deepEqual(log, []);
    assert.ok(adapter.calls.some(([name]) => name === 'createCompiler'));
    const install = adapter.calls.find(([name]) => name === 'install');
    assert.deepEqual(install[2], {cacheName: 'bw-llvm-wasm-v1', manifestSha256: sha(manifestBytes), storage: 'indexeddb', onProgress: undefined, signal: undefined});
    assert.equal(await removeLlvmPack({record: record(), openStore: installed(), importModule, fetchImpl: network(files, log)}), true);
    assert.deepEqual(adapter.calls.at(-1), ['remove', 'bw-llvm-wasm-v1', {storage: 'indexeddb'}]);
    assert.deepEqual(log, [], 'removal works offline from the installation');
});

// Just enough IndexedDB for openInstallation(): databases(), open() and get().
const fakeIndexedDb = (databases, storeCount = 1) => {
    const later = fn => setTimeout(fn, 0);
    const request = produce => {
        const req = {};
        later(() => { try { req.result = produce(); req.onsuccess?.(); } catch (error) { req.error = error; req.onerror?.(); } });
        return req;
    };
    const created = [];
    return {
        created,
        databases: async () => Object.keys(databases).map(name => ({name})),
        deleteDatabase: name => request(() => delete databases[name]),
        open: name => {
            if (!databases[name]) created.push(name);
            const entries = databases[name] || new Map();
            return request(() => ({
                objectStoreNames: {length: storeCount, contains: store => store === 'entries' && Boolean(databases[name])},
                transaction: () => ({objectStore: () => ({get: key => request(() => entries.get(key))})}),
                close () { this.closed = true; }
            }));
        }
    };
};

test('openInstallation reads the CrispLLVM IndexedDB layout and never creates a database', async () => {
    const idb = fakeIndexedDb({
        'bw-llvm-wasm-v1': new Map([['active', {generation: 'g1', record: {manifestSha256: 'x'}}],
            ['g1:manifest.json', manifestBytes], ['g0:manifest.json', enc.encode('stale generation')]]),
        'half-installed': new Map([['g2:manifest.json', manifestBytes]])
    });
    assert.equal(await openInstallation('absent', idb), null);
    assert.equal(await openInstallation('half-installed', idb), null, 'no active generation is no installation');
    const opened = await openInstallation('bw-llvm-wasm-v1', idb);
    assert.deepEqual(opened.record, {manifestSha256: 'x'});
    assert.deepEqual(await opened.read('manifest.json'), manifestBytes);
    assert.equal(await opened.read('crispllvm-adapter.js'), null);
    opened.close();
    assert.deepEqual(idb.created, []);
    assert.equal(await openInstallation('bw-llvm-wasm-v1', undefined), null);
});

const localDb = (cacheName, files = {}, changed = {}) => new Map([
    ['active', {generation: 'g1', record: {cacheName, storage: 'indexeddb', manifestSha256: sha(manifestBytes), ...changed}}],
    ...Object.entries(files).map(([path, data]) => ['g1:' + path, data])
]);
const generalName = 'bw-llvm-wasm-v1';
const mosName = 'bw-llvm-mos-eater-v1';
const mos = record({id: 'crispllvm-mos-eater', cacheName: mosName, storage: 'indexeddb'});

test('remove stale and damaged installations offline while preserving the other pack and unrelated data', async () => {
    const attempts = [];
    const fetchImpl = async () => { attempts.push('fetch'); throw new Error('unexpected download'); };
    const importModule = async () => { attempts.push('import'); throw new Error('unexpected import'); };
    for (const [victim, files] of [
        [mos, {'manifest.json': enc.encode('old release')}],
        [mos, {'manifest.json': manifestBytes, 'crispllvm-adapter.js': enc.encode('changed adapter')}],
        [record(), {'manifest.json': manifestBytes}],
        [record(), {}]
    ]) {
        const databases = {
            [mosName]: localDb(mosName), [generalName]: localDb(generalName),
            unrelated: new Map([['keep', 42]])
        };
        databases[victim.cacheName] = localDb(victim.cacheName, files, {manifestSha256: '0'.repeat(64)});
        const expected = structuredClone(databases);
        delete expected[victim.cacheName];
        const idb = fakeIndexedDb(databases);
        const options = {idb, record: victim, from: 'network', fetchImpl, importModule};
        assert.equal(await removeLlvmPack(options), true);
        assert.deepEqual(databases, expected);
        assert.equal(await removeLlvmPack(options), false);
        assert.deepEqual(idb.created, []);
    }
    assert.deepEqual(attempts, []);
});

test('never delete an unlisted, cross-wired or unrecognized compiler database', async () => {
    const databases = {[mosName]: localDb(mosName), unrelated: localDb('unrelated')};
    const idb = fakeIndexedDb(databases);
    const before = structuredClone(databases);
    for (const changed of [{cacheName: generalName}, {cacheName: 'unrelated'}, {id: 'sdcc-wasm'}, {id: LLVM_PACKAGE_ID}]) {
        await assert.rejects(removeLlvmPack({record: {...mos, ...changed}, idb}), error => error.code === 'bad-record');
    }
    await assert.rejects(removeLlvmPack({record: mos, idb: fakeIndexedDb(databases, 2)}),
        error => error.code === 'bad-storage');
    assert.deepEqual(databases, before);
    for (const invalid of [{cacheName: generalName}, {storage: 'cache'}]) {
        databases[mosName] = localDb(mosName, {}, invalid);
        await assert.rejects(removeLlvmPack({record: mos, idb}), error => error.code === 'bad-storage');
        assert.ok(databases[mosName]);
    }
});

test('an open database or storage failure produces a named removal error', async () => {
    for (const reason of ['blocked', 'error']) {
        const idb = fakeIndexedDb({[mosName]: localDb(mosName)});
        idb.deleteDatabase = () => {
            const request = {error: new Error('disk error')};
            queueMicrotask(() => request['on' + reason]());
            return request;
        };
        await assert.rejects(removeLlvmPack({record: mos, idb}), reason === 'blocked' ? /Close other/ : /disk error/);
    }
});
