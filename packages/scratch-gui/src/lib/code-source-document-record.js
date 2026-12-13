// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors

// The persisted Code document record: its shape, limits and validation. Reading a
// project (bw-project-bundle.js) needs only this, so it stays free of the ACK
// compiler routes that code-source-document.js uses for Pascal profiles; those
// load with the Code tab, not on the first page load. code-source-document.js
// re-exports the public names, so callers keep importing from there.
import {ACK_PASCAL_C89_PROVIDER, ACK_SOURCE_LANGUAGE_IDS} from './bw-lang/ack-ids.js';

const deviceAliases = new Map([
    ['uno', 'arduino-uno'], ['nano', 'arduino-nano'], ['mega', 'arduino-mega'],
    ['8086', 'i8086'], ['8088', 'i8086'], ['i8088', 'i8086'],
    ['riscv', 'riscv32'], ['risc-v', 'riscv32'], ['rv32', 'riscv32'],
    ['circuitplayground', 'cpx'], ['adafruit', 'cpx'], ['circuit_playground_express', 'cpx']
]);

export const resolveCodeTarget = target => deviceAliases.get(target) ?? target;

export const CODE_DOCUMENT_VERSION = 1;
export const CODE_DOCUMENT_MAX_BYTES = 512 * 1024;
export const OWNED_CONSOLE_EXECUTION = 'owned-console-v1';
export const DOS_SOURCE_LANGUAGES = Object.freeze({sql: 'i80386', logo: 'i8086'});
export const isDosSourceLanguage = lang => Object.hasOwn(DOS_SOURCE_LANGUAGES, lang);
export const CODE_DOCUMENT_LANGUAGES = Object.freeze([
    'pseudocode', 'python', 'javascript', 'c', 'basic', 'asm', 'micropython',
    'nqc', 'fe', 'tcl', 'forth', 'cowgol', ...Object.keys(DOS_SOURCE_LANGUAGES), ...ACK_SOURCE_LANGUAGE_IDS
]);
export const languages = new Set(CODE_DOCUMENT_LANGUAGES);
export const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
export const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
export const fail = message => { throw new Error(`Code document: ${message}`); };
export const requireLanguage = lang => {
    if (!languages.has(lang)) fail(`unsupported language ${String(lang)}.`);
};
export const requireContract = (execution, lang) => {
    if (execution !== null && (execution !== OWNED_CONSOLE_EXECUTION || lang !== 'javascript')) {
        fail('unsupported source execution contract.');
    }
};
export const requireJson = (value, depth = 0) => {
    if (depth > 32) fail('metadata is nested too deeply.');
    if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
    if (typeof value === 'number' && Number.isFinite(value)) return;
    if (Array.isArray(value)) {
        value.forEach(item => requireJson(item, depth + 1));
        return;
    }
    if (isRecord(value) && (Object.getPrototypeOf(value) === Object.prototype ||
        Object.getPrototypeOf(value) === null)) {
        Object.values(value).forEach(item => requireJson(item, depth + 1));
        return;
    }
    fail('metadata must contain JSON values.');
};
export const copy = value => JSON.parse(JSON.stringify(value));
export const requireOptions = options => {
    if (!isRecord(options)) fail('generation options must be an object.');
    requireJson(options);
};
export const requireRuntime = runtime => {
    if (runtime !== null && (typeof runtime !== 'string' || !runtime || runtime.length > 128)) {
        fail('runtime must be a short identifier or null.');
    }
};
export const pascalId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,127}$/.test(id);
export const pascalProviderId = id => typeof id === 'string' && /^[a-z0-9][a-z0-9._-]{0,127}$/.test(id);
export const crcProvider = id => id === 'standalone-pascal' || id === ACK_PASCAL_C89_PROVIDER;
export const requirePascalRoute = route => {
    if (!isRecord(route) || (route.provider !== null && !pascalProviderId(route.provider)) ||
        !isRecord(route.profiles) || Object.entries(route.profiles).some(([key, id]) => !pascalId(key) || !pascalId(id))) {
        fail('invalid Pascal provider or machine profile.');
    }
    if (route.providerDrafts !== undefined && (!isRecord(route.providerDrafts) ||
        Object.entries(route.providerDrafts).some(([id, code]) => !crcProvider(id) || id === route.provider ||
            typeof code !== 'string'))) fail('invalid inactive Pascal provider draft.');
};
export const requirePascal = selection => {
    requirePascalRoute(selection);
    if (!pascalId(selection.engine)) fail('invalid Pascal engine.');
    if (selection.drafts === undefined) return;
    if (!isRecord(selection.drafts)) fail('Pascal drafts must be an object.');
    for (const [engine, draft] of Object.entries(selection.drafts)) {
        if (!pascalId(engine) || engine === selection.engine || !isRecord(draft) || typeof draft.code !== 'string') {
            fail('invalid inactive Pascal draft.');
        }
        requirePascalRoute(draft);
    }
};
// LLVM-04: the CrispLLVM pack and run profile a C document was built with. The
// manifest digest is the pack's identity; a reopened project whose pack is not
// installed (or pinned differently) shows a missing-package state, never a
// different compiler.
export const requireLlvm = selection => {
    if (!isRecord(selection) || selection.packageId !== 'crispllvm-wasm' ||
        typeof selection.version !== 'string' || !/^[0-9A-Za-z.+-]{1,64}$/.test(selection.version) ||
        typeof selection.manifestSha256 !== 'string' || !/^[a-f0-9]{64}$/.test(selection.manifestSha256) ||
        !pascalId(selection.profile) || Object.keys(selection).some(key =>
            !['packageId', 'version', 'manifestSha256', 'profile'].includes(key))) {
        fail('invalid LLVM pack selection.');
    }
};
export const normalizeTarget = target => {
    if (target === null) return null;
    if (typeof target !== 'string' || !/^[a-z0-9][a-z0-9_-]{0,127}$/i.test(target)) {
        fail('target must be a device identifier or null.');
    }
    return target.toLowerCase();
};
export const checkedJson = record => {
    let text;
    try { text = JSON.stringify(record); } catch (error) { fail('cannot serialize this record.'); }
    if (typeof text !== 'string') fail('record must be an object.');
    if (new TextEncoder().encode(text).byteLength > CODE_DOCUMENT_MAX_BYTES) {
        fail(`exceeds ${CODE_DOCUMENT_MAX_BYTES} bytes; source was not saved.`);
    }
    return text;
};
// Editing must retain the current text even when it outgrows the persistence
// budget. Only a read/save boundary applies that budget; schema errors still
// refuse before an in-memory document changes.
export const validateCodeDocumentShape = record => {
    if (!isRecord(record) || typeof record.lang !== 'string' || typeof record.code !== 'string') {
        fail('must contain string lang and code.');
    }
    // Legacy bundles intentionally retain their exact old shape. Migration is
    // an editor operation, not a project-archive decoding side effect.
    if (!own(record, 'version')) return record;
    if (record.version !== CODE_DOCUMENT_VERSION) {
        fail(`unsupported version ${String(record.version)}; the current project is preserved.`);
    }
    requireLanguage(record.lang);
    requireLanguage(record.selectedLang);
    if (!Number.isSafeInteger(record.revision) || record.revision < 1) fail('invalid source revision.');
    if (normalizeTarget(record.target) !== record.target) fail('target must be normalized.');
    requireRuntime(record.runtime);
    if (own(record, 'pascal')) requirePascal(record.pascal);
    if (own(record, 'llvm')) requireLlvm(record.llvm);
    if (own(record, 'crisplibFirmwareProfile') && !pascalId(record.crisplibFirmwareProfile)) {
        fail('invalid CrispLib firmware profile.');
    }
    requireOptions(record.generationOptions);
    requireContract(record.execution, record.lang);
    if (!isRecord(record.projections)) fail('projections must be an object.');
    for (const [lang, projection] of Object.entries(record.projections)) {
        requireLanguage(lang);
        if (lang === record.lang) fail('a projection cannot replace authored source.');
        if (!isRecord(projection) || typeof projection.code !== 'string' ||
            projection.sourceRevision !== record.revision) fail('projection does not belong to this source revision.');
        requireOptions(projection.options);
        requireJson(projection.diagnostics);
        requireContract(projection.execution, lang);
    }
    return record;
};
export const validateCodeDocumentRecord = record => {
    validateCodeDocumentShape(record);
    checkedJson(record);
    return record;
};
