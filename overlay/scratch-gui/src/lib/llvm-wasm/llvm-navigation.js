// SPDX-License-Identifier: BSD-3-Clause
// Clang reports physical byte columns. CodeMirror and the read-only source
// viewer select UTF-16 offsets in LF-normalized documents.
import {clangColumn} from '../code-problems.js';

export function clangRange (source, location) {
    if (typeof source !== 'string' || !location) return null;
    const {line, column, length} = location;
    if (![line, column, length].every(n => Number.isSafeInteger(n) && n > 0)) return null;
    const text = source.replace(/\r\n?/g, '\n');
    let start = 0;
    for (let n = 1; n < line; n++) {
        start = text.indexOf('\n', start) + 1;
        if (!start) return null;
    }
    const end = text.indexOf('\n', start);
    const row = {text: text.slice(start, end < 0 ? text.length : end)};
    const from = clangColumn(row, column);
    const to = clangColumn(row, column + length);
    return from && to ? {from: start + from - 1, to: start + to - 1} : null;
}

// Extra local files are for inspection only. Include them in the request
// digest and revision table, even when the queried symbol is in the editor.
export function navigationRequest (input, context, operation, at) {
    const {sourceIdentity, revision, inspectionFiles} = context;
    const files = {...input.files, ...inspectionFiles};
    const units = Object.keys(files).filter(file => /\.(c|cc|cpp)$/.test(file));
    const sources = Object.fromEntries(Object.keys(files).map(file =>
        [file, {documentId: JSON.stringify([sourceIdentity, file]), revision}]));
    return {...input, files, units, sources, operation, at};
}

const matchesSources = (actual, expected) => actual && Object.keys(actual).length === Object.keys(expected).length &&
    Object.entries(expected).every(([file, meta]) => actual[file]?.documentId === meta.documentId &&
        actual[file]?.revision === meta.revision);

export function navigationReply (result, request, {digest, id, adapter, position}) {
    const {files, operation, at} = request;
    const symbol = result?.symbol;
    if (!symbol || !symbol.name || !result.ok || result.stage !== operation || result.operation !== operation ||
        result.adapter !== adapter || !id || result.jobId !== id || !digest || result.request?.digest !== digest ||
        !matchesSources(result.request.sources, request.sources) || result.at?.file !== at.file ||
        result.at.line !== at.line || result.at.column !== at.column || symbol.range?.file !== at.file) return null;

    const token = location => {
        if (!location || !Object.hasOwn(files, location.file)) return null;
        const source = files[location.file];
        const range = clangRange(source, location);
        return range && source.replace(/\r\n?/g, '\n').slice(range.from, range.to) === symbol.name ? range : null;
    };
    const range = token(symbol.range);
    if (!range || position < range.from || position >= range.to || !token(symbol.declaration)) return null;
    if (operation === 'hover') {
        const {file, line} = symbol.declaration;
        return {...range, signature: [symbol.name, symbol.type].filter(Boolean).join(' · '),
            text: [symbol.kind, file + ':' + line].filter(Boolean).join(' · ')};
    }
    const target = !result.ambiguous && token(result.definition);
    if (!target) return null; // A declaration alone is not a definition.
    const file = result.definition.file;
    return {...target, name: symbol.name, kind: symbol.kind, ...(file === at.file ? {} : {file})};
}
