// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {access, cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, truncate, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {prepareCompiledApp, requireCompiledAppHost} from '../src/compiled-app.mjs';
import {compiledAppReceipt, COMPILED_APP_PROJECT_LIMITS, emitCompiledAppProject,
    prepareCompiledAppProject} from '../src/compiled-app-project.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const descriptor = overrides => ({schemaVersion: 1, id: 'org.brickwright.demo', name: 'Demo',
    entry: 'main.bas', profile: 'bbc-aot-v1', target: 'linux-x64', numericProfile: 'binary64',
    encoding: 'latin1', capabilities: ['bbc.vdu'], resources: [], build: {optimization: '2'}, ...overrides});

async function workspace(t, {source = 'PRINT "café"\r\nEND\r\n', app = descriptor(), resource} = {}) {
    const root = await mkdtemp(join(tmpdir(), 'crisp-app-project-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const project = join(root, 'Project with spaces');
    await mkdir(project);
    await writeFile(join(project, app.entry), source);
    if (resource) {
        await mkdir(join(project, 'assets'));
        await writeFile(join(project, 'assets', 'sample.bin'), resource);
    }
    const file = join(project, 'app.json');
    const bytes = Buffer.from(JSON.stringify(app, null, 2) + '\n');
    await writeFile(file, bytes);
    return {root, project, file, app, descriptorBytes: bytes};
}

const resourceSpec = bytes => [{source: 'assets/sample.bin', path: 'resources/sample.bin', sha256: sha256(bytes)}];

test('app project binds original source/resource bytes and emits the same C after relocation', async t => {
    const resource = Buffer.from([0, 10, 13, 127, 128, 255]);
    const source = '\uFEFFPRINT "café"\r\nEND\r\n';
    const fixture = await workspace(t, {source, resource, app: descriptor({resources: resourceSpec(resource)})});
    const plan = await prepareCompiledAppProject(fixture.file);
    assert.equal(plan.status, 'source-admitted');
    assert.equal(plan.readiness.cEmission, true);
    assert.equal(plan.readiness.resourcesVerified, true);
    assert.equal(plan.readiness.nativePackage, false);
    assert.deepEqual(plan.inputs.descriptor, {sha256: sha256(fixture.descriptorBytes), bytes: fixture.descriptorBytes.length});
    assert.deepEqual(plan.inputs.source, {path: 'main.bas', sha256: sha256(Buffer.from(source)),
        bytes: Buffer.byteLength(source), fileEncoding: 'utf-8', basicEncoding: 'latin1'});
    assert.deepEqual(plan.inputs.resources, [{...resourceSpec(resource)[0], bytes: resource.length}]);
    const moved = join(fixture.root, 'Relocated app');
    await cp(fixture.project, moved, {recursive: true});
    const relocated = await prepareCompiledAppProject(join(moved, 'app.json'));
    assert.deepEqual(compiledAppReceipt(relocated), compiledAppReceipt(plan));
    assert.equal(relocated.c, plan.c);
    assert.equal(plan.c.includes(fixture.root), false, 'absolute build directories do not enter emitted code');
});

test('browser preparation cannot assert resource verification or standalone host availability', () => {
    const plan = prepareCompiledApp({descriptor: descriptor(), source: 'PRINT "hello"\nEND\n'});
    assert.equal(plan.readiness.resourcesVerified, false);
    assert.equal(plan.readiness.nativePackage, false);
    assert.throws(() => requireCompiledAppHost(plan), {code: 'app-host-unavailable', stage: 'host'});
    assert.throws(() => requireCompiledAppHost({...plan, readiness: {nativePackage: true}}),
        {code: 'app-host-unavailable'}, 'a caller-supplied readiness flag cannot enable an unqualified host');
});

test('resource failures name the original descriptor index after deterministic sorting', async t => {
    const app = descriptor({resources: [
        {source: 'z.bin', path: 'z.bin', sha256: sha256('z')},
        {source: 'a.bin', path: 'a.bin', sha256: sha256('a')}
    ]});
    const fixture = await workspace(t, {app});
    await writeFile(join(fixture.project, 'a.bin'), 'a');
    await writeFile(join(fixture.project, 'z.bin'), 'changed');
    await assert.rejects(prepareCompiledAppProject(fixture.file),
        {code: 'app-resource-integrity', field: 'resources[0].sha256'});
    await rm(join(fixture.project, 'z.bin'));
    await assert.rejects(prepareCompiledAppProject(fixture.file),
        {code: 'app-input-unavailable', field: 'resources[0].source'});
});

test('app emission writes only C and its input receipt without copying or claiming resources as a package', async t => {
    const resource = Buffer.from([0, 255, 4]);
    const fixture = await workspace(t, {resource, app: descriptor({resources: resourceSpec(resource)})});
    const output = join(fixture.root, 'C output');
    const emitted = await emitCompiledAppProject(fixture.file, output);
    assert.equal(emitted.status, 'c-emitted');
    assert.equal(emitted.outputDirectory, output);
    assert.equal(emitted.readiness.nativePackage, false);
    assert.deepEqual((await readdir(output)).sort(), ['app-plan.json', 'program.c']);
    const c = await readFile(join(output, 'program.c'));
    assert.deepEqual(emitted.artifacts, [{path: 'program.c', bytes: c.length, sha256: sha256(c)}]);
    const receipt = JSON.parse(await readFile(join(output, 'app-plan.json'), 'utf8'));
    assert.equal('c' in receipt, false);
    assert.equal('outputDirectory' in receipt, false);
    assert.deepEqual(receipt.inputs.resources, emitted.inputs.resources);
    assert.deepEqual(receipt.artifacts, emitted.artifacts);
});

test('changed or missing resource fails before output creation', async t => {
    const resource = Buffer.from('original resource');
    const fixture = await workspace(t, {resource, app: descriptor({resources: resourceSpec(resource)})});
    const output = join(fixture.root, 'refused-output');
    const resourcePath = join(fixture.project, 'assets', 'sample.bin');
    await writeFile(resourcePath, 'modified resource');
    await assert.rejects(emitCompiledAppProject(fixture.file, output),
        {code: 'app-resource-integrity', stage: 'inputs', field: 'resources[0].sha256'});
    await assert.rejects(access(output), {code: 'ENOENT'});
    await rm(resourcePath);
    await assert.rejects(emitCompiledAppProject(fixture.file, output),
        {code: 'app-input-unavailable', stage: 'inputs', field: 'resources[0].source'});
    await assert.rejects(access(output), {code: 'ENOENT'});
});

test('a refused source leaves no partially emitted application', async t => {
    const fixture = await workspace(t, {source: 'PRINT "hello"\nCHAIN "other.bas"\n'});
    const output = join(fixture.root, 'refused-source');
    await assert.rejects(emitCompiledAppProject(fixture.file, output), {code: 'unsupported-app-feature'});
    await assert.rejects(access(output), {code: 'ENOENT'});
});

test('existing output directories and files are preserved', async t => {
    const fixture = await workspace(t);
    const output = join(fixture.root, 'existing output');
    await mkdir(output);
    await writeFile(join(output, 'program.c'), 'keep my source\n');
    await assert.rejects(emitCompiledAppProject(fixture.file, output), {code: 'app-output-unavailable', stage: 'output'});
    assert.deepEqual(await readdir(output), ['program.c']);
    assert.equal(await readFile(join(output, 'program.c'), 'utf8'), 'keep my source\n');
    const file = join(fixture.root, 'existing-file');
    await writeFile(file, 'keep my file\n');
    await assert.rejects(emitCompiledAppProject(fixture.file, file), {code: 'app-output-unavailable'});
    assert.equal(await readFile(file, 'utf8'), 'keep my file\n');
});

for (const kind of ['source', 'resource', 'resource-directory']) {
    test(`app inputs refuse ${kind} symlinks before following them outside the project`, async t => {
        const resource = Buffer.from('asset');
        const fixture = await workspace(t, {resource, app: descriptor({resources: resourceSpec(resource)})});
        const external = join(fixture.root, 'outside');
        await mkdir(external);
        await writeFile(join(external, 'main.bas'), 'PRINT "outside"\nEND\n');
        await writeFile(join(external, 'sample.bin'), resource);
        const link = kind === 'source' ? join(fixture.project, 'main.bas') :
            kind === 'resource' ? join(fixture.project, 'assets', 'sample.bin') : join(fixture.project, 'assets');
        const target = kind === 'source' ? join(external, 'main.bas') :
            kind === 'resource' ? join(external, 'sample.bin') : external;
        await rm(link, {recursive: true});
        try { await symlink(target, link, kind === 'resource-directory' ? 'junction' : 'file'); }
        catch (error) {
            if (process.platform === 'win32' && ['EPERM', 'EACCES', 'ENOTSUP'].includes(error.code)) {
                t.skip('Windows runner does not permit symlink creation');
                return;
            }
            throw error;
        }
        await assert.rejects(prepareCompiledAppProject(fixture.file), {code: 'invalid-app-input', stage: 'inputs'});
    });
}

test('UTF-8 source decoding is strict and Latin-1 BASIC limits are preserved', async t => {
    const fixture = await workspace(t);
    await writeFile(join(fixture.project, 'main.bas'), Buffer.from([0x50, 0x52, 0x49, 0x4e, 0x54, 0x20, 0xff]));
    await assert.rejects(prepareCompiledAppProject(fixture.file),
        {code: 'invalid-app-encoding', stage: 'inputs', field: 'entry'});
    await writeFile(join(fixture.project, 'main.bas'), 'PRINT "€"\n');
    await assert.rejects(prepareCompiledAppProject(fixture.file),
        {code: 'unsupported-character', filename: 'main.bas', line: 1, column: 8});
    await writeFile(fixture.file, Buffer.from([0x7b, 0xff, 0x7d]));
    await assert.rejects(prepareCompiledAppProject(fixture.file),
        {code: 'invalid-app-encoding', stage: 'inputs', field: 'descriptor'});
});

test('oversized descriptor, source and resource inputs fail from file size without reading their content', async t => {
    const resource = Buffer.from('asset');
    const fixture = await workspace(t, {resource, app: descriptor({resources: resourceSpec(resource)})});
    const source = join(fixture.project, 'main.bas');
    await truncate(source, COMPILED_APP_PROJECT_LIMITS.sourceBytes + 1);
    await assert.rejects(prepareCompiledAppProject(fixture.file), {code: 'app-input-limit', field: 'entry'});
    await writeFile(source, 'PRINT "ok"\nEND\n');
    await truncate(join(fixture.project, 'assets', 'sample.bin'), COMPILED_APP_PROJECT_LIMITS.resourceBytes + 1);
    await assert.rejects(prepareCompiledAppProject(fixture.file), {code: 'app-input-limit', field: 'resources[0].source'});
    await truncate(fixture.file, COMPILED_APP_PROJECT_LIMITS.descriptorBytes + 1);
    await assert.rejects(prepareCompiledAppProject(fixture.file), {code: 'app-input-limit', field: 'descriptor'});
});

test('malformed JSON, missing entry and directory entries have distinct input refusals', async t => {
    const fixture = await workspace(t);
    await writeFile(fixture.file, '{ invalid json');
    await assert.rejects(prepareCompiledAppProject(fixture.file), {code: 'invalid-app-descriptor', stage: 'descriptor'});
    await writeFile(fixture.file, fixture.descriptorBytes);
    await rm(join(fixture.project, 'main.bas'));
    await assert.rejects(prepareCompiledAppProject(fixture.file), {code: 'app-input-unavailable', field: 'entry'});
    await mkdir(join(fixture.project, 'main.bas'));
    await assert.rejects(prepareCompiledAppProject(fixture.file), {code: 'invalid-app-input', field: 'entry'});
});
