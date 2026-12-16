// SPDX-License-Identifier: BSD-3-Clause
// The descriptor is shared by browser consumers and native build providers.
// It describes an admitted source profile; validation does not qualify a host.

export const COMPILED_APP_SCHEMA_VERSION = 1;
export const COMPILED_APP_PROFILES = Object.freeze([
    'bbc-aot-v1', 'bbc-interpreter-v1', 'bbc-hybrid-v1'
]);
export const COMPILED_APP_TARGETS = Object.freeze([
    'linux-x64', 'linux-arm64', 'macos-x64', 'macos-arm64',
    'windows-x64', 'windows-arm64', 'android-arm64', 'ios-arm64', 'web-wasm32'
]);
export const COMPILED_APP_CAPABILITIES = Object.freeze([
    'bbc.vdu', 'bbc.keyboard', 'bbc.mouse', 'bbc.sound', 'clock'
]);
export const COMPILED_APP_LIMITS = Object.freeze({
    maxResources: 256,
    maxPathLength: 240,
    maxPathSegmentLength: 120,
    maxNameLength: 128,
    maxIdLength: 255
});

const descriptorKeys = [
    'schemaVersion', 'id', 'name', 'entry', 'profile', 'target',
    'numericProfile', 'encoding', 'capabilities', 'resources', 'build'
];
const requiredKeys = [
    'schemaVersion', 'id', 'name', 'entry', 'profile', 'target', 'numericProfile', 'encoding'
];
const numericProfiles = ['binary64', 'native-bbcsdl', 'extended', 'portable-integer'];
const optimizations = ['0', '1', '2', '3', 's', 'z'];

/** Failures at the application boundary, separate from BASIC source errors. */
export class CompiledAppError extends Error {
    constructor(code, message, {stage = 'descriptor', field, diagnostics} = {}) {
        super(message);
        this.name = 'CompiledAppError';
        this.code = code;
        this.stage = stage;
        if (field !== undefined) this.field = field;
        if (diagnostics !== undefined) this.diagnostics = diagnostics;
    }

    toJSON() {
        return {name: this.name, code: this.code, stage: this.stage, message: this.message,
            ...(this.field === undefined ? {} : {field: this.field}),
            ...(this.diagnostics === undefined ? {} : {diagnostics: this.diagnostics})};
    }
}

function refuse(field, message, code = 'invalid-app-descriptor') {
    throw new CompiledAppError(code, `${field}: ${message}`, {field});
}

function record(value, keys, required, field) {
    if (value === null || typeof value !== 'object' || Array.isArray(value) ||
            ![Object.prototype, null].includes(Object.getPrototypeOf(value)))
        refuse(field, 'expected a plain object');
    for (const key of Reflect.ownKeys(value)) {
        if (typeof key !== 'string' || !keys.includes(key))
            refuse(field, `unknown field ${String(key)}`);
        const property = Object.getOwnPropertyDescriptor(value, key);
        if (!property.enumerable || !Object.hasOwn(property, 'value'))
            refuse(`${field}.${key}`, 'expected an enumerable data property');
    }
    for (const key of required) {
        if (!Object.hasOwn(value, key)) refuse(`${field}.${key}`, 'required field is missing');
    }
    return value;
}

function array(value, limit, field) {
    if (!Array.isArray(value) || Object.getPrototypeOf(value) !== Array.prototype)
        refuse(field, 'expected an array');
    if (value.length > limit) refuse(field, `must contain at most ${limit} entries`);
    for (const key of Reflect.ownKeys(value)) {
        if (key === 'length') continue;
        if (typeof key !== 'string' || !/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= value.length)
            refuse(field, 'array contains an additional property');
        const property = Object.getOwnPropertyDescriptor(value, key);
        if (!property.enumerable || !Object.hasOwn(property, 'value'))
            refuse(`${field}[${key}]`, 'expected an enumerable data property');
    }
    for (let index = 0; index < value.length; index++) {
        if (!Object.hasOwn(value, index)) refuse(`${field}[${index}]`, 'array must not contain holes');
    }
    return value;
}

function choice(value, values, field) {
    if (typeof value !== 'string' || !values.includes(value))
        refuse(field, `expected one of ${values.join(', ')}`);
    return value;
}

function portablePath(value, field) {
    if (typeof value !== 'string' || value.length === 0 || value.length > COMPILED_APP_LIMITS.maxPathLength)
        refuse(field, `expected a relative path of 1–${COMPILED_APP_LIMITS.maxPathLength} characters`);
    // The first profile deliberately uses portable ASCII resource names.
    // Unicode display names are independent of byte-oriented BASIC paths.
    if (!/^[\x20-\x7e]+$/.test(value) || /[\\<>:"|?*]/.test(value))
        refuse(field, 'expected a portable ASCII POSIX path without control or reserved characters');
    for (const segment of value.split('/')) {
        if (!segment || segment.length > COMPILED_APP_LIMITS.maxPathSegmentLength ||
                /^[. ]|[. ]$/.test(segment))
            refuse(field, 'path segments must be nonempty, bounded, and must not begin or end with a dot or space');
        // Windows treats reserved device names as devices even with extensions.
        const base = segment.split('.')[0].replace(/[. ]+$/, '');
        if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/i.test(base))
            refuse(field, 'Windows reserved device names are not portable file names');
    }
    return value;
}

function addPath(used, path, field) {
    const folded = path.toLowerCase();
    for (const previous of used) {
        if (folded === previous.folded || folded.startsWith(`${previous.folded}/`) || previous.folded.startsWith(`${folded}/`))
            refuse(field, `path collides with ${previous.field} (${previous.path}), including case and file/directory conflicts`);
    }
    used.push({folded, path, field});
}

/**
 * Validate and copy CBAPP descriptor version 1 without filesystem or toolchain
 * access. The current provider admits only bbc-aot-v1 / linux-x64 / binary64.
 * Other named roadmap profiles and targets remain distinguishable refusals.
 * Resource source and package names occupy separate namespaces, each including
 * the entry path; neither namespace permits aliases or file/directory conflicts.
 */
export function validateCompiledAppDescriptor(input) {
    record(input, descriptorKeys, requiredKeys, 'descriptor');
    if (input.schemaVersion !== COMPILED_APP_SCHEMA_VERSION)
        refuse('schemaVersion', `expected integer ${COMPILED_APP_SCHEMA_VERSION}`);
    if (typeof input.id !== 'string' || input.id.length > COMPILED_APP_LIMITS.maxIdLength ||
            !/^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*)+$/.test(input.id))
        refuse('id', 'expected a lowercase reverse-domain identifier, such as org.brickwright.demo');
    if (typeof input.name !== 'string' || !input.name || input.name.length > COMPILED_APP_LIMITS.maxNameLength ||
            input.name !== input.name.trim() || /[\x00-\x1f\x7f-\x9f]/.test(input.name) ||
            /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(input.name))
        refuse('name', `expected a nonempty display name of at most ${COMPILED_APP_LIMITS.maxNameLength} characters without edge spaces or controls`);
    const entry = portablePath(input.entry, 'entry');
    const profile = choice(input.profile, COMPILED_APP_PROFILES, 'profile');
    if (profile !== 'bbc-aot-v1')
        refuse('profile', `${profile} is recognized but is not implemented by the compiled-app provider`, 'unsupported-app-profile');
    const target = choice(input.target, COMPILED_APP_TARGETS, 'target');
    if (target !== 'linux-x64')
        refuse('target', `${target} is recognized but is not implemented by the first compiled-app provider`, 'unsupported-app-target');
    const numericProfile = choice(input.numericProfile, numericProfiles, 'numericProfile');
    if (numericProfile !== 'binary64')
        refuse('numericProfile', 'the bbc-aot-v1 application profile requires binary64', 'unsupported-app-numeric-profile');
    if (input.encoding !== 'latin1') refuse('encoding', 'the bbc-aot-v1 application profile requires latin1');

    const capabilities = [], seenCapabilities = new Set();
    for (const [index, capability] of array(Object.hasOwn(input, 'capabilities') ? input.capabilities : [],
        COMPILED_APP_CAPABILITIES.length, 'capabilities').entries()) {
        const field = `capabilities[${index}]`;
        if (typeof capability !== 'string') refuse(field, 'expected a capability name');
        if (!COMPILED_APP_CAPABILITIES.includes(capability))
            refuse(field, `host capability ${capability} is not admitted by bbc-aot-v1`, 'unsupported-app-capability');
        if (seenCapabilities.has(capability)) refuse(field, `duplicate capability ${capability}`);
        seenCapabilities.add(capability);
        capabilities.push(capability);
    }
    capabilities.sort();

    const resources = [], sources = [], destinations = [];
    addPath(sources, entry, 'entry');
    addPath(destinations, entry, 'entry');
    for (const [index, value] of array(Object.hasOwn(input, 'resources') ? input.resources : [],
        COMPILED_APP_LIMITS.maxResources, 'resources').entries()) {
        const field = `resources[${index}]`;
        record(value, ['source', 'path', 'sha256'], ['source', 'path', 'sha256'], field);
        const source = portablePath(value.source, `${field}.source`);
        const path = portablePath(value.path, `${field}.path`);
        if (typeof value.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(value.sha256))
            refuse(`${field}.sha256`, 'expected a lowercase SHA-256 digest of exactly 64 hexadecimal characters');
        addPath(sources, source, `${field}.source`);
        addPath(destinations, path, `${field}.path`);
        resources.push(Object.freeze({source, path, sha256: value.sha256}));
    }
    resources.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);

    const build = Object.hasOwn(input, 'build') ? input.build : {};
    record(build, ['optimization'], [], 'build');
    const optimization = Object.hasOwn(build, 'optimization') ? choice(build.optimization, optimizations, 'build.optimization') : '2';
    return Object.freeze({
        schemaVersion: COMPILED_APP_SCHEMA_VERSION,
        id: input.id, name: input.name, entry, profile, target, numericProfile, encoding: 'latin1',
        capabilities: Object.freeze(capabilities), resources: Object.freeze(resources),
        build: Object.freeze({optimization})
    });
}
