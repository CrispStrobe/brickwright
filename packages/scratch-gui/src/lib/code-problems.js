// SPDX-License-Identifier: BSD-3-Clause
// Diagnostics describe one editor revision. They are never remapped onto edits.
import {conversionFailure} from './bw-conversion-error.js';

const contextFields = ['sourceIdentity', 'source', 'language', 'profile', 'filename', 'revision',
    'vm', 'route', 'document', 'buffers'];

/** Copy scalar settings and retain immutable editor/route references for ownership checks. */
export const captureCodeProblemContext = input => Object.freeze(Object.fromEntries(
    contextFields.map(key => [key, input?.[key]])));

export const sameCodeProblemContext = (left, right) => Boolean(left && right &&
    contextFields.every(key => left[key] === right[key]));

const decodedError = error => {
    if (typeof error === 'string') {
        try {
            const value = JSON.parse(error);
            if (value && typeof value === 'object') return value;
        } catch { /* An ordinary compiler message is already readable. */ }
    }
    return error;
};
const cancelled = error => error?.name === 'AbortError' || error?.code === 'ABORT_ERR';
const positiveInteger = value => Number.isSafeInteger(value) && value >= 1 ? value : null;
const text = value => typeof value === 'string' && value.trim() ? value : null;
const severities = new Set(['error', 'warning', 'info', 'hint']);
const producerLanguage = Object.freeze({
    'python-to-blocks': 'python',
    'pseudocode-to-blocks': 'pseudocode',
    'crispbasic-compiler': 'basic',
    // CrispLLVM Clang (LLVM-04): {diagnostics:[{severity, message, code, filename, line, column}]}.
    'crispllvm-clang': 'c'
});

// CodeMirror normalizes CRLF and CR to LF. Columns and offsets are UTF-16,
// as in the Python reader. Never clamp a malformed/stale location into source.
const sourceLines = source => {
    if (typeof source !== 'string') return null;
    let offset = 0;
    return source.replace(/\r\n?/g, '\n').split('\n').map(line => {
        const result = {text: line, from: offset, to: offset + line.length};
        offset = result.to + 1;
        return result;
    });
};
// Clang counts UTF-8 bytes from one. CodeMirror counts UTF-16 code units.
export const clangColumn = (row, column) => {
    if (column == null || !row) return column;
    let byte = 1;
    let unit = 1;
    for (const char of row.text) {
        if (byte >= column) break;
        const code = char.codePointAt(0);
        byte += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
        unit += char.length;
    }
    // A split code point or a column beyond the line has no editor position.
    return byte === column ? unit : 0;
};

const position = (lines, line, column) => {
    const row = lines?.[positiveInteger(line) - 1];
    return row && positiveInteger(column) !== null && column <= row.text.length + 1 ?
        row.from + column - 1 : null;
};

/**
 * CrispBASIC's CompileError columns refer to prepared statement bodies: an
 * explicit BASIC line number and its leading whitespace have been removed.
 * SourceError columns precede that step. Both paths remove one initial BOM.
 * Use a line marker whenever preparation changes the column domain; do not
 * invent a precise range by shifting a compiler location.
 */
const basicColumn = (error, detail, lines) => {
    const column = positiveInteger(detail.column);
    if (column === null) return detail.column;
    const row = lines?.[positiveInteger(detail.line) - 1];
    if (!row) return column;
    if (detail.line === 1 && row.text.startsWith('\uFEFF')) return null;
    if (error?.name === 'CompileError') {
        return /^[ \t]*\d+/.test(row.text) ? null : column;
    }
    if (error?.name === 'SourceError') return column;
    // Unknown BASIC exceptions have no qualified column convention.
    return null;
};

/**
 * Normalize only qualified producer locations. Generated files and foreign
 * filenames keep their messages/coordinates, but never receive editor offsets.
 * A null error is a successful build's empty Problems result.
 */
export function normalizeCodeProblems (error, context, {producer, sourceKind = 'unknown', filename} = {}) {
    const value = decodedError(error);
    if (value == null || cancelled(value)) return Object.freeze([]);
    const lines = sourceLines(context?.source);
    const languageMatches = producerLanguage[producer] === context?.language &&
        Object.hasOwn(producerLanguage, producer);
    const kind = sourceKind === 'generated' ? 'generated' : sourceKind === 'authored' &&
        languageMatches && value?.kind !== 'host' ? 'authored' : 'unknown';
    const defaultFilename = text(value?.filename) || text(filename) || text(context?.filename);
    const rows = [];
    const add = (detail, location = null) => {
        const message = text(detail?.message);
        if (!message) return;
        const file = text(detail.filename) || text(detail.file) || defaultFilename;
        const line = positiveInteger(location?.start?.line ?? location?.line);
        const column = positiveInteger(location?.start?.column ?? location?.column);
        let from = null, to = null, locationKind = null;
        const authored = kind === 'authored' && lines && context?.sourceIdentity != null &&
            (!file || file === context?.filename);
        if (authored && location?.start && location?.end) {
            const start = position(lines, location.start.line, location.start.column);
            const end = position(lines, location.end.line, location.end.column);
            if (start !== null && end !== null && end >= start) {
                from = start; to = end; locationKind = 'range';
            }
        } else if (authored && location && !location.start && line !== null) {
            if (location.column == null) {
                const row = lines[line - 1];
                if (row) { from = row.from; to = row.to; locationKind = 'line'; }
            } else {
                const point = position(lines, line, location.column);
                if (point !== null) { from = point; to = point; locationKind = 'point'; }
            }
        }
        rows.push(Object.freeze({id: `${producer || 'unknown'}:${rows.length}`,
            sourceIdentity: context?.sourceIdentity, revision: context?.revision,
            language: context?.language, profile: context?.profile, producer: text(producer) || 'unknown',
            severity: severities.has(detail.severity) ? detail.severity : 'error',
            message, code: text(detail.code) || text(value?.code),
            filename: file, sourceKind: kind, line, column, from, to, locationKind}));
    };

    if (producer === 'python-to-blocks' && value?.code === 'PYTHON_CONVERSION_UNSUPPORTED' &&
        Array.isArray(value.diagnostics)) {
        for (const diagnostic of value.diagnostics) add(diagnostic, diagnostic?.sourceSpan);
    } else if (producer === 'pseudocode-to-blocks' && value?.code === 'DIALECT_UNPARSED_LINES' &&
        Array.isArray(value.lines)) {
        for (const diagnostic of value.lines) {
            add({...diagnostic, message: diagnostic?.reason}, {line: diagnostic?.line});
        }
    } else if (producer === 'crispbasic-compiler') {
        const diagnostics = Array.isArray(value?.diagnostics) && value.diagnostics.length ?
            value.diagnostics : [value];
        for (const diagnostic of diagnostics) {
            if (!diagnostic || typeof diagnostic !== 'object') continue;
            const file = text(diagnostic.filename) || text(value?.filename);
            const column = file && file !== context?.filename ? diagnostic.column :
                basicColumn(value, diagnostic, lines);
            add(diagnostic, {line: diagnostic.line, column});
        }
    } else if (producer === 'crispllvm-clang' && Array.isArray(value?.diagnostics)) {
        for (const diagnostic of value.diagnostics) {
            if (!diagnostic || typeof diagnostic !== 'object') continue;
            const file = text(diagnostic.filename) || text(diagnostic.file) || defaultFilename;
            const column = file === context?.filename && kind === 'authored' ?
                clangColumn(lines?.[positiveInteger(diagnostic.line) - 1], diagnostic.column) : diagnostic.column;
            add(diagnostic, diagnostic.line ? {line: diagnostic.line, column} : null);
        }
    }
    if (!rows.length) add({message: conversionFailure(value).message});
    return Object.freeze(rows);
}

/** Request ownership is separate from React state; publishing is repeatable and side-effect free. */
export class CodeProblemsSession {
    constructor () {
        this.ticket = null;
        this.generation = 0;
    }

    begin (context) {
        this.ticket = Object.freeze({context: captureCodeProblemContext(context), generation: ++this.generation});
        return this.ticket;
    }

    publish (ticket, currentContext, error, options) {
        if (ticket !== this.ticket || !ticket || !sameCodeProblemContext(ticket.context, currentContext) ||
            cancelled(decodedError(error))) return null;
        return Object.freeze({ticket, context: ticket.context,
            problems: normalizeCodeProblems(error, ticket.context, options)});
    }

    isCurrent (batch, currentContext) {
        return Boolean(batch && batch.ticket === this.ticket && this.ticket &&
            sameCodeProblemContext(batch.context, currentContext));
    }

    cancel (ticket) {
        if (!ticket || ticket !== this.ticket) return false;
        this.invalidate();
        return true;
    }

    invalidate () {
        this.ticket = null;
    }
}
