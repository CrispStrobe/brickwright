// SPDX-License-Identifier: BSD-3-Clause
// Adapt the blocking Electron import to the source debugger's request/reply
// interface. Recreate a suspended C stack by replaying in a fresh worker.
// Only the host supplies a compiler and worker. Projects contain neither.
import {createCompiledWasmSession} from '../compiled-wasm-session.mjs';
import {electronReply} from '../compiled-wasm-electron.mjs';
import {checksum, copyStarterData, historyLimit} from './electron-checkpoint.mjs';

const requireValid = ok => {
    if (!ok) throw new Error('Invalid or incompatible compiled Electron checkpoint');
};
const immediate = /^(\s*(?:\d+\s*)?(?:\.\w+\s+)?([a-z]{3})\s*#\s*)(&[0-9a-f]+|\d+)(\s*(?:;.*)?)$/i;
const number = literal => Number(literal.replace('&', '0x'));
const literalByte = text => typeof text === 'string' && /^(?:&[0-9a-f]+|\d+)$/i.test(text) && number(text) <= 255;

function edit(source, next) {
    if (typeof next !== 'string' || next.length > 65536) return;
    const a = source.split('\n'), b = next.split('\n');
    if (a.length !== b.length) return;
    const index = a.findIndex((s, i) => s !== b[i]);
    if (index < 0 || a.some((s, i) => i !== index && s !== b[i])) return;
    const from = immediate.exec(a[index]), to = immediate.exec(b[index]);
    if (!from || !to || from[1] !== to[1] || from[4] !== to[4] ||
        !literalByte(from[3]) || !literalByte(to[3])) return;
    return {old: from[3], reply: {command: 'patch', line: index + 1, mnemonic: from[2].toUpperCase(),
        before: number(from[3]), value: number(to[3])}};
}

// Work backwards from the visible editor listing. The only information a
// project may substitute before compilation is an earlier immediate byte.
function decode(text, source, target) {
    requireValid(typeof text === 'string' && text.length <= historyLimit.chars + 512);
    const record = JSON.parse(text);
    const rows = record?.rows;
    requireValid(record?.format === 'electron-wasm-1' && record.target === target &&
        Array.isArray(rows) && rows.length > 0 && rows.length <= historyLimit.requests &&
        checksum([source, target, rows, record.frame]) === record.check);
    const lines = source.split('\n');
    let limit = historyLimit.events, size = source.length;
    for (let i = rows.length - 1; i >= 0; --i) {
        const row = rows[i];
        requireValid(Array.isArray(row) && row.length === 4);
        const [request, reason, instructions, old] = row;
        requireValid(Number.isInteger(instructions) && instructions >= 0 && instructions <= limit &&
            ['input', 'slice', 'cpu', 'address', 'write', 'patch', 'basic', 'breakpoint'].includes(reason));
        limit = instructions;
        const reply = electronReply(request);
        requireValid(reply.command !== 'inspect');
        if (reply.command === 'patch') {
            requireValid(i > 0 && reason === 'patch' && literalByte(old));
            const index = reply.line - 1, match = immediate.exec(lines[index]);
            requireValid(match && match[2].toUpperCase() === reply.mnemonic && literalByte(match[3]) &&
                number(match[3]) === reply.value && number(old) === reply.before);
            size += old.length - match[3].length;
            requireValid(size <= 65536);
            lines[index] = match[1] + old + match[4];
        } else requireValid(old === null && reason !== 'patch');
    }
    return {original: lines.join('\n'), rows, frame: record.frame};
}

// A worker can wait a long time for its user. Bound each active request,
// including a whole replay, independently of time spent at the controls.
function launch(bytes, starterData, mixedDebug) {
    const session = createCompiledWasmSession({timeoutMs: 0x7fffffff});
    let send, pending, text = '';
    const receive = () => new Promise((resolve, reject) => { pending = {resolve, reject}; });
    const entry = receive();
    session.run(bytes, {assembler: 'nmos6502', machine: 'electron', starterData, mixedDebug,
        onStdout(chunk) {
            for (let i = 0; i < chunk.length; i += 8192)
                text += String.fromCharCode(...chunk.subarray(i, i + 8192));
        },
        onElectronStop(frame) {
            return new Promise(resolve => {
                send = resolve;
                pending.resolve({...frame, text});
            });
        }
    }).then(result => {
        if (result.exitCode) pending.reject(new Error(new TextDecoder().decode(result.stderr) ||
            'Compiled BASIC exited with code ' + result.exitCode));
        else pending.resolve({...result, reason: 'end'});
    }, error => pending.reject(error));
    return {entry, cancel: () => session.cancel(), advance(reply) {
        const next = receive();
        send(reply);
        return next;
    }};
}

export function createCompiledElectronSession(source, {target, build, starterData, debug = false, timeoutMs = 30000} = {}) {
    if (!['wasm32-wasi', 'wasm32-brickwright'].includes(target) || typeof build !== 'function' || typeof debug !== 'boolean' ||
        typeof source !== 'string' || source.length > 65536 || !Number.isInteger(timeoutMs) ||
        timeoutMs < 1 || timeoutMs > 0x7fffffff) throw new TypeError('Invalid compiled Electron session options');
    starterData = copyStarterData(starterData);
    const controller = new AbortController();
    const {signal} = controller;
    let current = source, bytes, worker, frame, busy = false, rows = [], size = 0;
    // Patching an operand leaves execution at the same stop. Track its
    // kind separately so replay and live edits keep the source highlight
    // without changing the raw frames covered by checkpoint checksums.
    let cpuStop = false;
    function accept(next) {
        if (next.reason !== 'patch') cpuStop = ['cpu', 'write', 'address'].includes(next.reason);
        frame = next;
    }
    function stop(error = Object.assign(new Error('Compiled Electron worker stopped'), {code: 'cancelled'})) {
        controller.abort(error);
        worker?.cancel();
    }
    async function start(original) {
        if (!bytes) {
            // A custom compiler may ignore the abort signal. Settle the caller
            // promptly in that case and never launch a late artifact.
            let cancel;
            const cancelled = new Promise((resolve, reject) => {
                cancel = () => reject(signal.reason);
                signal.addEventListener('abort', cancel, {once: true});
            });
            let artifact;
            try {
                artifact = await Promise.race([cancelled, build(original, target, {signal, assembler: 'nmos6502', ...(debug && {debug})})]);
                signal.throwIfAborted();
            } finally { signal.removeEventListener('abort', cancel); }
            if (artifact.target !== target || !(artifact.bytes instanceof Uint8Array))
                throw new Error('Expected compiled Electron bytes for the selected target');
            bytes = Uint8Array.from(artifact.bytes);
        }
        worker?.cancel();
        worker = launch(bytes, starterData, debug);
        accept(await worker.entry);
        requireValid(frame.reason === 'entry');
    }
    const canBack = () => {
        if (!rows?.length || rows.at(-1)[1] === 'patch') return false;
        return rows.length > 1 || rows[0][2] > Number(['cpu', 'write', 'address'].includes(rows[0][1]));
    };
    function snapshot(reason = frame.reason, message = frame.message) {
        return {variables: {}, arrays: {}, ...frame, reason, message, backend: target, live: true,
            event: cpuStop ? {kind: 'cpu', step: frame.lastStep} : frame.event,
            canBack: canBack(), canCheckpoint: !!rows?.length && frame.reason !== 'end'};
    }
    async function replay(history) {
        for (const [reply, reason, instructions] of history) {
            accept(await worker.advance(reply));
            if (frame.reason !== reason || frame.instructions !== instructions)
                throw new Error('Compiled Electron replay diverged at a debugger stop');
        }
        rows = history;
        size = JSON.stringify(rows).length;
    }
    async function back() {
        if (!canBack()) return snapshot('rejected', 'No earlier step in the current history');
        const history = rows.slice(0, -1);
        const [reply, reason, n] = rows.at(-1);
        // A single Continue can run thousands of instructions. Stop at the
        // preceding instruction inside that reply, or undo a keyboard wait.
        const previous = history.at(-1)?.[2] ?? 0;
        const target = n - Number(['cpu', 'write', 'address'].includes(reason));
        if (target > previous) history.push([{...reply, untilInstruction: target}, 'cpu', target, null]);
        await start();
        await replay(history);
        return snapshot('back');
    }
    async function execute(command, options) {
        if (command === 'restore') {
            if (worker) throw new Error('Restore in a fresh compiled session');
            const saved = decode(options.checkpoint, source, target);
            await start(saved.original);
            await replay(saved.rows);
            if (checksum(frame) !== saved.frame) throw new Error('Compiled Electron checkpoint replay diverged');
            return snapshot('restored');
        }
        if (command === 'checkpoint') {
            if (!rows?.length) return {reason: 'rejected', message: 'Live history unavailable'};
            const value = checksum(frame);
            return {reason: 'checkpoint', checkpoint: JSON.stringify({format: 'electron-wasm-1', target,
                rows, frame: value, check: checksum([current, target, rows, value])})};
        }
        if (command === 'back' && worker) return back();
        if (command === 'inspect' && worker) {
            if (frame.event?.kind !== 'basic') return snapshot('rejected', 'Inspect an array at a BASIC stop');
            const {name, indices} = options.element ?? {};
            const reply = electronReply({command, name, indices});
            const next = await worker.advance(reply);
            requireValid(next.reason === 'inspection');
            // Reads are side-effect free. Leave the stop, history and checksum unchanged.
            return {...snapshot(), arrayCell: next.arrayCell};
        }
        let action;
        if (command === 'patch' && worker) {
            action = edit(current, options.source);
            if (!action) return snapshot('rejected', 'Change exactly one immediate byte on its own line');
        } else if (command === 'continue' || command === 'step' || (debug && command === 'basic')) {
            const {keys, input, elapsedCs, addresses, watches, lines} = options;
            action = {reply: electronReply({command, keys, input, elapsedCs, addresses, watches,
                ...(debug && {lines})})};
        } else throw new Error('Unsupported compiled Electron debugger command');
        if (!worker) await start(source);
        const next = await worker.advance(action.reply);
        if (next.reason === 'rejected') return snapshot('rejected', next.message);
        accept(next);
        if (command === 'patch') current = options.source;
        if (frame.reason === 'end') {
            rows = null;
            stop();
        } else if (rows) {
            const row = [action.reply, frame.reason, frame.instructions, action.old ?? null];
            size += JSON.stringify(row).length + 1;
            if (rows.length >= historyLimit.requests || size > historyLimit.chars ||
                frame.instructions > historyLimit.events) rows = null;
            else rows.push(row);
        }
        return snapshot();
    }
    return {
        stop,
        async resume(command = 'continue', options = {}) {
            signal.throwIfAborted();
            if (busy) throw new Error('Compiled Electron worker already running');
            busy = true;
            const timer = setTimeout(() => stop(Object.assign(new Error('Compiled Electron request timed out'),
                {code: 'timeout'})), timeoutMs);
            try { return await execute(command, options); }
            catch (error) {
                stop(error);
                throw signal.reason;
            } finally {
                clearTimeout(timer);
                busy = false;
            }
        }
    };
}
