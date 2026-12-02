// SPDX-License-Identifier: BSD-3-Clause
export const runLinux68kWorker = (bytes, {signal, timeoutMs = 10000} = {}) => new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const url = new URL('static/musashi/linux-worker.mjs', globalThis.document.baseURI);
    const worker = new Worker(url, {type: 'module'});
    let settled = false;
    const finish = (error, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        signal?.removeEventListener('abort', abort);
        worker.terminate();
        if (error) reject(error);
        else resolve(value);
    };
    const abort = () => finish(signal.reason);
    const timeout = setTimeout(() => finish(new Error('Linux 68K execution timed out.')), timeoutMs);
    signal?.addEventListener('abort', abort, {once: true});
    worker.onmessage = ({data}) => {
        const result = data?.result;
        if (typeof data?.error === 'string') finish(new Error(data.error));
        else if (typeof result?.stdout === 'string' && typeof result.stderr === 'string' &&
            Number.isInteger(result.exitCode) && result.exitCode >= 0 && result.exitCode <= 255) {
            finish(null, result);
        } else finish(new Error('Linux 68K worker returned an invalid response.'));
    };
    worker.onerror = event => finish(new Error(event.message || 'Linux 68K worker failed to start.'));
    worker.onmessageerror = () => finish(new Error('Linux 68K worker returned an invalid response.'));
    try {
        const program = bytes.slice();
        worker.postMessage(program, [program.buffer]);
    } catch (error) {
        finish(error);
    }
});
