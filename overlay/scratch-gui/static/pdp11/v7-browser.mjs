/** Run a guest program without blocking the browser or surrendering the caller's disk. */
export function runV7InWorker (disk, program, {signal, timeoutMs = 15000} = {}) {
    return new Promise((resolve, reject) => {
        signal?.throwIfAborted();
        const worker = new Worker(new URL('./v7-worker.mjs', import.meta.url), {type: 'module'});
        const finish = (error, value) => {
            worker.terminate();
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            if (error) reject(error);
            else resolve(value);
        };
        const timer = setTimeout(() => finish(new Error('PDP-11 worker deadline exceeded.')), timeoutMs);
        const abort = () => finish(signal.reason);
        signal?.addEventListener('abort', abort, {once: true});
        worker.onerror = event => finish(new Error(event.message || 'PDP-11 worker failed.'));
        worker.onmessageerror = () => finish(new Error('PDP-11 worker returned an invalid response.'));
        worker.onmessage = ({data}) => finish(data.error && new Error(data.error), data.result);
        try {
            const copy = disk.slice();
            worker.postMessage({disk: copy, program}, [copy.buffer]);
        } catch (error) {
            finish(error);
        }
    });
}
