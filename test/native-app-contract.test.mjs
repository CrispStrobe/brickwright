// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {applicationSha256, canonicalApplicationJson, createApplicationSnapshot}
    from '../overlay/scratch-gui/src/lib/bw-app/source.js';
import {ApplicationContractError, createApplicationDescriptor, createBuildReceipt,
    validateApplicationDescriptor, validateBuildReceipt}
    from '../overlay/scratch-gui/src/lib/bw-app/contract.js';
import {elfFixture} from './fixtures/native-app/elf.mjs';

const wasm = Uint8Array.from([0, 97, 115, 109, 1, 0, 0, 0,
    1, 5, 1, 0x60, 0, 1, 0x7f, 3, 2, 1, 0, 7, 7, 1, 3, 102, 111, 111, 0, 0,
    10, 6, 1, 4, 0, 0x41, 42, 0x0b]);
const project = () => ({targets: [{isStage: true, name: 'Stage', blocks: {}, costumes: [], sounds: [],
    variables: {}, lists: {}, broadcasts: {}}], extensions: [], monitors: [], meta: {}});
const config = () => ({app: {id: 'org.brickwright.test', name: 'Receipt test', version: '0.1.0'},
    sourceProfile: {id: 'scratch-stage', version: 1}, execution: 'wasm-aot',
    target: {os: 'web', arch: 'wasm32', format: 'wasm', packageFormat: 'web-directory'},
    entryPoints: ['flag'], requiredOperations: ['stage.frame'], optionalOperations: ['audio.tone'],
    requiredLibraries: [], settings: {optimize: 'size'}});
const receiptInput = descriptor => ({descriptor, provider: {id: 'fixture-provider', version: '1'},
    locks: {compiler: {id: 'fixture-compiler', version: '1', sha256: 'a'.repeat(64)},
        runtime: {id: 'fixture-runtime', version: '1', commit: 'b'.repeat(40)},
        sdk: {id: 'fixture-sdk', version: '1', sha256: 'c'.repeat(64)}},
    hostAbi: 'fixture-host-v1', operations: ['stage.frame'], outputs: [{path: 'app.wasm', role: 'program', execution: 'wasm-aot'}],
    dependencies: [], sourceMaps: [{path: 'app.map.json'}],
    stages: {built: true, linked: true, executed: false, packaged: false, signed: false}});
const fixture = async ({authored = false} = {}) => {
    const {snapshot} = await createApplicationSnapshot(authored ? {kind: 'authored', document: {
        version: 1, lang: 'pseudocode', code: 'WHEN FLAG CLICKED\n  SAY 42\n', revision: 3,
        selectedLang: 'pseudocode', runtime: null, target: null, generationOptions: {}, execution: null, projections: {}
    }} : {kind: 'blocks', project: project()});
    const descriptor = await createApplicationDescriptor({snapshot, ...config()});
    const files = {'app.wasm': new Uint8Array(wasm), 'app.map.json': new TextEncoder().encode('{"source":"flag"}')};
    const receipt = await createBuildReceipt(receiptInput(descriptor), {files});
    return {snapshot, descriptor, files, receipt};
};
const clone = value => JSON.parse(JSON.stringify(value));
const codes = diagnostics => diagnostics.map(item => item.code);
const resign = async (value, field) => {
    delete value[field];
    value[field] = await applicationSha256(canonicalApplicationJson(value));
    return value;
};
const rejected = async (promise, code) => assert.rejects(promise, error => {
    assert.ok(error instanceof ApplicationContractError);
    assert.ok(codes(error.diagnostics).includes(code), JSON.stringify(error.diagnostics));
    return true;
});

test('producer and consumer agree on immutable descriptor and real Wasm output identities', async () => {
    const {snapshot, descriptor, receipt, files} = await fixture();
    assert.deepEqual(await validateApplicationDescriptor(clone(descriptor), {snapshot}), []);
    assert.deepEqual(await validateBuildReceipt(clone(receipt), {descriptor, snapshot, files}), []);
    assert.equal(receipt.outputs[0].sha256, await applicationSha256(wasm));
    assert.equal(receipt.sourceMaps[0].snapshotSha256, snapshot.snapshotSha256);
    assert.equal((await WebAssembly.instantiate(files['app.wasm'])).instance.exports.foo(), 42);
    assert.ok(Object.isFrozen(descriptor.target));
    assert.ok(Object.isFrozen(receipt.outputs[0]));
    assert.deepEqual(receipt.stages, {built: true, linked: true, executed: false, packaged: false, signed: false});
});

test('profile kinds and platform pairs are explicit and unknown configuration cannot erase requirements', async () => {
    const {snapshot} = await fixture();
    await rejected(createApplicationDescriptor({snapshot, ...config(), execution: 'compiled'}), 'execution-kind');
    await rejected(createApplicationDescriptor({snapshot, ...config(), target: {...config().target, arch: 'aarch64'}}), 'target-profile');
    await rejected(createApplicationDescriptor({snapshot, ...config(), requiredOperatons: ['important.operation']}), 'contract-field');
    await rejected(createApplicationDescriptor({snapshot, ...config(), requiredOperations: false}), 'descriptor-list');
    await rejected(createApplicationDescriptor({snapshot, ...config(), settings: 0}), 'build-settings');
    await rejected(createApplicationDescriptor({snapshot, ...config(), optionalOperations: ['stage.frame']}), 'operation-overlap');
    const js = await createApplicationDescriptor({snapshot, ...config(), execution: 'javascript',
        target: {os: 'web', arch: 'any', format: 'javascript', packageFormat: 'web-directory'}});
    assert.equal(js.execution, 'javascript');
    assert.notEqual(js.descriptorSha256, (await createApplicationDescriptor({snapshot, ...config()})).descriptorSha256);
});

test('wrong source, changed assets and authored revisions invalidate source and map bindings', async () => {
    const {snapshot, descriptor, receipt, files} = await fixture({authored: true});
    const {snapshot: changed} = await createApplicationSnapshot({kind: 'authored', document: {
        ...snapshot.source, selectedLang: snapshot.source.lang, projections: {}
    }, files: {'new.bin': Uint8Array.of(42)}});
    assert.ok(codes(await validateApplicationDescriptor(descriptor, {snapshot: changed})).includes('source-mismatch'));
    const stale = clone(receipt);
    stale.sourceMaps[0].sourceRevision = 2;
    await resign(stale, 'receiptSha256');
    assert.ok(codes(await validateBuildReceipt(stale, {descriptor, files})).includes('source-map-stale'));
    stale.sourceMaps[0].sourceRevision = 3;
    stale.sourceMaps[0].snapshotSha256 = changed.snapshotSha256;
    await resign(stale, 'receiptSha256');
    assert.ok(codes(await validateBuildReceipt(stale, {descriptor, files})).includes('source-map-stale'));
    const other = await createApplicationDescriptor({snapshot: changed, ...config()});
    const issues = codes(await validateBuildReceipt(receipt, {descriptor: other, files}));
    assert.ok(issues.includes('descriptor-mismatch'));
    assert.ok(issues.includes('source-mismatch'));
});

test('missing operations, libraries and exact compiler locks are aggregate refusals', async () => {
    const {snapshot, files} = await fixture();
    const descriptor = await createApplicationDescriptor({snapshot, ...config(), requiredLibraries: ['SDL3']});
    const input = receiptInput(descriptor);
    input.operations = [];
    input.locks.compiler = {id: 'clang', version: 'latest'};
    await assert.rejects(createBuildReceipt(input, {files}), error => {
        assert.ok(error instanceof ApplicationContractError);
        for (const code of ['missing-operation', 'missing-library', 'build-lock']) assert.ok(codes(error.diagnostics).includes(code));
        return true;
    });
});

test('a pinned build request rejects changed provider, compiler, SDK, runtime or host identities', async () => {
    const {snapshot, descriptor: prepared, files} = await fixture();
    const {provider, locks, hostAbi} = receiptInput(prepared);
    const descriptor = await createApplicationDescriptor({snapshot, ...config(), build: {provider, locks, hostAbi}});
    const receipt = await createBuildReceipt(receiptInput(descriptor), {files});
    assert.deepEqual(await validateBuildReceipt(receipt, {descriptor, files}), []);
    for (const mutate of [
        record => { record.provider.version = '2'; },
        record => { record.locks.compiler.sha256 = 'f'.repeat(64); },
        record => { record.locks.sdk.sha256 = 'f'.repeat(64); },
        record => { record.locks.runtime.commit = 'f'.repeat(40); },
        record => { record.hostAbi = 'different-host-v2'; }
    ]) {
        const changed = clone(receipt);
        mutate(changed);
        await resign(changed, 'receiptSha256');
        assert.ok(codes(await validateBuildReceipt(changed, {descriptor, files})).includes('build-identity-mismatch'));
    }
});

test('AOT rejects declared interpreter dependencies and program components even after valid rehashing', async () => {
    const {descriptor, files, receipt} = await fixture();
    const wrapped = clone(receipt);
    wrapped.outputs[0].execution = 'interpreter';
    wrapped.dependencies.push({id: 'pxt-vm', version: '1', license: 'MIT', linkMode: 'static',
        system: true, sha256: 'd'.repeat(64), execution: 'interpreter'});
    await resign(wrapped, 'receiptSha256');
    const issues = codes(await validateBuildReceipt(wrapped, {descriptor, files}));
    assert.ok(issues.includes('aot-interpreter'));
    assert.ok(issues.includes('program-execution'));
    const incomplete = receiptInput(descriptor);
    incomplete.stages.linked = false;
    await rejected(createBuildReceipt(incomplete, {files}), 'build-incomplete');
});

test('Wasm permits explicit JavaScript host glue and build-only interpreters without relabeling user logic', async () => {
    const {descriptor, files} = await fixture();
    const input = receiptInput(descriptor);
    input.outputs.push({path: 'host.js', role: 'host', execution: 'javascript'});
    input.dependencies.push({id: 'generator', version: '1', license: 'MIT', linkMode: 'build-only',
        commit: 'e'.repeat(40), execution: 'python'});
    const supplied = {...files, 'host.js': 'WebAssembly.instantiateStreaming(fetch("app.wasm"));'};
    const receipt = await createBuildReceipt(input, {files: supplied});
    assert.deepEqual(await validateBuildReceipt(receipt, {descriptor, files: supplied}), []);
    input.outputs[1].role = 'program';
    await rejected(createBuildReceipt(input, {files: supplied}), 'aot-interpreter');
});

test('receipt fields cannot substitute for missing, altered or renamed artifact bytes', async () => {
    const {descriptor, files, receipt} = await fixture();
    assert.ok(codes(await validateBuildReceipt(receipt, {descriptor})).includes('artifact-missing'));
    const changed = {...files, 'app.wasm': Uint8Array.of(0, 1, 2, 3)};
    assert.ok(codes(await validateBuildReceipt(receipt, {descriptor, files: changed})).includes('artifact-digest'));
    const fake = receiptInput(descriptor);
    const renamed = {...files, 'app.wasm': new TextEncoder().encode('This is a generated source ZIP, not machine code.')};
    await rejected(createBuildReceipt(fake, {files: renamed}), 'artifact-format');
    const unsafe = clone(receipt);
    unsafe.outputs[0].path = '../app.wasm';
    await resign(unsafe, 'receiptSha256');
    assert.ok(codes(await validateBuildReceipt(unsafe, {descriptor, files})).includes('artifact-record'));
    const damaged = clone(receipt);
    damaged.hostAbi = 'different-host-v2';
    assert.ok(codes(await validateBuildReceipt(damaged, {descriptor, files})).includes('receipt-digest'));
});

test('native ELF program receipts refuse an unexecutable entry even after correct output and receipt rehashing', async () => {
    const {snapshot} = await fixture();
    const descriptor = await createApplicationDescriptor({snapshot, ...config(), execution: 'native-aot',
        target: {os: 'linux', arch: 'x86_64', format: 'elf', packageFormat: 'directory'}});
    const input = receiptInput(descriptor);
    input.outputs = [{path: 'app.elf', role: 'program', execution: 'native-aot'}];
    const files = {'app.elf': elfFixture(), 'app.map.json': '{}'};
    const receipt = await createBuildReceipt(input, {files});
    assert.deepEqual(await validateBuildReceipt(receipt, {descriptor, files}), []);
    for (const damaged of [
        elfFixture({segments: [{type: 1, flags: 4, address: 0x1000n, bytes: Uint8Array.of(0xc3)}]}),
        elfFixture({entry: 0xfffn}),
        elfFixture({entry: 0x1001n,
            segments: [{type: 1, flags: 5, address: 0x1000n, memorySize: 8n, bytes: Uint8Array.of(0xc3)}]})
    ]) {
        const supplied = {...files, 'app.elf': damaged};
        await rejected(createBuildReceipt(input, {files: supplied}), 'artifact-entry');
        const rewritten = clone(receipt);
        rewritten.outputs[0].bytes = damaged.length;
        rewritten.outputs[0].sha256 = await applicationSha256(damaged);
        await resign(rewritten, 'receiptSha256');
        assert.deepEqual(codes(await validateBuildReceipt(rewritten, {descriptor, files: supplied})), ['artifact-entry']);
    }
    assert.deepEqual(await validateBuildReceipt(receipt, {descriptor, files}), [], 'Unchanged valid bytes still verify.');
});

test('Android shared-library receipts and bare ELF object inspection keep their distinct roles', async () => {
    const {snapshot} = await fixture();
    const descriptor = await createApplicationDescriptor({snapshot, ...config(), execution: 'native-aot',
        target: {os: 'android', arch: 'aarch64', format: 'elf', packageFormat: 'apk'}});
    const input = receiptInput(descriptor);
    input.outputs = [{path: 'libapp.so', role: 'program', execution: 'native-aot'}];
    const files = {'libapp.so': elfFixture({machine: 183, type: 3, entry: 0n,
        segments: [{type: 1, flags: 4, address: 0x1000n, bytes: Uint8Array.of(0)}]}), 'app.map.json': '{}'};
    const receipt = await createBuildReceipt(input, {files});
    assert.deepEqual(await validateBuildReceipt(receipt, {descriptor, files}), []);
    const object = elfFixture({machine: 183, type: 1, entry: 0n, segments: []});
    await rejected(createBuildReceipt(input, {files: {...files, 'libapp.so': object}}), 'artifact-unlinked');
});

test('executed, packaged and signed claims need their own returned evidence', async () => {
    const {descriptor, files} = await fixture();
    const input = receiptInput(descriptor);
    input.stages.executed = true;
    await rejected(createBuildReceipt(input, {files}), 'stage-evidence');
    input.evidence = {executed: {path: 'run.json'}};
    const receipt = await createBuildReceipt(input, {files: {...files, 'run.json': '{"exit":0}'}});
    assert.equal(receipt.stages.executed, true);
    assert.equal(receipt.stages.packaged, false);
    assert.ok(codes(await validateBuildReceipt(receipt, {descriptor, files})).includes('artifact-missing'));
    input.stages.signed = true;
    await rejected(createBuildReceipt(input, {files}), 'build-stages');
});

test('archive package claims require returned package bytes, separate from the program and report', async () => {
    const {snapshot, files} = await fixture();
    const descriptor = await createApplicationDescriptor({snapshot, ...config(), target: {...config().target, packageFormat: 'zip'}});
    const input = receiptInput(descriptor);
    input.stages.packaged = true;
    input.evidence = {packaged: {path: 'package.json'}};
    await rejected(createBuildReceipt(input, {files: {...files, 'package.json': '{}'}}), 'package-missing');
});

test('receipt creation and verification capture files before asynchronous work', async () => {
    const {descriptor, files, receipt} = await fixture();
    const pending = createBuildReceipt(receiptInput(descriptor), {files});
    files['app.wasm'].fill(0);
    assert.deepEqual(await pending, receipt);
    files['app.wasm'] = new Uint8Array(wasm);
    const validating = validateBuildReceipt(receipt, {descriptor, files});
    files['app.wasm'].fill(0);
    assert.deepEqual(await validating, []);
});

test('malformed direct consumer inputs return diagnostics rather than throwing', async () => {
    const {snapshot, descriptor, receipt, files} = await fixture();
    for (const key of ['source', 'app', 'target', 'sourceProfile']) {
        const malformed = clone(descriptor);
        delete malformed[key];
        assert.ok((await validateApplicationDescriptor(malformed, {snapshot})).length);
    }
    for (const requiredOperations of [{}, false, 1, 'operation']) {
        assert.ok((await validateBuildReceipt(receipt, {descriptor: {...descriptor, requiredOperations}, files})).length);
    }
    for (const malformed of [null, [], 42, {}, {...receipt, sourceMaps: 'map'}, {...receipt, outputs: [null]}]) {
        assert.ok((await validateBuildReceipt(malformed, {descriptor, files})).length);
    }
    for (const field of ['outputs', 'dependencies', 'sourceMaps']) {
        await rejected(createBuildReceipt({...receiptInput(descriptor), [field]: [null]}, {files}),
            field === 'dependencies' ? 'dependency' : 'artifact-record');
    }
});
