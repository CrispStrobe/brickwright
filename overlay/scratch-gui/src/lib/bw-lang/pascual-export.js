// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors

// Export the authored Pascal text as a desktop C project with the qualified
// offline Pascual translator (services/pascal-variants/pascual). The package
// under static/pascual-translator/ holds the members of the standalone
// editor's compiler.html, unchanged. This module checks them against the pins
// generated from pascual-translator.lock.json, then builds the editor's worker
// from the same bytes in the same order and posts it the same message. The
// downloaded ZIP is therefore the standalone editor's ZIP for the same source.
// Nothing here contacts a compiler service; the only requests are same-origin
// reads of that static package, made once per page and cached in memory.
import {PASCUAL_TRANSLATOR_PINS} from './pascual-translator-pins.js';

export const PASCUAL_EXPORT_ACTION = 'bw-pascual-export-desktop-c';
export const PASCUAL_EXPORT_PROFILE = 'pascual-desktop-c';
export const PASCUAL_EXPORT_TIMEOUT_MS = 30000;
const ENTRY = 'main.pas';
const MEMBERS = Object.freeze(['jszip.min.js', 'compiler.js', 'worker.js', 'compiler.wasm', 'runtime.json',
    'identity.json', 'NOTICES.txt']);

export class PascualExportError extends Error {
    constructor (message, {code = 'export', diagnostic = null} = {}) {
        super(message);
        this.name = 'PascualExportError';
        this.code = code;
        this.diagnostic = diagnostic;
    }
}

const hex = async bytes => Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
export const sha256Hex = hex;
const text = bytes => new TextDecoder().decode(bytes);
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const pascualTranslatorPath = () => process.env.BW_PASCUAL_TRANSLATOR_PATH || null;

/**
 * Read and authenticate the packaged translator. Every member must match its
 * pinned size and SHA-256, and identity.json must equal the pinned identity,
 * before any byte is handed to a worker. A missing, truncated, corrupted or
 * mismatched package is a named refusal; there is no remote fallback.
 */
export async function loadPascualTranslator ({baseURL = pascualTranslatorPath(), fetchImpl = globalThis.fetch,
    pins = PASCUAL_TRANSLATOR_PINS, signal} = {}) {
    if (!baseURL) {
        throw new PascualExportError('This build does not include the offline Pascual translator.', {code: 'unavailable'});
    }
    const base = new URL(baseURL, globalThis.document?.baseURI || globalThis.location?.href);
    const bytes = {};
    for (const name of MEMBERS) {
        const expected = pins.files[name];
        if (!expected) throw new PascualExportError(`Pascual translator pins omit ${name}.`, {code: 'mismatch'});
        let response;
        try {
            response = await fetchImpl(new URL(name, base).href, {signal, cache: 'force-cache'});
        } catch (error) {
            if (signal?.aborted) throw error;
            throw new PascualExportError(`Pascual translator package is unreadable: ${name} (${error.message}).`,
                {code: 'missing'});
        }
        if (!response.ok) {
            throw new PascualExportError(`Pascual translator package is incomplete: ${name} (HTTP ${response.status}).`,
                {code: 'missing'});
        }
        const data = new Uint8Array(await response.arrayBuffer());
        const digest = await hex(data);
        if (data.length !== expected.bytes || digest !== expected.sha256) {
            throw new PascualExportError(`Pascual translator package is corrupted: ${name} has ${data.length} bytes, ` +
                `SHA-256 ${digest.slice(0, 12)}…; the pinned member has ${expected.bytes} bytes, ` +
                `SHA-256 ${expected.sha256.slice(0, 12)}….`, {code: 'corrupted'});
        }
        bytes[name] = data;
    }
    const identity = JSON.parse(text(bytes['identity.json']));
    if (!sameJson(identity, pins.identity) || identity.compilerWasmSha256 !== pins.files['compiler.wasm'].sha256) {
        throw new PascualExportError('Pascual translator identity does not match the pinned compiler.', {code: 'mismatch'});
    }
    return Object.freeze({
        // compiler.html concatenates exactly these parts into its worker Blob.
        script: [bytes['jszip.min.js'], '\n', bytes['compiler.js'], '\n', text(bytes['worker.js'])],
        wasm: bytes['compiler.wasm'],
        runtime: JSON.parse(text(bytes['runtime.json'])),
        identity,
        notices: text(bytes['NOTICES.txt'])
    });
}

let cached = null;
// One authenticated package per page. A failed load is not cached.
export function sharedPascualTranslator (options = {}) {
    const key = options.baseURL ?? pascualTranslatorPath();
    if (!cached || cached.key !== key) {
        const promise = loadPascualTranslator({...options, signal: undefined});
        cached = {key, promise};
        promise.catch(() => { if (cached?.promise === promise) cached = null; });
    }
    return cached.promise;
}
export const resetPascualTranslatorCache = () => { cached = null; };

const sourceLines = source => source.split(/\r\n|\r|\n/);
const excerpt = (source, line, column) => {
    const authored = sourceLines(source)[line - 1];
    if (authored === undefined) return '';
    const gutter = String(line).padStart(5);
    const caret = column ? `\n${' '.repeat(gutter.length)} | ${authored.slice(0, column - 1).replace(/[^\t]/g, ' ')}^` : '';
    return `\n${gutter} | ${authored}${caret}`;
};

/**
 * Re-express a worker diagnostic at the authored line. Pascual reports
 * "<message> near row R col C in ./main.pas"; the worker's line-length gate
 * reports "Error: main.pas:L: …". Both become "main.pas:L[:C]: message" with
 * the authored line quoted. The original text is kept for the log.
 */
export function pascualDiagnostic (raw, source) {
    const lines = String(raw || '').split('\n').filter(line => line && !/^Error: Pascual exited \d+$/.test(line));
    for (const line of lines) {
        const pascual = /^(.*?) near row (\d+) col (\d+) in \.\/main\.pas$/.exec(line);
        const length = /^(?:Error: )?main\.pas:(\d+): (.*)$/.exec(line);
        if (!pascual && !length) continue;
        const row = Number(pascual ? pascual[2] : length[1]);
        const column = pascual ? Number(pascual[3]) : null;
        const message = pascual ? pascual[1] : length[2];
        const location = `${ENTRY}:${row}${column ? ':' + column : ''}`;
        return {file: ENTRY, line: row, column, message, raw: String(raw),
            text: `${location}: ${message}${excerpt(source, row, column)}`};
    }
    const message = lines.join('\n') || 'Pascual translation failed.';
    return {file: ENTRY, line: null, column: null, message, raw: String(raw), text: message};
}

/**
 * Translate one source in a fresh worker. Resolves with the ZIP bytes the
 * standalone editor would offer for download; rejects with a
 * PascualExportError whose diagnostic points at the authored line.
 */
export function translatePascalToDesktopC ({source, translator, WorkerImpl = globalThis.Worker,
    createURL = blob => URL.createObjectURL(blob), revokeURL = url => URL.revokeObjectURL(url),
    timeoutMs = PASCUAL_EXPORT_TIMEOUT_MS, signal} = {}) {
    if (typeof source !== 'string') return Promise.reject(new PascualExportError('Pascal source must be text.'));
    if (!WorkerImpl) return Promise.reject(new PascualExportError('This browser cannot start a translator worker.'));
    return new Promise((resolve, reject) => {
        const url = createURL(new Blob(translator.script, {type: 'text/javascript'}));
        const worker = new WorkerImpl(url);
        let timer = null;
        const finish = (error, value) => {
            clearTimeout(timer);
            worker.terminate();
            revokeURL(url);
            signal?.removeEventListener('abort', onAbort);
            if (error) reject(error);
            else resolve(value);
        };
        const onAbort = () => finish(new PascualExportError('Pascual translation stopped.', {code: 'aborted'}));
        if (signal?.aborted) return onAbort();
        signal?.addEventListener('abort', onAbort, {once: true});
        timer = setTimeout(() => finish(new PascualExportError('Pascual translation timed out.', {code: 'timeout'})),
            timeoutMs);
        worker.onmessage = ({data}) => {
            if (data?.error) {
                const diagnostic = pascualDiagnostic(data.error, source);
                finish(new PascualExportError(diagnostic.text, {code: 'diagnostic', diagnostic}));
            } else if (data?.bytes) finish(null, new Uint8Array(data.bytes));
            else finish(new PascualExportError('Pascual translator returned no project.'));
        };
        worker.onerror = event => {
            event?.preventDefault?.();
            const diagnostic = pascualDiagnostic(event?.message || 'Pascual translator worker failed.', source);
            finish(new PascualExportError(diagnostic.text, {code: 'diagnostic', diagnostic}));
        };
        // A transferred copy: the cached package stays usable for the next export.
        const wasm = translator.wasm.slice();
        worker.postMessage({source, wasm, runtime: translator.runtime, identity: translator.identity}, [wasm.buffer]);
    });
}

const slug = name => String(name || '').normalize('NFKD').replace(/[^\w.-]+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '').slice(0, 64);
export const pascualExportFilename = projectTitle => `${slug(projectTitle) || 'program'}-pascual-c.zip`;

/**
 * Translate the current source and describe the result. The project is only
 * read: neither the authored text nor the code document is changed. Identity
 * travels in the filename and the receipt; the ZIP keeps the qualified bytes.
 */
export async function exportPascalDesktopC ({source, projectTitle, loadTranslator = sharedPascualTranslator,
    translate = translatePascalToDesktopC, signal, ...options} = {}) {
    const translator = await loadTranslator({signal});
    const bytes = await translate({source, translator, signal, ...options});
    const sourceSha256 = await hex(new TextEncoder().encode(source));
    const {pascualRevision, crisplibRevision, compilerWasmSha256} = translator.identity;
    return {
        bytes, filename: pascualExportFilename(projectTitle), sourceSha256,
        receipt: {profile: PASCUAL_EXPORT_PROFILE, entry: `source/${ENTRY}`, sourceSha256, pascualRevision,
            crisplibRevision, compilerWasmSha256, build: 'make CC=clang', run: './app', zipBytes: bytes.length}
    };
}

export const pascualExportSummary = ({filename, receipt}) => [
    `Desktop C project ${filename} (${receipt.zipBytes} bytes)`,
    `source/${ENTRY} SHA-256 ${receipt.sourceSha256}`,
    `Pascual ${receipt.pascualRevision.slice(0, 12)} · CrispLib ${receipt.crisplibRevision.slice(0, 12)} · ` +
        `translator Wasm ${receipt.compilerWasmSha256.slice(0, 12)}`,
    `Extract on Linux, then: ${receipt.build} && ${receipt.run}`,
    'manifest.json lists every file and hash; runtime/LICENSE, crisplib/LICENSE and LICENSE.Brickwright hold the notices.'
].join('\n');
