// SPDX-License-Identifier: BSD-3-Clause
// Normal execution resumes the suspended generator. Reverse steps and explicit
// checkpoint restores reconstruct a previous continuation from its bounded input journal.
import {createAssemblyInterpreter} from './interpreter.mjs';

import {historyLimit, saveCheckpoint, loadCheckpoint, machineCheck} from './electron-checkpoint.mjs';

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

let origin, live, event, position, floor = 0, journal = [], bytes = 0;
function reset() {
    listing.clear();
    lastStep = event = null;
    position = instructions = cycles = 0;
    truncated = false;
    machine = createAssemblyInterpreter(origin.source, {...origin.options, onAssembly});
}

function tick() {
    const next = machine.events.next();
    event = next.done ? null : next.value;
    if (!event || event.kind === 'input') return;
    position++;
    if (event.kind === 'cpu') {
        lastStep = event.step;
        if (++instructions > 1000000 && !live)
            throw Object.assign(new Error('Session exceeded one million CPU instructions'),
                {code: 'session-limit', line: lastStep.line});
        cycles += lastStep.after.cycles - lastStep.before.cycles;
    }
}

function remember(record, size) {
    if (!journal) return;
    if (journal.length >= historyLimit.requests || (bytes += size) > historyLimit.chars || position > historyLimit.events) journal = null;
    else journal.push(record);
}
const previous = () => position - Number(event?.kind !== 'input');
const canBack = () => !!(live && journal && previous() > floor);
function back() {
    if (!canBack()) return {reason: 'rejected', message: 'No earlier step in the current history'};
    const target = previous();
    reset();
    for (let i = 0; i < journal.length; i++) {
        const record = journal[i];
        if (record.source !== undefined) { machine.patch(record.source); continue; }
        machine.feed(record.feed);
        for (let n = 1; n <= record.count; n++) {
            tick();
            if (position === target) {
                record.count = n;
                journal.length = i + 1;
                bytes = journal.reduce((total, r) => total + (r.source?.length ?? r.feed.input.length), 0);
                return {reason: 'back'};
            }
        }
    }
    throw new Error('Live execution history diverged');
}
function advance({command, lines, addresses, watches, keys, input, elapsedCs, source}) {
    if (command === 'back') return back();
    if (command === 'patch') {
        try { machine.patch(source); }
        catch (error) { return {reason: 'rejected', message: error.message}; }
        // Do not cross the point where the editor's source changed.
        floor = position;
        remember({source}, source.length);
        return {reason: 'patch'};
    }
    const physical = new Set(lines), pcs = new Set(addresses), writes = new Set(watches);
    const record = {feed: {keys, input, elapsedCs}, count: 0};
    if (live) machine.feed(record.feed);
    else if (keys !== undefined) machine.setKeys(keys);
    try {
        for (;;) {
            tick();
            record.count++;
            if (!event) return {reason: 'end'};
            if (event.kind === 'input') return {reason: 'input'};
            if (event.kind === 'basic') {
                if (physical.has(event.line)) return {reason: 'breakpoint'};
                if (command !== 'continue') return {reason: 'basic'};
            } else {
                if (lastStep.writes.some(w => writes.has(w.address))) return {reason: 'write'};
                if (pcs.has(lastStep.before.pc)) return {reason: 'address'};
                if (command === 'step') return {reason: 'cpu'};
            }
            if (live && record.count >= 2000) return {reason: 'slice'};
        }
    } finally {
        if (live) remember(record, input.length);
    }
}

const fingerprint = () => machineCheck(machine, event, lastStep, instructions, cycles, position);
function restore(text, expected) {
    const saved = loadCheckpoint(text, expected);
    saved.origin.options.starterData = origin.options.starterData;
    ({journal, bytes, origin} = saved);
    reset();
    for (const record of journal) {
        if (record.source !== undefined) {
            machine.patch(record.source);
            floor = position;
            continue;
        }
        machine.feed(record.feed);
        for (let n = 1; n <= record.count; n++) {
            tick();
            if (!event || (event.kind === 'input' && n !== record.count) || position > historyLimit.events)
                throw new Error('Invalid Electron checkpoint event boundary');
        }
    }
    if (fingerprint() !== saved.check) throw new Error('Electron checkpoint replay diverged');
    return {reason: 'restored'};
}
function receive({start, ...request}) {
    try {
        if (start) {
            origin = start;
            live = start.options.live;
            if (request.command !== 'restore') reset();
        }
        if (request.command === 'checkpoint') {
            if (!live || !journal || !event) return send({reason: 'rejected', message: 'Live history unavailable'});
            return send({reason: 'checkpoint', checkpoint: saveCheckpoint(origin, journal, fingerprint())});
        }
        const stop = request.command === 'restore' && start && live ?
            restore(request.checkpoint, start.source) : advance(request);
        const state = machine.snapshot();
        const rows = Array.from(listing.values()).sort((a, b) => a.dest - b.dest);
        for (const row of rows) {
            row.changed = row.bytes.some((byte, i) => state.memory[row.dest + i] !== byte);
        }
        const transfers = [state.memory.buffer];
        if (state.electron) transfers.push(state.electron.pixels.buffer);
        send({...stop, event, ...(live && {canBack: canBack(), canCheckpoint: !!(journal && event)}), ...state, listing: rows, truncated, instructions, cycles, lastStep}, transfers);
    } catch (error) {
        const {line, column, basicLine, code, pc} = error;
        send({error: {message: String(error.message ?? error).slice(0, 4096), line, column, basicLine, code, pc}});
    }
}

if (port) port.on('message', receive);
else globalThis.onmessage = e => receive(e.data);
