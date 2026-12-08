// SPDX-License-Identifier: BSD-3-Clause
export const SQLITE_DB_BYTES = 512 * 1024;
const maxSourceBytes = 64 * 1024;
const minDatabaseBytes = 512;
const databaseError = 'Choose a SQLite database up to 512 KiB in rollback journal format.';
const validDatabaseSize = size => Number.isSafeInteger(size) && size >= minDatabaseBytes && size <= SQLITE_DB_BYTES;
const isArrayBuffer = value => Object.prototype.toString.call(value) === '[object ArrayBuffer]';

export async function readSqliteDatabaseFile (file, signal) {
    signal?.throwIfAborted();
    const size = file?.size;
    if (!validDatabaseSize(size) || typeof file?.arrayBuffer !== 'function') throw new Error(databaseError);
    let buffer;
    try {
        buffer = await file.arrayBuffer();
    } catch (error) {
        signal?.throwIfAborted();
        throw new Error('Could not read the selected SQLite database.', {cause: error});
    }
    signal?.throwIfAborted();
    if (!isArrayBuffer(buffer) || buffer.byteLength !== size) throw new Error(databaseError);
    return new Uint8Array(buffer);
}

// Keep the response envelope in step with the classic worker's display limits.
const validText = value => typeof value === 'string' && value.length <= 385;
function validResult (data) {
    if (!(data.database instanceof Uint8Array) || !validDatabaseSize(data.database.byteLength) ||
        typeof data.truncated !== 'boolean' || !Array.isArray(data.tables) || data.tables.length > 12) return false;
    let rows = 0;
    for (const table of data.tables) {
        if (!Array.isArray(table?.columns) || table.columns.length < 1 || table.columns.length > 24 ||
            !Array.from(table.columns).every(validText) || !Array.isArray(table.rows)) return false;
        rows += table.rows.length;
        if (rows > 160) return false;
        for (const row of table.rows) {
            if (!Array.isArray(row) || row.length !== table.columns.length ||
                !Array.from(row).every(cell => cell === null || validText(cell))) return false;
        }
    }
    return true;
}

export async function requestSqlite ({operation, source, database}, {
    signal, WorkerImpl = globalThis.Worker, base = globalThis.document?.baseURI, timeoutMs = 15000
} = {}) {
    signal?.throwIfAborted();
    if (operation !== 'run' && operation !== 'import') throw new Error('Unknown SQLite request.');
    if (operation === 'run') {
        if (typeof source !== 'string' || source.length > maxSourceBytes || !source.trim() ||
            new TextEncoder().encode(source).length > maxSourceBytes) throw new Error('Enter nonempty SQL up to 64 KiB.');
        if (source.includes('\0')) throw new Error('SQL source cannot contain NUL characters.');
    }
    if (database != null || operation === 'import') {
        if (!(database instanceof Uint8Array) && !isArrayBuffer(database)) throw new Error(databaseError);
        if (!validDatabaseSize(database.byteLength)) throw new Error(databaseError);
    }
    if (!Number.isFinite(timeoutMs) || timeoutMs < 0 || timeoutMs > 0x7fffffff) {
        throw new RangeError('Invalid SQLite execution timeout.');
    }
    if (typeof WorkerImpl !== 'function' || !base) throw new Error('SQLite needs a Web Worker.');
    const worker = new WorkerImpl(new URL('static/sqlite-in-app/worker.js', base));
    return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (complete, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            worker.onmessage = worker.onerror = worker.onmessageerror = null;
            try {
                // A cleanup error must not hide a result or cancellation.
                Promise.resolve(worker.terminate()).catch(() => {});
            } catch { /* the worker may already have stopped */ }
            complete(value);
        };
        const fail = reason => finish(reject, reason);
        const abort = () => fail(signal.reason);
        const timer = setTimeout(() => fail(new Error('SQLite execution timed out.')), timeoutMs);
        signal?.addEventListener('abort', abort, {once: true});
        if (signal?.aborted) {
            abort();
            return;
        }
        worker.onerror = event => {
            event?.preventDefault?.();
            fail(new Error(event?.message || 'SQLite worker failed.'));
        };
        worker.onmessageerror = () => fail(new Error('SQLite worker returned an invalid response.'));
        worker.onmessage = ({data}) => {
            if (data?.type === 'done' && validResult(data)) {
                finish(resolve, data);
            } else {
                const message = data?.type === 'error' && typeof data.message === 'string' && data.message;
                fail(new Error(message || 'SQLite worker returned an invalid result.'));
            }
        };
        try {
            const bytes = isArrayBuffer(database) ? new Uint8Array(database) : database;
            const copy = bytes == null ? null : new Uint8Array(bytes);
            worker.postMessage({operation, source: operation === 'run' ? source : undefined, database: copy},
                copy ? [copy.buffer] : []);
        } catch (error) {
            fail(error);
        }
    });
}
