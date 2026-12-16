// SPDX-License-Identifier: BSD-3-Clause
// Static linkage of INSTALLed libraries (roadmap P20-C4, inventory W2).
// Original implementation of the reference's INSTALL contract (BBCSDL
// bbexec.c TINSTALL, procfn/defscan; bbmain.c getdef/setlin/report):
//
// - A library loads once per path string; a repeated INSTALL of the same
//   string is a no-op. Every INSTALL rescans the library chain and then the
//   program for DEFs, each scan overwriting earlier entries, so the program's
//   last DEF of a name wins, then the last-installed library's last DEF.
// - A library routine is visible only after its INSTALL has run (error 29
//   "No such FN/PROC" before), and raising HIMEM above the library base
//   discards every library.
// - Errors raised in library code have ERL 0 (library records carry line 0)
//   and REPORT$ appends " in module " and the INSTALL string.
//
// Statically: a library named by `INSTALL @lib$ + "<literal>"` or by a plain
// literal is resolved at compile time from the caller's `libraries` table,
// whose entries carry the source text and the SHA-256 of the file bytes they
// were decoded from. Only definitions the program can reach by name are
// linked; library top-level records are never executed by the reference and
// are not compiled.
import {prepareSource} from '../source.mjs';

// Library records get synthetic, decodable line numbers: unit k (0-based),
// physical line p -> ((k + 1) << 16) | p. Program lines stay below 0x10000.
export const LIBRARY_LINE_BASE = 0x10000;
export const libraryLine = (unit, physical) => ((unit + 1) * LIBRARY_LINE_BASE) + physical;
export const libraryUnitOf = line => line >= LIBRARY_LINE_BASE ? Math.floor(line / LIBRARY_LINE_BASE) - 1 : -1;

/** The reference's setup() extension rule for a CR-terminated filespec:
 * no '.' after the last '/' or '\' appends ".bbc"; a trailing single '.'
 * is removed. Returns null for spellings the compiled contract refuses. */
export function libraryFileName(literal) {
    // Leading spaces are skipped by setup(); a quoted spelling and every
    // character a filesystem may interpret differently are refused.
    const name = literal.replace(/^ +/, '');
    if (!/^[A-Za-z0-9_][A-Za-z0-9_.\-]*$/.test(name) || name.includes('..')) return null;
    if (!name.includes('.')) return name + '.bbc';
    if (name.endsWith('.')) return name.slice(0, -1);
    return name;
}

export function installKey(form, literal) {
    const file = libraryFileName(literal);
    if (file === null) return null;
    return form === 'lib' ? '@lib$/' + file : file;
}

// PROC/FN names as the reference keys them: the name plus '(' when an
// opening parenthesis follows immediately.
function routineKeyAt(tokens, index) {
    const name = tokens[index], next = tokens[index + 1];
    const paren = next && next.kind === 'operator' && next.value === '(' && next.line === name.line &&
        next.column === name.column + name.value.length;
    return name.value + (paren ? '(' : '');
}

function atRecordStart(tokens, index, records) {
    const token = tokens[index];
    const record = records.get(token.line);
    return record && !record.text.slice(0, token.column - 1).trim();
}

/** Literal INSTALL statements of a token stream: {form, literal, key, t}. */
export function scanInstalls(tokens) {
    const installs = [];
    for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t.kind !== 'keyword' || t.value !== 'INSTALL') continue;
        const a = tokens[i + 1], b = tokens[i + 2], c = tokens[i + 3];
        let form = null, literal = null, end = null;
        if (a?.kind === 'sysvar' && a.value === '@lib$' && b?.kind === 'operator' && b.value === '+' && c?.kind === 'string')
            [form, literal, end] = ['lib', c.value, tokens[i + 4]];
        else if (a?.kind === 'string') [form, literal, end] = ['path', a.value, b];
        if (form === null || !end || !(['eol', 'eof'].includes(end.kind) ||
            (end.kind === 'operator' && end.value === ':') || (end.kind === 'keyword' && end.value === 'ELSE'))) continue;
        installs.push({form, literal, key: installKey(form, literal), t});
    }
    return installs;
}

/** DEF segments of a library: a DEF at the start of a record up to the next
 * such DEF. Each segment lists the PROC/FN names its tokens mention. */
function librarySegments(tokens, records) {
    const segments = [];
    let current = null;
    for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t.kind === 'keyword' && t.value === 'DEF' && atRecordStart(tokens, i, records)) {
            const name = tokens[i + 1];
            current = name?.kind === 'name' && /^(PROC|FN)/.test(name.value)
                ? {line: t.line, name: name.value, key: routineKeyAt(tokens, i + 1), references: new Set()} : null;
            if (current) segments.push(current);
            if (current) i++;
            continue;
        }
        if (current && t.kind === 'name' && /^(PROC|FN)/.test(t.value)) current.references.add(t.value);
    }
    return segments;
}

function definedKeys(tokens, records) {
    const keys = new Set();
    for (let i = 0; i < tokens.length; i++) {
        const t = tokens[i];
        if (t.kind === 'keyword' && t.value === 'DEF' && atRecordStart(tokens, i, records) &&
            tokens[i + 1]?.kind === 'name' && /^(PROC|FN)/.test(tokens[i + 1].value))
            keys.add(routineKeyAt(tokens, i + 1));
    }
    return keys;
}

/**
 * Build the link: one unit per distinct library file the program INSTALLs
 * with a literal path the caller's table resolves. `tokenize` is the
 * compiler's tokenizer; it runs on each library's renumbered records.
 * Returns null when the program INSTALLs nothing resolvable.
 */
export function linkLibraries(prepared, libraries, tokenize, {wasmTarget = false} = {}) {
    if (libraries === null || libraries === undefined) return null;
    if (typeof libraries !== 'object') throw new TypeError('libraries must be an object keyed by INSTALL path');
    const mainTokens = tokenize(prepared);
    const installs = scanInstalls(mainTokens).filter(install => install.key !== null &&
        Object.hasOwn(libraries, install.key));
    if (!installs.length) return null;
    if (prepared.lines.some(record => record.line >= LIBRARY_LINE_BASE))
        return null;
    const units = [];
    for (const install of installs) {
        const entry = libraries[install.key];
        const known = units.find(unit => unit.entry === entry);
        if (known) {
            if (!known.keys.includes(install.key)) known.keys.push(install.key);
            continue;
        }
        if (!entry || typeof entry.source !== 'string' || typeof entry.filename !== 'string' ||
            !/^[0-9a-f]{64}$/.test(entry.sha256 ?? ''))
            throw new TypeError(`library ${install.key} needs filename, source and the SHA-256 of its file bytes`);
        const k = units.length;
        const own = prepareSource(entry.source, {filename: entry.filename});
        const lines = wasmTarget ? wasmSortLibrary(own.lines, entry.sha256) : own.lines;
        const records = lines.map(record => ({...record, line: libraryLine(k, record.line),
            basicLine: libraryLine(k, record.line), unit: k}));
        units.push({keys: [install.key], entry, filename: entry.filename, sha256: entry.sha256,
            numbered: own.lines.some((record, index) => record.basicLine !== index + 1),
            records, lineCount: own.lines.length});
    }
    for (const unit of units) {
        unit.tokens = tokenize({...prepared, filename: unit.filename, lines: unit.records});
        unit.recordMap = new Map(unit.records.map(record => [record.line, record]));
        unit.segments = librarySegments(unit.tokens, unit.recordMap);
    }
    const mainRecords = new Map(prepared.lines.map(record => [record.line, record]));
    const programKeys = definedKeys(mainTokens, mainRecords);
    return {units, programKeys, mainTokens, installs,
        selection: selectSegments(units, programKeys, mainTokens, new Set())};
}

// The pinned sortlib's first return selects the portable interpreter sort
// on WASM. Keep that return and the host guard. The native fallback contains
// machine code and is outside this target. Preserve the remaining DEFs and
// record numbers so ordinary library selection still applies.
function wasmSortLibrary(lines, hash) {
    if (hash !== 'e45ca1d66650025559ad24be27d1f4191d4bdaff4bfe51ae4a67a8fccb7bb7e5') return lines;
    const header = 'DEF FN_sortinit(D%, S%) IF (@platform% AND &F) >= 5 THEN = @fn%(14 - (D% <> 0))';
    const start = lines.findIndex(record => record.text.trim() === header);
    if (start < 0) return lines;
    const next = lines.findIndex((record, i) => i > start && /^\s*DEF\s+(FN|PROC)/.test(record.text));
    if (next < 0) return lines;
    return lines.map((record, i) => i < start || i >= next ? record : {...record,
        text: i === start ? header + ' ELSE ERROR 0, "sortlib requires its WASM sort entries"' : ''});
}

/** Every library DEF segment reachable by name from the program, closed
 * over the segments it selects. A name the program defines (same key) is
 * never linked from a library. `forced` holds segment lines the parser found
 * reached by a PROC body running into them. */
export function selectSegments(units, programKeys, mainTokens, forced) {
    const selected = new Set(forced), seen = new Set(), queue = [];
    const mention = name => { if (!seen.has(name)) { seen.add(name); queue.push(name); } };
    for (const t of mainTokens) if (t.kind === 'name' && /^(PROC|FN)/.test(t.value)) mention(t.value);
    for (const unit of units)
        for (const segment of unit.segments)
            if (forced.has(segment.line)) segment.references.forEach(mention);
    while (queue.length) {
        const name = queue.shift();
        for (const unit of units)
            for (const segment of unit.segments) {
                if (segment.name !== name || programKeys.has(segment.key) || selected.has(segment.line)) continue;
                selected.add(segment.line);
                segment.references.forEach(mention);
            }
    }
    return selected;
}

/** Thrown by the parser when a linked PROC body runs into a DEF that was
 * not selected; the link is rebuilt with that segment and parsing restarts. */
export class LinkRetry extends Error {
    constructor(line) {
        super('library link retry');
        this.line = line;
    }
}
