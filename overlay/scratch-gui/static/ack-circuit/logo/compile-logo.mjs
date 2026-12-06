// Copyright 2026 CrispStrobe contributors. MIT; see LICENSE.

const MAX_SOURCE_BYTES = 1024 * 1024;
const WORKER_URL = new URL('./compiler-worker.mjs', import.meta.url);

/** Compile one Logo file in an isolated worker and return the standalone source for the requested profile. */
export async function compileLogo(source, {
    profile = 'c99', filename = 'editor.lgo', signal, timeoutMs = 10000
} = {}) {
    if (typeof source !== 'string') throw new TypeError('Logo source must be text');
    if (source.length > MAX_SOURCE_BYTES || new TextEncoder().encode(source).length > MAX_SOURCE_BYTES) {
        throw new RangeError('Logo source exceeds 1 MiB');
    }
    if (!['c89', 'c99', 'js'].includes(profile)) throw new RangeError('Choose c89, c99 or js');
    if (typeof filename !== 'string' || !/^[a-z0-9_-][a-z0-9_.-]{0,119}\.lgo$/i.test(filename)) {
        throw new TypeError('Provide a Logo filename ending in .lgo');
    }
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) {
        throw new RangeError('Compilation deadline must be between 1 and 120000 ms');
    }
    if (signal != null && (typeof signal.aborted !== 'boolean' ||
        typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) {
        throw new TypeError('Expected an AbortSignal');
    }

    const abortError = () => Object.assign(new Error('Logo compilation cancelled'), {name: 'AbortError'});
    if (signal?.aborted) throw abortError();
    const browser = typeof globalThis.Worker === 'function';
    const Worker = browser ? globalThis.Worker : (await import('node:worker_threads')).Worker;
    if (signal?.aborted) throw abortError();

    const worker = new Worker(WORKER_URL, {type: 'module', name: 'logoc'});
    return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (error, result) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            void worker.terminate();
            if (error) reject(error);
            else resolve(result);
        };
        const abort = () => finish(abortError());
        const receive = result => {
            if (typeof result?.source === 'string') finish(null, result.source);
            else finish(new Error(result?.error || 'Invalid Logo compiler response'));
        };
        const fail = error => finish(new Error(error?.message || 'Logo compiler worker failed'));
        const timer = setTimeout(() => finish(Object.assign(new Error('Logo compilation timed out'), {
            name: 'TimeoutError'
        })), timeoutMs);
        if (browser) {
            worker.addEventListener('message', event => receive(event.data));
            worker.addEventListener('error', fail);
            worker.addEventListener('messageerror', fail);
        } else {
            worker.on('message', receive);
            worker.on('error', fail);
            worker.on('messageerror', fail);
            worker.on('exit', status => fail(new Error(`Logo compiler worker exited with status ${status}`)));
        }
        signal?.addEventListener('abort', abort, {once: true});
        try {
            worker.postMessage({source, profile, filename});
        } catch (error) {
            finish(error);
        }
    });
}
