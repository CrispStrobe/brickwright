// SPDX-License-Identifier: BSD-3-Clause
// A blocking import keeps the compiled BASIC stack intact. The worker parks
// at that import while the UI owns an independent copy of the guest frame.
import {encodeDebugCommand, validateBreakpoints} from './debug-protocol.mjs';
import {instructionId} from './assembler/format.mjs';
import {observeElectron} from './assembler/electron-monitor.mjs';
import {GRAPHICS_OPERATIONS as ops} from './graphics-protocol.mjs';

const MAX_INPUT = 65536;
const SLICE = 2000;
// Worst-case JSON encoding of Latin-1 control bytes, two 1024-address
// lists, 128 switches, 64 lines and the record fields.
export const MAX_ELECTRON_REPLY_BYTES = 6 * MAX_INPUT + 16384;

export function electronReply(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new TypeError('Expected an Electron resume record');
    if (value.command === 'inspect') {
        const {command, ...element} = value;
        const {name, indices} = JSON.parse(encodeDebugCommand('inspectElement', element));
        return {command, name, indices};
    }
    if (value.command === 'patch') {
        const {line, mnemonic, before, value: byte} = value;
        if (Object.keys(value).some(k => !['command', 'line', 'mnemonic', 'before', 'value'].includes(k)) ||
            !Number.isInteger(line) || line < 1 || line > 65535 ||
            typeof mnemonic !== 'string' || !/^[A-Z]{3}$/.test(mnemonic) ||
            ![before, byte].every(n => Number.isInteger(n) && n >= 0 && n < 256))
            throw new TypeError('Expected one immediate operand patch with a line, mnemonic and two bytes');
        return {command: 'patch', line, mnemonic, before, value: byte};
    }
    if (Object.keys(value).some(k => !['input', 'keys', 'elapsedCs', 'command', 'addresses', 'watches', 'lines', 'untilInstruction'].includes(k)))
        throw new TypeError('Expected an Electron resume record');
    const {input = '', keys, elapsedCs = 0, command = 'continue', addresses = [], watches = []} = value;
    if (typeof input !== 'string' || input.length > MAX_INPUT || /[^\x00-\xff]/.test(input))
        throw new TypeError('Expected at most 64 KiB of Latin-1 input');
    if (!Number.isInteger(elapsedCs) || elapsedCs < 0 || elapsedCs > 32767)
        throw new RangeError('Expected 0 to 32767 elapsed centiseconds');
    if (!['step', 'basic', 'continue'].includes(command)) throw new TypeError('Expected step, basic or continue');
    function list(items, max, minValue, maxValue) {
        if (!Array.isArray(items) || items.length > max) throw new TypeError('Invalid Electron key or address list');
        const copy = Array.from(items);
        if (!copy.every(n => Number.isInteger(n) && n >= minValue && n <= maxValue))
            throw new RangeError('Invalid Electron key or address');
        return copy;
    }
    const {untilInstruction} = value;
    if (untilInstruction !== undefined && (!Number.isSafeInteger(untilInstruction) || untilInstruction < 1))
        throw new RangeError('Invalid Electron instruction counter');
    return {command, input, elapsedCs, ...(untilInstruction !== undefined && {untilInstruction}),
        ...(value.lines !== undefined && {lines: validateBreakpoints(value.lines)}),
        ...(keys !== undefined && {keys: list(keys, 128, -128, -1)}),
        addresses: list(addresses, 1024, 0, 65535), watches: list(watches, 1024, 0, 65535)};
}

export function createLiveElectron({machine, mixedDebug, input, onStop, onGuestStep, maxGuestInstructions, fail}) {
    const monitor = observeElectron(machine);
    let queue = input.replace(/\r\n?|\n/g, '\r'), cursor = 0;
    let guest, mos, lastStep = null, instructions = 0, cycles = 0, spent = 0;
    let step, watches, addresses, untilInstruction;
    let singleStatement = false, lines = new Set(), inspection;
    const probe = line => singleStatement || lines.has(line);
    const listing = new Map();
    let truncated = false;
    function assembled(row) {
        if (listing.size < 2048 || listing.has(row.dest)) listing.set(row.dest, row);
        else truncated = true;
    }
    const pendingInput = line => line ? queue.includes('\r', cursor) || queue.includes('\x1b', cursor) : cursor < queue.length;
    const readKey = () => cursor < queue.length ? queue.charCodeAt(cursor++) : undefined;
    function snapshot() {
        const memory = guest.copyMemory();
        const rows = Array.from(listing.values(), row => ({...row, bytes: row.bytes.slice(),
            changed: row.bytes.some((byte, i) => memory[row.dest + i] !== byte)}));
        return {instructions, cycles, lastStep: lastStep && structuredClone(lastStep),
            memory, screen: mos.snapshot(), electron: monitor.snapshot(), truncated,
            listing: rows.sort((a, b) => a.dest - b.dest)};
    }

    function respond(state) {
        let result;
        try { result = onStop(state); }
        catch (error) { fail('electron-callback', error); }
        if (result && typeof result.then === 'function') {
            Promise.resolve(result).catch(() => {});
            fail('async-electron', 'Use a compiled WASM worker for asynchronous Electron stops');
        }
        try { return electronReply(result); }
        catch (error) { fail('invalid-electron', error); }
    }
    function stop(reason, event = null, bindings = {}, arrayCell) {
        // The requested cell belongs to the read reply only. A later patch
        // must produce the same snapshot on replay without that UI-only read.
        let reply = respond({reason, event, ...bindings, ...(arrayCell && {arrayCell}), ...snapshot()});
        // An edit targets one existing source-mapped immediate in the live
        // DIM block. No WASM code, stack slot or BASIC variable is writable.
        while (reply.command === 'patch') {
            const {line, mnemonic, before, value} = reply;
            let message;
            try {
                guest.patchImmediates([{line, id: instructionId({mnemonic, mode: 'imm'}), before, value}]);
            } catch (error) { message = String(error.message).slice(0, 1024); }
            reply = respond({reason: message ? 'rejected' : 'patch', message, event, ...bindings, ...snapshot()});
        }
        if (reply.command === 'inspect') {
            if (event?.kind !== 'basic') fail('invalid-electron', 'Inspect an array at a BASIC stop');
            return reply;
        }
        try {
            if (!mixedDebug && (reply.command === 'basic' || reply.lines?.length))
                throw new Error('BASIC controls require mixed debugging');
            singleStatement = reply.command === 'basic';
            lines = new Set(reply.lines);
            if (queue.length - cursor + reply.input.length > MAX_INPUT) throw new RangeError('Electron input queue exceeds 64 KiB');
            if (reply.keys !== undefined) machine.setKeys(reply.keys);
            if (reply.input) {
                queue = queue.slice(cursor) + reply.input.replace(/\r\n?|\n/g, '\r');
                cursor = 0;
            }
            machine.advance(reply.elapsedCs * 20000);
            // Explicit per-CALL safety limits remain hard even on resume.
            if (maxGuestInstructions === undefined) guest.renew();
            step = reply.command === 'step';
            untilInstruction = reply.untilInstruction;
            addresses = new Set(reply.addresses);
            watches = new Set(reply.watches);
            spent = 0;
        } catch (error) { fail('invalid-electron', error); }
    }
    // WASM imports cannot suspend the C stack between inspector commands.
    // Ask the existing hook for its values in this worker, then park once.
    // Limit the preview across all arrays. An explicit read can reach any cell.
    function* inspect({line, basicLine, depth}) {
        const event = {kind: 'basic', line, basicLine, depth};
        const scalars = yield {command: 'inspect', response: 'variables'};
        const variables = Object.fromEntries(scalars.variables.map(({name, value}) => [name, value]));
        const {names} = yield {command: 'listArrays', response: 'arrays'};
        const arrays = Object.create(null);
        let budget = 128, chars = 0;
        for (const name of names.slice(0, 128)) {
            const {upperBounds: bounds} = yield {command: 'inspectArray', payload: {name}, response: 'array'};
            if (!bounds) continue;
            const count = bounds.reduce((size, bound) => size * (bound + 1), 1);
            const values = [];
            for (let n = 0; n < Math.min(16, count) && budget && chars < 65536; ++n) {
                let offset = n;
                const indices = bounds.slice();
                for (let axis = bounds.length - 1; axis >= 0; --axis) {
                    indices[axis] = offset % (bounds[axis] + 1);
                    offset = Math.floor(offset / (bounds[axis] + 1));
                }
                const {value} = yield {command: 'inspectElement', payload: {name, indices}, response: 'arrayElement'};
                values.push(value?.value ?? null);
                chars += value?.value.length ?? 0;
                budget--;
            }
            arrays[name] = {bounds, values, partial: values.length < count};
        }
        const bindings = {variables, arrays, arraysTruncated: names.length > 128};
        let request = stop(lines.has(line) ? 'breakpoint' : 'basic', event, bindings);
        while (request) {
            const {name, indices} = request;
            const {value} = yield {command: 'inspectElement', payload: {name, indices}, response: 'arrayElement'};
            request = stop('inspection', event, bindings, {name, indices, value: value?.value ?? null});
        }
    }
    function debug(record) {
        if (record.event === 'stopped' && probe(record.line)) inspection = inspect(record);
        const next = inspection?.next(record);
        if (next && !next.done) return next.value;
        inspection = undefined;
        return {command: 'continue', response: 'continue'};
    }
    // Polling only INKEY(0), a switch or TIME should yield too, even
    // if BASIC never makes a CALL. Pure computation still needs a deadline.
    function poll() {
        if (++spent >= SLICE) stop('slice');
    }
    function call(...args) {
        const cpu = guest.beginCall(...args);
        for (;;) {
            const {value, done} = cpu.next();
            if (done) return value;
            if (value.kind === 'input') {
                stop('input', value);
                continue;
            }
            monitor.retire(value);
            instructions++;
            cycles += value.after.cycles - value.before.cycles;
            lastStep = value;
            if (onGuestStep) onGuestStep(structuredClone(value));
            if (value.writes.some(w => watches.has(w.address))) stop('write');
            else if (addresses.has(value.before.pc)) stop('address');
            else if (step || instructions === untilInstruction) stop('cpu');
            else poll();
        }
    }
    function wait(cycles) {
        const end = machine.cycles + cycles;
        while (machine.cycles < end)
            stop('input', {kind: 'input', mode: 'wait', remainingCs: Math.ceil((end - machine.cycles) / 20000)});
    }
    function graphics(operation, args) {
        const [a] = args;
        if (operation === ops.GET || operation === ops.INKEY) {
            poll();
            for (const event of mos.waitInput(a)) stop('input', event);
        } else if (operation === ops.WAIT) {
            if (a > 32767) throw new RangeError('Expected WAIT up to 32767 centiseconds');
            wait(Math.max(0, a) * 20000);
            return [];
        } else if (operation === ops.SOUND && a === 1) {
            const delay = machine.music.waitForSlot(a);
            if (Number.isFinite(delay) && delay > 0) wait(Math.ceil(delay * 2000) + 1);
        }
        return mos.graphics(operation, args);
    }

    // Return one byte at a time to WASI stdio. Even a buffered libc cannot
    // prefetch keyboard bytes belonging to a later GET or MOS call.
    let line = '', index = 0;
    function stdin() {
        if (index === line.length) {
            index = 0;
            line = '';
            for (;;) {
                const ch = readKey();
                if (ch === undefined) stop('input', {kind: 'input', mode: 'line', remainingCs: null});
                else if (ch === 13) { line += '\r'; break; }
                else if (ch === 127 || ch === 8) line = line.slice(0, -1);
                else if (ch === 21) line = '';
                else {
                    line += String.fromCharCode(ch);
                    if (line.length > 255) break; // libc BASIC reports its usual input line error
                }
            }
        }
        return line.charCodeAt(index++);
    }
    return {readKey, pendingInput, probe, debug, snapshot, stdin, graphics, poll, assembled,
        bind(runtime, services) {
            guest = runtime;
            mos = services;
            guest.call = call;
        },
        start: () => stop('entry')};
}
