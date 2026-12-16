// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    COMPILED_APP_SCHEMA_VERSION, COMPILED_APP_PROFILES, COMPILED_APP_TARGETS,
    COMPILED_APP_CAPABILITIES, COMPILED_APP_LIMITS, CompiledAppError,
    validateCompiledAppDescriptor
} from '../src/compiled-app-descriptor.mjs';

const digest = '0123456789abcdef'.repeat(4);
const descriptor = overrides => ({schemaVersion: 1, id: 'org.brickwright.demo', name: 'Demo',
    entry: 'src/main.bas', profile: 'bbc-aot-v1', target: 'linux-x64',
    numericProfile: 'binary64', encoding: 'latin1', ...overrides});
const resource = (path, source = path) => ({source, path, sha256: digest});
const rejects = (value, code = 'invalid-app-descriptor', field) => assert.throws(
    () => validateCompiledAppDescriptor(value), error => error instanceof CompiledAppError &&
        error.code === code && error.stage === 'descriptor' &&
        (field === undefined || error.field === field), `${code} at ${field ?? 'a descriptor field'}`);

test('descriptor defaults are explicit, deterministic, and independent of caller-owned data', () => {
    const minimal = validateCompiledAppDescriptor(descriptor());
    assert.deepEqual(minimal, {...descriptor(), capabilities: [], resources: [], build: {optimization: '2'}});
    const input = descriptor({name: 'Zeichenfläche 🎨', capabilities: ['clock', 'bbc.sound', 'bbc.vdu'],
        resources: [resource('assets/z.bin'), resource('assets/a file.bin')], build: {optimization: 's'}});
    const result = validateCompiledAppDescriptor(input);
    assert.deepEqual(result.capabilities, ['bbc.sound', 'bbc.vdu', 'clock']);
    assert.deepEqual(result.resources.map(item => item.path), ['assets/a file.bin', 'assets/z.bin']);
    assert.deepEqual(result, validateCompiledAppDescriptor({...input,
        resources: [...input.resources].reverse(), capabilities: [...input.capabilities].reverse()}));
    input.resources[0].sha256 = 'f'.repeat(64);
    input.resources.push(resource('assets/new.bin'));
    input.capabilities.push('bbc.mouse');
    input.build.optimization = '0';
    assert.equal(result.resources[1].sha256, digest);
    assert.equal(result.resources.length, 2);
    assert.equal(result.capabilities.length, 3);
    assert.equal(result.build.optimization, 's');
    for (const item of [result, result.capabilities, result.resources, ...result.resources, result.build])
        assert.ok(Object.isFrozen(item));
    assert.throws(() => { result.resources[0].path = 'changed'; }, TypeError);
    assert.deepEqual(validateCompiledAppDescriptor(result), result);
});

test('descriptor constants and structured errors are usable without a native provider', () => {
    assert.equal(COMPILED_APP_SCHEMA_VERSION, 1);
    for (const constant of [COMPILED_APP_PROFILES, COMPILED_APP_TARGETS, COMPILED_APP_CAPABILITIES, COMPILED_APP_LIMITS])
        assert.ok(Object.isFrozen(constant));
    const error = new CompiledAppError('invalid-app-descriptor', 'bad input', {field: 'entry'});
    assert.deepEqual(JSON.parse(JSON.stringify(error)), {
        name: 'CompiledAppError', code: 'invalid-app-descriptor', stage: 'descriptor', message: 'bad input', field: 'entry'
    });
});

test('descriptor validation rejects malformed objects and never invokes accessor fields', () => {
    for (const input of [null, undefined, [], true, 1, 'app', new Date(), new (class App {})()]) rejects(input);
    for (const field of ['schemaVersion', 'id', 'name', 'entry', 'profile', 'target', 'numericProfile', 'encoding']) {
        const input = descriptor();
        delete input[field];
        rejects(input, 'invalid-app-descriptor', `descriptor.${field}`);
        rejects(descriptor({[field]: undefined}));
    }
    rejects(descriptor({unknown: true}));
    rejects(descriptor({[Symbol('extra')]: 1}));
    rejects(JSON.parse('{"schemaVersion":1,"__proto__":{}}'));
    let read = false;
    const input = descriptor();
    Object.defineProperty(input, 'entry', {enumerable: true, get() { read = true; return 'main.bas'; }});
    rejects(input);
    assert.equal(read, false);
    const hidden = descriptor();
    Object.defineProperty(hidden, 'target', {enumerable: false, value: 'linux-x64'});
    rejects(hidden);
    assert.equal(validateCompiledAppDescriptor(Object.assign(Object.create(null), descriptor())).id, 'org.brickwright.demo');
});

test('known compatibility profiles and unimplemented targets have distinct admission errors', () => {
    for (const profile of COMPILED_APP_PROFILES.filter(value => value !== 'bbc-aot-v1'))
        rejects(descriptor({profile}), 'unsupported-app-profile', 'profile');
    for (const target of COMPILED_APP_TARGETS.filter(value => value !== 'linux-x64'))
        rejects(descriptor({target}), 'unsupported-app-target', 'target');
    for (const numericProfile of ['native-bbcsdl', 'extended', 'portable-integer'])
        rejects(descriptor({numericProfile}), 'unsupported-app-numeric-profile', 'numericProfile');
    for (const change of [{profile: 'native'}, {target: 'linux-riscv64'}, {numericProfile: 'float'}, {encoding: 'utf8'}])
        rejects(descriptor(change));
});

test('schema values, identity, names, and build choices are not coerced', () => {
    for (const schemaVersion of ['1', 0, 2, NaN, true]) rejects(descriptor({schemaVersion}));
    for (const id of ['', 'demo', 'Org.demo', 'org.1demo', 'org.demo-name', 'org.demo\n', 'a.'.repeat(130) + 'b'])
        rejects(descriptor({id}), 'invalid-app-descriptor', 'id');
    for (const name of ['', ' Demo', 'Demo ', 'Demo\n', 'D\0emo', '\ud800', '\udc00', 'x'.repeat(129), 10])
        rejects(descriptor({name}), 'invalid-app-descriptor', 'name');
    for (const build of [null, [], {optimization: 2}, {optimization: '-O2'}, {optimization: '2;exit'}, {cc: 'clang'}])
        rejects(descriptor({build}));
    for (const optimization of ['0', '1', '2', '3', 's', 'z'])
        assert.equal(validateCompiledAppDescriptor(descriptor({build: {optimization}})).build.optimization, optimization);
});

test('portable paths reject traversal, aliases, device names, and platform-specific syntax', () => {
    for (const path of ['', '/main.bas', '//server/file', 'src//main.bas', 'src/', '../main.bas', 'src/../main.bas',
        './main.bas', 'src/./main.bas', 'src\\main.bas', 'C:/main.bas', 'main.bas:stream',
        'src/main?.bas', 'src/<main>.bas', 'src/main|file.bas', 'main*.bas', '"main.bas"',
        'src/ main.bas', 'src/main.bas ', 'src/.hidden', 'src/main.bas.', 'src/a\n.bas', 'src/a\0.bas',
        'src/\x7f.bas', 'src/café.bas', 'CON', 'con.txt', 'src/AUX.data', 'src/LpT1.bin', 'src/com9.txt',
        'src/CON .txt', 'a'.repeat(121) + '/main.bas', 'a/'.repeat(121) + 'b']) {
        rejects(descriptor({entry: path}), 'invalid-app-descriptor', 'entry');
        rejects(descriptor({resources: [resource(path)]}));
        rejects(descriptor({resources: [resource('assets/valid.bin', path)]}));
    }
    for (const path of ['main.bas', 'src/main file.bas', '_src/main_file.bas', 'src/com10.bin', 'src/console.bin'])
        assert.equal(validateCompiledAppDescriptor(descriptor({entry: path})).entry, path);
});

test('resource inventories reject case collisions and file-directory conflicts in both namespaces', () => {
    for (const resources of [
        [resource('SRC/MAIN.BAS', 'assets/a.bin')],
        [resource('src/main.bas/icon.bin', 'assets/a.bin')],
        [resource('SRC', 'assets/a.bin')],
        [resource('assets/a.bin', 'SRC/MAIN.BAS')],
        [resource('assets/a.bin', 'src/main.bas/icon.bin')],
        [resource('assets/a.bin', 'src')],
        [resource('assets/Icon.bin', 'inputs/a.bin'), resource('assets/icon.bin', 'inputs/b.bin')],
        [resource('assets/icon.bin', 'inputs/a.bin'), resource('assets/icon.bin/child', 'inputs/b.bin')],
        [resource('assets/icon.bin/child', 'inputs/a.bin'), resource('assets/icon.bin', 'inputs/b.bin')],
        [resource('assets/a.bin', 'inputs/Icon.bin'), resource('assets/b.bin', 'inputs/icon.bin')],
        [resource('assets/a.bin', 'inputs/icon.bin'), resource('assets/b.bin', 'inputs/icon.bin/child')]
    ]) rejects(descriptor({resources}));
    // Source and destination namespaces may use the same path for different roles.
    const result = validateCompiledAppDescriptor(descriptor({resources: [
        resource('assets/a.bin', 'assets/b.bin'), resource('assets/b.bin', 'assets/a.bin')
    ]}));
    assert.equal(result.resources.length, 2);
});

test('resource digests, counts, data properties, and array shapes are checked', () => {
    for (const sha256 of ['', digest.slice(1), digest + 'a', digest.toUpperCase(), 'g'.repeat(64), 1])
        rejects(descriptor({resources: [{...resource('assets/a.bin'), sha256}]}));
    for (const value of [null, [], {}, {...resource('assets/a.bin'), ignored: true}])
        rejects(descriptor({resources: [value]}));
    for (const resources of [null, {}, Array(1), Object.assign([], {extra: 1}),
        Array.from({length: COMPILED_APP_LIMITS.maxResources + 1}, (_, index) => resource(`assets/${index}.bin`))])
        rejects(descriptor({resources}));
    let read = false;
    const values = [];
    Object.defineProperty(values, '0', {enumerable: true, get() { read = true; return resource('assets/a.bin'); }});
    rejects(descriptor({resources: values}));
    assert.equal(read, false);
});

test('host capabilities are a bounded, explicit set without duplicates or coercion', () => {
    for (const capabilities of [null, {}, ['bbc.vdu', 'bbc.vdu'], [1], Array(1),
        Array(6).fill('bbc.vdu'), Object.assign(['bbc.vdu'], {extra: 1})]) rejects(descriptor({capabilities}));
    for (const capability of ['files', 'native.sys', 'bbc.events', 'sprites', ''])
        rejects(descriptor({capabilities: [capability]}), 'unsupported-app-capability', 'capabilities[0]');
    assert.deepEqual(validateCompiledAppDescriptor(descriptor({capabilities: [...COMPILED_APP_CAPABILITIES]})).capabilities,
        [...COMPILED_APP_CAPABILITIES].sort());
});
