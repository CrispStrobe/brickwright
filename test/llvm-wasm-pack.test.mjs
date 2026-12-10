import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolveObjectURL} from 'node:buffer';
import {LLVM_PACKAGE_ID, LlvmPackError, llvmPackRecord, llvmPackIdentity, loadLlvmAdapter, inspectLlvmPack,
    installLlvmPack, removeLlvmPack, createLlvmCompiler} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';
import {validateRuntimePackageInventory} from '../scripts/lib/runtime-package-inventory.mjs';

const enc = new TextEncoder();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const KEY = path => new URL(path, 'https://crispllvm.pack/').href;

// A pack whose adapter is a tiny module recording how it was used.
const adapterSource = `
export const ADAPTER_VERSION = 'test';
export const calls = [];
export function createCompiler (source, options) { calls.push(['createCompiler', source, options]); return {source}; }
export async function inspectPackage (cacheName) { calls.push(['inspect', cacheName]); return {installed: true, complete: true}; }
export async function installPackage (url, options) { calls.push(['install', url, options]); return {cacheName: options.cacheName}; }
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
const cacheStorage = (stores = {}) => ({
    stores,
    has: async name => Object.hasOwn(stores, name),
    open: async name => {
        stores[name] ||= new Map();
        return {match: async key => (stores[name].has(key) ? new Response(stores[name].get(key)) : undefined)};
    },
    delete: async name => { const had = Object.hasOwn(stores, name); delete stores[name]; return had; }
});
// Node cannot import blob: URLs; read the verified Blob and import it as data:.
const importModule = async url => import('data:text/javascript;base64,' +
    Buffer.from(await resolveObjectURL(url).arrayBuffer()).toString('base64'));
const installed = (extra = {}) => cacheStorage({'bw-llvm-wasm-v1': new Map([
    [KEY('manifest.json'), manifestBytes], [KEY('crispllvm-adapter.js'), adapterBytes],
    [KEY('.crispllvm-installed.json'), enc.encode(JSON.stringify({manifestSha256: sha(manifestBytes)}))],
    ...Object.entries(extra)])});

test('the inventory validator accepts a manifest-pinned record and rejects incomplete pins', () => {
    const inventory = pkg => ({schema: 1, scope: 'selected-runtime-packages', packages: [pkg]});
    assert.doesNotThrow(() => validateRuntimePackageInventory(inventory(record())));
    for (const [label, broken] of [
        ['no manifest digest', record({integrity: {...record().integrity, manifest: {bytes: 1}}})],
        ['unversioned origin', record({origin: 'https://crispstrobe.github.io/CrispLLVM/packs/latest/'})],
        ['manifest not declared', record({files: ['crispllvm-adapter.js']})],
        ['mutable revision', record({integrity: {...record().integrity, sourceRevision: 'main'}})]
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
    const fromCache = await loadLlvmAdapter({record: record(), from: 'cache', cacheStorage: installed(), fetchImpl, importModule});
    assert.equal(fromCache.source, 'cache');
    await assert.rejects(loadLlvmAdapter({record: record(), from: 'cache', cacheStorage: cacheStorage(), fetchImpl, importModule}),
        e => e.code === 'not-installed');
    const damaged = installed({[KEY('crispllvm-adapter.js')]: enc.encode('export const x = 1;')});
    await assert.rejects(loadLlvmAdapter({record: record(), from: 'cache', cacheStorage: damaged, fetchImpl, importModule}),
        e => e.code === 'integrity');
    assert.deepEqual(log, []);
    const repaired = await loadLlvmAdapter({record: record(), cacheStorage: damaged, fetchImpl, importModule});
    assert.equal(repaired.source, 'network');
});

test('inspect reports not installed, stale and complete installations', async () => {
    assert.deepEqual(await inspectLlvmPack({record: null}), {available: false, installed: false, complete: false});
    assert.equal((await inspectLlvmPack({record: record(), cacheStorage: cacheStorage()})).installed, false);
    const stale = cacheStorage({'bw-llvm-wasm-v1': new Map([[KEY('.crispllvm-installed.json'),
        enc.encode(JSON.stringify({manifestSha256: 'b'.repeat(64)}))]])});
    assert.equal((await inspectLlvmPack({record: record(), cacheStorage: stale})).stale, true);
    const state = await inspectLlvmPack({record: record(), cacheStorage: installed(), importModule});
    assert.equal(state.complete, true);
});

test('install pins cache name and manifest; compilers come from the installation only', async () => {
    const files = {'manifest.json': manifestBytes, 'crispllvm-adapter.js': adapterBytes};
    const result = await installLlvmPack({record: record(), fetchImpl: network(files), importModule});
    assert.equal(result.cacheName, 'bw-llvm-wasm-v1');
    const log = [];
    const {adapter, compiler} = await createLlvmCompiler({record: record(), cacheStorage: installed(), importModule,
        fetchImpl: network(files, log)});
    assert.deepEqual(compiler.source, {cacheName: 'bw-llvm-wasm-v1', manifestSha256: sha(manifestBytes)});
    assert.deepEqual(log, []);
    assert.ok(adapter.calls.some(([name]) => name === 'createCompiler'));
    const storage = installed({});
    storage.stores['bw-llvm-wasm-v1.staging'] = new Map();
    assert.equal(await removeLlvmPack({record: record(), cacheStorage: storage}), true);
    assert.deepEqual(Object.keys(storage.stores), []);
});
