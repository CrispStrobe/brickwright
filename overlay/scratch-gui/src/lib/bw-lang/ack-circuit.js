// SPDX-License-Identifier: BSD-3-Clause
import {createCrispBasicCircuitSession} from '../crispbasic-circuit-session.js';
import {dispatchCircuitRequest} from '../circuit-device-protocol.js';

class CircuitError extends Error {
    constructor (code, message) {
        super(message);
        this.code = code;
    }
}

const defaultWorker = url => new Worker(url, {type: 'module'});

export async function runAckCircuit (platform, image, {runtime, eventTarget, signal, baseURL,
    createWorker = defaultWorker, timeoutMs = 60000} = {}) {
    signal?.throwIfAborted();
    if (!(image instanceof Uint8Array) || !['em22', 'em44'].includes(platform)) {
        throw new TypeError('Expected an ACK EM22 or EM44 Circuit image');
    }
    const controller = new AbortController();
    const abort = () => controller.abort(signal.reason);
    signal?.addEventListener('abort', abort, {once: true});
    const timer = setTimeout(() => controller.abort(new Error('ACK Circuit execution timed out')), timeoutMs);
    let circuit;
    let worker;
    try {
        circuit = await createCrispBasicCircuitSession({
            runtime, eventTarget, signal: controller.signal, onInvalidate: error => controller.abort(error)
        });
        const host = circuit.createHost({signal: controller.signal}, CircuitError);
        const url = new URL('static/ack-circuit/worker.mjs', baseURL || globalThis.document?.baseURI);
        worker = createWorker(url);
        return await new Promise((resolve, reject) => {
            let busy = false;
            let sequence = 0;
            const cancelled = () => reject(controller.signal.reason);
            controller.signal.addEventListener('abort', cancelled, {once: true});
            if (controller.signal.aborted) { cancelled(); return; }
            worker.onerror = event => controller.abort(new Error(event.message || 'ACK Circuit worker failed'));
            worker.onmessageerror = () => controller.abort(new Error('Invalid ACK Circuit worker message'));
            worker.onmessage = async ({data}) => {
                if (controller.signal.aborted) return;
                try {
                    if (data?.type === 'request' && !busy && data.id === sequence + 1 && data.id <= 8192) {
                        busy = true;
                        sequence = data.id;
                        const value = await dispatchCircuitRequest(host, data.packet);
                        controller.signal.throwIfAborted();
                        busy = false;
                        worker.postMessage({type: 'reply', id: sequence, value});
                    } else if (data?.type === 'done' && !busy && Number.isInteger(data.status) &&
                        data.status >= 0 && data.status <= 255 && data.bytes instanceof Uint8Array) {
                        resolve({status: data.status, bytes: data.bytes});
                    } else {
                        throw new Error(data?.message || 'Unexpected ACK Circuit worker message');
                    }
                } catch (error) {
                    controller.abort(error);
                }
            };
            const copy = Uint8Array.from(image);
            worker.postMessage({type: 'run', platform, image: copy}, [copy.buffer]);
        });
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        try { await worker?.terminate(); }
        finally {
            controller.abort();
            await circuit?.whenDisposed();
        }
    }
}
