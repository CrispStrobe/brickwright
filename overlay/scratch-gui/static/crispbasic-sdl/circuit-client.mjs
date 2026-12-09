// SPDX-License-Identifier: BSD-3-Clause
import {SIMULATION_MODES, validSimulationRequest, validSimulationValue} from '../crispbasic/src/simulation-protocol.mjs';

export function runCircuitWasm (bytes, host, {signal, onOutput, timeoutMs = 30000,
    makeWorker = () => new Worker(new URL('./circuit-worker.mjs', import.meta.url), {type: 'module'})} = {}) {
    signal.throwIfAborted();
    const reply = new Int32Array(new SharedArrayBuffer(2 * Int32Array.BYTES_PER_ELEMENT));
    const worker = makeWorker();
    return new Promise((resolve, reject) => {
        let requestId = 0;
        let pending = false;
        let finished = false;
        let outputSize = 0;
        function finish (error, value) {
            if (finished) return;
            finished = true;
            clearTimeout(timeout);
            signal.removeEventListener('abort', abort);
            worker.terminate();
            if (error) reject(error);
            else resolve(value);
        }
        const abort = () => finish(signal.reason);
        const timeout = setTimeout(() => finish(new Error('Compiled BASIC exceeded the Circuit run time limit.')), timeoutMs);
        signal.addEventListener('abort', abort, {once: true});
        worker.onerror = event => finish(new Error(event.message || 'Circuit Wasm worker failed.'));
        worker.onmessageerror = () => finish(new Error('Could not decode the Circuit Wasm worker message.'));
        worker.onmessage = async ({data}) => {
            if (finished) return;
            try {
                switch (data?.type) {
                case 'output':
                    if (!(data.bytes instanceof Uint8Array) || (outputSize += data.bytes.length) > 1024 * 1024) break;
                    onOutput?.(data.bytes);
                    return;
                case 'finished':
                    if (!pending && Number.isInteger(data.exitCode)) {
                        finish(null, data.exitCode);
                        return;
                    }
                    break;
                case 'error':
                    finish(new Error(data.message));
                    return;
                case 'simulation-request': {
                    if (pending || !validSimulationRequest(data, 1, requestId + 1)) break;
                    requestId++;
                    pending = true;
                    const [first, second] = data.args;
                    let result = 0;
                    switch (data.operation) {
                    case 1: host.pinMode(first, SIMULATION_MODES[second]); break;
                    case 2: host.digitalWrite(first, second); break;
                    case 3: result = host.digitalRead(first); break;
                    case 4: await host.delay(first); break;
                    case 5: result = host.millis(); break;
                    case 6: host.digitalToggle(first); break;
                    }
                    if (finished) return;
                    if (!validSimulationValue(data.operation, result)) break;
                    pending = false;
                    Atomics.store(reply, 1, result);
                    Atomics.store(reply, 0, 1);
                    Atomics.notify(reply, 0);
                    return;
                }
                }
                finish(new Error('Invalid Circuit Wasm worker message.'));
            } catch (error) { finish(error); }
        };
        try { worker.postMessage({bytes, buffer: reply.buffer}); }
        catch (error) { finish(error); }
    });
}
