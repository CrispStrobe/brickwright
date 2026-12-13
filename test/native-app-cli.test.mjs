// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chmod, mkdtemp, mkdir, readFile, writeFile, rm, symlink} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import {createApplicationSnapshot} from '../overlay/scratch-gui/src/lib/bw-app/source.js';
import {createApplicationDescriptor, createBuildReceipt} from '../overlay/scratch-gui/src/lib/bw-app/contract.js';

const root = path.resolve(import.meta.dirname, '..');
const invoke = (...args) => {
    const result = spawnSync(process.execPath, ['bin/bwlite.mjs', 'app', ...args], {cwd: root, encoding: 'utf8'});
    assert.ifError(result.error);
    return {...result, json: result.stdout.trim().startsWith('{') ? JSON.parse(result.stdout) : null};
};
const project = () => ({targets: [{isStage: true, name: 'Stage', blocks: {}, variables: {},
    lists: {}, broadcasts: {}, costumes: [], sounds: [], currentCostume: 0}], monitors: [], extensions: [], meta: {}});
const document = () => ({version: 1, lang: 'pseudocode', code: 'WHEN FLAG CLICKED\r\n  SAY "hello"\r\n',
    revision: 3, selectedLang: 'pseudocode', target: null, runtime: null, generationOptions: {}, execution: null, projections: {}});
const scratch = async t => {
    const directory = await mkdtemp(path.join(tmpdir(), 'bw-app-cli-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    return directory;
};
const jsonFile = async (directory, name, data) => {
    const filename = path.join(directory, name);
    await writeFile(filename, JSON.stringify(data));
    return filename;
};

test('public app command exposes contract tools and requires explicit build inputs', () => {
    const help = invoke('--help');
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /snapshot.*PROJECT/);
    assert.match(help.stdout, /build.*SOURCE.*--provider arcade-linux-x86_64-experimental/);
    assert.match(help.stdout, /does not execute|does not.*execute|It does not execute/);
    const build = invoke('build', 'demo.sb3');
    assert.equal(build.status, 2);
    assert.equal(build.json.ok, false);
    assert.equal(build.json.diagnostics[0].code, 'app-usage');
});

test('saved SB3 archives and project JSON use the same canonical source/asset contract', async t => {
    const directory = await scratch(t);
    const inputProject = project();
    inputProject.targets[0].costumes = [{name: 'Pixel', assetId: 'pixel', md5ext: 'pixel.svg', dataFormat: 'svg'}];
    const assets = path.join(directory, 'assets');
    await mkdir(assets);
    await writeFile(path.join(assets, 'pixel.svg'), '<svg/>');
    await writeFile(path.join(assets, 'unused.bin'), Buffer.from([0, 130, 255]));
    const input = await jsonFile(directory, 'project.json', inputProject);
    const archive = new JSZip().file('unused.bin', Buffer.from([0, 130, 255]))
        .file('project.json', JSON.stringify(inputProject, null, 2)).file('pixel.svg', '<svg/>');
    const sb3 = path.join(directory, 'saved.sb3');
    await writeFile(sb3, await archive.generateAsync({type: 'nodebuffer'}));
    const first = invoke('snapshot', input, '--kind', 'blocks', '--assets', assets);
    const reopened = invoke('snapshot', sb3, '--kind', 'blocks');
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.equal(reopened.status, 0, reopened.stdout + reopened.stderr);
    assert.deepEqual(first.json, reopened.json);
    assert.deepEqual(first.json.entries.map(entry => entry.path), ['pixel.svg', 'unused.bin']);
    await writeFile(path.join(assets, 'unused.bin'), Buffer.from([0, 130, 254]));
    const edited = invoke('snapshot', input, '--kind', 'blocks', '--assets', assets);
    assert.equal(edited.status, 0, edited.stdout);
    assert.equal(edited.json.sourceSha256, first.json.sourceSha256);
    assert.notEqual(edited.json.snapshotSha256, first.json.snapshotSha256);
});

test('authored records retain exact text and revision without applying Blocks', async t => {
    const directory = await scratch(t);
    const record = document();
    const input = await jsonFile(directory, 'code.json', record);
    const first = invoke('snapshot', input, '--kind', 'authored');
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.equal(first.json.source.code, record.code);
    assert.equal(first.json.source.revision, 3);
    record.code += '  WAIT 1\r\n';
    record.revision++;
    await writeFile(input, JSON.stringify(record));
    const edited = invoke('snapshot', input, '--kind', 'authored');
    assert.equal(edited.status, 0, edited.stdout);
    assert.notEqual(first.json.sourceSha256, edited.json.sourceSha256);
    assert.notEqual(first.json.snapshotSha256, edited.json.snapshotSha256);
    assert.deepEqual(JSON.parse(await readFile(input, 'utf8')), record);
});

test('refusals preserve existing output, source files and source assets', async t => {
    const directory = await scratch(t);
    const input = await jsonFile(directory, 'project.json', project());
    const assets = path.join(directory, 'assets');
    await mkdir(assets);
    const asset = path.join(assets, 'drawing.svg');
    await writeFile(asset, '<svg/>');
    const output = path.join(directory, 'receipt.json');
    await writeFile(output, 'keep previous output');
    const ambiguous = invoke('snapshot', input, '--out', output);
    assert.equal(ambiguous.status, 2);
    assert.equal(await readFile(output, 'utf8'), 'keep previous output');
    const self = invoke('snapshot', input, '--kind', 'blocks', '--out', input);
    assert.equal(self.status, 2);
    assert.equal(self.json.diagnostics[0].code, 'app-output-is-input');
    assert.deepEqual(JSON.parse(await readFile(input, 'utf8')), project());
    const assetOutput = invoke('snapshot', input, '--kind', 'blocks', '--assets', assets, '--out', asset);
    assert.equal(assetOutput.status, 2);
    assert.equal(assetOutput.json.diagnostics[0].code, 'app-output-is-asset');
    assert.equal(await readFile(asset, 'utf8'), '<svg/>');
    const duplicate = invoke('snapshot', input, '--kind', 'blocks', '--kind', 'authored');
    assert.equal(duplicate.status, 2);
    assert.equal(duplicate.json.diagnostics[0].code, 'app-usage');
});

test('archive path normalization is refused before a snapshot is returned', async t => {
    const directory = await scratch(t);
    const archive = new JSZip().file('project.json', JSON.stringify(project())).file('../escaped.txt', 'wrong location');
    const sb3 = path.join(directory, 'unsafe.sb3');
    await writeFile(sb3, await archive.generateAsync({type: 'nodebuffer'}));
    const result = invoke('snapshot', sb3, '--kind', 'blocks');
    assert.equal(result.status, 2);
    assert.equal(result.json.diagnostics[0].code, 'app-asset-path');
});

// This module returns 42 from main. The bytes are an independent Wasm fixture,
// not the output of the parser under test and not a platform qualification.
const wasm = Uint8Array.from([
    0, 97, 115, 109, 1, 0, 0, 0,
    1, 5, 1, 96, 0, 1, 127,
    3, 2, 1, 0,
    7, 8, 1, 4, 109, 97, 105, 110, 0, 0,
    10, 6, 1, 4, 0, 65, 42, 11
]);

// Small independent ELF structure for permission/role checks. Execution of
// actual compiled user code is covered separately by the native provider suite.
const nativeElf = shared => {
    const bytes = new Uint8Array(121);
    bytes.set([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1]);
    const view = new DataView(bytes.buffer);
    view.setUint16(16, shared ? 3 : 2, true);
    view.setUint16(18, 62, true);
    view.setUint32(20, 1, true);
    view.setBigUint64(24, shared ? 0n : 0x400078n, true);
    view.setBigUint64(32, 64n, true);
    view.setUint16(52, 64, true);
    view.setUint16(54, 56, true);
    view.setUint16(56, 1, true);
    view.setUint32(64, 1, true);
    view.setUint32(68, 5, true);
    view.setBigUint64(80, 0x400000n, true);
    view.setBigUint64(96, BigInt(bytes.length), true);
    view.setBigUint64(104, BigInt(bytes.length), true);
    bytes[120] = 0xc3;
    return bytes;
};

async function buildFixture (directory, {stageEvidence = false, nativeTarget} = {}) {
    const {snapshot} = await createApplicationSnapshot({kind: 'blocks', project: project()});
    const config = {app: {id: 'org.brickwright.contract-fixture', name: 'Contract fixture', version: '0.1.0'},
        sourceProfile: {id: 'scratch-stage', version: 1}, execution: nativeTarget ? 'native-aot' : 'wasm-aot',
        target: nativeTarget ? {os: nativeTarget, arch: 'x86_64', format: 'elf', packageFormat: 'directory'} :
            {os: 'web', arch: 'wasm32', format: 'wasm', packageFormat: 'directory'},
        entryPoints: ['green-flag'], requiredOperations: ['stage.frame'], optionalOperations: [], settings: {}};
    const descriptor = await createApplicationDescriptor({...config, snapshot});
    const map = new TextEncoder().encode(JSON.stringify({version: 1, sourceSha256: snapshot.sourceSha256, mappings: []}));
    const program = nativeTarget ? 'app.elf' : 'app.wasm';
    const files = {[program]: nativeTarget ? nativeElf(nativeTarget === 'android') : wasm, 'app.map.json': map};
    if (nativeTarget) files['binary-resource.elf'] = nativeElf(false);
    if (stageEvidence) {
        files['run.json'] = new TextEncoder().encode(JSON.stringify({fixture: 'return-42', observed: 42}));
        files['bootstrap.js'] = new TextEncoder().encode('// Browser host fixture; user logic is app.wasm.\n');
    }
    const receipt = await createBuildReceipt({descriptor, provider: {id: 'contract-fixture', version: '1'},
        locks: {
            compiler: {id: 'fixture-compiler', version: '1', sha256: 'a'.repeat(64)},
            runtime: {id: 'fixture-host', version: '1', commit: 'b'.repeat(40)},
            sdk: {id: 'fixture-sdk', version: '1', sha256: 'c'.repeat(64)}
        }, hostAbi: 'fixture-v1', operations: ['stage.frame'],
        outputs: [{path: program, role: 'program', execution: config.execution},
            ...(nativeTarget ? [{path: 'binary-resource.elf', role: 'resource'}] : []),
            ...(stageEvidence ? [{path: 'bootstrap.js', role: 'host', execution: 'javascript'}] : [])],
        dependencies: stageEvidence ? [
            {id: 'external-fixture', version: '1', license: 'MIT', linkMode: 'runtime', system: true, sha256: 'd'.repeat(64)},
            {id: 'generator-fixture', version: '1', license: 'MIT', linkMode: 'build-only', execution: 'python', sha256: 'e'.repeat(64)}
        ] : [], sourceMaps: [{path: 'app.map.json'}],
        stages: {built: true, linked: true, executed: stageEvidence, packaged: false, signed: false},
        evidence: stageEvidence ? {executed: {path: 'run.json'}} : {}
    }, {files});
    const app = path.join(directory, 'app');
    await mkdir(app);
    for (const [name, bytes] of Object.entries(files)) await writeFile(path.join(app, name), bytes);
    return {snapshot, config, descriptor, receipt, app, files,
        sourcePath: await jsonFile(directory, 'source.json', snapshot),
        configPath: await jsonFile(directory, 'profile.json', config),
        descriptorPath: await jsonFile(directory, 'descriptor.json', descriptor),
        receiptPath: await jsonFile(directory, 'receipt.json', receipt)};
}

test('CLI describes and verifies actual bytes, then rejects changed output and source identities', async t => {
    const directory = await scratch(t);
    assert.equal(new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports.main(), 42);
    const fixture = await buildFixture(directory);
    const described = invoke('describe', fixture.sourcePath, '--config', fixture.configPath);
    assert.equal(described.status, 0, described.stdout + described.stderr);
    assert.deepEqual(described.json, fixture.descriptor);
    const args = ['verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app];
    const verified = invoke(...args);
    assert.equal(verified.status, 0, verified.stdout + verified.stderr);
    assert.deepEqual(verified.json.diagnostics, []);
    assert.deepEqual(verified.json.checkedFiles, ['app.map.json', 'app.wasm']);
    const inspection = invoke('inspect', path.join(fixture.app, 'app.wasm'));
    assert.equal(inspection.status, 0, inspection.stdout);
    assert.equal(inspection.json.format, 'wasm');
    await writeFile(path.join(fixture.app, 'app.wasm'), Buffer.from('not a compiled module'));
    const changed = invoke(...args);
    assert.equal(changed.status, 2);
    assert.ok(changed.json.diagnostics.some(item => /hash|digest|sha256|format|artifact/i.test(item.code + item.message)));
    await writeFile(path.join(fixture.app, 'app.wasm'), wasm);
    const edited = project();
    edited.targets[0].name = 'Another source';
    const {snapshot} = await createApplicationSnapshot({kind: 'blocks', project: edited});
    await writeFile(fixture.sourcePath, JSON.stringify(snapshot));
    const wrongSource = invoke(...args);
    assert.equal(wrongSource.status, 2);
    assert.ok(wrongSource.json.diagnostics.some(item => /source|snapshot/i.test(item.code + item.message)));
});

test('CLI checks owner execute on POSIX program outputs without imposing it on ELF resources', async t => {
    const directory = await scratch(t);
    const fixture = await buildFixture(directory, {nativeTarget: 'linux'});
    const program = path.join(fixture.app, 'app.elf');
    const original = await readFile(program);
    const args = ['verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app];
    if (process.platform === 'win32') {
        const verified = invoke(...args);
        assert.equal(verified.status, 0, verified.stdout + verified.stderr);
        assert.deepEqual(verified.json.executablePermissions, [
            {path: 'app.elf', requirement: 'owner-execute', status: 'unsupported-host'}
        ]);
        return;
    }
    for (const mode of [0o644, 0o645]) {
        await chmod(program, mode);
        const refused = invoke(...args);
        assert.equal(refused.status, 2, refused.stdout + refused.stderr);
        assert.deepEqual(refused.json.diagnostics.map(item => [item.code, item.path]), [['app-artifact-mode', 'app.elf']]);
        assert.deepEqual(refused.json.executablePermissions, [{path: 'app.elf', requirement: 'owner-execute',
            status: 'checked', mode: mode.toString(8).padStart(4, '0'), passed: false}]);
        assert.deepEqual(await readFile(program), original, 'Only filesystem permissions changed, not the receipt-bound bytes.');
    }
    await chmod(program, 0o755);
    const repaired = invoke(...args);
    assert.equal(repaired.status, 0, repaired.stdout + repaired.stderr);
    assert.deepEqual(repaired.json.executablePermissions, [
        {path: 'app.elf', requirement: 'owner-execute', status: 'checked', mode: '0755', passed: true}
    ]);
    assert.deepEqual(await readFile(program), original);
});

test('Android shared libraries retain byte verification without a POSIX executable permission requirement', async t => {
    const directory = await scratch(t);
    const fixture = await buildFixture(directory, {nativeTarget: 'android'});
    await chmod(path.join(fixture.app, 'app.elf'), 0o644);
    const verified = invoke('verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app);
    assert.equal(verified.status, 0, verified.stdout + verified.stderr);
    assert.deepEqual(verified.json.diagnostics, []);
    assert.deepEqual(verified.json.executablePermissions, []);
});

test('receipt verification rejects symlinks escaping the package directory', async t => {
    const directory = await scratch(t);
    const fixture = await buildFixture(directory);
    const outside = path.join(directory, 'outside.wasm');
    await writeFile(outside, wasm);
    await rm(path.join(fixture.app, 'app.wasm'));
    await symlink(outside, path.join(fixture.app, 'app.wasm'));
    const result = invoke('verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app);
    assert.equal(result.status, 2);
    assert.ok(result.json.diagnostics.some(item => item.code === 'app-artifact-path'));
});

test('CLI reads stage evidence and browser host bytes while retaining external dependency inventory', async t => {
    const directory = await scratch(t);
    const fixture = await buildFixture(directory, {stageEvidence: true});
    const args = ['verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app];
    const verified = invoke(...args);
    assert.equal(verified.status, 0, verified.stdout + verified.stderr);
    assert.deepEqual(verified.json.checkedFiles, ['app.map.json', 'app.wasm', 'bootstrap.js', 'run.json']);
    await writeFile(path.join(fixture.app, 'run.json'), '{"observed":0}');
    const tampered = invoke(...args);
    assert.equal(tampered.status, 2);
    assert.ok(tampered.json.diagnostics.some(item => item.path === 'run.json'));
});
