// SPDX-License-Identifier: BSD-3-Clause
// Worker-owned command host. No source evaluation or runtime download occurs.
import {runCompiledWasm} from './compiled-wasm.mjs';
import {MAX_ELECTRON_REPLY_BYTES} from './compiled-wasm-electron.mjs';
import {MAX_DEBUG_COMMAND_BYTES} from './debug-protocol.mjs';
import {graphicsOperation} from './graphics-protocol.mjs';

const isNode = typeof process !== 'undefined' && Boolean(process.versions?.node);
const port = isNode ? (await import('node:worker_threads')).parentPort : null;
let started = false;

function send(message, transfer) {
    if (port) port.postMessage(message, transfer);
    else postMessage(message, transfer);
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
        // The WASM host gives this callback its own buffer. Transfer it while
        // the worker keeps the original bytes for the final output record.
        send({...envelope, type: 'output', sequence: ++sequence, fd, bytes}, [bytes.buffer]);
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
    return {onGraphics(operation, args, context) {
        const {resultsCount} = graphicsOperation(operation);
        Atomics.store(reply, 0, 0);
        const changes = context?.workspaceChanges;
        const program = context?.workspaceProgram;
        const transfer = changes ? Object.values(changes.files).map(bytes => bytes.buffer) :
            program ? [...new Set([program.program, ...Object.values(program.workspace)].map(bytes => bytes.buffer))] : undefined;
        send({...envelope, type: 'graphics', sequence: ++sequence, operation, args,
            ...(changes && {workspaceChanges: changes}), ...(program && {workspaceProgram: program})}, transfer);
        while (Atomics.load(reply, 0) === 0) Atomics.wait(reply, 0, 0);
        const state = Atomics.load(reply, 0);
        if (state === 2) return {status: 17};
        if (state !== 1) throw new Error('Graphics host rejected the request');
        return Array.from(reply.slice(1, 1 + resultsCount));
    }};
}

function debugCallbacks(channel, envelope, basic, electron) {
    if (channel === undefined) return {};
    const header = Int32Array.BYTES_PER_ELEMENT;
    if (typeof SharedArrayBuffer !== 'function' || !(channel instanceof SharedArrayBuffer) ||
        channel.byteLength !== header + (electron ? MAX_ELECTRON_REPLY_BYTES : MAX_DEBUG_COMMAND_BYTES))
        throw new TypeError('Invalid compiled WASM debug reply channel');
    const reply = new Int32Array(channel, 0, 1);
    const bytes = new Uint8Array(channel, header);
    const decoder = new TextDecoder();
    let sequence = 0;
    function stop(type, event, transfers) {
        Atomics.store(reply, 0, 0);
        send({...envelope, type, sequence: ++sequence, event}, transfers);
        while (Atomics.load(reply, 0) === 0) Atomics.wait(reply, 0, 0);
        const size = Atomics.load(reply, 0);
        if (size < 1 || size > bytes.length) throw new Error('Debug host rejected the event');
        return JSON.parse(decoder.decode(bytes.slice(0, size)));
    }
    return {
        ...(basic && {onDebug(event) {
            const command = stop('debug', JSON.stringify(event));
            return command.breakpoints ? command : command.command;
        }}),
        ...(electron && {onElectronStop(event) {
            return stop('electron', event, [event.memory.buffer, event.electron.pixels.buffer]);
        }})
    };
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
            Object.hasOwn(message.options, 'onGraphics') || Object.hasOwn(message.options, 'onDebug') ||
            Object.hasOwn(message.options, 'onElectronStop')) {
            throw new TypeError('Invalid compiled WASM worker start record');
        }
        const result = await runCompiledWasm(message.wasm, {
            ...message.options, ...streamingCallbacks(message.outputChannel, envelope),
            ...graphicsCallbacks(message.graphicsChannel, envelope),
            ...debugCallbacks(message.debugChannel, envelope, message.basicDebug, message.liveElectron)
        });
        // The result workspace owns its byte arrays, so the parent can take
        // them directly before this worker exits.
        const transfer = Object.values(result.workspace ?? {}).map(bytes => bytes.buffer);
        send({...envelope, type: 'result', result}, transfer);
    } catch (error) {
        send({...envelope, type: 'error', error: failure(error)});
    } finally {
        if (port) port.close();
        else close();
    }
}

if (port) port.once('message', execute);
else addEventListener('message', event => { void execute(event.data); }, {once: true});
