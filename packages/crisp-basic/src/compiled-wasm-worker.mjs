// SPDX-License-Identifier: BSD-3-Clause
// Worker-owned command host. No source evaluation or runtime download occurs.
import {runCompiledWasm, WASM_DEBUG_COMMANDS} from './compiled-wasm.mjs';
import {graphicsOperation} from './graphics-protocol.mjs';

const isNode = typeof process !== 'undefined' && Boolean(process.versions?.node);
const port = isNode ? (await import('node:worker_threads')).parentPort : null;
let started = false;

function send(message) {
    if (port) port.postMessage(message);
    else postMessage(message);
}

function failure(error) {
    const result = {
        code: typeof error?.code === 'string' ? error.code : 'application-error',
        message: String(error?.message || error).slice(0, 4096),
        stdout: error?.stdout instanceof Uint8Array ? error.stdout : new Uint8Array(),
        stderr: error?.stderr instanceof Uint8Array ? error.stderr : new Uint8Array()
    };
    for (const key of ['memoryBytes', 'exitCode', 'simulationTrace', 'simulationTimeMs']) {
        if (Object.hasOwn(error || {}, key)) result[key] = error[key];
    }
    return result;
}

function streamingCallbacks(channel, envelope) {
    if (channel === undefined) return {};
    if (typeof SharedArrayBuffer !== 'function' || !(channel instanceof SharedArrayBuffer) ||
        channel.byteLength !== Int32Array.BYTES_PER_ELEMENT) {
        throw new TypeError('Invalid compiled WASM output acknowledgement channel');
    }
    const acknowledgement = new Int32Array(channel);
    let sequence = 0;
    const output = (fd, bytes) => {
        if (!(bytes instanceof Uint8Array) || bytes.length < 1 || bytes.length > 65536)
            throw new TypeError('Invalid compiled WASM output chunk');
        // Only this producer resets the slot. The next chunk cannot be sent
        // until the consumer has finished with the previous one.
        Atomics.store(acknowledgement, 0, 0);
        send({...envelope, type: 'output', sequence: ++sequence, fd, bytes});
        while (Atomics.load(acknowledgement, 0) === 0) Atomics.wait(acknowledgement, 0, 0);
        if (Atomics.load(acknowledgement, 0) !== 1) throw new Error('Output consumer rejected the chunk');
    };
    return {onStdout: bytes => output(1, bytes), onStderr: bytes => output(2, bytes)};
}

function graphicsCallbacks(channel, envelope) {
    if (channel === undefined) return {};
    if (typeof SharedArrayBuffer !== 'function' || !(channel instanceof SharedArrayBuffer) ||
        channel.byteLength !== 5 * Int32Array.BYTES_PER_ELEMENT)
        throw new TypeError('Invalid compiled graphics reply channel');
    const reply = new Int32Array(channel);
    let sequence = 0;
    return {onGraphics(operation, args) {
        const {resultsCount} = graphicsOperation(operation);
        Atomics.store(reply, 0, 0);
        send({...envelope, type: 'graphics', sequence: ++sequence, operation, args});
        while (Atomics.load(reply, 0) === 0) Atomics.wait(reply, 0, 0);
        const state = Atomics.load(reply, 0);
        if (state === 2) return {status: 17};
        if (state !== 1) throw new Error('Graphics host rejected the request');
        return Array.from(reply.slice(1, 1 + resultsCount));
    }};
}

function debugCallbacks(channel, envelope) {
    if (channel === undefined) return {};
    if (typeof SharedArrayBuffer !== 'function' || !(channel instanceof SharedArrayBuffer) ||
        channel.byteLength !== Int32Array.BYTES_PER_ELEMENT)
        throw new TypeError('Invalid compiled WASM debug reply channel');
    const reply = new Int32Array(channel);
    let sequence = 0;
    return {onDebug(event) {
        Atomics.store(reply, 0, 0);
        send({...envelope, type: 'debug', sequence: ++sequence, event: JSON.stringify(event)});
        while (Atomics.load(reply, 0) === 0) Atomics.wait(reply, 0, 0);
        const command = WASM_DEBUG_COMMANDS[Atomics.load(reply, 0) - 1];
        if (!command) throw new Error('Debug host rejected the event');
        return command;
    }};
}

async function execute(message) {
    if (started) return;
    started = true;
    const envelope = {version: 1, runId: message?.runId};
    try {
        if (!message || message.version !== 1 || message.type !== 'run' ||
            !Number.isSafeInteger(message.runId) || message.runId < 1 ||
            !message.options || typeof message.options !== 'object' ||
            Object.hasOwn(message.options, 'simulationHost') ||
            Object.hasOwn(message.options, 'onStdout') || Object.hasOwn(message.options, 'onStderr') ||
            Object.hasOwn(message.options, 'onGraphics') || Object.hasOwn(message.options, 'onDebug')) {
            throw new TypeError('Invalid compiled WASM worker start record');
        }
        const result = await runCompiledWasm(message.wasm, {
            ...message.options, ...streamingCallbacks(message.outputChannel, envelope),
            ...graphicsCallbacks(message.graphicsChannel, envelope), ...debugCallbacks(message.debugChannel, envelope)
        });
        send({...envelope, type: 'result', result});
    } catch (error) {
        send({...envelope, type: 'error', error: failure(error)});
    } finally {
        if (port) port.close();
        else close();
    }
}

if (port) port.once('message', execute);
else addEventListener('message', event => { void execute(event.data); }, {once: true});
