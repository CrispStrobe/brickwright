// SPDX-License-Identifier: BSD-3-Clause
// Original renderer glue. User programs remain independently compiled code.
import {spawn, execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, mkdir, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {bundleSDL} from './bundle-sdl.mjs';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';
import {graphicsArguments, graphicsOperation, graphicsValues, GRAPHICS_ABI_REVISION,
    DEFAULT_GRAPHICS_REQUESTS, MAX_GRAPHICS_REQUESTS} from './graphics-protocol.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const execFileAsync = promisify(execFile);
const MAGIC = 0x31474243;
const CHUNK_BYTES = 65536;
const optionNames = new Set(['runtimePack', 'target', 'env', 'signal', 'startupTimeoutMs', 'requestTimeoutMs',
    'maxOutputBytes', 'maxRequests', 'maxQueuedBytes']);
const digest = value => createHash('sha256').update(value).digest('hex');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

export class NativeSDLGraphicsError extends Error {
    constructor(code, message) { super(message); this.name = 'NativeSDLGraphicsError'; this.code = code; }
}
const error = (code, message) => new NativeSDLGraphicsError(code, message);

/** Fixed dispatcher, never an evaluator for application text. Files are in the
 * private caller working directory. Every response is CLOSED before its ready
 * sequence is published. Only one request is outstanding; atomic rename
 * publishes complete requests and monotonically increasing identities prevent
 * an old response from satisfying a new operation.
 */
export function nativeSDLGraphicsSource() {
    return `DIM a%(13),r%(2)
seq%=0:op%=0
ON ERROR PROCfailed:QUIT 70
PROCrespond(0,0,0,"")
REPEAT
f%=OPENIN("request.bin")
IF f%=0 THEN
WAIT 1
ELSE
m%=FNword(f%)
s%=FNword(f%)
IF m%<>&31474243 THEN ERROR 254,"Invalid graphics request magic"
IF s%<>seq%+1 THEN
CLOSE#f%
WAIT 1
ELSE
seq%=s%
op%=FNword(f%)
n%=FNword(f%)
IF n%<0 OR n%>65536 OR EXT#f%<>16+n% THEN ERROR 254,"Invalid graphics request size"
rc%=0
IF op%=0 THEN
IF n%>0 THEN
FOR i%=1 TO n%
VDU BGET#f%
NEXT
ENDIF
ELSE
IF op%=16 THEN
text$=STRING$(n%,CHR$0)
IF n%>0 THEN
FOR i%=1 TO n%
MID$(text$,i%,1)=CHR$(BGET#f%)
NEXT
ENDIF
ELSE
IF n%>56 OR (n% AND 3)<>0 THEN ERROR 254,"Invalid graphics integer payload"
IF n%>0 THEN
FOR i%=0 TO n%DIV4-1
a%(i%)=FNword(f%)
NEXT
ENDIF
ENDIF
ENDIF
CLOSE#f%
IF op%>0 AND op%<>1 AND op%<>2 AND op%<>5 AND op%<>12 AND op%<>13 AND op%<>14 AND op%<>15 THEN SYS "getcsr",0,0
CASE op% OF
WHEN -1,0
WHEN 1:r%(0)=POINT(a%(0),a%(1)):rc%=1
WHEN 2:r%(0)=TINT(a%(0),a%(1)):rc%=1
WHEN 3:r%(0)=INKEY(a%(0)):rc%=1
WHEN 4:r%(0)=GET:rc%=1
WHEN 5:MOUSE r%(0),r%(1),r%(2):rc%=3
WHEN 6
IF a%(0)<0 THEN
WAIT
ELSE
WAIT a%(0)
ENDIF
WHEN 7:SOUND a%(0),a%(1),a%(2),a%(3)
WHEN 8:ENVELOPE a%(0),a%(1),a%(2),a%(3),a%(4),a%(5),a%(6),a%(7),a%(8),a%(9),a%(10),a%(11),a%(12),a%(13)
WHEN 9:SOUND OFF
WHEN 10:MOUSE ON a%(0)
WHEN 11:MOUSE OFF
WHEN 12:MOUSE TO a%(0),a%(1)
WHEN 13:r%(0)=POS:rc%=1
WHEN 14:r%(0)=VPOS:rc%=1
WHEN 15:r%(0)=GET(a%(0),a%(1)):rc%=1
WHEN 16:r%(0)=WIDTH(text$):rc%=1
OTHERWISE:ERROR 254,"Unknown graphics operation"
ENDCASE
PROCrespond(seq%,0,rc%,"")
ENDIF
ENDIF
UNTIL op%=-1
QUIT
DEF FNword(f%)
LOCAL v%,j%
v%=0
FOR j%=0 TO 3
IF EOF#f% THEN ERROR 254,"Short graphics request"
v%=v% OR (BGET#f% << (j%*8))
NEXT
=v%
DEF PROCword(f%,v%)
LOCAL j%
FOR j%=0 TO 3
BPUT#f%,(v% >> (j%*8)) AND 255
NEXT
ENDPROC
DEF PROCrespond(sequence%,code%,count%,message$)
LOCAL out%,j%
out%=OPENOUT("response.bin")
PROCword(out%,&31474243)
PROCword(out%,sequence%)
PROCword(out%,code%)
PROCword(out%,count%)
IF count%>0 THEN
FOR j%=0 TO count%-1
PROCword(out%,r%(j%))
NEXT
ENDIF
IF LEN(message$)>0 THEN
FOR j%=1 TO LEN(message$)
BPUT#out%,ASC(MID$(message$,j%,1))
NEXT
ENDIF
CLOSE#out%
out%=OPENOUT("ready.bin")
PROCword(out%,sequence%)
CLOSE#out%
ENDPROC
DEF PROCfailed
LOCAL code%,message$
code%=ERR:message$=LEFT$(REPORT$,1024)
ON ERROR OFF
CLOSE#0
PROCrespond(seq%,code%,0,message$)
ENDPROC
`;
}

function bounded(value, fallback, maximum, name) {
    const result = value === undefined ? fallback : value;
    if (!Number.isSafeInteger(result) || result < 1 || result > maximum)
        throw new RangeError(`${name} must be an integer from 1 to ${maximum}`);
    return result;
}
function validSignal(signal) {
    if (signal !== undefined && (!(signal instanceof AbortSignal))) throw new TypeError('signal must be an AbortSignal');
}

/** Start one pinned full native SDL renderer for a compiled application's VDU
 * bytes and ABI requests. The existing bundler validates all runtime hashes and
 * native binary identities; its private snapshot is what actually executes.
 * Linux and macOS only. Native Windows descriptor transport is not qualified.
 * startupTimeoutMs bounds renderer readiness and archive extraction. Runtime
 * verification/packaging and local ad-hoc macOS signing precede that wait.
 */
export async function createNativeSDLGraphics(options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('options must be an object');
    for (const name of Object.keys(options)) if (!optionNames.has(name)) throw new TypeError(`Unknown native SDL graphics option: ${name}`);
    const {runtimePack, target = hostSDLTarget(), env = {}, signal} = options;
    const configuration = sdlNativeTarget(target);
    if (!['linux', 'darwin'].includes(process.platform) || target !== hostSDLTarget())
        throw error('unsupported-host', 'Native SDL graphics requires a matching Linux or macOS runtime');
    if (!env || typeof env !== 'object' || Array.isArray(env) || Object.entries(env).some(([key, value]) =>
        !key || key.includes('=') || key.includes('\0') || typeof value !== 'string' || value.includes('\0')))
        throw new TypeError('env must contain string environment values without NUL');
    validSignal(signal);
    if (signal?.aborted) throw error('aborted', 'Native SDL graphics startup was cancelled');
    const startupTimeoutMs = bounded(options.startupTimeoutMs, 10000, 300000, 'startupTimeoutMs');
    const requestTimeoutMs = bounded(options.requestTimeoutMs, 10000, 3600000, 'requestTimeoutMs');
    const maxOutputBytes = bounded(options.maxOutputBytes, 16 * 1024 * 1024, 256 * 1024 * 1024, 'maxOutputBytes');
    const maxRequests = bounded(options.maxRequests, DEFAULT_GRAPHICS_REQUESTS, MAX_GRAPHICS_REQUESTS, 'maxRequests');
    const maxQueuedBytes = bounded(options.maxQueuedBytes, 1024 * 1024, 16 * 1024 * 1024, 'maxQueuedBytes');
    const pack = resolve(runtimePack ?? join(root, '.build/sdl/native', target, 'runtime'));
    const [packReceipt, lock] = await Promise.all([
        readFile(join(pack, 'runtime.json'), 'utf8').then(JSON.parse),
        readFile(join(root, 'sdl/upstream.lock.json'), 'utf8').then(JSON.parse)
    ]);
    if (packReceipt.upstreamCommit !== lock.bbcSDL.commit)
        throw error('runtime-identity', 'Native SDL runtime does not identify the locked upstream commit');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-graphics-'));
    let child, exitResult, failure, closing = false, disposed = false, killTimer, closingPromise, cleanupPromise;
    let sequence = 0, queuedBytes = 0, requests = 0, outputBytes = 0, pending = 0;
    let tail = Promise.resolve(), diagnostics = Buffer.alloc(0);
    let exitPromise;
    const kill = signalName => {
        if (!child?.pid || exitResult) return;
        try { process.kill(-child.pid, signalName); }
        catch (cause) { if (cause.code !== 'ESRCH') child.kill(signalName); }
    };
    const fail = cause => {
        if (!failure) failure = cause;
        kill('SIGTERM');
        if (!killTimer && !exitResult) killTimer = setTimeout(() => kill('SIGKILL'), 250);
    };
    const cancelled = () => fail(error('aborted', 'Native SDL graphics was cancelled'));
    const assertLive = () => {
        if (failure) throw failure;
        if (exitResult) throw error('renderer-exit', `Native SDL renderer exited (${exitResult.code ?? exitResult.signal})${diagnostics.length ? ': ' + diagnostics.toString('utf8') : ''}`);
    };
    async function waitResponse(expectedSequence, resultCount, timeoutMs) {
        const deadline = performance.now() + timeoutMs;
        for (;;) {
            if (failure) throw failure;
            // Read the published response before observing exit: errors and
            // graceful QUIT may publish their final reply immediately before exit.
            let ready;
            try { ready = await readFile(join(directory, 'ready.bin')); }
            catch (cause) { if (cause.code !== 'ENOENT') throw cause; }
            if (ready?.length === 4 && ready.readInt32LE() === expectedSequence) {
                const bytes = await readFile(join(directory, 'response.bin'));
                if (bytes.length < 16 || bytes.length > 1040 || bytes.readUInt32LE() !== MAGIC ||
                    bytes.readInt32LE(4) !== expectedSequence) throw error('invalid-response', 'Invalid native SDL response identity');
                const status = bytes.readInt32LE(8), count = bytes.readInt32LE(12);
                if (status !== 0) throw error('renderer-error', `Native SDL request failed with ERR ${status}: ${bytes.subarray(16).toString('latin1')}`);
                if (count !== resultCount || bytes.length !== 16 + count * 4)
                    throw error('invalid-response', 'Invalid native SDL result count');
                return Array.from({length: count}, (_, i) => bytes.readInt32LE(16 + i * 4));
            }
            assertLive();
            if (performance.now() >= deadline) throw error('timeout', `Native SDL renderer did not respond within ${timeoutMs} ms`);
            await delay(5);
        }
    }
    async function exchange(operation, payload, resultCount, requestSignal) {
        assertLive();
        if (requestSignal?.aborted) throw error('aborted', 'Native SDL request was cancelled');
        const abort = () => fail(error('aborted', 'Native SDL request was cancelled'));
        requestSignal?.addEventListener('abort', abort, {once: true});
        try {
            const packet = Buffer.alloc(16 + payload.length);
            packet.writeUInt32LE(MAGIC); packet.writeInt32LE(++sequence, 4);
            packet.writeInt32LE(operation, 8); packet.writeInt32LE(payload.length, 12); payload.copy(packet, 16);
            await writeFile(join(directory, 'request.next'), packet, {mode: 0o600});
            await rename(join(directory, 'request.next'), join(directory, 'request.bin'));
            return await waitResponse(sequence, resultCount, requestTimeoutMs);
        } finally { requestSignal?.removeEventListener('abort', abort); }
    }
    function enqueue(bytes, action, requestSignal, admitted = () => {}) {
        validSignal(requestSignal);
        if (closing || disposed) return Promise.reject(error('closed', 'Native SDL graphics is closed'));
        if (failure) return Promise.reject(failure);
        if (requestSignal?.aborted) return Promise.reject(error('aborted', 'Native SDL request was cancelled'));
        if (queuedBytes + bytes > maxQueuedBytes) return Promise.reject(error('queue-limit', `Native SDL queue exceeds ${maxQueuedBytes} bytes`));
        admitted();
        queuedBytes += bytes; pending++;
        // Cancellation must also release work queued behind a blocked GET.
        const abort = () => fail(error('aborted', 'Native SDL request was cancelled'));
        requestSignal?.addEventListener('abort', abort, {once: true});
        const promise = tail.then(async () => { assertLive(); return action(); }).catch(cause => { fail(cause); throw cause; })
            .finally(() => { queuedBytes -= bytes; pending--; requestSignal?.removeEventListener('abort', abort); });
        tail = promise.catch(() => {});
        return promise;
    }
    function cleanup() {
        if (cleanupPromise) return cleanupPromise;
        cleanupPromise = (async () => {
            disposed = true; signal?.removeEventListener('abort', cancelled);
            if (child) {
                if (!exitResult) {
                    kill('SIGTERM');
                    if (!killTimer) killTimer = setTimeout(() => kill('SIGKILL'), 250);
                }
                await exitPromise;
            }
            clearTimeout(killTimer);
            await tail;
            await rm(directory, {recursive: true, force: true});
        })();
        return cleanupPromise;
    }
    try {
        await mkdir(join(directory, 'extract'));
        const source = nativeSDLGraphicsSource();
        const bundled = await bundleSDL(source, {filename: join(directory, 'renderer.bas'),
            output: join(directory, configuration.platform === 'darwin' ? 'renderer.app.zip' : 'renderer'),
            runtimePack: pack, target, title: 'CrispBASIC compiled graphics',
            // Running a private renderer must never inherit optional public
            // distribution signing/notarization from the caller's environment.
            ...(configuration.platform === 'darwin' ? {macosSigning: {identity: '-'}} : {})});
        if (bundled.metadata.upstreamCommit !== lock.bbcSDL.commit)
            throw error('runtime-identity', 'Bundled native SDL runtime does not identify the locked upstream commit');
        let executable = bundled.path;
        if (configuration.platform === 'darwin') {
            await execFileAsync('/usr/bin/ditto', ['-x', '-k', bundled.path, join(directory, 'app')], {timeout: startupTimeoutMs});
            executable = join(directory, 'app/CrispBASIC.app/Contents/MacOS/launcher');
        }
        if (signal?.aborted) throw error('aborted', 'Native SDL graphics startup was cancelled');
        const childEnv = {...process.env, ...env, TMPDIR: join(directory, 'extract'), CRISP_BASIC_VDU_STDOUT: '0'};
        // A caller's cross-target testing override must not replace the
        // hash-verified native renderer or silently insert another program.
        for (const key of Object.keys(childEnv)) if (key.startsWith('CRISP_BASIC_SDL_RUNNER')) delete childEnv[key];
        child = spawn(executable, [], {cwd: directory, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true});
        exitPromise = new Promise(resolveExit => {
            child.once('error', cause => { fail(cause); });
            child.once('close', (code, signalName) => { exitResult = {code, signal: signalName}; resolveExit(exitResult); });
        });
        const capture = bytes => {
            if (diagnostics.length + bytes.length > 65536) { fail(error('diagnostic-limit', 'Native SDL diagnostics exceed 65536 bytes')); return; }
            diagnostics = Buffer.concat([diagnostics, bytes]);
        };
        child.stdout.on('data', capture); child.stderr.on('data', capture);
        signal?.addEventListener('abort', cancelled, {once: true});
        await waitResponse(0, 0, startupTimeoutMs);
        const receipt = Object.freeze({schemaVersion: 1, provider: 'native-sdl-mailbox', target,
            graphicsHostABI: 1, graphicsRevision: GRAPHICS_ABI_REVISION,
            upstreamCommit: bundled.metadata.upstreamCommit, sourceSha256: bundled.metadata.sourceSha256,
            dispatcherSourceSha256: digest(Buffer.from(source, 'ascii')), bundleSha256: bundled.sha256,
            runtimeFiles: bundled.metadata.runtimeFiles});
        const provider = {
            receipt,
            get pid() { return child.pid; },
            get closed() { return closing || disposed; },
            get stats() { return {requests, outputBytes, queuedBytes, pending, sequence}; },
            onOutput(bytes, {signal: requestSignal} = {}) {
                if (!(bytes instanceof Uint8Array) || (typeof SharedArrayBuffer !== 'undefined' && bytes.buffer instanceof SharedArrayBuffer))
                    return Promise.reject(new TypeError('Native SDL output must be owned Uint8Array bytes'));
                if (outputBytes + bytes.byteLength > maxOutputBytes) return Promise.reject(error('output-limit', `Native SDL output exceeds ${maxOutputBytes} bytes`));
                if (queuedBytes + bytes.byteLength + 16 > maxQueuedBytes)
                    return Promise.reject(error('queue-limit', `Native SDL queue exceeds ${maxQueuedBytes} bytes`));
                const snapshot = Buffer.from(bytes);
                return enqueue(snapshot.length + 16, async () => {
                    for (let offset = 0; offset < snapshot.length; offset += CHUNK_BYTES)
                        await exchange(0, snapshot.subarray(offset, offset + CHUNK_BYTES), 0, requestSignal);
                }, requestSignal, () => { outputBytes += snapshot.length; });
            },
            request(operation, args, {signal: requestSignal} = {}) {
                let values, shape;
                try { shape = graphicsOperation(operation); values = graphicsArguments(operation, args); }
                catch (cause) { return Promise.reject(cause); }
                if (requests >= maxRequests) return Promise.reject(error('request-limit', `Native SDL requests exceed ${maxRequests}`));
                const payload = shape.argumentType === 'bytes' ? Buffer.from(values) : Buffer.alloc(values.length * 4);
                if (shape.argumentType !== 'bytes') values.forEach((value, i) => payload.writeInt32LE(value, i * 4));
                return enqueue(payload.length + 16, async () => graphicsValues(
                    await exchange(operation, payload, shape.resultsCount, requestSignal), shape.resultsCount, 'native SDL results'), requestSignal,
                () => { requests++; });
            },
            close() {
                if (closingPromise) return closingPromise;
                closing = true;
                closingPromise = (async () => {
                    try {
                        await tail;
                        if (!failure && exitResult) throw error('renderer-exit', `Native SDL renderer exited before graceful shutdown (${exitResult.code ?? exitResult.signal})`);
                        if (!failure && !exitResult) {
                            await exchange(-1, Buffer.alloc(0), 0);
                            const deadline = performance.now() + 2000;
                            while (!exitResult && performance.now() < deadline) await delay(5);
                            if (!exitResult) throw error('shutdown-timeout', 'Native SDL renderer did not exit after QUIT');
                            if (exitResult.code !== 0) throw error('renderer-exit', `Native SDL renderer exited (${exitResult.code ?? exitResult.signal})`);
                        }
                        if (failure) throw failure;
                    } finally { await cleanup(); }
                })();
                return closingPromise;
            },
            async dispose() { closing = true; fail(error('disposed', 'Native SDL graphics was disposed')); await cleanup(); }
        };
        return provider;
    } catch (cause) { fail(cause); await cleanup(); throw cause; }
}
