// SPDX-License-Identifier: BSD-3-Clause
export const runLinux68kWorker = (bytes, {signal, cpu, timeoutMs = 10000} = {}) => new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const url = new URL('static/musashi/linux-worker.mjs', globalThis.document.baseURI);
    const worker = new Worker(url, {type: 'module'});
    let settled = false;
    const finish = (complete, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        signal?.removeEventListener('abort', abort);
        worker.terminate();
        complete(value);
    };
    const fail = reason => finish(reject, reason);
    const abort = () => fail(signal.reason);
    const timeout = setTimeout(() => fail(new Error('Linux 68K execution timed out.')), timeoutMs);
    signal?.addEventListener('abort', abort, {once: true});
    worker.onmessage = ({data}) => {
        const result = data?.result;
        if (typeof data?.error === 'string') fail(new Error(data.error));
        else if (typeof result?.stdout === 'string' && typeof result.stderr === 'string' &&
            Number.isInteger(result.exitCode) && result.exitCode >= 0 && result.exitCode <= 255) {
            finish(resolve, result);
        } else fail(new Error('Linux 68K worker returned an invalid response.'));
    };
    worker.onerror = event => fail(new Error(event.message || 'Linux 68K worker failed to start.'));
    worker.onmessageerror = () => fail(new Error('Linux 68K worker returned an invalid response.'));
    try {
        const program = bytes.slice();
        worker.postMessage({program, cpu}, [program.buffer]);
    } catch (error) {
        fail(error);
    }
});
