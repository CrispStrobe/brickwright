// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors

// Provider-neutral build input. This module freezes source ownership and bytes;
// it does not parse a language, generate a project or admit runtime operations.
import {validateCodeDocumentRecord} from '../code-source-document-record.js';

export const APPLICATION_SOURCE_SCHEMA = 'brickwright-app-source-v1';
export const APPLICATION_SOURCE_LIMITS = Object.freeze({jsonBytes: 8 * 1024 * 1024,
    files: 4096, assetBytes: 64 * 1024 * 1024, blocks: 100000, depth: 64});
export const APPLICATION_SOURCE_ORIGIN_SCHEMA = 'brickwright-authored-sb3-origin-v1';
export const APPLICATION_SOURCE_ORIGIN_LIMITS = Object.freeze({archiveBytes: 64 * 1024 * 1024,
    projectBytes: 8 * 1024 * 1024, documentBytes: 2 * 1024 * 1024});

const encoder = new TextEncoder();
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
    [Object.prototype, null].includes(Object.getPrototypeOf(value));
const digestPattern = /^[a-f0-9]{64}$/;
const location = (target, block) => ({target, ...(block === undefined ? {} : {block})});
const issue = (issues, code, message, where = {}) => issues.push({code, message, ...where});

export class ApplicationSourceError extends Error {
    constructor (diagnostics) {
        super(diagnostics.map(item => item.message).join('\n'));
        this.name = 'ApplicationSourceError';
        this.diagnostics = diagnostics;
    }
}

/** JSON with sorted object keys; array order and exact text remain significant. */
export function canonicalApplicationJson (value) {
    const seen = new Set();
    const visit = (item, depth) => {
        if (depth > APPLICATION_SOURCE_LIMITS.depth) throw new Error('JSON is nested too deeply.');
        if (item === null || typeof item === 'string' || typeof item === 'boolean') return JSON.stringify(item);
        if (typeof item === 'number' && Number.isFinite(item)) return JSON.stringify(item);
        if (typeof item !== 'object' || (!Array.isArray(item) && !record(item))) {
            throw new Error('Only finite JSON values are accepted.');
        }
        if (seen.has(item)) throw new Error('JSON must not contain a cycle.');
        seen.add(item);
        let text;
        if (Array.isArray(item)) {
            const parts = [];
            for (let index = 0; index < item.length; index++) {
                if (!own(item, index)) throw new Error('Sparse arrays are not JSON inputs.');
                parts.push(visit(item[index], depth + 1));
            }
            text = '[' + parts.join(',') + ']';
        } else {
            const entries = Object.keys(item).sort().map(key => {
                const descriptor = Object.getOwnPropertyDescriptor(item, key);
                if (!own(descriptor, 'value')) throw new Error('JSON inputs must not contain accessors.');
                return JSON.stringify(key) + ':' + visit(descriptor.value, depth + 1);
            });
            text = '{' + entries.join(',') + '}';
        }
        seen.delete(item);
        return text;
    };
    return visit(value, 0);
}

export async function applicationSha256 (value) {
    const bytes = typeof value === 'string' ? encoder.encode(value) : value;
    const digest = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', bytes));
    return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

const freezeJson = value => {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(freezeJson);
        Object.freeze(value);
    }
    return value;
};

const cloneJson = (value, issues, path) => {
    try {
        const text = canonicalApplicationJson(value);
        if (encoder.encode(text).byteLength > APPLICATION_SOURCE_LIMITS.jsonBytes) {
            throw new Error(`JSON exceeds ${APPLICATION_SOURCE_LIMITS.jsonBytes} bytes.`);
        }
        return JSON.parse(text);
    } catch (error) {
        issue(issues, 'invalid-json', `${path}: ${error.message}`, {path});
        return null;
    }
};

export const applicationAssetPath = path => typeof path === 'string' && path.length > 0 && path.length <= 1024 &&
    !/[\\:\u0000-\u001f\u007f]/.test(path) && !path.split('/').some(part => !part || part === '.' || part === '..');

const copyFiles = (files, issues) => {
    const copied = Object.create(null);
    if (!record(files)) {
        issue(issues, 'invalid-files', 'Assets must be a map of relative paths to byte arrays.');
        return copied;
    }
    const names = Object.keys(files).sort();
    if (names.length > APPLICATION_SOURCE_LIMITS.files) {
        issue(issues, 'asset-count-limit', `At most ${APPLICATION_SOURCE_LIMITS.files} asset files are accepted.`);
        return copied;
    }
    let total = 0;
    for (const path of names) {
        if (!applicationAssetPath(path) || path === 'project.json') {
            issue(issues, 'invalid-asset-path', `Asset path ${JSON.stringify(path)} is not a safe relative asset path.`, {path});
            continue;
        }
        const descriptor = Object.getOwnPropertyDescriptor(files, path);
        const value = descriptor.value;
        if (!own(descriptor, 'value') || !(value instanceof ArrayBuffer || ArrayBuffer.isView(value)) ||
            (typeof SharedArrayBuffer !== 'undefined' && value.buffer instanceof SharedArrayBuffer)) {
            issue(issues, 'invalid-asset-bytes', `Asset ${path} must contain unshared bytes.`, {path});
            continue;
        }
        total += value.byteLength;
        if (total > APPLICATION_SOURCE_LIMITS.assetBytes) {
            issue(issues, 'asset-size-limit', `Asset inputs exceed ${APPLICATION_SOURCE_LIMITS.assetBytes} bytes.`, {path});
            break;
        }
        try {
            const view = value instanceof ArrayBuffer ? new Uint8Array(value) :
                new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
            copied[path] = new Uint8Array(view);
        } catch (_error) {
            issue(issues, 'invalid-asset-bytes', `Asset ${path} bytes are no longer available.`, {path});
        }
    }
    return copied;
};

const primitive = value => {
    if (!Array.isArray(value) || !Number.isInteger(value[0])) return false;
    const [type, contents, id] = value;
    if (type >= 4 && type <= 8) return value.length === 2 &&
        (typeof contents === 'string' || (typeof contents === 'number' && Number.isFinite(contents)));
    if (type === 9 || type === 10) return value.length === 2 && typeof contents === 'string';
    if (type >= 11 && type <= 13) return typeof contents === 'string' && typeof id === 'string' &&
        (value.length === 3 || (type !== 11 && value.length === 5 &&
            value.slice(3).every(coordinate => typeof coordinate === 'number' && Number.isFinite(coordinate))));
    return false;
};

// Inspect structure before a supplier's permissive walker can drop references
// or loop forever. Parent links are checked, but are never execution edges.
function auditProject (project, names, issues) {
    if (!record(project) || !Array.isArray(project.targets) || !project.targets.length) {
        issue(issues, 'invalid-project', 'A Blocks project must contain a nonempty targets array.', {path: 'targets'});
        return;
    }
    if (project.targets.filter(target => target?.isStage === true).length !== 1) {
        issue(issues, 'invalid-stage-count', 'A Blocks project must contain exactly one Stage.', {path: 'targets'});
    }
    let blockCount = 0;
    for (let ti = 0; ti < project.targets.length; ti++) {
        const target = project.targets[ti];
        const name = typeof target?.name === 'string' ? target.name : `target ${ti}`;
        const where = location(name);
        if (!record(target)) {
            issue(issues, 'invalid-target', `Project ${name} is not an object.`, where);
            continue;
        }
        if (typeof target.name !== 'string' || !target.name || typeof target.isStage !== 'boolean') {
            issue(issues, 'invalid-target', `${name}: target name and isStage are required.`, where);
        }
        for (const kind of ['costumes', 'sounds']) {
            if (target[kind] === undefined) continue;
            if (!Array.isArray(target[kind])) {
                issue(issues, 'invalid-assets', `${name}: ${kind} must be an array.`, {...where, path: kind});
                continue;
            }
            target[kind].forEach((asset, index) => {
                const path = record(asset) && (asset.md5ext ||
                    (typeof asset.assetId === 'string' && typeof asset.dataFormat === 'string' ?
                        `${asset.assetId}.${asset.dataFormat}` : null));
                if (!applicationAssetPath(path)) {
                    issue(issues, 'invalid-asset-reference', `${name}: ${kind}[${index}] has no valid asset filename.`,
                        {...where, path: `${kind}[${index}]`});
                } else if (!names.has(path)) {
                    issue(issues, 'missing-asset', `${name}: missing ${kind === 'sounds' ? 'sound' : 'costume'} asset ${path}.`,
                        {...where, path});
                }
            });
        }
        const blocks = target.blocks;
        if (!record(blocks)) {
            issue(issues, 'invalid-blocks', `${name}: blocks must be an object.`, where);
            continue;
        }
        const ids = Object.keys(blocks);
        blockCount += ids.length;
        if (blockCount > APPLICATION_SOURCE_LIMITS.blocks) {
            issue(issues, 'block-count-limit', `Project exceeds ${APPLICATION_SOURCE_LIMITS.blocks} blocks.`, where);
            return;
        }
        const edges = new Map(ids.map(id => [id, []]));
        const reference = (id, value, field, executionEdge = true) => {
            if (value === null || value === undefined) return;
            if (typeof value !== 'string' || !own(blocks, value)) {
                issue(issues, 'missing-block-reference', `${name}: ${id}.${field} refers to a missing block.`,
                    {...location(name, id), path: field});
                return;
            }
            if (executionEdge) edges.get(id).push(value);
        };
        for (const id of ids) {
            const block = blocks[id];
            if (primitive(block) && (block[0] === 12 || block[0] === 13)) continue;
            if (!record(block) || typeof block.opcode !== 'string' || !block.opcode) {
                issue(issues, 'invalid-block', `${name}: block ${id} needs an opcode.`, location(name, id));
                continue;
            }
            reference(id, block.next, 'next');
            reference(id, block.parent, 'parent', false);
            if (block.inputs !== undefined && !record(block.inputs)) {
                issue(issues, 'invalid-inputs', `${name}: block ${id} inputs must be an object.`, location(name, id));
                continue;
            }
            for (const [field, input] of Object.entries(block.inputs || {})) {
                if (!Array.isArray(input) || ![1, 2, 3].includes(input[0]) ||
                    input.length !== (input[0] === 3 ? 3 : 2)) {
                    issue(issues, 'invalid-block-input', `${name}: ${id}.${field} is not a Scratch input.`,
                        {...location(name, id), path: `inputs.${field}`});
                    continue;
                }
                input.slice(1).forEach(value => {
                    if (value === null || primitive(value)) return;
                    if (typeof value === 'string') reference(id, value, `inputs.${field}`);
                    else issue(issues, 'invalid-block-input', `${name}: ${id}.${field} has an invalid value.`,
                        {...location(name, id), path: `inputs.${field}`});
                });
            }
        }
        // Iterative DFS keeps deep but bounded block stacks off the JS call stack.
        const colors = new Map();
        for (const start of ids) {
            if (colors.has(start)) continue;
            const stack = [{id: start, offset: 0}];
            colors.set(start, 1);
            while (stack.length) {
                const current = stack[stack.length - 1];
                const successors = edges.get(current.id);
                if (current.offset === successors.length) {
                    colors.set(current.id, 2);
                    stack.pop();
                    continue;
                }
                const next = successors[current.offset++];
                if (colors.get(next) === 1) {
                    issue(issues, 'block-cycle', `${name}: execution references cycle from ${current.id} to ${next}.`,
                        location(name, current.id));
                } else if (!colors.has(next)) {
                    colors.set(next, 1);
                    stack.push({id: next, offset: 0});
                }
            }
        }
    }
}

const authoredCore = (document, issues) => {
    try {
        validateCodeDocumentRecord(document);
        if (document.version !== 1) throw new Error('Save a versioned Code document before building an application.');
    } catch (error) {
        issue(issues, 'invalid-code-document', error.message, {path: 'document'});
        return null;
    }
    if (document.selectedLang !== document.lang) {
        issue(issues, 'source-selection-required',
            `Select and save the authored ${document.lang} source before building; the selected ${document.selectedLang} view has its own runtime.`,
            {path: 'document.selectedLang'});
    }
    const fields = ['version', 'lang', 'code', 'revision', 'runtime', 'target', 'generationOptions', 'execution',
        'pascal', 'llvm', 'crisplibFirmwareProfile'];
    for (const key of Object.keys(document)) {
        if (!fields.includes(key) && !['selectedLang', 'projections'].includes(key)) {
            issue(issues, 'unknown-document-field', `Source field ${key} needs an application snapshot adapter.`, {path: `document.${key}`});
        }
    }
    return Object.fromEntries(fields.filter(key => own(document, key)).map(key => [key, document[key]]));
};

// Archive context records where the selected document was read. It does not
// supply executable assets, another source graph or a compiler admission.
const originRecord = (value, keys, issues, path) => {
    const invalid = message => issue(issues, 'invalid-source-origin', message, {path});
    if (!record(value)) {
        invalid('Source origin metadata must be an object.');
        return false;
    }
    for (const key of Object.keys(value)) {
        if (!keys.includes(key)) issue(issues, 'invalid-source-origin', `Unknown source origin field ${key}.`,
            {path: `${path}.${key}`});
    }
    for (const key of keys) {
        if (!own(value, key)) issue(issues, 'invalid-source-origin', `Source origin requires ${key}.`,
            {path: `${path}.${key}`});
    }
    return true;
};

const auditOrigin = (origin, kind, issues) => {
    if (kind !== 'authored') issue(issues, 'source-origin-kind',
        'Archive origin requires an explicitly selected authored document.', {path: 'origin'});
    if (!originRecord(origin, ['schema', 'archive', 'project', 'document'], issues, 'origin')) return;
    if (own(origin, 'schema') && origin.schema !== APPLICATION_SOURCE_ORIGIN_SCHEMA) {
        issue(issues, 'invalid-source-origin', 'Unsupported authored archive origin schema.', {path: 'origin.schema'});
    }
    for (const [name, keys, limit] of [
        ['archive', ['bytes', 'sha256'], APPLICATION_SOURCE_ORIGIN_LIMITS.archiveBytes],
        ['project', ['path', 'bytes', 'sha256'], APPLICATION_SOURCE_ORIGIN_LIMITS.projectBytes],
        ['document', ['path', 'section', 'bytes', 'sha256', 'sourceSha256'], APPLICATION_SOURCE_ORIGIN_LIMITS.documentBytes]
    ]) {
        if (!own(origin, name)) continue;
        const member = origin[name], path = `origin.${name}`;
        if (!originRecord(member, keys, issues, path)) continue;
        if (own(member, 'bytes') && (!Number.isSafeInteger(member.bytes) || member.bytes < 1 || member.bytes > limit)) {
            issue(issues, 'invalid-source-origin', `Origin byte length must be a positive integer no greater than ${limit}.`,
                {path: `${path}.bytes`});
        }
        for (const key of name === 'document' ? ['sha256', 'sourceSha256'] : ['sha256']) {
            if (own(member, key) && (typeof member[key] !== 'string' || !digestPattern.test(member[key]))) {
                issue(issues, 'invalid-source-origin', 'Origin digests must be lowercase SHA-256 values.',
                    {path: `${path}.${key}`});
            }
        }
        const expectedPath = {project: 'project.json', document: 'brickwright/state.json'}[name];
        if (expectedPath && own(member, 'path') && member.path !== expectedPath) {
            issue(issues, 'invalid-source-origin', `This origin requires archive member ${expectedPath}.`,
                {path: `${path}.path`});
        }
        if (name === 'document' && own(member, 'section') && member.section !== 'state.code') {
            issue(issues, 'invalid-source-origin', 'This origin selects only the saved state.code document.',
                {path: `${path}.section`});
        }
    }
};

const auditOriginBinding = (origin, sourceSha256, issues) => {
    const declared = origin?.document?.sourceSha256;
    if (typeof declared === 'string' && digestPattern.test(declared) && digestPattern.test(sourceSha256 || '') &&
        declared !== sourceSha256) {
        issue(issues, 'source-origin-mismatch', 'Archive origin refers to different authored source bytes.',
            {path: 'origin.document.sourceSha256'});
    }
};

/** Freeze synchronously before any hashing can yield to editor/asset changes. */
export async function createApplicationSnapshot ({kind, project, document, files = {}, projection, origin} = {}) {
    const issues = [];
    const copiedFiles = copyFiles(files, issues);
    const copiedOrigin = origin === undefined ? undefined : cloneJson(origin, issues, 'origin');
    if (origin !== undefined) auditOrigin(copiedOrigin, kind, issues);
    let source = null;
    if (kind === 'blocks') {
        if (document !== undefined) issue(issues, 'ambiguous-source', 'Blocks snapshots cannot also select an authored document.');
        source = cloneJson(project, issues, 'project');
        auditProject(source, new Set(Object.keys(copiedFiles)), issues);
    } else if (kind === 'authored') {
        const saved = cloneJson(document, issues, 'document');
        source = authoredCore(saved, issues);
        if (project !== undefined) {
            issue(issues, 'ambiguous-project-context',
                'Authored snapshots require an explicit resource adapter; a current Blocks graph cannot be substituted for authored source.');
        }
    } else {
        issue(issues, 'invalid-source-kind', 'Select source kind blocks or authored explicitly.');
    }
    const derived = projection === undefined ? null : cloneJson(projection, issues, 'projection');
    if (projection !== undefined && (!record(derived) || !digestPattern.test(derived.sourceSha256 || '') ||
        !digestPattern.test(derived.snapshotSha256 || ''))) {
        issue(issues, 'unbound-projection', 'A projection must identify both sourceSha256 and the full source-and-assets snapshotSha256.');
    }
    if (derived && kind === 'authored' && source && derived.sourceRevision !== source.revision) {
        issue(issues, 'stale-projection', 'The projection belongs to a different authored source revision.', {path: 'projection.sourceRevision'});
    }
    if (issues.length) throw new ApplicationSourceError(issues);
    const sourceSha256 = await applicationSha256(canonicalApplicationJson(source));
    if (copiedOrigin !== undefined) auditOriginBinding(copiedOrigin, sourceSha256, issues);
    if (issues.length) throw new ApplicationSourceError(issues);
    if (derived && derived.sourceSha256 !== sourceSha256) {
        throw new ApplicationSourceError([{code: 'stale-projection',
            message: 'The projection belongs to different source bytes.', path: 'projection.sourceSha256'}]);
    }
    const entries = await Promise.all(Object.entries(copiedFiles).map(async ([path, bytes]) =>
        ({path, bytes: bytes.byteLength, sha256: await applicationSha256(bytes)})));
    const body = {schema: APPLICATION_SOURCE_SCHEMA, kind, source, sourceSha256, entries,
        ...(copiedOrigin === undefined ? {} : {origin: copiedOrigin})};
    const snapshotSha256 = await applicationSha256(canonicalApplicationJson(body));
    if (derived && derived.snapshotSha256 !== snapshotSha256) {
        throw new ApplicationSourceError([{code: 'stale-projection',
            message: 'The projection belongs to a different source-and-assets snapshot.', path: 'projection.snapshotSha256'}]);
    }
    return {snapshot: freezeJson({...body, snapshotSha256}), files: copiedFiles};
}

/** Validate a saved snapshot, optionally checking the independently read assets. */
export async function validateApplicationSnapshot (input, {files} = {}) {
    const issues = [];
    const snapshot = cloneJson(input, issues, 'snapshot');
    const copiedFiles = files === undefined ? null : copyFiles(files, issues);
    if (!record(snapshot) || snapshot.schema !== APPLICATION_SOURCE_SCHEMA ||
        !['blocks', 'authored'].includes(snapshot.kind)) {
        issue(issues, 'invalid-snapshot', 'Unsupported application source snapshot schema or source kind.');
        return issues;
    }
    const expectedKeys = ['schema', 'kind', 'source', 'sourceSha256', 'entries', 'snapshotSha256'];
    if (Object.keys(snapshot).some(key => key !== 'origin' && !expectedKeys.includes(key)) ||
        expectedKeys.some(key => !own(snapshot, key))) {
        issue(issues, 'invalid-snapshot', 'Snapshot fields do not match the application source contract.');
    }
    if (own(snapshot, 'origin')) {
        auditOrigin(snapshot.origin, snapshot.kind, issues);
        auditOriginBinding(snapshot.origin, snapshot.sourceSha256, issues);
    }
    if (!record(snapshot.source)) issue(issues, 'invalid-source', 'The snapshot source must be an object.');
    if (!digestPattern.test(snapshot.sourceSha256 || '') || !digestPattern.test(snapshot.snapshotSha256 || '')) {
        issue(issues, 'invalid-source-digest', 'Source and snapshot digests must be lowercase SHA-256 values.');
    }
    const entries = snapshot.entries;
    const names = new Set();
    let total = 0;
    if (!Array.isArray(entries) || entries.length > APPLICATION_SOURCE_LIMITS.files) {
        issue(issues, 'invalid-asset-entries', 'Snapshot asset entries must be a bounded array.');
    } else {
        let previous = '';
        for (const entry of entries) {
            if (!record(entry) || !applicationAssetPath(entry.path) || entry.path === 'project.json' ||
                !Number.isSafeInteger(entry.bytes) || entry.bytes < 0 || !digestPattern.test(entry.sha256 || '') ||
                Object.keys(entry).sort().join(',') !== 'bytes,path,sha256') {
                issue(issues, 'invalid-asset-entry', 'An asset receipt needs a safe path, byte length and SHA-256.');
                continue;
            }
            if (entry.path <= previous) issue(issues, 'asset-order', 'Asset entries must have unique paths in sorted order.', {path: entry.path});
            previous = entry.path;
            names.add(entry.path);
            total += entry.bytes;
        }
        if (total > APPLICATION_SOURCE_LIMITS.assetBytes) issue(issues, 'asset-size-limit', 'Snapshot assets exceed the byte limit.');
    }
    if (record(snapshot.source)) {
        if (snapshot.kind === 'blocks') auditProject(snapshot.source, names, issues);
        else {
            const {source} = snapshot;
            authoredCore({...source, selectedLang: source.lang, projections: {}}, issues);
            const permitted = ['version', 'lang', 'code', 'revision', 'runtime', 'target', 'generationOptions', 'execution',
                'pascal', 'llvm', 'crisplibFirmwareProfile'];
            if (Object.keys(source).some(key => !permitted.includes(key))) {
                issue(issues, 'invalid-authored-source', 'Authored source contains generated or unknown fields.');
            }
        }
    }
    if (snapshot.source !== undefined && await applicationSha256(canonicalApplicationJson(snapshot.source)) !== snapshot.sourceSha256) {
        issue(issues, 'source-digest-mismatch', 'Source bytes do not match sourceSha256.');
    }
    const {snapshotSha256, ...body} = snapshot;
    if (await applicationSha256(canonicalApplicationJson(body)) !== snapshotSha256) {
        issue(issues, 'snapshot-digest-mismatch', 'Snapshot metadata does not match snapshotSha256.');
    }
    if (copiedFiles && Array.isArray(entries)) {
        for (const entry of entries) {
            if (!record(entry) || !names.has(entry.path)) continue;
            const bytes = copiedFiles[entry.path];
            if (!bytes) issue(issues, 'missing-asset', `Snapshot asset ${entry.path} was not supplied.`, {path: entry.path});
            else if (bytes.byteLength !== entry.bytes || await applicationSha256(bytes) !== entry.sha256) {
                issue(issues, 'asset-digest-mismatch', `Asset ${entry.path} does not match the snapshot.`, {path: entry.path});
            }
        }
        for (const path of Object.keys(copiedFiles)) {
            if (!names.has(path)) issue(issues, 'unexpected-asset', `Asset ${path} is absent from the snapshot.`, {path});
        }
    }
    return issues;
}
