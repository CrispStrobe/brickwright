// SPDX-License-Identifier: BSD-3-Clause
// Live VDU transport into the existing BBCSDL renderer. Browser-only execution;
// the module itself is safe to import without a DOM, Node API or side effects.
import {GRAPHICS_OPERATIONS, GRAPHICS_STATUS_ESCAPE, graphicsOperation, graphicsOperationRevision, graphicsArguments,
    webVduFieldRevision} from './graphics-protocol.mjs';
import {copyWorkspace, workspaceChanges as copyWorkspaceChanges, workspaceProgram as copyWorkspaceProgram}
    from './compiled-wasm-workspace.mjs';

const SDL_MAILBOX_REVISIONS = new Set([1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27]);

const MAX_QUEUE = 16 * 1024 * 1024;
const STARTUP_DIAGNOSTIC = 'CrispBASIC SDL startup: ';
const delay = () => new Promise(resolve => setTimeout(resolve, 2));
const requiredExports = ['_crisp_sdl_stream_buffer', '_crisp_sdl_stream_capacity',
    '_crisp_sdl_stream_is_ready', '_crisp_sdl_stream_write', '_crisp_sdl_stream_close',
    '_crisp_sdl_stop', '_crisp_sdl_dispose', '_crisp_sdl_finished', '_crisp_sdl_startup_failed',
    '_crisp_sdl_exit_code', '_crisp_sdl_output', '_crisp_sdl_output_length',
    '_crisp_sdl_output_overflow'];
const requestExports = ['_crisp_sdl_request_buffer', '_crisp_sdl_request_state', '_crisp_sdl_request_submit'];

export class SDLStreamError extends Error {
    constructor(code, message) { super(message); this.name = 'SDLStreamError'; this.code = code; }
}
const error = (code, message) => new SDLStreamError(code, message);

function browserURL(bytes) {
    const text = String.fromCharCode(...bytes);
    if (/[\x00-\x20\x7f]/u.test(text)) return null;
    try {
        const url = new URL(text);
        return ['http:', 'https:', 'mailto:'].includes(url.protocol) && !url.username && !url.password ? url.href : null;
    } catch { return null; }
}

function byteView(value) {
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    throw new TypeError('VDU output must be an ArrayBuffer or typed-array view; text is not a byte stream');
}

/** Start a fresh full SDL web host in byte-stream mode. The supplied factory
 * and runtime URLs must be the application's trusted, pinned runtime assets.
 * write() accepts owned byte snapshots with bounded asynchronous backpressure.
 * close() drains the decoder and leaves the final canvas visible; SDL retains
 * its display resources and rendering loop until dispose(). dispose() releases the runtime on
 * every path. request() uses the same ordered queue for readback, input,
 * timing and audio. It returns asynchronously to the browser while compiled
 * producers wait synchronously in their own worker.
 */
export async function createSDLStream({createModule, canvas, mainScriptUrlOrBlob,
    wasmBinary, locateFile, capture = false, maxQueuedBytes = 1024 * 1024,
    startupTimeoutMs = 15000, maxQueuedRequests = 64, signal, workspace, commandLine = '/program.bas', onRun, onOpenURL} = {}) {
    if (typeof createModule !== 'function') throw new TypeError('createModule must be the pinned SDL module factory');
    if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('canvas must be an HTML canvas');
    if (typeof mainScriptUrlOrBlob !== 'string' || !mainScriptUrlOrBlob || mainScriptUrlOrBlob.includes('\0'))
        throw new TypeError('mainScriptUrlOrBlob must identify the trusted SDL runtime script');
    if (locateFile !== undefined && typeof locateFile !== 'function') throw new TypeError('locateFile must be a function');
    if (onRun !== undefined && typeof onRun !== 'function') throw new TypeError('onRun must be a function');
    if (onOpenURL !== undefined && typeof onOpenURL !== 'function') throw new TypeError('onOpenURL must be a function');
    if (typeof commandLine !== 'string' || commandLine.includes('\0'))
        throw new TypeError('commandLine must be a string without NUL bytes');
    if (typeof capture !== 'boolean') throw new TypeError('capture must be a boolean');
    if (!Number.isSafeInteger(maxQueuedBytes) || maxQueuedBytes < 1 || maxQueuedBytes > MAX_QUEUE)
        throw new RangeError('maxQueuedBytes must be an integer from 1 to 16777216');
    if (!Number.isSafeInteger(startupTimeoutMs) || startupTimeoutMs < 1 || startupTimeoutMs > 0x7fffffff)
        throw new RangeError('startupTimeoutMs must be a positive timer interval');
    if (!Number.isSafeInteger(maxQueuedRequests) || maxQueuedRequests < 1 || maxQueuedRequests > 1024)
        throw new RangeError('maxQueuedRequests must be an integer from 1 to 1024');
    if (signal !== undefined && !(signal instanceof AbortSignal)) throw new TypeError('signal must be an AbortSignal');
    if (signal?.aborted) throw error('cancelled', 'SDL stream startup was cancelled');
    if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer !== 'function')
        throw error('isolation-required', 'The SDL stream needs HTTP cross-origin isolation headers and SharedArrayBuffer');
    const snapshot = workspace === undefined ? undefined : copyWorkspace(workspace);
    const files = snapshot && Object.entries(snapshot);
    if (files) {
        for (const [name] of files) {
            for (let slash = name.indexOf('/'); slash !== -1; slash = name.indexOf('/', slash + 1)) {
                const parent = name.slice(0, slash);
                if (Object.hasOwn(snapshot, parent))
                    throw error('workspace-path', `SDL workspace file "${parent}" is also a parent of "${name}"`);
            }
        }
    }
    const wasm = wasmBinary === undefined ? undefined : Uint8Array.from(byteView(wasmBinary));

    let runtime, state = 'starting', problem, timer, startupTimer, closing, startupDiagnostic, lifecycle;
    let transportWaiter;
    let producerEnded = false;
    const checkProducer = () => {
        if (producerEnded) throw error('closed', 'The SDL stream producer has handed off to a BASIC program');
    };
    const producerFailure = failure => {
        if (!producerEnded || failure.code !== 'closed') fail(failure);
        throw failure;
    };
    let audioContext;
    let queuedBytes = 0, queuedRequests = 0, queuedWorkspaceUpdate = false;
    let bytesWritten = 0, chain = Promise.resolve(), output = new Uint8Array();
    let resolveClosed, rejectClosed, rejectStartup, rejectHostRequest;
    const messages = [];
    const hostRequests = new AbortController();
    const closed = new Promise((resolve, reject) => { resolveClosed = resolve; rejectClosed = reject; });
    // A caller can observe failure through write()/close(); suppress an unhandled
    // rejection when it has not yet subscribed to the separate closed promise.
    closed.catch(() => {});
    const startupFailure = new Promise((_, reject) => { rejectStartup = reject; });
    startupFailure.catch(() => {});
    const terminal = () => ['completed', 'failed', 'cancelled', 'disposed'].includes(state);
    const diagnostics = value => {
        const message = String(value).slice(0, 2048);
        if (message.startsWith(STARTUP_DIAGNOSTIC))
            startupDiagnostic = message.slice(STARTUP_DIAGNOSTIC.length);
        if (messages.length < 64) messages.push(message);
    };
    const resumeAudio = () => {
        if (audioContext?.state === 'suspended') {
            try { Promise.resolve(audioContext.resume()).catch(failure => diagnostics('Audio: ' + failure.message)); }
            catch (failure) { diagnostics('Audio: ' + failure.message); }
        }
    };
    // Reserve SDL's audio context before the first await so an embedding
    // button's original user gesture can activate sound. Creating it after
    // the WASM/worker load would lose that gesture in restrictive browsers.
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (typeof Audio === 'function') {
        try { audioContext = new Audio(); resumeAudio(); }
        catch (failure) { diagnostics('Audio: ' + failure.message); }
    }
    const audioTarget = canvas.ownerDocument;
    audioTarget?.addEventListener('pointerdown', resumeAudio, {capture: true});
    audioTarget?.addEventListener('keydown', resumeAudio, {capture: true});
    const shutdown = (release = true) => {
        clearInterval(timer);
        clearTimeout(startupTimer);
        if (lifecycle) {
            Atomics.add(lifecycle, 0, 1);
            Atomics.notify(lifecycle, 0, 1);
        }
        if (transportWaiter) Atomics.notify(transportWaiter, 0, 1);
        signal?.removeEventListener('abort', abort);
        if (release) {
            // A provider can call dispose() from its abort handler.
            const renderer = runtime;
            hostRequests.abort();
            audioTarget?.removeEventListener('pointerdown', resumeAudio, {capture: true});
            audioTarget?.removeEventListener('keydown', resumeAudio, {capture: true});
            // A completed stream keeps its renderer active to present and
            // maintain the retained canvas. Only disposal stops the main loop.
            try { renderer?._crisp_sdl_stop?.(); } catch { /* Continue thread cleanup. */ }
            // SDL must join its own threads before the remaining JS pool is
            // terminated. Its destructor also removes the display resources.
            try { renderer?._crisp_sdl_dispose?.(); } catch { /* Still terminate after a runtime abort. */ }
            try { renderer?.PThread?.terminateAllThreads(); } catch { /* Already terminated. */ }
            const ownedAudio = audioContext;
            audioContext = null;
            if (ownedAudio && ownedAudio.state !== 'closed') {
                try { Promise.resolve(ownedAudio.close()).catch(() => {}); } catch { /* Already closed. */ }
            }
        }
    };
    const fail = failure => {
        if (terminal()) return;
        problem = failure instanceof Error ? failure : error('runtime-error', String(failure));
        // Retain every byte the decoder committed before cancellation/failure.
        // An invalid capture export must not replace the original diagnostic.
        try { output = capturedOutput(); } catch { /* Preserve the prior snapshot. */ }
        state = problem.code === 'cancelled' ? 'cancelled' : 'failed';
        shutdown();
        rejectStartup?.(problem);
        rejectHostRequest?.(problem);
        rejectClosed(problem);
    };
    const abort = () => fail(error('cancelled', 'SDL stream was cancelled'));
    signal?.addEventListener('abort', abort, {once: true});
    const check = () => {
        if (problem) throw problem;
        if (terminal()) throw error('closed', 'SDL stream is closed');
    };
    const capturedOutput = () => {
        if (!capture || !runtime) return output;
        const pointer = runtime._crisp_sdl_output(), length = runtime._crisp_sdl_output_length();
        if (!Number.isInteger(pointer) || !Number.isInteger(length) || pointer < 0 || length < 0 ||
            length > MAX_QUEUE || pointer + length > runtime.HEAPU8.length)
            throw error('invalid-runtime', 'SDL capture range is invalid');
        return runtime.HEAPU8.slice(pointer, pointer + length);
    };
    const inspect = () => {
        if (!runtime || terminal()) return;
        try {
            if (runtime._crisp_sdl_startup_failed()) {
                fail(error('startup-failed', startupDiagnostic || messages.at(-1) || 'SDL runtime initialization failed'));
            } else if (runtime._crisp_sdl_output_overflow()) {
                fail(error('capture-limit', 'Optional SDL byte capture exceeded 16 MiB; use capture: false for an unbounded stream'));
            } else if (runtime._crisp_sdl_finished()) {
                const exitCode = runtime._crisp_sdl_exit_code();
                if (state !== 'closing' || exitCode !== 0) {
                    fail(exitCode === 17 ? error('escape', 'SDL graphics execution was interrupted by Escape') :
                        error('runtime-exit', `SDL stream exited before successful drain (exit ${exitCode})`));
                } else {
                    output = capturedOutput();
                    state = 'completed';
                    shutdown(false);
                    resolveClosed({exitCode, bytesWritten, captured: capture, output: output.slice()});
                }
            }
        } catch (failure) { fail(failure); }
    };
    const watchLifecycle = async () => {
        while (!terminal()) {
            // Read the generation before inspecting so a publication in between
            // is observed either by inspect() or by the atomic wait.
            const generation = Atomics.load(lifecycle, 0);
            inspect();
            if (!terminal()) await Atomics.waitAsync(lifecycle, 0, generation).value;
        }
    };

    startupTimer = setTimeout(() => fail(error('startup-timeout', 'SDL stream startup exceeded its deadline')), startupTimeoutMs);
    try {
        const moduleOptions = {
            canvas, mainScriptUrlOrBlob, ...(wasm ? {wasmBinary: wasm} : {}),
            ...(locateFile ? {locateFile} : {}), arguments: [commandLine],
            ...(audioContext ? {SDL2: {audioContext}} : {}),
            print: diagnostics, printErr: diagnostics,
            onAbort: message => fail(error('runtime-abort', String(message))),
            onExit: code => { if (!terminal()) fail(error('runtime-exit', `SDL runtime exited unexpectedly (${code})`)); },
            preRun: [module => {
                runtime = module;
                if (problem) {
                    // The factory can preload workers before preRun exposes
                    // its module. If startup was already cancelled, release
                    // that pool here; C exports are not initialized yet.
                    try { module.PThread?.terminateAllThreads(); } catch { /* Already terminated. */ }
                    throw problem;
                }
                module.FS.mkdirTree('/lib');
                if (files) {
                    module.FS.mkdirTree('/workspace');
                    for (const [name, bytes] of files) {
                        const path = '/workspace/' + name;
                        module.FS.mkdirTree(path.slice(0, path.lastIndexOf('/')));
                        module.FS.writeFile(path, bytes);
                    }
                    module.ENV.CRISP_BASIC_PROGRAM_PATH = '/workspace/program.bas';
                    module.ENV.CRISP_BASIC_CWD = '/workspace';
                }
                module.FS.writeFile('/program.bas', new Uint8Array([49, 48, 32, 69, 78, 68, 13]));
                module.ENV.CRISP_BASIC_SOURCE = '/program.bas';
                module.ENV.CRISP_BASIC_BATCH = '1';
                module.ENV.CRISP_BASIC_CAPTURE_VDU = capture ? '1' : '0';
                module.ENV.CRISP_BASIC_VDU_STREAM = '1';
            }]
        };
        const starting = Promise.resolve().then(() => {
            check();
            return createModule(moduleOptions);
        }).then(module => {
            runtime = module;
            if (terminal()) shutdown();
            return module;
        });
        await Promise.race([starting, startupFailure]);
        check();
        if (requiredExports.some(name => typeof runtime[name] !== 'function') ||
            !(runtime.HEAPU8 instanceof Uint8Array) || typeof runtime.PThread?.terminateAllThreads !== 'function')
            throw error('unsupported-runtime', 'Build a current SDL web runtime with VDU stream exports');
        const capacity = runtime._crisp_sdl_stream_capacity();
        if (!Number.isInteger(capacity) || capacity < 1 || capacity > MAX_QUEUE)
            throw error('invalid-runtime', 'SDL stream capacity is invalid');
        const memory = runtime.HEAPU8;
        if (typeof Atomics.waitAsync === 'function' && memory.buffer instanceof SharedArrayBuffer &&
            typeof runtime._crisp_sdl_stream_lifecycle_address === 'function') {
            const offset = runtime._crisp_sdl_stream_lifecycle_address();
            if (!Number.isInteger(offset) || offset < 0 || offset % 4 || offset + 4 > memory.length)
                throw error('invalid-runtime', 'SDL stream lifecycle signal is outside shared memory');
            lifecycle = new Int32Array(memory.buffer, memory.byteOffset + offset, 1);
        }
        const ready = (async () => {
            for (;;) {
                const generation = lifecycle && Atomics.load(lifecycle, 0);
                inspect(); check();
                if (runtime._crisp_sdl_stream_is_ready()) return;
                await (lifecycle ? Atomics.waitAsync(lifecycle, 0, generation).value : delay());
            }
        })();
        await Promise.race([ready, startupFailure]);
        inspect(); check();
        clearTimeout(startupTimer);
        rejectStartup = undefined;
        state = 'open';
        if (lifecycle) watchLifecycle().catch(fail);
        else timer = setInterval(inspect, 8);

        const requestRevision = () => {
            if (!runtime || requestExports.some(name => typeof runtime[name] !== 'function')) return 0;
            return typeof runtime._crisp_sdl_request_revision === 'function'
                ? runtime._crisp_sdl_request_revision() : 1;
        };
        const supportsOperation = operation => {
            try { graphicsOperation(operation); } catch { return false; }
            if (operation === GRAPHICS_OPERATIONS.WEB_RUN) return onRun !== undefined;
            if (operation === GRAPHICS_OPERATIONS.WEB_OPEN_URL) return onOpenURL !== undefined;
            // SYS (revision 5) has a native renderer provider only. A browser
            // provider would need its own imports and evidence.
            // Renderer memory, wide host text and CHAIN also require the native pipe.
            if (operation === 22 || (operation >= 50 && operation <= 54) || operation === 80) return false;
            const revision = requestRevision();
            return SDL_MAILBOX_REVISIONS.has(revision) && revision >= graphicsOperationRevision(operation) &&
                (graphicsOperation(operation).argumentType !== 'bytes' ||
                    ['_crisp_sdl_request_bytes_buffer', '_crisp_sdl_request_bytes_capacity']
                        .every(name => typeof runtime[name] === 'function'));
        };
        const waitForTransport = waiting => {
            if (!lifecycle) return Atomics.waitAsync(waiting, 0, 1, 16).value;
            // The producer serializes writes and requests. Shutdown can
            // release whichever operation is waiting for the renderer.
            transportWaiter = waiting;
            return Atomics.waitAsync(waiting, 0, 1).value;
        };
        const waitForRequest = () => {
            if (typeof Atomics.waitAsync !== 'function' ||
                typeof runtime._crisp_sdl_request_state_address !== 'function') return delay();
            const bytes = runtime.HEAPU8;
            if (!(bytes.buffer instanceof SharedArrayBuffer)) return delay();
            const offset = runtime._crisp_sdl_request_state_address();
            if (!Number.isInteger(offset) || offset < 0 || offset % 4 || offset + 4 > bytes.length)
                throw error('invalid-runtime', 'SDL graphics request state is outside shared memory');
            return waitForTransport(new Int32Array(bytes.buffer, bytes.byteOffset + offset, 1));
        };
        const waitForWriteSpace = () => {
            if (typeof Atomics.waitAsync !== 'function' ||
                typeof runtime._crisp_sdl_stream_wait_space !== 'function') return delay();
            const bytes = runtime.HEAPU8;
            if (!(bytes.buffer instanceof SharedArrayBuffer)) return delay();
            const offset = runtime._crisp_sdl_stream_wait_space();
            if (offset === 0) return undefined;
            if (!Number.isInteger(offset) || offset < 0 || offset % 4 || offset + 4 > bytes.length)
                throw error('invalid-runtime', 'SDL stream space signal is outside shared memory');
            return waitForTransport(new Int32Array(bytes.buffer, bytes.byteOffset + offset, 1));
        };
        const applyWorkspaceChanges = changes => {
            const fs = runtime.FS;
            const filePath = (name, create) => {
                const parts = ['workspace', ...name.split('/')], leaf = parts.pop();
                let directory = '';
                for (const part of parts) {
                    directory += '/' + part;
                    const status = fs.analyzePath(directory, true);
                    if (!status.exists) {
                        if (!create) return null;
                        fs.mkdir(directory);
                    } else if (!fs.isDir(status.object.mode)) {
                        throw error('workspace-path', 'SDL workspace parent is not a directory');
                    }
                }
                const path = directory + '/' + leaf, status = fs.analyzePath(path, true);
                if (status.exists && !fs.isFile(status.object.mode))
                    throw error('workspace-path', 'SDL workspace destination is not a regular file');
                return create || status.exists ? path : null;
            };
            for (const name of changes.deleted) {
                const path = filePath(name, false);
                if (path !== null) fs.unlink(path);
            }
            for (const [name, bytes] of Object.entries(changes.files))
                fs.writeFile(filePath(name, true), bytes);
        };

        const stream = {
            get state() { return state; },
            get queuedBytes() { return queuedBytes; },
            get queuedRequests() { return queuedRequests; },
            get supportsRequests() { return Boolean(runtime && requestExports.every(name => typeof runtime[name] === 'function')); },
            get graphicsRevision() { return requestRevision(); },
            supportsOperation,
            get audioState() { return audioContext?.state ?? 'unavailable'; },
            resumeAudio,
            get bytesWritten() { return bytesWritten; },
            get output() {
                try { return (terminal() ? output : capturedOutput()).slice(); }
                catch (failure) { fail(failure); throw problem || failure; }
            },
            get errors() { return messages.slice(); },
            closed,
            write(value) {
                let bytes;
                try {
                    check();
                    checkProducer();
                    if (state !== 'open') throw error('closed', 'Cannot write after closing the SDL stream');
                    const view = byteView(value);
                    if (view.length > maxQueuedBytes - queuedBytes)
                        throw error('queue-limit', 'SDL stream queue is full; await write() before submitting more bytes');
                    bytes = Uint8Array.from(view);
                } catch (failure) { return Promise.reject(failure); }
                queuedBytes += bytes.length;
                const pending = chain.then(async () => {
                    check();
                    checkProducer();
                    const supportsSlices = typeof runtime._crisp_sdl_stream_write_slice === 'function';
                    let stagedOffset = 0, remaining = 0, retriedWithoutWaiting = false;
                    for (let offset = 0; offset < bytes.length;) {
                        check(); inspect(); check();
                        if (!remaining || !supportsSlices) {
                            stagedOffset = 0;
                            remaining = Math.min(capacity, bytes.length - offset);
                            const pointer = runtime._crisp_sdl_stream_buffer();
                            const memory = runtime.HEAPU8;
                            if (!Number.isInteger(pointer) || pointer < 0 || pointer + remaining > memory.length)
                                throw error('invalid-runtime', 'SDL stream staging range is invalid');
                            // Only this queued write uses staging. Its bytes survive WASM growth.
                            memory.set(bytes.subarray(offset, offset + remaining), pointer);
                        }
                        const written = supportsSlices
                            ? runtime._crisp_sdl_stream_write_slice(stagedOffset, remaining)
                            : runtime._crisp_sdl_stream_write(remaining);
                        if (!Number.isInteger(written) || written < 0 || written > remaining)
                            throw error('invalid-runtime', 'SDL stream returned an invalid write count');
                        stagedOffset += written;
                        remaining -= written;
                        offset += written;
                        bytesWritten += written;
                        if (!written) {
                            const waiting = waitForWriteSpace();
                            // Space can open between the failed write and arming the wait.
                            // Retry once before yielding when the runtime gives no wait address.
                            if (waiting === undefined && !retriedWithoutWaiting) {
                                retriedWithoutWaiting = true;
                                continue;
                            }
                            await (waiting ?? delay());
                        }
                        retriedWithoutWaiting = false;
                    }
                }).catch(producerFailure)
                    .finally(() => {
                        transportWaiter = undefined;
                        queuedBytes -= bytes.length;
                    });
                chain = pending.catch(() => {});
                return pending;
            },
            request(operation, values = [], {signal: requestSignal, workspaceChanges, workspaceProgram} = {}) {
                let shape, args, changes, program, requestBytes = 0;
                const run = operation === GRAPHICS_OPERATIONS.WEB_RUN;
                const openURL = operation === GRAPHICS_OPERATIONS.WEB_OPEN_URL;
                try {
                    check();
                    checkProducer();
                    if (state !== 'open') throw error('closed', 'Cannot request graphics after closing the SDL stream');
                    shape = graphicsOperation(operation);
                    if (!run && !openURL) {
                        if (requestExports.some(name => typeof runtime[name] !== 'function'))
                            throw error('unsupported-runtime', 'Build a current SDL runtime with compiled graphics request exports');
                        if (!supportsOperation(operation))
                            throw error('unsupported-runtime', 'The SDL runtime does not support this compiled graphics operation revision');
                    }
                    args = graphicsArguments(operation, values);
                    if ((operation === GRAPHICS_OPERATIONS.VDU_FIELD_GET || operation === GRAPHICS_OPERATIONS.VDU_FIELD_SET) &&
                        requestRevision() < webVduFieldRevision(args[0]))
                        throw error('unsupported-runtime', 'This VDU field requires a newer SDL renderer mailbox');
                    requestBytes = shape.argumentType === 'bytes' ? args.length : 0;
                    if (requestBytes > maxQueuedBytes - queuedBytes)
                        throw error('queue-limit', 'SDL stream queue is full; await outstanding output and text requests');
                    if (requestSignal !== undefined && !(requestSignal instanceof AbortSignal))
                        throw new TypeError('request signal must be an AbortSignal');
                    if (requestSignal?.aborted) throw error('cancelled', 'SDL graphics request was cancelled');
                    if (queuedRequests >= maxQueuedRequests)
                        throw error('queue-limit', 'SDL graphics request queue is full; await outstanding requests');
                    if ((workspaceChanges !== undefined || workspaceProgram !== undefined) && queuedWorkspaceUpdate)
                        throw error('queue-limit', 'Await the outstanding SDL workspace request');
                    if (workspaceChanges !== undefined) {
                        if (operation !== GRAPHICS_OPERATIONS.WEB_CHAIN || files === undefined)
                            throw error('workspace-path', 'Workspace changes require browser CHAIN and an initialized SDL workspace');
                        changes = copyWorkspaceChanges(workspaceChanges, true);
                    }
                    if (workspaceProgram !== undefined) {
                        if (!run) throw error('workspace-path', 'A workspace program requires browser Run');
                        program = copyWorkspaceProgram(workspaceProgram, true);
                    }
                } catch (failure) { return Promise.reject(failure); }
                queuedRequests++;
                queuedBytes += requestBytes;
                if (changes || program) queuedWorkspaceUpdate = true;
                // A cancelled request can own an in-flight GET/SOUND on the
                // SDL worker. Dispose the display to release its event and
                // audio waits; do not leave that worker running invisibly.
                const abortRequest = () => fail(error('cancelled', 'SDL graphics request was cancelled'));
                requestSignal?.addEventListener('abort', abortRequest, {once: true});
                if (requestSignal?.aborted) abortRequest();
                const pending = chain.then(async () => {
                    check();
                    checkProducer();
                    if (run || openURL) {
                        const url = openURL ? browserURL(args) : null;
                        if (openURL && !url) return [204];
                        if (run && !program) return [214];
                        const provider = run ? onRun : onOpenURL;
                        if (!provider) return [255];
                        try {
                            const accepted = await new Promise((resolve, reject) => {
                                // The ordered queue has at most one active host request.
                                rejectHostRequest = reject;
                                Promise.resolve(provider(run ? program : url, {signal: hostRequests.signal})).then(resolve, reject);
                            });
                            return [accepted === false ? 255 : 0];
                        } finally {
                            rejectHostRequest = undefined;
                        }
                    }
                    const pointer = runtime._crisp_sdl_request_buffer();
                    const view = () => {
                        const bytes = runtime.HEAPU8;
                        if (!Number.isInteger(pointer) || pointer < 0 || pointer % 4 || pointer + 84 > bytes.length)
                            throw error('invalid-runtime', 'SDL graphics request memory range is invalid');
                        return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
                    };
                    const outgoing = view();
                    if (shape.argumentType === 'bytes') {
                        const textPointer = runtime._crisp_sdl_request_bytes_buffer();
                        const textCapacity = runtime._crisp_sdl_request_bytes_capacity();
                        if (!Number.isInteger(textCapacity) || textCapacity < shape.maxArguments ||
                            textCapacity > MAX_QUEUE || !Number.isInteger(textPointer) || textPointer < 0 ||
                            textPointer + textCapacity > runtime.HEAPU8.length ||
                            textPointer < pointer + 84 && textPointer + textCapacity > pointer)
                            throw error('invalid-runtime', 'SDL graphics text memory range is invalid');
                        runtime.HEAPU8.set(args, textPointer);
                    } else args.forEach((value, index) => outgoing.setInt32(pointer + index * 4, value, true));
                    if (changes) applyWorkspaceChanges(changes);
                    if (runtime._crisp_sdl_request_submit(operation, args.length, shape.resultsCount) !== 1)
                        throw error('invalid-runtime', 'SDL renderer rejected an ordered graphics request');
                    for (;;) {
                        check(); inspect(); check();
                        const status = runtime._crisp_sdl_request_state();
                        if (status === 2) break;
                        if (status !== 1) throw error('invalid-runtime', 'SDL graphics request returned an invalid state');
                        await waitForRequest();
                    }
                    const incoming = view();
                    // Revision 4: word 19 is the request status (17: Escape
                    // reported while ESCAPE_REPORT is on). Revision 5 has four
                    // result words and moves the status to word 20. Older
                    // packs leave it 0.
                    const revision = requestRevision();
                    const requestStatus = revision >= 5 ? incoming.getInt32(pointer + 80, true)
                        : revision >= 4 ? incoming.getInt32(pointer + 76, true) : 0;
                    if (requestStatus === GRAPHICS_STATUS_ESCAPE) return {status: GRAPHICS_STATUS_ESCAPE};
                    if (requestStatus !== 0) throw error('invalid-runtime', 'SDL graphics request returned an invalid status');
                    const results = Array.from({length: shape.resultsCount}, (_, index) => incoming.getInt32(pointer + 64 + index * 4, true));
                    if (operation === GRAPHICS_OPERATIONS.WEB_CHAIN && results[0] === 0) producerEnded = true;
                    return results;
                }).catch(producerFailure).finally(() => {
                    transportWaiter = undefined;
                    queuedRequests--; queuedBytes -= requestBytes;
                    if (changes || program) queuedWorkspaceUpdate = false;
                    requestSignal?.removeEventListener('abort', abortRequest);
                });
                chain = pending.catch(() => {});
                return pending;
            },
            close() {
                if (closing) return closing;
                if (terminal()) return closed;
                state = 'closing';
                closing = chain.then(() => {
                    check(); runtime._crisp_sdl_stream_close(); inspect(); return closed;
                }).catch(failure => { fail(failure); throw failure; });
                closing.catch(() => {});
                return closing;
            },
            dispose() {
                const retainedRenderer = state === 'completed';
                if (!terminal()) abort();
                state = 'disposed';
                if (retainedRenderer) shutdown();
                runtime = null;
                return chain;
            }
        };
        return stream;
    } catch (failure) {
        fail(failure);
        throw problem || failure;
    }
}
