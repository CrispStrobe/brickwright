// SPDX-License-Identifier: BSD-3-Clause
// A fresh dedicated worker owns each compiled WASM application invocation.
import {copyStarterData} from './assembler/electron-checkpoint.mjs';
import {copyWorkspace, validateWorkspace, workspaceChanges, workspaceProgram} from './compiled-wasm-workspace.mjs';
import {CompiledWasmError, normalizeWasmDebugReply, validateWasmDebugEvent} from './compiled-wasm.mjs';
import {MAX_ELECTRON_REPLY_BYTES, electronReply} from './compiled-wasm-electron.mjs';
import {MAX_DEBUG_COMMAND_BYTES, parseDebugEvent} from './debug-protocol.mjs';
import {DEFAULT_GRAPHICS_REQUESTS, MAX_GRAPHICS_REQUESTS, GRAPHICS_OPERATIONS, graphicsOperation, graphicsArguments, graphicsReply} from './graphics-protocol.mjs';

const DEFAULT_WORKER_URL = new URL('./compiled-wasm-worker.mjs', import.meta.url);
const MAX_MODULE_BYTES = 64 * 1024 * 1024;
const MAX_TIMEOUT_MS = 0x7fffffff;
let lastRunId = 0;

function positiveInteger(value, name) {
    if (!Number.isSafeInteger(value) || value < 1 || value > MAX_TIMEOUT_MS) {
        throw new RangeError(`${name} must be an integer from 1 to ${MAX_TIMEOUT_MS}`);
    }
    return value;
}

function workerAddress(value) {
    if (!(value instanceof URL) && (typeof value !== 'string' || !value || value.includes('\0'))) {
        throw new TypeError('workerURL must be a URL or nonempty URL string');
    }
    return new URL(value, import.meta.url).href;
}

function applicationSnapshot(wasm) {
    if (wasm instanceof WebAssembly.Module) return wasm;
    let bytes;
    if (wasm instanceof ArrayBuffer) bytes = new Uint8Array(wasm);
    else if (ArrayBuffer.isView(wasm)) bytes = new Uint8Array(wasm.buffer, wasm.byteOffset, wasm.byteLength);
    else throw new TypeError('wasm must be a WebAssembly.Module, ArrayBuffer, or typed array');
    if (bytes.length > MAX_MODULE_BYTES) throw new RangeError('compiled WASM application exceeds 64 MiB');
    // Copy before the first asynchronous boundary. Never transfer or detach a
    // caller-owned buffer, including a subarray of a larger input allocation.
    return Uint8Array.from(bytes);
}

function copyOptions(options) {
    if (Object.hasOwn(options, 'simulationHost')) {
        throw new TypeError('Worker execution requires simulation: {target, fixture}; simulationHost callbacks cannot cross workers');
    }
    const inputLength = typeof options.input === 'string' ? options.input.length :
        ArrayBuffer.isView(options.input) ? options.input.byteLength : 0;
    if (inputLength > 16 * 1024 * 1024) throw new RangeError('compiled WASM input exceeds 16 MiB');
    // structuredClone preserves shared backing stores. Copy admitted byte
    // input explicitly so even a SharedArrayBuffer view is a finite snapshot.
    const {workspace, ...values} = options;
    if (values.starterData !== undefined) values.starterData = copyStarterData(values.starterData);
    const snapshot = values.input instanceof Uint8Array ? {...values, input: Uint8Array.from(values.input)} : values;
    const files = workspace === undefined ? undefined : copyWorkspace(workspace);
    try {
        const copy = structuredClone(snapshot);
        if (files !== undefined) copy.workspace = files;
        return copy;
    }
    catch (error) {
        throw new TypeError('Compiled WASM worker options must be structured-cloneable data, without callbacks', {cause: error});
    }
}

function outputLimit(value) {
    if (!Number.isSafeInteger(value) || value < 0 || value > 64 * 1024 * 1024) {
        throw new RangeError('maxOutputBytes must be an integer from 0 to 67108864');
    }
    return value;
}

function memoryLimit(value) {
    if (!Number.isSafeInteger(value) || value < 65536 || value > 0x80000000 || value % 65536) {
        throw new RangeError('maxMemoryBytes must be a multiple of 65536 from 65536 to 2147483648');
    }
    return value;
}

function messageOf(error) {
    try { return String(error?.message || error).slice(0, 4096); }
    catch { return 'Compiled WASM worker failed'; }
}

function sessionError(code, message) {
    return new CompiledWasmError(code, message, {stdout: new Uint8Array(), stderr: new Uint8Array()});
}

function streamedBytes(chunks) {
    const bytes = new Uint8Array(chunks.reduce((size, chunk) => size + chunk.length, 0));
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    return bytes;
}

function outputChannel(onStdout, onStderr, maxOutputBytes, required = false) {
    for (const callback of [onStdout, onStderr]) {
        if (callback !== undefined && typeof callback !== 'function')
            throw new TypeError('onStdout and onStderr must be functions');
    }
    if (onStdout === undefined && onStderr === undefined && !required) return null;
    if (typeof SharedArrayBuffer !== 'function' || typeof Atomics !== 'object' || typeof Atomics.wait !== 'function')
        throw sessionError('streaming-unavailable', 'Live worker output requires SharedArrayBuffer; serve browser applications with cross-origin isolation headers');
    return {acknowledgement: new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT)),
        callbacks: [undefined, onStdout, onStderr], chunks: [undefined, [], []],
        limit: outputLimit(maxOutputBytes ?? 1024 * 1024), bytes: 0, sequence: 0, pending: false, error: null};
}

function receiveOutput(active, message) {
    const stream = active.stream;
    if (!stream || stream.pending || stream.error || active.graphics?.pending || active.graphics?.error ||
        active.debug?.pending || active.debug?.error ||
        message.sequence !== stream.sequence + 1 ||
        (message.fd !== 1 && message.fd !== 2) || !(message.bytes instanceof Uint8Array) ||
        message.bytes.length < 1 || message.bytes.length > 65536 ||
        message.bytes.length > stream.limit - stream.bytes) {
        active.settle('error', sessionError('worker-protocol', 'Invalid compiled WASM output delivery'));
        return;
    }
    stream.pending = true;
    stream.sequence = message.sequence;
    stream.bytes += message.bytes.length;
    const callback = stream.callbacks[message.fd];
    const bytes = message.bytes;
    const owned = bytes.buffer instanceof ArrayBuffer;
    // Keep an independent record if a callback or a shared worker buffer can
    // change the delivered bytes. Ordinary worker messages already own their bytes.
    const record = callback || !owned ? bytes.slice() : bytes;
    stream.chunks[message.fd].push(record);
    Promise.resolve().then(() => {
        if (!active.settled && callback) return callback(owned ? bytes : record.slice());
    }).then(() => {
        if (active.settled) return;
        stream.pending = false;
        Atomics.store(stream.acknowledgement, 0, 1);
        Atomics.notify(stream.acknowledgement, 0);
    }, error => {
        if (active.settled) return;
        stream.pending = false;
        stream.error = `${message.fd === 1 ? 'onStdout' : 'onStderr'}: ${messageOf(error)}`;
        // Let the worker reject from fd_write and return all captured bytes,
        // including the current chunk, through the ordinary error protocol.
        Atomics.store(stream.acknowledgement, 0, -1);
        Atomics.notify(stream.acknowledgement, 0);
    });
}

function graphicsChannel(onGraphics, limit = DEFAULT_GRAPHICS_REQUESTS) {
    if (onGraphics === undefined) return null;
    if (typeof onGraphics !== 'function') throw new TypeError('onGraphics must be a function');
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_GRAPHICS_REQUESTS)
        throw new RangeError(`maxGraphicsRequests must be an integer from 1 to ${MAX_GRAPHICS_REQUESTS}`);
    if (typeof SharedArrayBuffer !== 'function' || typeof Atomics !== 'object' || typeof Atomics.wait !== 'function')
        throw sessionError('graphics-unavailable', 'Interactive graphics needs SharedArrayBuffer and cross-origin isolation');
    // State word plus at most four results (EVENT_POLL, revision 5).
    return {reply: new Int32Array(new SharedArrayBuffer(5 * Int32Array.BYTES_PER_ELEMENT)),
        callback: onGraphics, limit, sequence: 0, pending: false, error: null,
        controller: new AbortController()};
}

function receiveGraphics(active, message) {
    const channel = active.graphics;
    let shape, args, changes, program;
    try {
        if (!channel || channel.pending || channel.error || active.stream?.pending || active.stream?.error ||
            active.debug?.pending || active.debug?.error ||
            message.sequence !== channel.sequence + 1 || message.sequence > channel.limit)
            throw new Error('Unsolicited, overlapping or out-of-order graphics request');
        shape = graphicsOperation(message.operation);
        args = graphicsArguments(message.operation, message.args);
        if (message.workspaceChanges !== undefined) {
            if (message.operation !== GRAPHICS_OPERATIONS.WEB_CHAIN)
                throw new Error('Workspace changes require a browser CHAIN request');
            changes = workspaceChanges(message.workspaceChanges);
        }
        if (message.workspaceProgram !== undefined || message.operation === GRAPHICS_OPERATIONS.WEB_RUN) {
            if (message.operation !== GRAPHICS_OPERATIONS.WEB_RUN)
                throw new Error('A workspace program requires a browser launch request');
            program = workspaceProgram(message.workspaceProgram);
        }
    } catch (error) {
        active.settle('error', sessionError('worker-protocol', `Invalid compiled graphics request: ${messageOf(error)}`));
        return;
    }
    channel.sequence = message.sequence;
    channel.pending = true;
    Promise.resolve().then(() => {
        if (!active.settled) return channel.callback(message.operation, args,
            {signal: channel.controller.signal, ...(changes && {workspaceChanges: changes}),
                ...(program && {workspaceProgram: program})});
    }).then(result => {
        if (active.settled) return;
        const {status, results: values} = graphicsReply(result, shape.resultsCount, 'graphics results');
        channel.reply.set(values, 1);
        channel.pending = false;
        // 1: results; 2: Escape reported (revision 4).
        Atomics.store(channel.reply, 0, status ? 2 : 1);
        Atomics.notify(channel.reply, 0);
    }).catch(error => {
        if (active.settled) return;
        channel.pending = false;
        channel.error = `onGraphics: ${messageOf(error)}`;
        Atomics.store(channel.reply, 0, -1);
        Atomics.notify(channel.reply, 0);
    });
}

// Only one callback can own the suspended WASM stack at a time. Both
// transports share backpressure, cancellation and the ordered sequence.
function debugChannel(onDebug, onElectronStop, mixedDebug) {
    if (onDebug === undefined && onElectronStop === undefined) return null;
    if (onDebug !== undefined && typeof onDebug !== 'function') throw new TypeError('onDebug must be a function');
    if (onElectronStop !== undefined && typeof onElectronStop !== 'function')
        throw new TypeError('onElectronStop must be a function');
    if (typeof SharedArrayBuffer !== 'function' || typeof Atomics !== 'object' || typeof Atomics.wait !== 'function')
        throw sessionError('debug-unavailable', 'Interactive debugging needs SharedArrayBuffer and cross-origin isolation');
    // The first word publishes the size after the reply bytes are written.
    const header = Int32Array.BYTES_PER_ELEMENT;
    const buffer = new SharedArrayBuffer(header + (onElectronStop ? MAX_ELECTRON_REPLY_BYTES : MAX_DEBUG_COMMAND_BYTES));
    return {reply: new Int32Array(buffer, 0, 1), replyBytes: new Uint8Array(buffer, header),
        callback: onDebug, onElectronStop, mixedDebug, controller: new AbortController(), sequence: 0, expected: 'entry', depth: 0,
        breakpoints: null, pending: false, error: null};
}

function receiveDebug(active, message) {
    const channel = active.debug;
    const electron = message.type === 'electron';
    let event, callback;
    try {
        if (!channel || channel.pending || channel.error || active.stream?.pending || active.stream?.error ||
            active.graphics?.pending || active.graphics?.error || message.sequence !== channel.sequence + 1)
            throw new Error('Unsolicited, overlapping or out-of-order debug event');
        callback = electron ? channel.onElectronStop : channel.callback;
        if (!callback) throw new Error('Missing callback for this debugger');
        if (electron) {
            event = message.event;
            const basic = ['basic', 'breakpoint', 'inspection'].includes(event?.reason);
            if (basic && (!channel.mixedDebug || event.event?.kind !== 'basic' ||
                !Number.isSafeInteger(event.event.line) || event.event.line < 1 ||
                !Number.isSafeInteger(event.event.basicLine) || event.event.basicLine < 0 ||
                !Number.isSafeInteger(event.event.depth) || event.event.depth < 0 ||
                !event.variables || !event.arrays || (event.reason === 'inspection' && !event.arrayCell)))
                throw new Error('Invalid mixed BASIC stop');
            if ((!basic && !['entry', 'input', 'slice', 'address', 'write', 'cpu', 'patch', 'rejected'].includes(event?.reason)) ||
                (message.sequence === 1) !== (event.reason === 'entry') || channel.expected === 'inspect' ||
                !(event.memory instanceof Uint8Array) || event.memory.length !== 65536 ||
                !(event.electron?.pixels instanceof Uint8Array) || event.electron.pixels.length > 640 * 256 ||
                !Number.isSafeInteger(event.instructions) || event.instructions < 0)
                throw new Error('Invalid Electron stop');
        } else {
            if (channel.onElectronStop && message.sequence === 1) throw new Error('Missing Electron entry');
            if (typeof message.event !== 'string' || message.event.length > 1024 * 1024)
                throw new Error('Invalid debug event size or type');
            event = parseDebugEvent(message.event);
            validateWasmDebugEvent(event, channel.expected, channel.depth, channel.breakpoints);
            if (event.event === 'stopped') channel.depth = event.depth;
        }
    } catch (error) {
        active.settle('error', sessionError('worker-protocol', `Invalid compiled WASM debug event: ${messageOf(error)}`));
        return;
    }
    channel.sequence = message.sequence;
    channel.pending = true;
    Promise.resolve().then(() => {
        if (!active.settled) return callback(event, {signal: channel.controller.signal});
    }).then(command => {
        if (active.settled) return;
        const reply = electron ? electronReply(command) : normalizeWasmDebugReply(command);
        const wire = new TextEncoder().encode(JSON.stringify(reply));
        if (active.settled) return;
        channel.replyBytes.set(wire);
        if (!electron) {
            channel.expected = reply.command;
            if (reply.breakpoints) channel.breakpoints = reply;
        }
        channel.pending = false;
        Atomics.store(channel.reply, 0, wire.length);
        Atomics.notify(channel.reply, 0);
    }).catch(error => {
        if (active.settled) return;
        channel.pending = false;
        channel.error = (electron ? 'onElectronStop: ' : 'onDebug: ') + messageOf(error);
        channel.errorCode = electron ? 'electron-callback' : 'debug-callback';
        Atomics.store(channel.reply, 0, -1);
        Atomics.notify(channel.reply, 0);
    });
}

function matchesStream(stream, result) {
    if (!stream) return true;
    if (stream.pending || stream.error) return false;
    return [1, 2].every(fd => {
        const output = fd === 1 ? result.stdout : result.stderr;
        let offset = 0;
        for (const chunk of stream.chunks[fd]) {
            for (const byte of chunk) if (output[offset++] !== byte) return false;
        }
        return offset === output.length;
    });
}

function remoteError(value) {
    if (!value || typeof value !== 'object' || typeof value.code !== 'string' ||
        typeof value.message !== 'string' || !(value.stdout instanceof Uint8Array) ||
        !(value.stderr instanceof Uint8Array)) {
        return sessionError('worker-protocol', 'Compiled WASM worker returned an invalid error record');
    }
    const details = {stdout: value.stdout, stderr: value.stderr};
    for (const key of ['memoryBytes', 'exitCode', 'simulationTrace', 'simulationTimeMs']) {
        if (Object.hasOwn(value, key)) details[key] = value[key];
    }
    return new CompiledWasmError(value.code, value.message.slice(0, 4096), details);
}

function validResult(value, expectsWorkspace) {
    if (!(value && typeof value === 'object' && Number.isSafeInteger(value.exitCode) &&
        value.exitCode >= 0 && value.exitCode <= 0xffffffff &&
        value.stdout instanceof Uint8Array && value.stderr instanceof Uint8Array &&
        typeof value.text === 'string' && Number.isSafeInteger(value.memoryBytes) && value.memoryBytes >= 0)) return false;
    const hasWorkspace = Object.hasOwn(value, 'workspace');
    if (!expectsWorkspace || value.exitCode !== 0) return !hasWorkspace;
    if (!hasWorkspace) return false;
    try { validateWorkspace(value.workspace); }
    catch { return false; }
    return true;
}

async function createWorker(url) {
    // A browser never evaluates this dynamic Node import. No native process,
    // filesystem or WASI implementation belongs to the public import graph.
    if (typeof process !== 'undefined' && process.versions?.node) {
        const {Worker} = await import('node:worker_threads');
        const worker = new Worker(new URL(url), {type: 'module', execArgv: []});
        return {
            post: (message, transfer) => worker.postMessage(message, transfer),
            terminate: () => worker.terminate(),
            listen(message, error, exit) {
                worker.on('message', message);
                worker.on('error', error);
                worker.on('messageerror', error);
                worker.on('exit', exit);
                return () => {
                    worker.off('message', message);
                    worker.off('error', error);
                    worker.off('messageerror', error);
                    worker.off('exit', exit);
                };
            }
        };
    }
    if (typeof Worker !== 'function') throw new Error('This environment does not provide module Workers');
    const worker = new Worker(url, {type: 'module', name: 'CrispBASIC compiled application'});
    return {
        post: (message, transfer) => worker.postMessage(message, transfer),
        terminate: () => worker.terminate(),
        listen(message, error) {
            const onMessage = event => message(event.data);
            const onError = event => {
                event.preventDefault();
                error(new Error(event.message || 'Compiled WASM worker failed'));
            };
            const onMessageError = () => error(new Error('Cannot decode a compiled WASM worker message'));
            worker.addEventListener('message', onMessage);
            worker.addEventListener('error', onError);
            worker.addEventListener('messageerror', onMessageError);
            return () => {
                worker.removeEventListener('message', onMessage);
                worker.removeEventListener('error', onError);
                worker.removeEventListener('messageerror', onMessageError);
            };
        }
    };
}

/** Execute generated WASI commands in isolated workers, with an externally
 * enforced deadline even for a tight loop that never calls a host import.
 * Input is finite and copied before startup. Every run creates fresh memory,
 * streams and simulation state. workerURL must select a trusted package asset.
 * Optional onStdout/onStderr callbacks accept byte snapshots and may return
 * promises. With callbacks, a SharedArrayBuffer acknowledgement applies
 * backpressure to the worker, never the main thread. Forced termination
 * retains delivered bytes; bytes still buffered inside the worker are lost.
 * onDebug(event, {signal}) may return a command or a promise for one. The
 * same worker remains paused until the command arrives or the run ends.
 * onElectronStop(frame, {signal}) enables cooperative live NMOS 6502
 * execution. Reply with keyboard, clock and debugger controls for one slice.
 */
export class CompiledWasmSession {
    #state = 'idle';
    #disposed = false;
    #active = null;
    #options;

    constructor({workerURL = DEFAULT_WORKER_URL, timeoutMs = 5000,
        maxOutputBytes, maxMemoryBytes} = {}) {
        this.#options = {
            workerURL: workerAddress(workerURL), timeoutMs: positiveInteger(timeoutMs, 'timeoutMs'),
            ...(maxOutputBytes === undefined ? {} : {maxOutputBytes: outputLimit(maxOutputBytes)}),
            ...(maxMemoryBytes === undefined ? {} : {maxMemoryBytes: memoryLimit(maxMemoryBytes)})
        };
    }

    get state() { return this.#state; }

    run(wasm, {timeoutMs = this.#options.timeoutMs, signal, onStdout, onStderr, onGraphics, onDebug, onElectronStop, ...options} = {}) {
        let application, copied, stream, graphics, debug;
        try {
            if (this.#disposed) throw sessionError('disposed', 'Compiled WASM session is disposed');
            if (this.#active) throw sessionError('busy', 'Compiled WASM session is already running');
            positiveInteger(timeoutMs, 'timeoutMs');
            if (signal !== undefined && !(signal instanceof AbortSignal)) throw new TypeError('signal must be an AbortSignal');
            if (signal?.aborted) throw sessionError('cancelled', 'Compiled WASM execution was cancelled');
            application = applicationSnapshot(wasm);
            copied = copyOptions({
                ...(this.#options.maxOutputBytes === undefined ? {} : {maxOutputBytes: this.#options.maxOutputBytes}),
                ...(this.#options.maxMemoryBytes === undefined ? {} : {maxMemoryBytes: this.#options.maxMemoryBytes}),
                ...options
            });
            // Snapshotting may call workspace accessors that start another
            // run or dispose the session before this run claims it.
            if (this.#disposed) throw sessionError('disposed', 'Compiled WASM session is disposed');
            if (this.#active) throw sessionError('busy', 'Compiled WASM session is already running');
            if (lastRunId === Number.MAX_SAFE_INTEGER) throw new Error('Compiled WASM run identifiers exhausted');
            graphics = graphicsChannel(onGraphics, copied.maxGraphicsRequests);
            debug = debugChannel(onDebug, onElectronStop, copied.mixedDebug);
            stream = outputChannel(onStdout, onStderr, copied.maxOutputBytes, Boolean(graphics || debug));
        } catch (error) { return Promise.reject(error); }

        let settle;
        const terminal = new Promise(resolve => { settle = resolve; });
        const active = {id: ++lastRunId, terminal, settled: false, done: null, timer: null, abort: null, stream, graphics, debug,
            settle(kind, value) {
                if (active.settled) return false;
                active.settled = true;
                if (debug) {
                    Atomics.store(debug.reply, 0, -2);
                    Atomics.notify(debug.reply, 0);
                    if (kind === 'error') debug.controller.abort();
                }
                if (graphics) {
                    Atomics.store(graphics.reply, 0, -2);
                    Atomics.notify(graphics.reply, 0);
                    if (kind === 'error') graphics.controller.abort();
                }
                if (stream) {
                    // This releases a paused producer even when its consumer
                    // promise never resolves. Worker termination follows below.
                    Atomics.store(stream.acknowledgement, 0, -2);
                    Atomics.notify(stream.acknowledgement, 0);
                    if (kind === 'error') {
                        for (const [fd, key] of [[1, 'stdout'], [2, 'stderr']]) {
                            const bytes = streamedBytes(stream.chunks[fd]);
                            if (!(value[key] instanceof Uint8Array) || value[key].length < bytes.length) value[key] = bytes;
                        }
                    }
                }
                settle({kind, value});
                return true;
            }};
        this.#active = active;
        this.#state = 'running';
        active.timer = setTimeout(() => active.settle('error', sessionError('timeout',
            `Compiled WASM execution exceeded ${timeoutMs} ms`)), timeoutMs);
        if (signal) {
            active.abort = () => active.settle('error', sessionError('cancelled', 'Compiled WASM execution was cancelled'));
            signal.addEventListener('abort', active.abort, {once: true});
            // Handle an abort caused by an option getter during snapshotting.
            if (signal.aborted) active.abort();
        }
        active.done = this.#execute(active, application, copied).finally(() => {
            clearTimeout(active.timer);
            if (active.abort) signal.removeEventListener('abort', active.abort);
            if (this.#active === active) this.#active = null;
            this.#state = this.#disposed ? 'disposed' : 'idle';
        });
        return active.done;
    }

    async #execute(active, wasm, options) {
        let worker, unlisten;
        try {
            if (!active.settled) {
                try { worker = await createWorker(this.#options.workerURL); }
                catch (error) { active.settle('error', sessionError('worker-start', messageOf(error))); }
            }
            if (worker) {
                unlisten = worker.listen(message => {
                    if (active.settled) return;
                    if (!message || message.version !== 1 || message.runId !== active.id) {
                        active.settle('error', sessionError('worker-protocol', 'Invalid compiled WASM worker message'));
                    } else if (message.type === 'output') {
                        receiveOutput(active, message);
                    } else if (message.type === 'graphics') {
                        receiveGraphics(active, message);
                    } else if (message.type === 'debug' || message.type === 'electron') {
                        receiveDebug(active, message);
                    } else if (message.type === 'result' && !active.graphics?.pending && !active.graphics?.error &&
                        !active.debug?.pending && !active.debug?.error && active.debug?.expected !== 'inspect' &&
                        (!active.debug?.onElectronStop || active.debug.sequence > 0) &&
                        validResult(message.result, options.workspace !== undefined) && matchesStream(active.stream, message.result)) {
                        active.settle('result', message.result);
                    } else if (message.type === 'error' && !active.stream?.pending && !active.graphics?.pending && !active.debug?.pending) {
                        const error = remoteError(message.error);
                        if (error.code === 'output-callback' && active.stream?.error) error.message = active.stream.error;
                        if (error.code === 'graphics-callback' && active.graphics?.error) error.message = active.graphics.error;
                        if (active.debug?.error) {
                            if (error.code !== active.debug.errorCode) {
                                active.settle('error', sessionError('worker-protocol', 'Mismatched debugger callback error'));
                                return;
                            }
                            error.message = active.debug.error;
                        }
                        active.settle('error', error);
                    } else {
                        active.settle('error', sessionError('worker-protocol', 'Invalid compiled WASM worker result'));
                    }
                }, error => active.settle('error', sessionError('worker-error', messageOf(error))),
                code => active.settle('error', sessionError('worker-exit', `Compiled WASM worker exited before reporting a result (${code})`)));
                if (!active.settled) {
                    // copyOptions owns every file buffer in this transferable snapshot.
                    const transfer = Object.values(options.workspace ?? {}).map(bytes => bytes.buffer);
                    try { worker.post({version: 1, type: 'run', runId: active.id, wasm, options,
                        ...(active.stream ? {outputChannel: active.stream.acknowledgement.buffer} : {}),
                        ...(active.graphics ? {graphicsChannel: active.graphics.reply.buffer} : {}),
                        ...(active.debug ? {debugChannel: active.debug.reply.buffer,
                            basicDebug: !!active.debug.callback, liveElectron: !!active.debug.onElectronStop} : {})}, transfer); }
                    catch (error) { active.settle('error', sessionError('worker-message', messageOf(error))); }
                }
            }
            const outcome = await active.terminal;
            if (outcome.kind === 'error') throw outcome.value;
            return outcome.value;
        } finally {
            // Keep the worker's error listener installed during termination,
            // including cancellation while its module is still being loaded.
            // Resolve/reject only after the actual worker has stopped. A
            // completed session therefore owns no remaining execution agent.
            try { await worker?.terminate(); }
            finally { unlisten?.(); }
        }
    }

    cancel() {
        return this.#active?.settle('error', sessionError('cancelled', 'Compiled WASM execution was cancelled')) ?? false;
    }

    async reset() {
        if (this.#disposed) throw sessionError('disposed', 'Compiled WASM session is disposed');
        const active = this.#active;
        if (active) {
            this.cancel();
            await active.done.catch(() => {});
        }
    }

    async dispose() {
        this.#disposed = true;
        const active = this.#active;
        if (active) {
            this.cancel();
            await active.done.catch(() => {});
        }
        this.#state = 'disposed';
    }
}

export function createCompiledWasmSession(options) { return new CompiledWasmSession(options); }

/** Convenience execution that also releases its session on every outcome. */
export async function runCompiledWasmInWorker(wasm, {workerURL, ...options} = {}) {
    const session = new CompiledWasmSession({workerURL});
    try { return await session.run(wasm, options); }
    finally { await session.dispose(); }
}
