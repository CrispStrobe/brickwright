// SPDX-License-Identifier: BSD-3-Clause
// Select this profile explicitly. The BBCSDL worker's policy is independent.
import {copyStarterData} from './electron-checkpoint.mjs';

function stops(values, min) {
    if (!Array.isArray(values) || values.length > 1024 ||
        !Array.from(values).every(v => Number.isInteger(v) && v >= min && v <= 65535))
        throw new RangeError('Expected at most 1024 valid line numbers or guest addresses');
    return [...values];
}

export async function createAssemblySession(source, {
    assembler = 'nmos6502', machine, keys, input = '', live = false, starterVisits, starterData, maxInstructions, maxStatements, timeoutMs = 10000, workerURL
} = {}) {
    if (!['nmos6502', 'w65c02', 'z80'].includes(assembler)) throw new TypeError('Unknown assembler profile');
    if (machine !== undefined && (machine !== 'electron' || assembler !== 'nmos6502'))
        throw new TypeError('Expected the Electron machine with nmos6502');
    if (typeof live !== 'boolean' || live && !machine) throw new TypeError('Live input requires Electron');
    if (starterVisits !== undefined && (!live || !Number.isInteger(starterVisits) ||
        starterVisits < 0 || starterVisits >= 2 ** 17)) throw new TypeError('Invalid live Starter visit mask');
    function held(values) {
        if (values === undefined) return undefined;
        if (!machine || !Array.isArray(values) || values.length > 128 ||
            !Array.from(values).every(n => Number.isInteger(n) && n >= -128 && n <= -1))
            throw new RangeError('Expected Electron keys as negative INKEY numbers');
        return [...values];
    }
    const initialKeys = held(keys);
    starterData = copyStarterData(starterData, live);
    if ([source, input].some(value => typeof value !== 'string' || value.length > 65536))
        throw new TypeError('Expected source and input strings up to 64 KiB each');
    if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 0x7fffffff)
        throw new RangeError('Invalid assembly worker timeout');
    for (const limit of [maxInstructions, maxStatements]) {
        if (limit !== undefined && (!Number.isInteger(limit) || limit < 1 || limit > 1000000))
            throw new RangeError('Expected a limit from 1 to 1000000');
    }
    const url = workerURL ?? new URL('./debug-worker.mjs', import.meta.url);
    const node = typeof process !== 'undefined' && process.versions?.node;
    const worker = node ? new (await import('node:worker_threads')).Worker(url, {execArgv: []}) :
        new Worker(url, {type: String(url).startsWith('blob:') ? 'classic' : 'module'});
    let pending, closed, timer;
    let start = {source, options: {assembler, machine, live, starterVisits, starterData, keys: initialKeys, input, maxInstructions, maxStatements}};

    function finish(error) {
        if (closed) return;
        closed = error;
        clearTimeout(timer);
        pending?.reject(error);
        pending = null;
        worker.terminate();
    }
    function receive(data) {
        if (!pending || closed) return;
        if (data.error) return finish(Object.assign(new Error(data.error.message), data.error));
        clearTimeout(timer);
        pending.resolve(data);
        pending = null;
        if (data.reason === 'end') finish(new Error('Program already finished'));
    }
    if (node) {
        worker.on('message', receive);
        worker.on('error', finish);
        worker.on('exit', () => finish(new Error('Assembly worker exited')));
    } else {
        worker.onmessage = event => receive(event.data);
        worker.onerror = event => finish(new Error(event.message || 'Assembly worker failed'));
        worker.onmessageerror = () => finish(new Error('Invalid assembly worker message'));
    }
    return {
        async resume(command = 'continue', {lines = [], addresses = [], watches = [], keys, input = '', elapsedCs = 0, source, checkpoint} = {}) {
            if (closed) throw closed;
            if (pending) throw new Error('Assembly worker already running');
            if (!['step', 'basic', 'continue'].includes(command) && !(live && ['back', 'patch', 'checkpoint', 'restore'].includes(command)))
                throw new Error('Unknown assembly command');
            if (command === 'restore' && (!start || typeof checkpoint !== 'string' || checkpoint.length > 12 * 1024 * 1024))
                throw new TypeError('Restore a saved checkpoint in a fresh live session');
            if (command === 'checkpoint' && start) throw new Error('Pause live execution before saving a checkpoint');
            if (!live) input = ''; // Scripted callers may reuse their initial options on resume.
            if (typeof input !== 'string' || input.length > 65536 || /[^\x00-\xff]/.test(input) ||
                !Number.isInteger(elapsedCs) || elapsedCs < 0 || elapsedCs > 32767)
                throw new RangeError('Invalid live input or elapsed centiseconds');
            if (command === 'patch' && (typeof source !== 'string' || source.length > 65536))
                throw new TypeError('Expected BASIC patch source up to 64 KiB');
            const request = {start, command, ...(command === 'restore' && {checkpoint}), input, elapsedCs, ...(command === 'patch' && {source}), keys: held(keys), lines: stops(lines, 1),
                addresses: stops(addresses, 0), watches: stops(watches, 0)};
            start = null;
            return new Promise((resolve, reject) => {
                pending = {resolve, reject};
                timer = setTimeout(() => finish(Object.assign(new Error('Assembly worker timed out'),
                    {code: 'timeout'})), timeoutMs);
                try { worker.postMessage(request); } catch (error) { finish(error); }
            });
        },
        stop() { finish(Object.assign(new Error('Assembly worker stopped'), {code: 'cancelled'})); }
    };
}
