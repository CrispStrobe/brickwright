// SPDX-License-Identifier: BSD-3-Clause
// The CrispLLVM compiler pack (LLVM-04): an optional user download, never bundled.
//
// Brickwright ships none of CrispLLVM's code. The inventory pins the SHA-256 of a
// CrispLLVM release manifest; the manifest pins every member, including the
// single-file adapter crispllvm-adapter.js. This module checks that chain and
// imports the adapter from a Blob URL of the verified bytes, preferring the
// installed copy so a reload works offline. Installation, inspection and removal
// are delegated to the adapter, under the inventory's installation name, in
// IndexedDB (CrispLLVM's default backend; sw.js purges only Cache Storage).
import {remoteToolchainsAllowed} from '../distribution-policy.js';
import inventory from '../runtime-package-inventory.mjs';

export const LLVM_PACKAGE_ID = 'crispllvm-wasm';
const ADAPTER = 'crispllvm-adapter.js';
export const LLVM_STORAGE = 'indexeddb';

/**
 * Read-only view of an installation in CrispLLVM's IndexedDB layout: database
 * <name>, store 'entries', 'active' -> {generation, record}, '<generation>:<path>'
 * -> bytes. Resolves null when nothing is installed. Never creates a database.
 */
export async function openInstallation (name, idb = globalThis.indexedDB) {
    if (!idb) return null;
    if (typeof idb.databases === 'function' && !(await idb.databases()).some(db => db.name === name)) return null;
    const db = await new Promise((resolve, reject) => {
        const request = idb.open(name);
        request.onupgradeneeded = () => request.transaction.abort(); // absent: do not create it
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => (request.error?.name === 'AbortError' ? resolve(null) : reject(request.error));
    });
    if (!db) return null;
    db.onversionchange = () => db.close();
    const get = key => new Promise((resolve, reject) => {
        if (!db.objectStoreNames.contains('entries')) { resolve(undefined); return; }
        const request = db.transaction('entries').objectStore('entries').get(key);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
    let active;
    try { active = await get('active'); } catch (error) { db.close(); throw error; }
    if (!active) { db.close(); return null; }
    return {
        record: active.record,
        dedicated: db.objectStoreNames.length === 1 && typeof active.generation === 'string' && Boolean(active.generation),
        read: async path => {
            const value = await get(`${active.generation}:${path}`);
            return value ? new Uint8Array(value) : null;
        },
        close: () => db.close()
    };
}

export class LlvmPackError extends Error {
    constructor (code, message, file = null) {
        super(message);
        this.name = 'LlvmPackError';
        this.code = code;
        this.file = file;
    }
}

/** The inventory record, or null when this build carries no LLVM pack. */
export function llvmPackRecord (source = inventory) {
    const record = source?.packages?.find(pkg => pkg.id === LLVM_PACKAGE_ID) || null;
    if (!record) return null;
    if (record.integrity?.status !== 'manifest-pinned' || !/^[a-f0-9]{64}$/.test(record.integrity.manifest?.sha256 || '')) {
        throw new LlvmPackError('bad-record', `${LLVM_PACKAGE_ID} must be manifest-pinned`);
    }
    return record;
}

/** The identity a saved project records for a route compiled with this pack. */
export const llvmPackIdentity = record => record ? Object.freeze({
    packageId: record.id, version: record.version, manifestSha256: record.integrity.manifest.sha256
}) : null;

const hex = async bytes => Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');

async function verify (bytes, expected, file) {
    if (bytes.byteLength !== expected.bytes) {
        throw new LlvmPackError('integrity', `${file}: ${bytes.byteLength} bytes, expected ${expected.bytes}`, file);
    }
    if (await hex(bytes) !== expected.sha256) throw new LlvmPackError('integrity', `${file}: SHA-256 mismatch`, file);
    return bytes;
}

const defaultImport = url => import(/* webpackIgnore: true */ url);

/**
 * Load the adapter. `from: 'cache'` never touches the network (a saved project
 * reopened offline); `from: 'network'` reads the pinned origin (installation).
 * The default tries the installation first.
 */
export async function loadLlvmAdapter ({record = llvmPackRecord(), from = 'auto', openStore = openInstallation,
    fetchImpl = globalThis.fetch, importModule = defaultImport} = {}) {
    if (!remoteToolchainsAllowed()) {
        throw new LlvmPackError('unavailable', 'Optional remote compiler packs are disabled in this store build.');
    }
    if (!record) throw new LlvmPackError('unavailable', 'This build has no CrispLLVM pack.');
    const pin = record.integrity.manifest;
    const readers = [];
    let installation = null;
    if (from !== 'network') {
        readers.push(['cache', async path => {
            installation ||= (await openStore(record.cacheName)) || {read: async () => null, close () {}};
            return installation.read(path);
        }]);
    }
    if (from !== 'cache') {
        readers.push(['network', async path => {
            const response = await fetchImpl(new URL(path, record.origin).href, {cache: 'no-store'});
            if (!response.ok) throw new LlvmPackError('download', `${path}: HTTP ${response.status}`, path);
            return new Uint8Array(await response.arrayBuffer());
        }]);
    }
    let lastError = null;
    try {
        for (const [source, read] of readers) {
            try {
                const manifestBytes = await read('manifest.json');
                if (!manifestBytes) { lastError = new LlvmPackError('not-installed', 'The CrispLLVM pack is not installed.'); continue; }
                await verify(manifestBytes, pin, 'manifest.json');
                const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
                const entry = manifest.files?.find(file => file.path === ADAPTER);
                if (!entry) throw new LlvmPackError('integrity', `manifest lists no ${ADAPTER}`, ADAPTER);
                const adapterBytes = await read(ADAPTER);
                if (!adapterBytes) throw new LlvmPackError('integrity', `${ADAPTER} is missing`, ADAPTER);
                await verify(adapterBytes, entry, ADAPTER);
                const url = URL.createObjectURL(new Blob([adapterBytes], {type: 'text/javascript'}));
                let adapter;
                try { adapter = await importModule(url); } finally { URL.revokeObjectURL(url); }
                if (typeof adapter?.createCompiler !== 'function') {
                    throw new LlvmPackError('integrity', `${ADAPTER} has no createCompiler`, ADAPTER);
                }
                return {adapter, source, manifest};
            } catch (error) {
                lastError = error;
                if (source === 'cache' && error?.code === 'integrity') continue; // a damaged install; try the network
                if (source !== 'cache') throw error;
            }
        }
    } finally {
        installation?.close(); // the adapter's Worker opens its own connection
    }
    throw lastError;
}

/** Offline installation state for the Toolchains dialog and route availability. */
export async function inspectLlvmPack ({record = llvmPackRecord(), openStore = openInstallation, ...options} = {}) {
    if (!remoteToolchainsAllowed() || !record) return {available: false, installed: false, complete: false};
    const installation = await openStore(record.cacheName);
    if (!installation) return {available: true, installed: false, complete: false};
    const installed = installation.record;
    installation.close();
    if (installed?.manifestSha256 !== record.integrity.manifest.sha256) {
        return {available: true, installed: true, complete: false, stale: true, record: installed};
    }
    try {
        const {adapter} = await loadLlvmAdapter({record, from: 'cache', openStore, ...options});
        return {available: true, ...(await adapter.inspectPackage(record.cacheName, {storage: LLVM_STORAGE}))};
    } catch (error) {
        return {available: true, installed: true, complete: false, error: error.message};
    }
}

/** Download, verify and activate the pinned pack. Stopping (signal) keeps any existing installation. */
export async function installLlvmPack ({record = llvmPackRecord(), onProgress, signal, ...options} = {}) {
    const {adapter} = await loadLlvmAdapter({record, from: 'network', ...options});
    return adapter.installPackage(record.origin, {cacheName: record.cacheName,
        manifestSha256: record.integrity.manifest.sha256, storage: LLVM_STORAGE, onProgress, signal});
}

// Removal must never bootstrap executable code over the network. Constrain
// both paths to the two dedicated database names in the shipped inventory.
export async function removeLlvmPack ({record = llvmPackRecord(), idb = globalThis.indexedDB, ...options} = {}) {
    if (!record) return false;
    const pinned = inventory.packages.find(pkg => pkg.id === record.id);
    if (![LLVM_PACKAGE_ID, 'crispllvm-mos-eater'].includes(record.id) || !pinned ||
        pinned.storage !== LLVM_STORAGE || pinned.cacheName !== record.cacheName ||
        pinned.integrity?.status !== 'manifest-pinned') {
        throw new LlvmPackError('bad-record', 'Unknown compiler database');
    }
    const name = pinned.cacheName;
    let adapter;
    try {
        const openStore = cache => openInstallation(cache, idb);
        ({adapter} = await loadLlvmAdapter({openStore, ...options, record, from: 'cache'}));
    } catch (error) {
        // A stale manifest or a missing/altered adapter cannot remove itself.
        // Check the local store and active record before deleting anything.
        if (!['integrity', 'not-installed'].includes(error.code)) throw error;
        const local = await openInstallation(name, idb);
        if (!local) return false;
        local.close();
        if (!local.dedicated || local.record?.cacheName !== name || local.record.storage !== LLVM_STORAGE) {
            throw new LlvmPackError('bad-storage', 'Unrecognized compiler database layout');
        }
        return new Promise((resolve, reject) => {
            const request = idb.deleteDatabase(name);
            request.onsuccess = () => resolve(true);
            request.onerror = () => reject(request.error);
            request.onblocked = () => reject(new LlvmPackError('blocked', 'Close other compiler tabs to finish removal'));
        });
    }
    return adapter.removePackage(name, {storage: LLVM_STORAGE});
}

/** A compiler over the INSTALLED pack only; compiling never downloads. */
export async function createLlvmCompiler ({record = llvmPackRecord(), limits, ...options} = {}) {
    const {adapter, manifest} = await loadLlvmAdapter({record, from: 'cache', ...options});
    const compiler = adapter.createCompiler({cacheName: record.cacheName, storage: LLVM_STORAGE,
        manifestSha256: record.integrity.manifest.sha256}, limits ? {limits} : {});
    return {adapter, compiler, manifest};
}
