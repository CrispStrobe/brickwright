// SPDX-License-Identifier: BSD-3-Clause
// Native pipe transport for independent compiled programs. Output and request
// pipes have no shared delivery order: every request carries a stdout watermark.
import {spawn} from 'node:child_process';
import {
    DEFAULT_GRAPHICS_REQUESTS, MAX_GRAPHICS_REQUESTS, MAX_GRAPHICS_TEXT_BYTES,
    graphicsOperation, graphicsArgumentByteLength, graphicsArguments, graphicsValues
} from './graphics-protocol.mjs';

const REQUEST_MAGIC = 0x32474243; // little-endian "CBG2"
const RESPONSE_MAGIC = 0x32524243; // little-endian "CBR2"
const HEADER_BYTES = 28;
const MAX_PACKET_BYTES = HEADER_BYTES + MAX_GRAPHICS_TEXT_BYTES;
const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;
const MAX_GRAPHICS_BYTES = 64 * 1024 * 1024;

function integer(value, name, min, max) {
    if (!Number.isSafeInteger(value) || value < min || value > max)
        throw new RangeError(`${name} must be an integer from ${min} to ${max}`);
    return value;
}
function asError(error) {
    const result = new Error(error instanceof Error ? error.message : String(error), {cause: error});
    if (error instanceof Error) result.name = error.name;
    return result;
}
function abortError(message = 'Compiled native graphics execution was cancelled') {
    return Object.assign(new Error(message), {name: 'AbortError'});
}
function response(status, results) {
    const out = Buffer.alloc(12 + results.length * 4);
    out.writeUInt32LE(RESPONSE_MAGIC, 0);
    out.writeInt32LE(status, 4);
    out.writeInt32LE(results.length, 8);
    results.forEach((value, i) => out.writeInt32LE(value, 12 + i * 4));
    return out;
}

/** Execute a native program with fd 3 requests and fd 4 responses.
 * provider.onOutput(bytes, {signal}) is optional and may be asynchronous.
 * provider.request(operation, args, {signal, resultCount, rawPayload,
 * stdoutSoFar}) must return exact signed-i32 results (Array or Int32Array),
 * or {status, results}. An optional provider.eventPendingPath names the
 * renderer-owned one-byte notification file for event-enabled programs.
 * WIDTH arguments are owned Uint8Array bytes.
 * maxGraphicsBytes bounds cumulative request headers and payloads retained in
 * the operation trace; maxGraphicsRequests independently bounds record count.
 *
 * Completion includes all output callbacks and reaping the child. Failure
 * aborts provider callbacks, kills the owned POSIX process group and reaps the
 * child, even if a callback ignores cancellation or an inherited-pipe helper
 * outlives the original process. Windows terminates the executable and
 * closes its pipes; the renderer launcher separately owns its own Job Object. The caller owns provider.close()/dispose(). */
export async function runCompiledNativeGraphics(executable, {
    args = [], cwd, env = {}, input = '', provider, signal,
    timeoutMs = 15000, maxOutputBytes = 1 << 20,
    maxGraphicsRequests = DEFAULT_GRAPHICS_REQUESTS, maxGraphicsBytes = 16 * 1024 * 1024
} = {}) {
    const windows = process.platform === 'win32';
    if (typeof executable !== 'string' || !executable || executable.includes('\0'))
        throw new TypeError('executable must be a nonempty path string');
    if (!Array.isArray(args) || args.some(arg => typeof arg !== 'string' || arg.includes('\0')))
        throw new TypeError('args must be an array of strings without NUL');
    if (!provider || typeof provider.request !== 'function')
        throw new TypeError('runCompiledNativeGraphics requires a provider with a request() method');
    if (provider.onOutput !== undefined && typeof provider.onOutput !== 'function')
        throw new TypeError('provider.onOutput must be a function');
    integer(timeoutMs, 'timeoutMs', 1, 0x7fffffff);
    integer(maxOutputBytes, 'maxOutputBytes', 0, MAX_OUTPUT_BYTES);
    integer(maxGraphicsRequests, 'maxGraphicsRequests', 1, MAX_GRAPHICS_REQUESTS);
    integer(maxGraphicsBytes, 'maxGraphicsBytes', 1, MAX_GRAPHICS_BYTES);
    if (signal !== undefined && (typeof signal?.aborted !== 'boolean' ||
        typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function'))
        throw new TypeError('signal must be an AbortSignal');
    if (signal?.aborted) throw abortError();
    if (typeof input !== 'string' && !(input instanceof Uint8Array))
        throw new TypeError('input must be a Latin-1 string or Uint8Array');
    if (input.length > 16 * 1024 * 1024) throw new RangeError('input exceeds 16 MiB');
    if (typeof input === 'string' && /[^\u0000-\u00ff]/u.test(input))
        throw new TypeError('input contains characters outside Latin-1');
    const stdinBytes = Buffer.from(input, typeof input === 'string' ? 'latin1' : undefined);

    return new Promise((resolve, reject) => {
        const controller = new AbortController();
        const child = spawn(executable, args.slice(), {cwd, shell: false, detached: !windows, windowsHide: true,
            env: {...process.env, ...env, CRISPBASIC_GFX_REQ_FD: '3', CRISPBASIC_GFX_RES_FD: '4',
                CRISPBASIC_GFX_EVENT_FILE: provider.eventPendingPath ?? '',
                CRISPBASIC_GFX_WIDE_TEXT: provider.wideHostText === true ? '1' : ''},
            stdio: ['pipe', 'pipe', 'pipe', 'pipe', 'pipe']});
        const stdoutChunks = [], stderrChunks = [], requests = [];
        let stdoutBytes = 0, stderrBytes = 0, processedBytes = 0, lastWatermark = 0, graphicsBytes = 0;
        let outputQueue = Promise.resolve(), reqBuffer = Buffer.alloc(0), active = null;
        let outputWake = null, stdoutEnded = false, requestsEnded = false;
        let failure = null, closed = false, settled = false, exitCode = null, exitSignal = null;
        const abort = () => fail(abortError());
        const timer = setTimeout(() => fail(new Error(`Compiled native graphics process timed out after ${timeoutMs} ms`)), timeoutMs);

        function cleanup() {
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
        }
        function fail(error) {
            if (failure || settled) return;
            failure = asError(error);
            controller.abort(failure);
            outputWake?.();
            child.stdin.destroy();
            child.stdio[4].destroy();
            // Descendants can inherit stdout, stderr or fd 3 and keep the
            // child's 'close' event pending even after its own exit. Own the
            // POSIX group and signal it regardless of the leader's state.
            // A spawn failure has no pid; a group already gone is harmless.
            if (child.pid) {
                if (windows) child.kill('SIGKILL');
                else {
                    try { process.kill(-child.pid, 'SIGKILL'); }
                    catch { child.kill('SIGKILL'); }
                }
            }
            if (windows) {
                // Inherited handles can outlive the executable. Close our
                // ends so cancellation still settles when the child is reaped.
                child.stdout.destroy();
                child.stderr.destroy();
                child.stdio[3].destroy();
            }
            finish();
        }
        function finish() {
            if (!closed || settled) return;
            if (failure) {
                settled = true; cleanup();
                // Keep bounded, immutable execution evidence on host failures.
                failure.stdout = Buffer.concat(stdoutChunks);
                failure.stderr = Buffer.concat(stderrChunks);
                failure.requests = requests;
                reject(failure);
                return;
            }
            if (reqBuffer.length || (active && !active.replyStarted)) {
                fail(new Error('Compiled native graphics process exited with an unfinished graphics request'));
                return;
            }
            // A fast program may consume its final reply and exit before the
            // host's asynchronous write callback runs. Let that callback settle
            // the request; an already sent reply is not an unfinished query.
            if (active) return;
            outputQueue.then(() => {
                if (settled) return;
                if (failure) { finish(); return; }
                settled = true; cleanup();
                resolve({exitCode, signal: exitSignal, stdout: Buffer.concat(stdoutChunks),
                    stderr: Buffer.concat(stderrChunks), requests});
            }, fail);
        }
        // A provider that ignores its signal cannot keep the host alive after
        // cancellation. Rejections from its later completion remain observed.
        async function cancellable(action) {
            if (controller.signal.aborted) throw failure || abortError();
            let stop;
            const aborted = new Promise((_, no) => {
                stop = () => no(failure || abortError());
                controller.signal.addEventListener('abort', stop, {once: true});
            });
            try { return await Promise.race([Promise.resolve().then(() => {
                if (controller.signal.aborted) throw failure || abortError();
                return action();
            }), aborted]); }
            finally { controller.signal.removeEventListener('abort', stop); }
        }
        async function outputThrough(boundary) {
            while (stdoutBytes < boundary) {
                if (stdoutEnded) throw new Error('Native graphics request watermark exceeds the completed stdout stream');
                await cancellable(() => new Promise(yes => { outputWake = yes; }));
                outputWake = null;
            }
            // Compiled requests are synchronous. Extra bytes before a reply
            // violate the watermark and must not reach the renderer first.
            if (stdoutBytes !== boundary)
                throw new Error('Native graphics request watermark does not match preceding stdout');
            await cancellable(() => outputQueue);
            if (processedBytes !== boundary)
                throw new Error('Native graphics output callbacks did not reach the request watermark');
        }
        async function handlePacket(packet) {
            const {operation, resultCount, payload, watermark, shape} = packet;
            await outputThrough(watermark);
            const args = graphicsArguments(operation, shape.argumentType === 'bytes' ?
                payload : Array.from({length: shape.argumentsCount}, (_, i) => payload.readInt32LE(i * 4)));
            const record = {operation, args: args.slice(), resultCount, stdoutBytes: watermark};
            const context = {signal: controller.signal, resultCount, rawPayload: Buffer.from(payload),
                get stdoutSoFar() { return Buffer.concat(stdoutChunks, watermark); }};
            const reply = await cancellable(() => provider.request(operation, args, context));
            let status = 0, results;
            if (Array.isArray(reply) || reply instanceof Int32Array) results = graphicsValues(reply, resultCount, 'graphics results');
            else if (reply && typeof reply === 'object') {
                status = reply.status ?? 0;
                integer(status, 'graphics response status', -2147483648, 2147483647);
                results = graphicsValues(status === 0 ? reply.results : (reply.results ?? []),
                    status === 0 ? resultCount : 0, 'graphics results');
            } else throw new TypeError('graphics provider must return results or an explicit response object');
            record.status = status; record.results = results.slice(); requests.push(record);
            active.replyStarted = true;
            await cancellable(() => new Promise((yes, no) => {
                child.stdio[4].write(response(status, results), error => error ? no(error) : yes());
            }));
        }
        function drainRequests() {
            if (failure || settled || active) return;
            try {
                if (reqBuffer.length < HEADER_BYTES) {
                    if (requestsEnded && reqBuffer.length) throw new Error('Truncated native graphics request header');
                    return;
                }
                if (reqBuffer.readUInt32LE(0) !== REQUEST_MAGIC)
                    throw new Error('Invalid native graphics request magic or unsupported transport version');
                const operation = reqBuffer.readInt32LE(4), argCount = reqBuffer.readInt32LE(8),
                    resultCount = reqBuffer.readInt32LE(12), payloadBytes = reqBuffer.readInt32LE(16);
                const shape = graphicsOperation(operation);
                if (payloadBytes !== graphicsArgumentByteLength(operation, argCount) || resultCount !== shape.resultsCount)
                    throw new Error('Invalid native graphics packet arity or payload length');
                const rawWatermark = reqBuffer.readBigUInt64LE(20);
                if (rawWatermark > BigInt(maxOutputBytes) || rawWatermark < BigInt(lastWatermark))
                    throw new Error('Native graphics request watermark is out of bounds or regresses');
                if (reqBuffer.length < HEADER_BYTES + payloadBytes) {
                    if (requestsEnded) throw new Error('Truncated native graphics request payload');
                    return;
                }
                if (requests.length >= maxGraphicsRequests)
                    throw new Error(`Compiled native graphics exceeded ${maxGraphicsRequests} requests`);
                // Queue bounds cover only outstanding work. Retaining every
                // completed WIDTH payload must not grow to many GiB within a
                // finite request count. Charge the header as well so empty
                // queries cannot create uncharged trace records.
                const packetBytes = HEADER_BYTES + payloadBytes;
                if (packetBytes > maxGraphicsBytes - graphicsBytes)
                    throw new Error(`Compiled native graphics exceeded ${maxGraphicsBytes} graphics request bytes`);
                graphicsBytes += packetBytes;
                const payload = Buffer.from(reqBuffer.subarray(HEADER_BYTES, HEADER_BYTES + payloadBytes));
                reqBuffer = reqBuffer.subarray(HEADER_BYTES + payloadBytes);
                if (reqBuffer.length) throw new Error('Overlapping native graphics requests are not allowed');
                lastWatermark = Number(rawWatermark);
                active = {operation, resultCount, payload, watermark: lastWatermark, shape, replyStarted: false};
                handlePacket(active).then(() => {
                    active = null;
                    if (failure || settled) return;
                    drainRequests(); finish();
                }, fail);
            } catch (error) { fail(error); }
        }
        child.on('error', fail);
        for (const stream of [child.stdout, child.stderr, child.stdio[3], child.stdio[4]]) stream.on('error', fail);
        // Closing stdin early is normal for a program that does not read all
        // finite supplied input. Other stdio errors remain host failures.
        child.stdin.on('error', error => { if (error.code !== 'EPIPE' && error.code !== 'ERR_STREAM_DESTROYED') fail(error); });
        child.stdout.on('data', chunk => {
            if (failure || settled) return;
            if (chunk.length > maxOutputBytes - stdoutBytes - stderrBytes) {
                fail(new Error(`Compiled native graphics output exceeded ${maxOutputBytes} bytes`)); return;
            }
            if (active && !active.replyStarted && stdoutBytes + chunk.length > active.watermark) {
                fail(new Error('Native graphics stdout advanced beyond a pending request watermark')); return;
            }
            stdoutBytes += chunk.length;
            const snapshot = Buffer.from(chunk); stdoutChunks.push(snapshot);
            outputQueue = outputQueue.then(async () => {
                if (failure || settled) return;
                if (provider.onOutput) await cancellable(() => provider.onOutput(Buffer.from(snapshot), {signal: controller.signal}));
                processedBytes += snapshot.length;
            }).catch(fail);
            outputWake?.();
        });
        child.stdout.on('end', () => { stdoutEnded = true; outputWake?.(); });
        child.stderr.on('data', chunk => {
            if (failure || settled) return;
            if (chunk.length > maxOutputBytes - stdoutBytes - stderrBytes) {
                fail(new Error(`Compiled native graphics output exceeded ${maxOutputBytes} bytes`)); return;
            }
            stderrBytes += chunk.length; stderrChunks.push(Buffer.from(chunk));
        });
        child.stdio[3].on('data', chunk => {
            if (failure || settled) return;
            if (active && !active.replyStarted) {
                fail(new Error('Overlapping native graphics requests are not allowed')); return;
            }
            // One outstanding request plus one bounded delivery chunk. Never
            // buffer an unbounded producer while an asynchronous provider waits.
            if (reqBuffer.length + chunk.length > MAX_PACKET_BYTES * 2) {
                fail(new Error('Native graphics request queue exceeded its bounded packet capacity')); return;
            }
            reqBuffer = reqBuffer.length ? Buffer.concat([reqBuffer, chunk]) : Buffer.from(chunk);
            drainRequests();
        });
        child.stdio[3].on('end', () => { requestsEnded = true; drainRequests(); });
        child.once('close', (code, signal_) => {
            closed = true; exitCode = code; exitSignal = signal_;
            finish();
        });
        signal?.addEventListener('abort', abort, {once: true});
        if (signal?.aborted) abort();
        else child.stdin.end(stdinBytes);
    });
}
