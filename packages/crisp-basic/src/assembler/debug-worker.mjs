// SPDX-License-Identifier: BSD-3-Clause
// One live BASIC continuation and CPU per worker. No shared memory or replay.
import {createAssemblyInterpreter} from './interpreter.mjs';

const port = typeof process !== 'undefined' && process.versions?.node
    ? (await import('node:worker_threads')).parentPort : null;
function send(data, transfers = []) {
    if (port) port.postMessage(data, transfers);
    else postMessage(data, transfers);
}

const listing = new Map();
let machine, lastStep = null, instructions = 0, cycles = 0, truncated = false;
function onAssembly(row) {
    if (listing.size >= 2048 && !listing.has(row.dest)) {
        truncated = true;
        return;
    }
    listing.set(row.dest, row);
}

function advance({command, lines, addresses, watches}) {
    const physical = new Set(lines), pcs = new Set(addresses), writes = new Set(watches);
    for (;;) {
        const {done, value: event} = machine.events.next();
        if (done) return {reason: 'end', event: null};
        if (event.kind === 'basic') {
            if (physical.has(event.line)) return {reason: 'breakpoint', event};
            if (command !== 'continue') return {reason: 'basic', event};
        } else {
            lastStep = event.step;
            if (++instructions > 1000000)
                throw Object.assign(new Error('Session exceeded one million CPU instructions'),
                    {code: 'session-limit', line: lastStep.line});
            cycles += lastStep.after.cycles - lastStep.before.cycles;
            if (lastStep.writes.some(w => writes.has(w.address))) return {reason: 'write', event};
            if (pcs.has(lastStep.before.pc)) return {reason: 'address', event};
            if (command === 'step') return {reason: 'cpu', event};
        }
    }
}

function receive({start, ...request}) {
    try {
        if (start) machine = createAssemblyInterpreter(start.source, {...start.options, onAssembly});
        if (request.keys !== undefined) machine.setKeys(request.keys);
        const stop = advance(request);
        const state = machine.snapshot();
        const rows = Array.from(listing.values()).sort((a, b) => a.dest - b.dest);
        for (const row of rows) {
            row.changed = row.bytes.some((byte, i) => state.memory[row.dest + i] !== byte);
        }
        const transfers = [state.memory.buffer];
        if (state.electron) transfers.push(state.electron.pixels.buffer);
        send({...stop, ...state, listing: rows, truncated, instructions, cycles, lastStep}, transfers);
    } catch (error) {
        const {line, column, basicLine, code, pc} = error;
        send({error: {message: String(error.message ?? error).slice(0, 4096), line, column, basicLine, code, pc}});
    }
}

if (port) port.on('message', receive);
else globalThis.onmessage = e => receive(e.data);
