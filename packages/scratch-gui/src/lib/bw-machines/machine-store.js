// Machine Manager — the config store (design §5, §8 step 1).
//
// A library of hundreds of machines is hundreds of tiny JSONs (design §2), so
// the store keeps CONFIGS ONLY — never image bytes. One INTERFACE, two impls:
//
//   - createMemoryMachineStore()      — a Map; for Node tests and headless use.
//   - createIndexedDbMachineStore()   — the browser library (design §5:
//                                       "Configs in IndexedDB").
//
// Both are ASYNC (every method returns a Promise) so they are swappable: the
// GUI can hand either to the same manager code. Importing this module in Node
// NEVER touches IndexedDB — the browser impl feature-detects lazily, so a Node
// test can import the whole module and use only the memory store.
//
// Framework-free: no React, no bundler globals.

import {
    normalizeMachineConfig, validateMachineConfig, newMachineConfig
} from './machine-config.js';

const EXPORT_VERSION = 1;

function clone(value) {
    return JSON.parse(JSON.stringify(value, function (key, entry) {
        if (typeof entry === 'number' && !Number.isFinite(entry)) {
            throw new RangeError(`The machine library cannot save a non-finite value for ${JSON.stringify(key)}.`);
        }
        if (entry && typeof entry === 'object') {
            // Inspect the original value here because Buffer.toJSON() already ran.
            const original = Object.getOwnPropertyDescriptor(this, key)?.value ?? entry;
            if (ArrayBuffer.isView(original) || original instanceof ArrayBuffer ||
                (typeof SharedArrayBuffer !== 'undefined' && original instanceof SharedArrayBuffer) ||
                (typeof Blob !== 'undefined' && original instanceof Blob) ||
                original instanceof Map || original instanceof Set) {
                throw new TypeError(`The machine library requires JSON data for ${JSON.stringify(key)}.`);
            }
        }
        return entry;
    }));
}

/** Normalize, validate, and demand an id. The single admission gate both impls
 *  share, so "a bad config is rejected the same everywhere" (design §2) is true
 *  of the store too. Returns the config to store. Throws on an invalid config. */
function admit(config) {
    const normalized = clone(normalizeMachineConfig(config));
    if (!normalized.id) {
        // A store keys by id; minting here means `put` of a fresh config just
        // works, while `newMachineConfig` stays the explicit factory.
        normalized.id = newMachineConfig(normalized).id;
    }
    const {ok, errors} = validateMachineConfig(normalized);
    if (!ok) {
        const err = new Error(`invalid machine config: ${errors.join('; ')}`);
        err.validationErrors = errors;
        throw err;
    }
    return normalized;
}

/** Build the export envelope from a list of configs. Shared by both impls so an
 *  export from either is byte-identical and importable by either (design §5:
 *  "a config library is exportable as a folder of manifests — i.e. a repo"). */
function envelope(configs) {
    const ordered = [...configs].sort((a, b) => a.id < b.id ? -1 : Number(a.id > b.id));
    return {version: EXPORT_VERSION, machines: ordered.map(clone)};
}

/** Read machines out of either the export envelope or a bare array. */
function machinesFrom(data) {
    if (Array.isArray(data)) return data;
    if (data && Array.isArray(data.machines)) {
        if (data.version !== undefined && data.version !== EXPORT_VERSION) {
            throw new Error(`Unsupported machine library version: ${String(data.version)}`);
        }
        return data.machines;
    }
    throw new Error('import expects an array of configs or an {machines:[…]} envelope');
}

const admitBatch = data => Array.from(machinesFrom(data), admit);

function copyMachine(source, id, overrides) {
    if (!source) throw new Error(`no machine ${JSON.stringify(id)} to duplicate`);
    return admit({...source, title: `${source.title || 'machine'} (copy)`, ...overrides, id: null});
}

/**
 * The in-memory store — a Map behind the async interface.
 *
 * @param {Iterable<object>} [seed] configs to preload
 * @returns {object} the store interface
 */
export function createMemoryMachineStore(seed = []) {
    const map = new Map();
    for (const cfg of seed) {
        const admitted = admit(cfg);
        map.set(admitted.id, admitted);
    }

    return Object.freeze({
        kind: 'memory',

        async list() {
            return [...map.values()].map(clone);
        },

        async get(id) {
            const found = map.get(id);
            return found ? clone(found) : null;
        },

        async put(config) {
            const admitted = admit(config);
            map.set(admitted.id, admitted);
            return clone(admitted);
        },

        async remove(id) {
            return map.delete(id);
        },

        async duplicate(id, overrides = {}) {
            const copy = copyMachine(map.get(id), id, overrides);
            if (map.has(copy.id)) throw new Error('Could not allocate a unique machine ID.');
            map.set(copy.id, copy);
            return clone(copy);
        },

        async export() {
            return envelope([...map.values()]);
        },

        async import(data) {
            // Prepare the complete batch before replacing saved machines, as
            // the IndexedDB implementation does before its write transaction.
            const incoming = admitBatch(data);
            const imported = incoming.map(clone);
            for (const cfg of incoming) map.set(cfg.id, cfg);
            return imported;
        },

        async clear() {
            map.clear();
        }
    });
}

/** Is an IndexedDB usable in this host? Feature-detected so a Node import of
 *  this module never throws — the check is only run when the browser store is
 *  actually constructed. */
export function indexedDbAvailable(idb = globalThis.indexedDB) {
    return typeof idb !== 'undefined' && idb !== null &&
        typeof idb.open === 'function';
}

/**
 * The browser store — the same async interface backed by IndexedDB.
 *
 * Lazy and feature-detected: constructing it in a host with no IndexedDB throws
 * a clear error rather than a `ReferenceError`, and merely IMPORTING this module
 * in Node is always safe (nothing here runs at import time).
 *
 * @param {object} [opts]
 * @param {string} [opts.dbName='brickwright-machines']
 * @param {string} [opts.storeName='machines']
 * @param {IDBFactory} [opts.indexedDB] injectable for a fake-indexeddb test
 * @returns {object} the store interface
 */
export function createIndexedDbMachineStore(opts = {}) {
    const {
        dbName = 'brickwright-machines',
        storeName = 'machines',
        indexedDB = globalThis.indexedDB
    } = opts;

    if (!indexedDbAvailable(indexedDB)) {
        throw new Error('IndexedDB is unavailable in this environment; ' +
            'use createMemoryMachineStore() for headless/Node contexts');
    }

    let dbPromise = null;
    const openDb = () => {
        if (dbPromise) return dbPromise;
        const opening = new Promise((resolve, reject) => {
            // Open the existing schema, even if another tab has updated it.
            // A new database starts at version 1 and creates the store below.
            const req = indexedDB.open(dbName);
            let abandoned = false;
            const forget = () => {
                if (dbPromise === opening) dbPromise = null;
            };
            req.onblocked = () => {
                abandoned = true;
                reject(new Error('Machine library is blocked. Close other CrispWright windows and retry.'));
            };
            req.onupgradeneeded = () => {
                if (abandoned) {
                    req.transaction.abort();
                    return;
                }
                const db = req.result;
                if (!db.objectStoreNames.contains(storeName)) {
                    db.createObjectStore(storeName, {keyPath: 'id'});
                }
            };
            req.onsuccess = () => {
                const db = req.result;
                if (abandoned || !db.objectStoreNames.contains(storeName)) {
                    db.close();
                    if (!abandoned) reject(new Error(`Machine library is missing its ${storeName} store.`));
                    return;
                }
                db.onversionchange = () => {
                    db.close();
                    forget();
                };
                db.onclose = forget;
                resolve(db);
            };
            req.onerror = () => reject(req.error || new Error('Could not open the machine library.'));
        });
        dbPromise = opening;
        opening.catch(() => {
            if (dbPromise === opening) dbPromise = null;
        });
        return opening;
    };

    const tx = async (mode, run) => {
        const db = await openDb();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, mode);
            let result;
            let failure;
            const abort = error => {
                failure = error;
                try { transaction.abort(); } catch { reject(error); }
            };
            transaction.oncomplete = () => resolve(result);
            transaction.onabort = () => reject(failure || transaction.error || new Error('Machine library transaction aborted.'));
            try {
                Promise.resolve(run(transaction.objectStore(storeName))).then(value => {result = value;}, abort);
            } catch (error) {
                abort(error);
            }
        });
    };

    // Run a dependent read/write inside the request's success callback, where
    // the transaction is still active, including in WebKit.
    const readRecord = (store, id, apply) => new Promise((resolve, reject) => {
        const request = store.get(id);
        request.onsuccess = () => {
            try { resolve(apply(request.result)); } catch (error) { reject(error); }
        };
        request.onerror = () => reject(request.error);
    });

    const reqAsync = request => new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });

    return Object.freeze({
        kind: 'indexeddb',

        async list() {
            return tx('readonly', store => reqAsync(store.getAll()));
        },

        async get(id) {
            const found = await tx('readonly', store => reqAsync(store.get(id)));
            return found || null;
        },

        async put(config) {
            const admitted = admit(config);
            await tx('readwrite', store => reqAsync(store.put(admitted)));
            return admitted;
        },

        async remove(id) {
            return tx('readwrite', store => readRecord(store, id, found => {
                if (found == null) return false;
                store.delete(id);
                return true;
            }));
        },

        async duplicate(id, overrides = {}) {
            // Take ownership of the supplied overrides before the first I/O.
            const draft = clone(overrides);
            return tx('readwrite', store => readRecord(store, id, source => {
                const copy = copyMachine(source, id, draft);
                store.add(copy);
                return copy;
            }));
        },

        async export() {
            const all = await tx('readonly', store => reqAsync(store.getAll()));
            return envelope(all);
        },

        async import(data) {
            const incoming = admitBatch(data);
            if (!incoming.length) return [];
            await tx('readwrite', store => {
                for (const cfg of incoming) store.put(cfg);
            });
            return incoming;
        },

        async clear() {
            await tx('readwrite', store => reqAsync(store.clear()));
        }
    });
}
