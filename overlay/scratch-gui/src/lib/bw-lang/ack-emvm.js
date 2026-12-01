// SPDX-License-Identifier: BSD-3-Clause
export const ACK_EMVM_LABEL = 'EMVM console';
export const ackEmConsoleLabel = platform => `${platform.toUpperCase()} console`;

export const runAckEmvmWorker = (image, options) => runAckEmWorker('emvm', image, options);
export const runAckFullEmWorker = (platform, image, options) => runAckEmWorker(platform, image, options);

function runAckEmWorker (platform, image, {signal, onOutput, timeoutMs = 15000} = {}) {
    signal?.throwIfAborted();
    const name = platform.toUpperCase();
    const compact = platform === 'emvm';
    const url = new URL(`static/ack-${compact ? 'emvm' : 'em22'}/worker.mjs`, document.baseURI);
    const worker = new Worker(url, {type: 'module'});
    return new Promise((resolve, reject) => {
        let settled = false;
        const finish = (error, status) => {
            if (settled) return;
            settled = true;
            worker.terminate();
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            if (error) reject(error);
            else resolve(status);
        };
        const timer = setTimeout(() => finish(new Error(`${name} execution timed out.`)), timeoutMs);
        const abort = () => finish(signal.reason);
        signal?.addEventListener('abort', abort, {once: true});
        worker.onerror = event => finish(new Error(event.message || `${name} worker failed.`));
        worker.onmessageerror = () => finish(new Error(`${name} returned an invalid response.`));
        worker.onmessage = ({data}) => {
            if (settled) return;
            if (data?.type === 'output' && data.bytes instanceof Uint8Array) {
                try { onOutput(data.bytes); } catch (error) { finish(error); }
            } else if (data?.type === 'done' && Number.isInteger(data.status) && data.status >= 0 && data.status <= 255) {
                finish(null, data.status);
            } else {
                finish(new Error(data?.message || `Unexpected ${name} worker response.`));
            }
        };
        try {
            const copy = new Uint8Array(image);
            worker.postMessage(compact ? copy : {image: copy, platform}, [copy.buffer]);
        } catch (error) {
            finish(error);
        }
    });
}
