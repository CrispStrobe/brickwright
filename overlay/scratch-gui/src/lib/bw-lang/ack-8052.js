// SPDX-License-Identifier: BSD-3-Clause
import {validate8051Hex} from '../bw-asm/stc-image.js';

export const ACK_8052_DEVICE = 'generic-8052';
export const ACK_8052_LABEL = 'Generic 8052 (32 KiB XDATA)';

export function runAck8052Worker (bytes, {signal, onOutput, timeoutMs = 15000} = {}) {
    signal?.throwIfAborted();
    validate8051Hex(new TextDecoder().decode(bytes));
    const url = new URL('static/emu8052/worker.mjs', document.baseURI);
    const worker = new Worker(url, {type: 'module'});
    return new Promise((resolve, reject) => {
        let settled = false;
        let outputSize = 0;
        function finish (complete, value) {
            if (settled) return;
            settled = true;
            clearTimeout(timeout);
            signal?.removeEventListener('abort', abort);
            worker.terminate();
            complete(value);
        }
        const fail = reason => finish(reject, reason);
        const abort = () => fail(signal.reason);
        const timeout = setTimeout(() => fail(new Error('8052 execution timed out.')), timeoutMs);
        signal?.addEventListener('abort', abort, {once: true});
        worker.onerror = event => fail(new Error(event.message || 'The 8052 worker failed.'));
        worker.onmessageerror = () => fail(new Error('The 8052 worker returned an invalid response.'));
        worker.onmessage = ({data}) => {
            if (settled) return;
            if (data?.type === 'uart' && data.bytes instanceof Uint8Array) {
                outputSize += data.bytes.length;
                if (outputSize > 256 * 1024) return fail(new Error('8052 serial output limit reached.'));
                try { onOutput?.(data.bytes); } catch (error) { fail(error); }
            } else if (data?.type === 'done' && Number.isInteger(data.status) && data.status >= 0 && data.status <= 255) {
                finish(resolve, data.status);
            } else {
                fail(new Error(data?.type === 'error' ? data.message : 'Unexpected 8052 worker message.'));
            }
        };
        try {
            const image = bytes.slice();
            worker.postMessage(image, [image.buffer]);
        } catch (error) { fail(error); }
    });
}
