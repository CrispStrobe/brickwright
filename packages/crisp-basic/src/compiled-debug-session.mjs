// SPDX-License-Identifier: BSD-3-Clause
// Owned, bounded POSIX process transport for compiled debug protocol v1.
import {spawn} from 'node:child_process';
import {encodeDebugCommand, parseDebugEvent, validateBreakpoints, validateDebugArrayIndices,
    MAX_DEBUG_COMMAND_BYTES} from './debug-protocol.mjs';

const MAX_BYTES = 64 * 1024 * 1024;
export const DEFAULT_DEBUG_PAGE_CELLS = 16;
export const MAX_DEBUG_PAGE_CELLS = 64;

function nextArrayIndices(indices, upperBounds) {
    const next = indices.slice();
    for (let axis = next.length - 1; axis >= 0; axis--) {
        if (next[axis] < upperBounds[axis]) {
            next[axis]++;
            return next;
        }
        next[axis] = 0;
    }
    return null;
}

function integer(value, name, min, max) {
    if (!Number.isSafeInteger(value) || value < min || value > max)
        throw new RangeError(`${name} must be an integer from ${min} to ${max}`);
}
function cancelled() {
    return Object.assign(new Error('Compiled debug session was terminated'), {name: 'AbortError'});
}

/** Paused commands require an observed stop. Pause is cooperative at statement
 * hooks. Completion always includes owned-process cleanup and reaping.
 * Numeric snapshots are decimal strings, preserving int64 and real precision. */
export function createCompiledDebugSession(executable, {
    args = [], cwd, env = {}, input = '', timeoutMs = 15000,
    maxOutputBytes = 1 << 20, maxEventBytes = 1 << 20
} = {}) {
    if (process.platform === 'win32')
        throw new Error('Compiled debug sessions require a POSIX host; Windows CRT pipe inheritance is not supported');
    if (typeof executable !== 'string' || !executable || executable.includes('\0'))
        throw new TypeError('executable must be a nonempty path string without NUL');
    if (!Array.isArray(args) || args.some(arg => typeof arg !== 'string' || arg.includes('\0')))
        throw new TypeError('args must be an array of strings without NUL');
    if (!env || typeof env !== 'object' || Array.isArray(env)) throw new TypeError('env must be an object');
    integer(timeoutMs, 'timeoutMs', 1, 0x7fffffff);
    integer(maxOutputBytes, 'maxOutputBytes', 0, MAX_BYTES);
    integer(maxEventBytes, 'maxEventBytes', 1, MAX_BYTES);
    if (typeof input !== 'string' && !(input instanceof Uint8Array))
        throw new TypeError('input must be a Latin-1 string or Uint8Array');
    if (input.length > 16 * 1024 * 1024) throw new RangeError('input exceeds 16 MiB');
    if (typeof input === 'string' && /[^\u0000-\u00ff]/u.test(input))
        throw new TypeError('input contains characters outside Latin-1');

    const child = spawn(executable, args.slice(), {cwd, shell: false, detached: true,
        env: {...process.env, ...env, CRISPBASIC_DBG_EVT_FD: '3', CRISPBASIC_DBG_CMD_FD: '4'},
        stdio: ['pipe', 'pipe', 'pipe', 'pipe', 'pipe']});
    const stdoutChunks = [], stderrChunks = [];
    let outputBytes = 0, eventBuffer = Buffer.alloc(0), commandWrites = 0;
    let state = 'starting', failure = null, closed = false, terminated = false;
    let pendingStop = null, stopWaiter = null, inspectionWaiter = null, killTimer;
    let pauseRequested = false, readingPage = false;
    let resolveExit, rejectExit;
    const exitPromise = new Promise((resolve, reject) => { resolveExit = resolve; rejectExit = reject; });
    // A caller can await the first stop before deciding to await completion.
    // Observe an early spawn/protocol failure without altering its rejection.
    exitPromise.catch(() => {});

    function rejectWaiters(error) {
        stopWaiter?.reject(error); stopWaiter = null;
        inspectionWaiter?.reject(error); inspectionWaiter = null;
        pendingStop = null;
    }
    function killOwnedGroup() {
        if (!child.pid) return;
        try { process.kill(-child.pid, 'SIGKILL'); }
        catch { try { child.kill('SIGKILL'); } catch {} }
    }
    function fail(error) {
        if (failure || closed) return;
        failure = error instanceof Error ? error : new Error(String(error));
        state = 'failed';
        rejectWaiters(failure);
        child.stdin.destroy(); child.stdio[4].destroy();
        killOwnedGroup();
    }
    const timer = setTimeout(() => fail(new Error(`Compiled debug session timed out after ${timeoutMs} ms`)), timeoutMs);
    // The program may close fd 4 and exit between continue and the next hook.
    // A late pause leaves its real completion (or the existing deadline) in charge.
    function commandPipeClosed(error) {
        return ['EPIPE', 'ECONNRESET', 'ERR_STREAM_DESTROYED'].includes(error.code);
    }
    function writeCommand(cmd, command) {
        if (closed || failure) throw failure || new Error('Debug session already exited');
        if (Buffer.byteLength(command) >= MAX_DEBUG_COMMAND_BYTES || commandWrites >= 64)
            throw new RangeError('Debug command queue limit exceeded');
        commandWrites++;
        child.stdio[4].write(command, error => {
            commandWrites--;
            if (error && !terminated && !closed && !(cmd === 'pause' && commandPipeClosed(error))) fail(error);
        });
    }
    function send(cmd, payload) {
        writeCommand(cmd, encodeDebugCommand(cmd, payload));
    }
    function stopped(insidePage = false) {
        if (closed || failure) throw failure || new Error('Debug session already exited');
        if (state !== 'stopped' || terminated) throw new Error('Debug command requires a stopped session');
        if (inspectionWaiter || (readingPage && !insidePage)) throw new Error('A debug inspection is already pending');
    }
    function requestInspection(cmd, eventType, resultKey, payload, insidePage = false) {
        stopped(insidePage);
        const command = encodeDebugCommand(cmd, payload);
        // Array subscripts can be accessor properties that issue another command.
        stopped(insidePage);
        return new Promise((resolve, reject) => {
            writeCommand(cmd, command);
            inspectionWaiter = {resolve, reject, eventType, resultKey};
        });
    }
    async function readArrayPage(name, startIndices, limit) {
        readingPage = true;
        try {
            const upperBounds = await requestInspection('inspectArray', 'array', 'upperBounds', {name}, true);
            if (!upperBounds) return null;
            let indices = startIndices ?? Array(upperBounds.length).fill(0);
            if (indices.length !== upperBounds.length || indices.some((index, axis) => index > upperBounds[axis]))
                return null;
            const cells = [];
            let valueBytes = 0;
            while (indices && cells.length < limit) {
                const value = await requestInspection('inspectElement', 'arrayElement', 'value', {name, indices}, true);
                const bytes = Buffer.byteLength(JSON.stringify(value));
                if (bytes > maxEventBytes - valueBytes) break;
                valueBytes += bytes;
                cells.push({indices, value});
                indices = nextArrayIndices(indices, upperBounds);
            }
            return {upperBounds, cells, nextIndices: indices};
        } finally {
            readingPage = false;
        }
    }
    function waitForStop() {
        if (failure || terminated || closed)
            return Promise.reject(failure || (terminated ? cancelled() : new Error('Debug session already exited')));
        if (pendingStop) {
            const event = pendingStop; pendingStop = null;
            return Promise.resolve(event);
        }
        if (stopWaiter) return Promise.reject(new Error('A stop waiter is already pending'));
        if (state === 'stopped') return Promise.reject(new Error('Consume a new stop after resuming execution'));
        return new Promise((resolve, reject) => { stopWaiter = {resolve, reject}; });
    }
    function resume(command) {
        stopped(); send(command); pendingStop = null; state = 'running';
    }
    function acceptEvent(event) {
        if (terminated || failure) return;
        if (event.event === 'stopped') {
            if (!['starting', 'running'].includes(state)) throw new Error('Unexpected duplicate debug stop');
            if ((state === 'starting') !== (event.reason === 'entry'))
                throw new Error('Unexpected debug entry event');
            if (event.reason === 'pause' && !pauseRequested) throw new Error('Unsolicited debug pause');
            pauseRequested = false;
            state = 'stopped';
            if (stopWaiter) { const waiter = stopWaiter; stopWaiter = null; waiter.resolve(event); }
            else pendingStop = event;
        } else {
            if (state !== 'stopped' || !inspectionWaiter) throw new Error('Unsolicited debug variable snapshot');
            if (event.event !== inspectionWaiter.eventType) throw new Error('Unexpected debug inspection response');
            const waiter = inspectionWaiter;
            inspectionWaiter = null;
            waiter.resolve(event[waiter.resultKey]);
        }
    }
    function collect(chunk, chunks) {
        if (failure) return;
        if (chunk.length > maxOutputBytes - outputBytes) {
            fail(new Error(`Compiled debug output exceeded ${maxOutputBytes} bytes`)); return;
        }
        outputBytes += chunk.length; chunks.push(chunk);
    }
    child.stdout.on('data', chunk => collect(chunk, stdoutChunks));
    child.stderr.on('data', chunk => collect(chunk, stderrChunks));
    child.stdio[3].on('data', chunk => {
        if (failure || terminated) return;
        try {
            let offset = 0;
            while (offset < chunk.length) {
                const newline = chunk.indexOf(10, offset);
                const end = newline < 0 ? chunk.length : newline;
                const part = chunk.subarray(offset, end);
                if (part.length > maxEventBytes - eventBuffer.length)
                    throw new Error(`Debug event exceeded ${maxEventBytes} bytes`);
                eventBuffer = Buffer.concat([eventBuffer, part]);
                if (newline < 0) break;
                // Runtime events use ASCII with JSON escapes for BASIC bytes.
                if (eventBuffer.some(byte => byte < 32 || byte > 126)) throw new Error('Non-ASCII debug event');
                acceptEvent(parseDebugEvent(eventBuffer.toString('ascii')));
                eventBuffer = Buffer.alloc(0);
                offset = newline + 1;
            }
        } catch (error) { fail(error); }
    });
    for (const stream of child.stdio) stream.on('error', error => {
        if (stream === child.stdio[4] && pauseRequested && commandPipeClosed(error)) return;
        if (!terminated && !closed && (stream !== child.stdin || error.code !== 'EPIPE')) fail(error);
    });
    child.on('error', fail);
    // The leader may exit successfully while a helper survives without holding
    // our pipes, or while keeping 'close' pending through inherited descriptors.
    // Normal completion owns the same cleanup responsibility as cancellation.
    child.once('exit', killOwnedGroup);
    child.stdin.end(Buffer.from(input, typeof input === 'string' ? 'latin1' : undefined));
    child.once('close', (exitCode, signal) => {
        if (!failure && !terminated && eventBuffer.length) failure = new Error('Truncated debug event at process exit');
        closed = true; state = 'closed';
        clearTimeout(timer); clearTimeout(killTimer);
        const stdout = Buffer.concat(stdoutChunks), stderr = Buffer.concat(stderrChunks);
        rejectWaiters(failure || (terminated ? cancelled() : new Error(`Debug session exited (code=${exitCode}, signal=${signal})`)));
        if (failure) { failure.stdout = stdout; failure.stderr = stderr; rejectExit(failure); }
        else resolveExit({exitCode, signal, stdout, stderr, terminated});
    });

    return {
        waitForStop,
        setBreakpoints(lines, options = {}) {
            stopped();
            const selected = validateBreakpoints(lines, options);
            const cmd = options.lineKind === 'basic' ? 'setBasicBreakpoints' : 'setBreakpoints';
            stopped();
            send(cmd, {lines: selected});
        },
        step() { resume('step'); return waitForStop(); },
        next() { resume('next'); return waitForStop(); },
        stepOut() { resume('stepOut'); return waitForStop(); },
        continue() { resume('continue'); },
        pause() {
            if (closed || failure) throw failure || new Error('Debug session already exited');
            if (state !== 'running' || terminated) throw new Error('Pause requires a running debug session');
            if (!pauseRequested) {
                send('pause');
                pauseRequested = true;
            }
        },
        inspect() {
            return requestInspection('inspect', 'variables', 'variables');
        },
        inspectField(name, field) {
            return requestInspection('inspectField', 'structField', 'value', {name, field});
        },
        listArrays() {
            return requestInspection('listArrays', 'arrays', 'names');
        },
        inspectElement(name, indices) {
            return requestInspection('inspectElement', 'arrayElement', 'value', {name, indices});
        },
        inspectArray(name) {
            return requestInspection('inspectArray', 'array', 'upperBounds', {name});
        },
        inspectArrayPage(name, startIndices = null, limit = DEFAULT_DEBUG_PAGE_CELLS) {
            stopped();
            integer(limit, 'page cell count', 1, MAX_DEBUG_PAGE_CELLS);
            const cursor = startIndices === null ? null : validateDebugArrayIndices(startIndices);
            encodeDebugCommand('inspectElement', {name, indices: cursor ?? [0]});
            // A caller-supplied index getter may itself have started another command.
            stopped();
            return readArrayPage(name, cursor, limit);
        },
        terminate() {
            if (!closed && !terminated && !failure) {
                terminated = true; rejectWaiters(cancelled());
                try { send('terminate'); } catch { killOwnedGroup(); }
                // Cooperate at a statement boundary/pause, then bound cancellation
                // even for a blocking operation or an empty infinite loop.
                killTimer = setTimeout(killOwnedGroup, 100);
            }
            return exitPromise;
        },
        waitForExit() { return exitPromise; },
        async dispose() {
            if (!closed) {
                terminated = true; rejectWaiters(cancelled()); killOwnedGroup();
                try { await exitPromise; } catch {}
            }
        }
    };
}
