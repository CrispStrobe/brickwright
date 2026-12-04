/** Run a guest program without blocking the browser or surrendering the caller's disk. */
export function runV7InWorker (disk, program, {signal, timeoutMs = 15000} = {}) {
    return new Promise((resolve, reject) => {
        signal?.throwIfAborted();
        const worker = new Worker(new URL('./v7-worker.mjs', import.meta.url), {type: 'module'});
        let settled = false;
        const finish = (complete, value) => {
            if (settled) return;
            settled = true;
            worker.terminate();
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            complete(value);
        };
        const fail = reason => finish(reject, reason);
        const timer = setTimeout(() => fail(new Error('PDP-11 worker deadline exceeded.')), timeoutMs);
        const abort = () => fail(signal.reason);
        signal?.addEventListener('abort', abort, {once: true});
        worker.onerror = event => fail(new Error(event.message || 'PDP-11 worker failed.'));
        const invalidResponse = () => fail(new Error('PDP-11 worker returned an invalid response.'));
        worker.onmessageerror = invalidResponse;
        worker.onmessage = ({data}) => {
            const result = data?.result;
            if (typeof data?.error === 'string') fail(new Error(data.error));
            else if (typeof result?.stdout === 'string' &&
                Number.isInteger(result.exitCode) && result.exitCode >= 0 && result.exitCode <= 255) {
                finish(resolve, result);
            } else invalidResponse();
        };
        try {
            const copy = disk.slice();
            worker.postMessage({disk: copy, program}, [copy.buffer]);
        } catch (error) {
            fail(error);
        }
    });
}
