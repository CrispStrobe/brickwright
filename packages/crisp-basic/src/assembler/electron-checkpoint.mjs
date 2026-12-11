// SPDX-License-Identifier: BSD-3-Clause
// A JavaScript generator cannot be cloned. Record *all* external stimuli and
// replay to its yield, including yields in the middle of a BASIC expression.
// Check both the journal and the observed machine, never install supplied RAM
// or import a worker URL from the file.
export const historyLimit = {events: 250000, requests: 8192, chars: 1048576};
// The optional live Starter port is separate from RAM and the key queue.
// Replay gets the same validated input from the caller, never from the journal.
export function copyStarterData(words, live = true) {
    if (words === undefined) return;
    if (!live || !(words instanceof Int32Array) || words.length > 16384)
        throw new TypeError('Expected at most 16384 live Electron Starter words');
    return Int32Array.from(words);
}
const valid = condition => {
    if (!condition) throw Object.assign(new Error('Invalid or incompatible Electron checkpoint'),
        {code: 'checkpoint-invalid'});
};
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const string = s => typeof s === 'string' && s.length <= 65536;
const input = s => string(s) && !/[^\x00-\xff]/.test(s);
const held = keys => keys === null || (Array.isArray(keys) && keys.length <= 128 &&
    keys.every(k => integer(k, -128, -1)));

// FNV-1a detects accidental changes and drift across runtime revisions.
// It is not authentication. Every file is validated before use.
export function checksum(value) {
    let hash = 2166136261;
    const add = n => { hash = Math.imul(hash ^ n, 16777619); };
    const text = JSON.stringify(value, (_, item) => {
        if (!ArrayBuffer.isView(item)) return item;
        for (const n of item) add(n);
        return item.length;
    });
    for (let i = 0; i < text.length; i++) add(text.charCodeAt(i));
    return hash >>> 0;
}
export function machineCheck(machine, event, lastStep, instructions, cycles, position) {
    return checksum([machine.snapshot(), event, lastStep, instructions, cycles, position]);
}
export function saveCheckpoint(origin, journal, check) {
    const {input, keys, starterVisits, maxStatements, maxInstructions} = origin.options;
    const data = [origin.source, input, keys, starterVisits, maxStatements, maxInstructions,
        journal.map(r => r.source ?? [r.count, r.feed.elapsedCs, r.feed.keys, r.feed.input]), check];
    return JSON.stringify({version: 1, data, checksum: checksum(data)});
}

// Inputs to each patch must differ only in immediate literals, including
// *before* replay starts. The interpreter checks assembled addresses and
// the previous bytes again at the original patch event.
const structure = source => source.split('\n').map(line => line.replace(
    /^(\s*(?:\d+\s*)?(?:\.\w+\s+)?[A-Z]{3}\s*#\s*)(?:&[0-9a-fA-F]+|[0-9]+)(\s*(?:;.*)?)$/, '$1?$2')).join('\n');

export function loadCheckpoint(text, expected) {
    let record;
    try { record = JSON.parse(text); } catch { valid(false); }
    valid(record?.version === 1 && Array.isArray(record.data) && record.data.length === 8);
    const [source, initial, keys, visits, statements, instructions, rows, check] = record.data;
    valid(string(source) && input(initial) && held(keys) && (visits === null || integer(visits, 0, 131071)) &&
        [statements, instructions].every(n => n === null || integer(n, 1, 1000000)) &&
        Array.isArray(rows) && integer(rows.length, 1, historyLimit.requests) && integer(check, 0, 0xffffffff));
    let bytes = 0, ticks = 0, current = source;
    const shape = structure(expected);
    valid(structure(source) === shape);
    const journal = rows.map(row => {
        if (typeof row === 'string') {
            valid(ticks && string(row) && (bytes += row.length) <= historyLimit.chars && structure(row) === shape);
            current = row;
            return {source: row};
        }
        valid(Array.isArray(row) && row.length === 4);
        const [count, elapsedCs, keys, text] = row;
        valid(integer(count, 1, 2000) && integer(elapsedCs, 0, 32767) && held(keys) && input(text) &&
            (bytes += text.length) <= historyLimit.chars && (ticks += count) <= historyLimit.events + rows.length);
        return {count, feed: {elapsedCs, keys: keys ?? undefined, input: text}};
    });
    valid(current === expected && checksum(record.data) === record.checksum);
    return {journal, bytes, check, origin: {source, options: {live: true, machine: 'electron',
        assembler: 'nmos6502', input: initial, keys: keys ?? undefined, starterVisits: visits ?? undefined,
        maxStatements: statements ?? undefined, maxInstructions: instructions ?? undefined}}};
}
