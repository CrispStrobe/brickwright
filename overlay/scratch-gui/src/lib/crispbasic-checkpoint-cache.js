// SPDX-License-Identifier: BSD-3-Clause
// Only the compiler adapter checks the digest and ABI. Treat a cached
// artifact like a fresh response and repeat those checks before use.
const database = 'bw-crispbasic-checkpoints';
const storeName = 'artifacts';
const maxBytes = 2 * 1024 * 1024;
const maxRecords = 8;
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/i.test(value);

function artifact (value) {
    if (!value) return;
    const {bytes, sha256, compiler, binding} = value;
    if (!(bytes instanceof Uint8Array) || bytes.byteLength < 8 || bytes.byteLength > maxBytes ||
        !digest(sha256) || !digest(binding) || typeof compiler !== 'string' || !/^[a-f0-9]{40}$/i.test(compiler)) return;
    // A short subarray can share a much larger buffer with unrelated data.
    const copy = new Uint8Array(bytes);
    if (WebAssembly.validate(copy)) return {bytes: copy, sha256, compiler, binding};
}

// Keep the eight most recently saved checkpoints. An auto-increment key
// orders saves even across tabs or clock changes. Evict in the same write
// transaction without reading the contents of any other module.
function trim (store) {
    const newest = store.openKeyCursor(null, 'prev');
    newest.onsuccess = () => {
        if (!newest.result) return;
        newest.onsuccess = () => {
            if (newest.result) store.delete(IDBKeyRange.upperBound(newest.result.primaryKey));
        };
        newest.result.advance(maxRecords);
    };
}

function access (operation, key, value) {
    if (!digest(key)) return;
    return new Promise(resolve => {
        let db, tx, result, done = false;
        function finish (answer) {
            if (done) return;
            done = true;
            clearTimeout(timer);
            db?.close();
            resolve(answer);
        }
        function fail () {
            try { tx?.abort(); } catch { /* Already finished. */ }
            finish();
        }
        const timer = setTimeout(fail, 2000);
        try {
            const open = indexedDB.open(database, 1);
            open.onblocked = open.onerror = fail;
            open.onupgradeneeded = () => {
                if (done) return open.transaction.abort();
                const store = open.result.createObjectStore(storeName, {autoIncrement: true});
                store.createIndex('key', 'key', {unique: true});
            };
            open.onsuccess = () => {
                db = open.result;
                if (done) return db.close();
                try {
                    tx = db.transaction(storeName, operation === 'get' ? 'readonly' : 'readwrite');
                    tx.onabort = tx.onerror = fail;
                    tx.oncomplete = () => finish(result);
                    const store = tx.objectStore(storeName);
                    const index = store.index('key');
                    if (operation === 'get') {
                        const read = index.get(key);
                        read.onsuccess = () => {
                            result = read.result;
                        };
                    } else {
                        const find = index.getKey(key);
                        find.onsuccess = () => {
                            if (find.result !== undefined) store.delete(find.result);
                            if (operation === 'put') {
                                store.add({key, ...value});
                                trim(store);
                            }
                            result = true;
                        };
                    }
                } catch { fail(); }
            };
        } catch { fail(); }
    });
}

export async function putCheckpointArtifact (key, value) {
    try {
        const copy = artifact(value);
        if (copy) return access('put', key, copy);
    } catch { /* Unavailable WebAssembly or detached buffer. */ }
}

export async function getCheckpointArtifact (key) {
    try {
        return artifact(await access('get', key));
    } catch { /* Unreadable record. */ }
}

export async function forgetCheckpointArtifact (key) {
    return access('delete', key);
}
