// SPDX-License-Identifier: BSD-3-Clause
// Live VDU transport into the existing BBCSDL renderer. Browser-only execution;
// the module itself is safe to import without a DOM, Node API or side effects.

const MAX_QUEUE = 16 * 1024 * 1024;
const delay = () => new Promise(resolve => setTimeout(resolve, 2));
const requiredExports = ['_crisp_sdl_stream_buffer', '_crisp_sdl_stream_capacity',
    '_crisp_sdl_stream_is_ready', '_crisp_sdl_stream_write', '_crisp_sdl_stream_close',
    '_crisp_sdl_stop', '_crisp_sdl_dispose', '_crisp_sdl_finished', '_crisp_sdl_startup_failed',
    '_crisp_sdl_exit_code', '_crisp_sdl_output', '_crisp_sdl_output_length',
    '_crisp_sdl_output_overflow'];

export class SDLStreamError extends Error {
    constructor(code, message) { super(message); this.name = 'SDLStreamError'; this.code = code; }
}
const error = (code, message) => new SDLStreamError(code, message);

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
 * every path. This is a one-way graphics interface:
 * it does not supply keyboard input, sound commands or synchronous readback.
 */
export async function createSDLStream({createModule, canvas, mainScriptUrlOrBlob,
    wasmBinary, locateFile, capture = false, maxQueuedBytes = 1024 * 1024,
    startupTimeoutMs = 15000, signal} = {}) {
    if (typeof createModule !== 'function') throw new TypeError('createModule must be the pinned SDL module factory');
    if (!canvas || typeof canvas.getContext !== 'function') throw new TypeError('canvas must be an HTML canvas');
    if (typeof mainScriptUrlOrBlob !== 'string' || !mainScriptUrlOrBlob || mainScriptUrlOrBlob.includes('\0'))
        throw new TypeError('mainScriptUrlOrBlob must identify the trusted SDL runtime script');
    if (locateFile !== undefined && typeof locateFile !== 'function') throw new TypeError('locateFile must be a function');
    if (typeof capture !== 'boolean') throw new TypeError('capture must be a boolean');
    if (!Number.isSafeInteger(maxQueuedBytes) || maxQueuedBytes < 1 || maxQueuedBytes > MAX_QUEUE)
        throw new RangeError('maxQueuedBytes must be an integer from 1 to 16777216');
    if (!Number.isSafeInteger(startupTimeoutMs) || startupTimeoutMs < 1 || startupTimeoutMs > 0x7fffffff)
        throw new RangeError('startupTimeoutMs must be a positive timer interval');
    if (signal !== undefined && !(signal instanceof AbortSignal)) throw new TypeError('signal must be an AbortSignal');
    if (signal?.aborted) throw error('cancelled', 'SDL stream startup was cancelled');
    if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer !== 'function')
        throw error('isolation-required', 'The SDL stream needs HTTP cross-origin isolation headers and SharedArrayBuffer');
    const wasm = wasmBinary === undefined ? undefined : Uint8Array.from(byteView(wasmBinary));

    let runtime, state = 'starting', problem, timer, startupTimer, closing;
    let queuedBytes = 0, bytesWritten = 0, chain = Promise.resolve(), output = new Uint8Array();
    let resolveClosed, rejectClosed, rejectStartup;
    const messages = [];
    const closed = new Promise((resolve, reject) => { resolveClosed = resolve; rejectClosed = reject; });
    // A caller can observe failure through write()/close(); suppress an unhandled
    // rejection when it has not yet subscribed to the separate closed promise.
    closed.catch(() => {});
    const startupFailure = new Promise((_, reject) => { rejectStartup = reject; });
    startupFailure.catch(() => {});
    const terminal = () => ['completed', 'failed', 'cancelled', 'disposed'].includes(state);
    const diagnostics = value => {
        if (messages.length < 64) messages.push(String(value).slice(0, 2048));
    };
    const shutdown = (release = true) => {
        clearInterval(timer);
        clearTimeout(startupTimer);
        signal?.removeEventListener('abort', abort);
        if (release) {
            // A completed stream keeps its renderer active to present and
            // maintain the retained canvas. Only disposal stops the main loop.
            try { runtime?._crisp_sdl_stop?.(); } catch { /* Continue thread cleanup. */ }
            // SDL must join its own threads before the remaining JS pool is
            // terminated. Its destructor also removes the display resources.
            try { runtime?._crisp_sdl_dispose?.(); } catch { /* Still terminate after a runtime abort. */ }
            try { runtime?.PThread?.terminateAllThreads(); } catch { /* Already terminated. */ }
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
        rejectStartup(problem);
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
                fail(error('startup-failed', messages.at(-1) || 'SDL runtime initialization failed'));
            } else if (runtime._crisp_sdl_output_overflow()) {
                fail(error('capture-limit', 'Optional SDL byte capture exceeded 16 MiB; use capture: false for an unbounded stream'));
            } else if (runtime._crisp_sdl_finished()) {
                const exitCode = runtime._crisp_sdl_exit_code();
                if (state !== 'closing' || exitCode !== 0) {
                    fail(error('runtime-exit', `SDL stream exited before successful drain (exit ${exitCode})`));
                } else {
                    output = capturedOutput();
                    state = 'completed';
                    shutdown(false);
                    resolveClosed({exitCode, bytesWritten, captured: capture, output: output.slice()});
                }
            }
        } catch (failure) { fail(failure); }
    };

    startupTimer = setTimeout(() => fail(error('startup-timeout', 'SDL stream startup exceeded its deadline')), startupTimeoutMs);
    try {
        const starting = Promise.resolve().then(() => createModule({
            canvas, mainScriptUrlOrBlob, ...(wasm ? {wasmBinary: wasm} : {}),
            ...(locateFile ? {locateFile} : {}), arguments: ['/program.bas'],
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
                module.FS.writeFile('/program.bas', new Uint8Array([49, 48, 32, 69, 78, 68, 13]));
                module.ENV.CRISP_BASIC_SOURCE = '/program.bas';
                module.ENV.CRISP_BASIC_BATCH = '1';
                module.ENV.CRISP_BASIC_CAPTURE_VDU = capture ? '1' : '0';
                module.ENV.CRISP_BASIC_VDU_STREAM = '1';
            }]
        })).then(module => {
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
        while (!runtime._crisp_sdl_stream_is_ready()) {
            inspect(); check(); await Promise.race([delay(), startupFailure]);
        }
        inspect(); check();
        clearTimeout(startupTimer);
        state = 'open';
        timer = setInterval(inspect, 8);

        const stream = {
            get state() { return state; },
            get queuedBytes() { return queuedBytes; },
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
                    if (state !== 'open') throw error('closed', 'Cannot write after closing the SDL stream');
                    const view = byteView(value);
                    if (view.length > maxQueuedBytes - queuedBytes)
                        throw error('queue-limit', 'SDL stream queue is full; await write() before submitting more bytes');
                    bytes = Uint8Array.from(view);
                } catch (failure) { return Promise.reject(failure); }
                queuedBytes += bytes.length;
                const pending = chain.then(async () => {
                    check();
                    for (let offset = 0; offset < bytes.length;) {
                        check(); inspect(); check();
                        const length = Math.min(capacity, bytes.length - offset);
                        const pointer = runtime._crisp_sdl_stream_buffer();
                        if (!Number.isInteger(pointer) || pointer < 0 || pointer + length > runtime.HEAPU8.length)
                            throw error('invalid-runtime', 'SDL stream staging range is invalid');
                        // The C consumer never reads staging; it reads only the
                        // published ring. A new HEAPU8 view survives WASM growth.
                        runtime.HEAPU8.set(bytes.subarray(offset, offset + length), pointer);
                        const written = runtime._crisp_sdl_stream_write(length);
                        if (!Number.isInteger(written) || written < 0 || written > length)
                            throw error('invalid-runtime', 'SDL stream returned an invalid write count');
                        offset += written; bytesWritten += written;
                        if (!written) await delay();
                    }
                }).catch(failure => { fail(failure); throw failure; })
                    .finally(() => { queuedBytes -= bytes.length; });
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
                if (!terminal()) abort();
                shutdown();
                runtime = null;
                state = 'disposed';
                return chain;
            }
        };
        return stream;
    } catch (failure) {
        fail(failure);
        throw problem || failure;
    }
}
