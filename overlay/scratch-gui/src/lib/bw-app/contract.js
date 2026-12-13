// SPDX-License-Identifier: BSD-3-Clause
// Shared producer/consumer validation. These records bind a provider's claims
// to bytes; they do not certify its compiler, runtime semantics or test reports.
import {applicationAssetPath, applicationSha256, canonicalApplicationJson, validateApplicationSnapshot} from './source.js';
import {inspectApplicationArtifact} from './artifact.js';

export const APPLICATION_DESCRIPTOR_SCHEMA = 'brickwright-app-descriptor-v1';
export const APPLICATION_RECEIPT_SCHEMA = 'brickwright-app-build-v1';
export const APPLICATION_EXECUTIONS = Object.freeze(['native-aot', 'wasm-aot', 'javascript', 'python', 'interpreter', 'hybrid']);
export const APPLICATION_SOURCE_PROFILES = Object.freeze(['scratch-stage', 'arcade', 'crispbasic']);

const record = value => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const text = value => typeof value === 'string' && value.length > 0 && value.length <= 512 && !/[\x00-\x1f]/.test(value);
const sha = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const commit = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
const diagnostic = (code, message, path) => ({code, message, ...(path ? {path} : {})});
const jsonCopy = value => {
    const encoded = canonicalApplicationJson(value);
    if (new TextEncoder().encode(encoded).byteLength > 8 * 1024 * 1024) throw new Error('Contract exceeds 8 MiB.');
    return JSON.parse(encoded);
};
const freeze = value => {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(freeze);
        Object.freeze(value);
    }
    return value;
};
const safePath = applicationAssetPath;
const safeSize = size => Number.isSafeInteger(size) && size >= 0;
const list = (value, path, issues) => {
    if (!Array.isArray(value) || value.some(item => !text(item)) || new Set(value).size !== value.length) {
        issues.push(diagnostic('descriptor-list', `${path} must contain distinct nonempty names.`, path));
        return [];
    }
    return value;
};
const exactKeys = (value, keys, issues, path) => {
    if (!record(value)) return;
    for (const key of Object.keys(value)) {
        if (!keys.includes(key)) issues.push(diagnostic('contract-field', `Unknown ${path} field ${key}.`, `${path}.${key}`));
    }
};
const without = (value, key) => Object.fromEntries(Object.entries(value).filter(([name]) => name !== key));
const identity = snapshot => ({kind: snapshot.kind, snapshotSha256: snapshot.snapshotSha256,
    sourceSha256: snapshot.sourceSha256,
    ...(snapshot.kind === 'authored' ? {revision: snapshot.source.revision} : {})});
const same = (left, right) => left !== undefined && right !== undefined &&
    canonicalApplicationJson(left) === canonicalApplicationJson(right);
const aot = value => value === 'native-aot' || value === 'wasm-aot';
const compiled = value => value === 'native-aot' || value === 'wasm-aot';

export class ApplicationContractError extends Error {
    constructor (diagnostics) {
        super(diagnostics.map(item => item.message).join('\n'));
        this.name = 'ApplicationContractError';
        this.diagnostics = diagnostics;
    }
}

const capture = (value, issues) => {
    try { return jsonCopy(value); } catch (error) {
        issues.push(diagnostic('contract-json', `Contract must be bounded JSON: ${error.message}`));
        return null;
    }
};

const checkTarget = (target, execution, issues) => {
    if (!record(target)) {
        issues.push(diagnostic('target', 'A target OS, architecture, program format and package format are required.', 'target'));
        return;
    }
    exactKeys(target, ['os', 'arch', 'format', 'packageFormat', 'environment'], issues, 'target');
    if (!['directory', 'zip', 'app-bundle', 'apk', 'aab', 'ipa', 'web-directory'].includes(target.packageFormat)) {
        issues.push(diagnostic('package-format', 'Unsupported package format.', 'target.packageFormat'));
    }
    const native = {linux: 'elf', android: 'elf', windows: 'pe', macos: 'mach-o', ios: 'mach-o'};
    const nativePair = native[target.os] === target.format && ['x86_64', 'aarch64'].includes(target.arch);
    const wasmPair = target.os === 'web' && target.format === 'wasm' && target.arch === 'wasm32';
    let supported = execution === 'native-aot' ? nativePair : execution === 'wasm-aot' ? wasmPair :
        execution === 'javascript' ? ['web', ...Object.keys(native)].includes(target.os) && target.format === 'javascript' && target.arch === 'any' :
            execution === 'python' ? ['linux', 'windows', 'macos'].includes(target.os) && target.format === 'python' && target.arch === 'any' :
                ['interpreter', 'hybrid'].includes(execution) && (nativePair || wasmPair);
    if (target.os === 'ios' && target.arch === 'x86_64' && target.environment !== 'simulator') supported = false;
    if (own(target, 'environment') && !['native', 'device', 'simulator', 'browser'].includes(target.environment)) supported = false;
    if (!supported) issues.push(diagnostic('target-profile', 'This execution kind and OS/CPU/program-format combination is not described by contract v1.', 'target'));
    const packageOS = {'app-bundle': ['macos', 'ios'], apk: ['android'], aab: ['android'], ipa: ['ios'], 'web-directory': ['web']};
    if (packageOS[target.packageFormat] && !packageOS[target.packageFormat].includes(target.os)) {
        issues.push(diagnostic('package-target', 'The package format does not match the target OS.', 'target.packageFormat'));
    }
};

export async function validateApplicationDescriptor (input, {snapshot} = {}) {
    const issues = [];
    const value = capture(input, issues);
    const frozenSnapshot = snapshot === undefined ? undefined : capture(snapshot, issues);
    if (!record(value)) return [...issues, diagnostic('descriptor-shape', 'Application descriptor must be an object.')];
    exactKeys(value, ['schema', 'app', 'sourceProfile', 'execution', 'source', 'target', 'entryPoints',
        'requiredOperations', 'optionalOperations', 'requiredLibraries', 'settings', 'build', 'descriptorSha256'], issues, 'descriptor');
    if (value.schema !== APPLICATION_DESCRIPTOR_SCHEMA) issues.push(diagnostic('descriptor-schema', 'Unsupported application descriptor schema.', 'schema'));
    if (!record(value.app) || !text(value.app.id) || !/^[A-Za-z][A-Za-z0-9.-]*$/.test(value.app.id) ||
        !text(value.app.name) || !text(value.app.version)) issues.push(diagnostic('app-identity', 'Application id, name and version are required.', 'app'));
    exactKeys(value.app, ['id', 'name', 'version'], issues, 'app');
    if (!record(value.sourceProfile) || !APPLICATION_SOURCE_PROFILES.includes(value.sourceProfile.id) || value.sourceProfile.version !== 1) {
        issues.push(diagnostic('source-profile', 'Select scratch-stage, arcade or crispbasic source profile version 1.', 'sourceProfile'));
    }
    exactKeys(value.sourceProfile, ['id', 'version'], issues, 'sourceProfile');
    if (!APPLICATION_EXECUTIONS.includes(value.execution)) issues.push(diagnostic('execution-kind', 'Unknown application execution kind.', 'execution'));
    if (!record(value.source) || !['blocks', 'authored'].includes(value.source.kind) ||
        !sha(value.source.sourceSha256) || !sha(value.source.snapshotSha256) ||
        (value.source.kind === 'authored' && (!Number.isSafeInteger(value.source.revision) || value.source.revision < 0)) ||
        (value.source.kind === 'blocks' && own(value.source, 'revision'))) {
        issues.push(diagnostic('source-binding', 'Descriptor needs the immutable source and snapshot digests and authored revision when applicable.', 'source'));
    }
    exactKeys(value.source, ['kind', 'sourceSha256', 'snapshotSha256', 'revision'], issues, 'source');
    checkTarget(value.target, value.execution, issues);
    const entryPoints = list(value.entryPoints, 'entryPoints', issues);
    if (!entryPoints.length) issues.push(diagnostic('entry-points', 'At least one named entry point is required.', 'entryPoints'));
    const required = list(value.requiredOperations, 'requiredOperations', issues);
    const optional = list(value.optionalOperations, 'optionalOperations', issues);
    if (optional.some(item => required.includes(item))) issues.push(diagnostic('operation-overlap', 'An operation cannot be both required and optional.', 'optionalOperations'));
    list(value.requiredLibraries, 'requiredLibraries', issues);
    if (!record(value.settings)) issues.push(diagnostic('build-settings', 'Build settings must be a JSON object.', 'settings'));
    if (own(value, 'build')) {
        const build = value.build;
        if (!record(build)) issues.push(diagnostic('build-request', 'Expected build identity must be an object.', 'build'));
        exactKeys(build, ['provider', 'locks', 'hostAbi'], issues, 'build');
        if (!record(build?.provider) || !text(build.provider.id) || !text(build.provider.version)) {
            issues.push(diagnostic('build-provider', 'A pinned build request needs a named and versioned provider.', 'build.provider'));
        }
        if (!text(build?.hostAbi)) issues.push(diagnostic('host-abi', 'A pinned build request needs its host ABI identity.', 'build.hostAbi'));
        for (const name of ['compiler', 'runtime', 'sdk']) checkLock(build?.locks?.[name], `build.locks.${name}`, issues);
    }
    if (!sha(value.descriptorSha256) || value.descriptorSha256 !== await applicationSha256(canonicalApplicationJson(without(value, 'descriptorSha256')))) {
        issues.push(diagnostic('descriptor-digest', 'Descriptor digest does not match its contents.', 'descriptorSha256'));
    }
    if (snapshot !== undefined) {
        const sourceIssues = await validateApplicationSnapshot(frozenSnapshot);
        issues.push(...sourceIssues);
        if (!sourceIssues.length && !same(value.source, identity(frozenSnapshot))) {
            issues.push(diagnostic('source-mismatch', 'Descriptor refers to a different source snapshot or authored revision.', 'source'));
        }
    }
    return issues;
}

export async function createApplicationDescriptor (input) {
    const issues = [];
    const args = capture(input, issues);
    if (!record(args) || !record(args.snapshot)) throw new ApplicationContractError([...issues,
        diagnostic('source-binding', 'Creating a descriptor requires a source snapshot.')]);
    exactKeys(args, ['snapshot', 'app', 'sourceProfile', 'execution', 'target', 'entryPoints',
        'requiredOperations', 'optionalOperations', 'requiredLibraries', 'settings', 'build'], issues, 'descriptor input');
    issues.push(...await validateApplicationSnapshot(args.snapshot));
    if (issues.length) throw new ApplicationContractError(issues);
    const value = {schema: APPLICATION_DESCRIPTOR_SCHEMA, app: args.app, sourceProfile: args.sourceProfile,
        execution: args.execution, source: identity(args.snapshot), target: args.target,
        entryPoints: own(args, 'entryPoints') ? args.entryPoints : [],
        requiredOperations: own(args, 'requiredOperations') ? args.requiredOperations : [],
        optionalOperations: own(args, 'optionalOperations') ? args.optionalOperations : [],
        requiredLibraries: own(args, 'requiredLibraries') ? args.requiredLibraries : [], settings: own(args, 'settings') ? args.settings : {},
        ...(own(args, 'build') ? {build: args.build} : {})};
    try { value.descriptorSha256 = await applicationSha256(canonicalApplicationJson(value)); } catch (error) {
        throw new ApplicationContractError([diagnostic('descriptor-shape', error.message)]);
    }
    const errors = await validateApplicationDescriptor(value, {snapshot: args.snapshot});
    if (errors.length) throw new ApplicationContractError(errors);
    return freeze(value);
}

const copyFiles = (files, issues) => {
    const copied = Object.create(null);
    if (files === undefined) return copied;
    if (!record(files)) {
        issues.push(diagnostic('artifact-bytes', 'Artifact files must be a map of relative paths to bytes.'));
        return copied;
    }
    const names = Object.keys(files);
    if (names.length > 4096) {
        issues.push(diagnostic('artifact-count', 'Artifact inventory exceeds 4096 files.'));
        return copied;
    }
    let total = 0;
    for (const path of names) {
        const property = Object.getOwnPropertyDescriptor(files, path);
        if (!safePath(path) || !own(property, 'value')) {
            issues.push(diagnostic('artifact-bytes', 'Artifact paths must be relative and file values cannot be accessors.', path));
            continue;
        }
        const bytes = property.value;
        try {
            const view = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes instanceof ArrayBuffer ?
                new Uint8Array(bytes) : ArrayBuffer.isView(bytes) && !(typeof SharedArrayBuffer !== 'undefined' && bytes.buffer instanceof SharedArrayBuffer) ?
                    new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : null;
            if (!view) throw new Error('Artifact file must contain unshared bytes.');
            total += view.byteLength;
            if (total > 512 * 1024 * 1024) {
                issues.push(diagnostic('artifact-size', 'Artifact files exceed 512 MiB.', path));
                break;
            }
            copied[path] = new Uint8Array(view);
        } catch (error) {
            issues.push(diagnostic('artifact-bytes', error.message, path));
        }
    }
    return copied;
};
const fileMeta = async (entry, files) => {
    if (!record(entry)) return entry;
    const bytes = files[entry.path];
    return bytes ? {...entry, bytes: bytes.byteLength, sha256: await applicationSha256(bytes)} : entry;
};
const checkLock = (value, path, issues) => {
    if (!record(value) || !text(value.id) || !text(value.version) || (!sha(value.sha256) && !commit(value.commit))) {
        issues.push(diagnostic('build-lock', `${path} needs an id, version and immutable SHA-256 or commit.`, path));
    }
};

export async function validateBuildReceipt (input, {descriptor, snapshot, files} = {}) {
    const issues = [];
    // Capture every byte before hashing or validating either record asynchronously.
    const bytes = copyFiles(files, issues);
    const value = capture(input, issues);
    const request = capture(descriptor, issues);
    const source = snapshot === undefined ? undefined : capture(snapshot, issues);
    if (!record(value)) return [...issues, diagnostic('receipt-shape', 'Build receipt must be an object.')];
    const requestIssues = await validateApplicationDescriptor(request, source ? {snapshot: source} : {});
    issues.push(...requestIssues);
    exactKeys(value, ['schema', 'descriptorSha256', 'source', 'target', 'execution', 'provider', 'locks', 'hostAbi',
        'operations', 'outputs', 'dependencies', 'sourceMaps', 'stages', 'evidence', 'receiptSha256'], issues, 'receipt');
    if (value.schema !== APPLICATION_RECEIPT_SCHEMA) issues.push(diagnostic('receipt-schema', 'Unsupported application build receipt schema.', 'schema'));
    if (!record(request) || !sha(value.descriptorSha256) || value.descriptorSha256 !== request.descriptorSha256) {
        issues.push(diagnostic('descriptor-mismatch', 'Receipt does not belong to the requested application descriptor.', 'descriptorSha256'));
    }
    for (const field of ['source', 'target', 'execution']) {
        if (!record(request) || !own(value, field) || !own(request, field) || !same(value[field], request[field])) {
            issues.push(diagnostic(`${field}-mismatch`, `Receipt ${field} differs from the requested descriptor.`, field));
        }
    }
    if (!record(value.provider) || !text(value.provider.id) || !text(value.provider.version)) {
        issues.push(diagnostic('build-provider', 'A named and versioned build provider is required.', 'provider'));
    }
    if (!record(value.locks)) issues.push(diagnostic('build-lock', 'Compiler, runtime and SDK locks are required.', 'locks'));
    for (const name of ['compiler', 'runtime', 'sdk']) checkLock(value.locks?.[name], `locks.${name}`, issues);
    if (!text(value.hostAbi)) issues.push(diagnostic('host-abi', 'A versioned host ABI identity is required.', 'hostAbi'));
    if (record(request?.build)) {
        for (const field of ['provider', 'locks', 'hostAbi']) {
            if (!same(value[field], request.build[field])) {
                issues.push(diagnostic('build-identity-mismatch', `Returned ${field} differs from the pinned build request.`, field));
            }
        }
    }
    const operations = list(value.operations, 'operations', issues);
    for (const operation of Array.isArray(request?.requiredOperations) ? request.requiredOperations : []) {
        if (!operations.includes(operation)) issues.push(diagnostic('missing-operation', `Build provider does not implement required operation ${operation}.`, 'operations'));
    }

    const paths = new Set();
    const checkFile = async (entry, path, {allowDuplicate = false} = {}) => {
        if (!record(entry) || !safePath(entry.path) || !safeSize(entry.bytes) || !sha(entry.sha256)) {
            issues.push(diagnostic('artifact-record', `${path} needs a safe relative path, byte count and SHA-256.`, path));
            return null;
        }
        if (paths.has(entry.path) && !allowDuplicate) issues.push(diagnostic('artifact-duplicate', `Duplicate artifact path ${entry.path}.`, path));
        paths.add(entry.path);
        const actual = bytes[entry.path];
        if (!actual) issues.push(diagnostic('artifact-missing', `Missing artifact bytes for ${entry.path}.`, entry.path));
        else if (entry.bytes !== actual.byteLength || entry.sha256 !== await applicationSha256(actual)) {
            issues.push(diagnostic('artifact-digest', `Artifact bytes do not match the receipt: ${entry.path}.`, entry.path));
            return null;
        }
        return actual;
    };
    const outputs = Array.isArray(value.outputs) ? value.outputs : [];
    if (!outputs.length) issues.push(diagnostic('build-output', 'At least one program output is required.', 'outputs'));
    let programs = 0;
    for (let index = 0; index < outputs.length; index++) {
        const entry = outputs[index];
        const path = `outputs[${index}]`;
        const actual = await checkFile(entry, path);
        if (!record(entry)) continue;
        if (!['program', 'host', 'resource', 'package'].includes(entry.role)) issues.push(diagnostic('artifact-role', 'Unknown output role.', path));
        if (entry.execution !== undefined && !APPLICATION_EXECUTIONS.includes(entry.execution)) {
            issues.push(diagnostic('execution-kind', 'Unknown output execution kind.', path));
        }
        const browserHost = value.execution === 'wasm-aot' && entry.role === 'host' && entry.execution === 'javascript';
        if (aot(value.execution) && entry.execution !== undefined && !compiled(entry.execution) && !browserHost) {
            issues.push(diagnostic('aot-interpreter', 'An AOT application cannot contain a declared interpreted program component.', path));
        }
        if (entry.role !== 'program') continue;
        programs++;
        if (value.execution !== 'hybrid' && entry.execution !== value.execution) {
            issues.push(diagnostic('program-execution', 'Program execution kind differs from the application profile.', path));
        }
        if (!actual || !record(value.target)) continue;
        if (['elf', 'pe', 'mach-o', 'wasm'].includes(value.target.format)) {
            try {
                const inspected = inspectApplicationArtifact(actual);
                if (inspected.format !== value.target.format || inspected.arch !== value.target.arch) {
                    issues.push(diagnostic('artifact-target', `Actual ${inspected.format}/${inspected.arch} does not match ${value.target.format}/${value.target.arch}.`, entry.path));
                }
                const acceptedKinds = value.target.os === 'android' ? ['shared-library'] : value.target.format === 'wasm' ? ['module'] : ['executable'];
                if (!acceptedKinds.includes(inspected.kind)) issues.push(diagnostic('artifact-unlinked', `Program is a ${inspected.kind}, not the requested linked application.`, entry.path));
            } catch (error) {
                issues.push(diagnostic(error.code || 'artifact-inspection', error.message, entry.path));
            }
        } else {
            try { new TextDecoder('utf-8', {fatal: true}).decode(actual); } catch (_) {
                issues.push(diagnostic('artifact-text', 'JavaScript/Python program output must be UTF-8 text.', entry.path));
            }
        }
    }
    if (!programs) issues.push(diagnostic('build-output', 'No program output is declared.', 'outputs'));

    const dependencies = Array.isArray(value.dependencies) ? value.dependencies : [];
    if (!Array.isArray(value.dependencies)) issues.push(diagnostic('dependencies', 'A dependency inventory array is required.', 'dependencies'));
    const libraryIds = new Set();
    for (let index = 0; index < dependencies.length; index++) {
        const dependency = dependencies[index];
        const path = `dependencies[${index}]`;
        if (!record(dependency)) { issues.push(diagnostic('dependency', 'Invalid dependency record.', path)); continue; }
        if (!text(dependency.id) || libraryIds.has(dependency.id) || !text(dependency.version) || !text(dependency.license) ||
            !['static', 'dynamic', 'runtime', 'build-only'].includes(dependency.linkMode)) {
            issues.push(diagnostic('dependency', 'Dependencies need unique ids, versions, licenses and explicit link modes.', path));
        }
        libraryIds.add(dependency.id);
        if (own(dependency, 'path')) await checkFile(dependency, path, {allowDuplicate: true});
        else if ((!dependency.system && dependency.linkMode !== 'build-only') || (!sha(dependency.sha256) && !commit(dependency.commit))) {
            issues.push(diagnostic('dependency-bytes', 'A redistributed dependency needs packaged bytes; an external system/build dependency needs an immutable identity.', path));
        }
        const browserHost = value.execution === 'wasm-aot' && dependency.role === 'host' && dependency.execution === 'javascript';
        if (aot(value.execution) && dependency.linkMode !== 'build-only' && dependency.execution !== undefined &&
            !compiled(dependency.execution) && !browserHost) {
            issues.push(diagnostic('aot-interpreter', 'An AOT application cannot depend on a declared interpreter for program execution.', path));
        }
    }
    for (const library of Array.isArray(request?.requiredLibraries) ? request.requiredLibraries : []) {
        if (!libraryIds.has(library)) issues.push(diagnostic('missing-library', `Required library ${library} is absent from the dependency inventory.`, 'dependencies'));
    }

    const maps = Array.isArray(value.sourceMaps) ? value.sourceMaps : [];
    if (!Array.isArray(value.sourceMaps) || (aot(value.execution) && !maps.length)) {
        issues.push(diagnostic('source-map', 'AOT builds require at least one source map bound to the authored snapshot.', 'sourceMaps'));
    }
    for (let index = 0; index < maps.length; index++) {
        const map = maps[index];
        await checkFile(map, `sourceMaps[${index}]`);
        if (!record(map) || map.sourceSha256 !== request?.source?.sourceSha256 ||
            map.snapshotSha256 !== request?.source?.snapshotSha256 ||
            (request?.source?.kind === 'authored' && map.sourceRevision !== request.source.revision)) {
            issues.push(diagnostic('source-map-stale', 'Source map refers to a different source or revision.', `sourceMaps[${index}]`));
        }
    }
    if (!record(value.stages)) issues.push(diagnostic('build-stages', 'Build stage results are required.', 'stages'));
    exactKeys(value.stages, ['built', 'linked', 'executed', 'packaged', 'signed'], issues, 'stages');
    for (const stage of ['built', 'linked', 'executed', 'packaged', 'signed']) {
        if (typeof value.stages?.[stage] !== 'boolean') issues.push(diagnostic('build-stages', `${stage} must be an explicit boolean.`, `stages.${stage}`));
    }
    if (!value.stages?.built || (aot(value.execution) && !value.stages?.linked)) {
        issues.push(diagnostic('build-incomplete', 'Successful AOT outputs require built and linked stages; source generation alone is incomplete.', 'stages'));
    }
    if (value.stages?.signed && !value.stages?.packaged) issues.push(diagnostic('build-stages', 'Signed distribution requires a packaged result.', 'stages.signed'));
    if (value.stages?.packaged && ['zip', 'apk', 'aab', 'ipa'].includes(value.target?.packageFormat) &&
        !outputs.some(entry => record(entry) && entry.role === 'package')) {
        issues.push(diagnostic('package-missing', 'A packaged archive requires its returned package bytes in the output inventory.', 'outputs'));
    }
    if (!record(value.evidence)) issues.push(diagnostic('stage-evidence', 'Evidence must be an object.', 'evidence'));
    exactKeys(value.evidence, ['executed', 'packaged', 'signed'], issues, 'evidence');
    for (const stage of ['executed', 'packaged', 'signed']) {
        if (value.stages?.[stage] && !value.evidence?.[stage]) {
            issues.push(diagnostic('stage-evidence', `${stage} needs an explicit evidence file; a flag alone does not qualify it.`, `evidence.${stage}`));
        } else if (value.evidence?.[stage]) await checkFile(value.evidence[stage], `evidence.${stage}`);
    }
    if (!sha(value.receiptSha256) || value.receiptSha256 !== await applicationSha256(canonicalApplicationJson(without(value, 'receiptSha256')))) {
        issues.push(diagnostic('receipt-digest', 'Build receipt digest does not match its contents.', 'receiptSha256'));
    }
    return issues;
}

export async function createBuildReceipt (input, {files} = {}) {
    const issues = [];
    const bytes = copyFiles(files, issues);
    const args = capture(input, issues);
    if (!record(args) || !record(args.descriptor)) throw new ApplicationContractError([...issues,
        diagnostic('descriptor-shape', 'Creating a receipt requires the requested application descriptor.')]);
    exactKeys(args, ['descriptor', 'provider', 'locks', 'hostAbi', 'operations', 'outputs', 'dependencies',
        'sourceMaps', 'stages', 'evidence'], issues, 'receipt input');
    const descriptor = args.descriptor;
    issues.push(...await validateApplicationDescriptor(descriptor));
    for (const key of ['operations', 'outputs', 'dependencies', 'sourceMaps']) {
        if (own(args, key) && !Array.isArray(args[key])) issues.push(diagnostic('receipt-shape', `${key} must be an array.`, key));
    }
    if (own(args, 'evidence') && !record(args.evidence)) issues.push(diagnostic('stage-evidence', 'Evidence must be an object.', 'evidence'));
    if (issues.length) throw new ApplicationContractError(issues);
    const value = {schema: APPLICATION_RECEIPT_SCHEMA, descriptorSha256: descriptor.descriptorSha256,
        source: descriptor.source, target: descriptor.target, execution: descriptor.execution,
        provider: args.provider, locks: args.locks, hostAbi: args.hostAbi, operations: args.operations || [],
        outputs: [], dependencies: [], sourceMaps: [], stages: args.stages, evidence: {}};
    for (const entry of args.outputs || []) value.outputs.push(await fileMeta(entry, bytes));
    for (const entry of args.dependencies || []) value.dependencies.push(await fileMeta(entry, bytes));
    for (const entry of args.sourceMaps || []) value.sourceMaps.push(await fileMeta({
        sourceSha256: descriptor.source.sourceSha256,
        snapshotSha256: descriptor.source.snapshotSha256,
        ...(descriptor.source.kind === 'authored' ? {sourceRevision: descriptor.source.revision} : {}), ...entry}, bytes));
    for (const [stage, entry] of Object.entries(args.evidence || {})) value.evidence[stage] = await fileMeta(entry, bytes);
    try { value.receiptSha256 = await applicationSha256(canonicalApplicationJson(value)); } catch (error) {
        throw new ApplicationContractError([diagnostic('receipt-shape', error.message)]);
    }
    const errors = await validateBuildReceipt(value, {descriptor, files: bytes});
    if (errors.length) throw new ApplicationContractError(errors);
    return freeze(value);
}
