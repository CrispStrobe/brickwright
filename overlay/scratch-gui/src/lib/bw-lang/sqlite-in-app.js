// SPDX-License-Identifier: BSD-3-Clause
export const SQLITE_DB_BYTES = 512 * 1024;

export function requestSqlite ({operation, source, database}, {
    signal, WorkerImpl = globalThis.Worker, base = globalThis.document?.baseURI, timeoutMs = 15000
} = {}) {
    signal?.throwIfAborted();
    if (!WorkerImpl || !base) throw new Error('SQLite needs a Web Worker.');
    const worker = new WorkerImpl(new URL('static/sqlite-in-app/worker.js', base));
    return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (complete, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            worker.terminate();
            complete(value);
        };
        const fail = reason => finish(reject, reason);
        const abort = () => fail(signal.reason);
        const timer = setTimeout(() => fail(new Error('SQLite execution timed out.')), timeoutMs);
        signal?.addEventListener('abort', abort, {once: true});
        worker.onerror = event => fail(new Error(event.message || 'SQLite worker failed.'));
        worker.onmessageerror = () => fail(new Error('SQLite worker returned an invalid response.'));
        worker.onmessage = ({data}) => {
            if (data?.type === 'done' && data.database instanceof Uint8Array &&
                data.database.byteLength <= SQLITE_DB_BYTES && Array.isArray(data.tables)) {
                finish(resolve, data);
            } else {
                fail(new Error(data?.message || 'SQLite worker returned an invalid result.'));
            }
        };
        try {
            const copy = database == null ? null : new Uint8Array(database);
            worker.postMessage({operation, source, database: copy}, copy ? [copy.buffer] : []);
        } catch (error) {
            fail(error);
        }
    });
}
