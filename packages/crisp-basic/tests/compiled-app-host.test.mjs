// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {COMPILED_APP_HOST_HEADER, prepareCompiledApp, requireCompiledAppHost} from '../src/compiled-app.mjs';
import {compiledAppReceipt, emitCompiledAppProject, prepareCompiledAppProject} from '../src/compiled-app-project.mjs';
import {compileSource} from '../src/compiler/index.mjs';

const descriptor = {schemaVersion: 1, id: 'org.brickwright.direct', name: 'Direct C host',
    entry: 'main.bas', profile: 'bbc-aot-v1', target: 'linux-x64', numericProfile: 'binary64',
    encoding: 'latin1', capabilities: ['bbc.vdu']};
const source = 'PRINT "café"\nEND\n';
const host = 'direct-c-v1';
const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

async function project(t) {
    const root = await mkdtemp(join(tmpdir(), 'crispbasic-direct-project-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const file = join(root, 'app.json');
    await writeFile(file, JSON.stringify(descriptor));
    await writeFile(join(root, descriptor.entry), source);
    return {root, file};
}

test('direct app preparation selects a callable host without claiming a renderer or package', () => {
    const direct = prepareCompiledApp({descriptor, source, host});
    const pipe = prepareCompiledApp({descriptor, source});
    assert.equal(direct.hostHeader, COMPILED_APP_HOST_HEADER);
    assert.deepEqual(direct.requirements.host,
        {transport: 'direct-c', abi: 1, entry: 'crispbasic_app_run', header: 'crispbasic-app-host.h'});
    assert.equal(direct.requirements.lifecycle, 'process-once');
    assert.deepEqual(direct.requirements.cancellation, {abi: 1,
        entry: 'crispbasic_app_run_controlled', mode: 'cooperative', cancelledStatus: -3});
    assert.equal(direct.compiler.entry, 'crispbasic_app_run');
    assert.deepEqual(direct.compiler.appControl, {abi: 1,
        entry: 'crispbasic_app_run_controlled', cancellation: 'cooperative', cancelledStatus: -3});
    assert.deepEqual(direct.compiler.appInput, {abi: 1,
        entry: 'crispbasic_app_run_with_input', byteStatus: 0, eofStatus: -1, escapeStatus: 17});
    assert.deepEqual(direct.requirements.byteInput, direct.compiler.appInput);
    assert.equal(direct.compiler.graphicsTransport, 'direct-c');
    assert.equal(direct.compiler.interpreterEmbedded, false);
    assert.deepEqual(direct.sourceMap, pipe.sourceMap);
    assert.deepEqual(direct.requirements.capabilities, ['bbc.vdu']);
    assert.equal(direct.readiness.nativePackage, false);
    assert.equal(direct.readiness.resourcesVerified, false);
    assert.throws(() => requireCompiledAppHost(direct), {code: 'app-host-unavailable'});
    assert.equal(pipe.hostHeader, undefined);
    assert.equal(pipe.requirements.cancellation, undefined);
    assert.equal(pipe.compiler.appControl, undefined);
    assert.equal(pipe.compiler.appInput, undefined);
    assert.equal(pipe.requirements.byteInput, undefined);
    assert.match(pipe.c, /int main\(/);
    assert.doesNotMatch(direct.c, /int main\(/);
});

test('direct emission binds both provider header and generated C in its deterministic receipt', async t => {
    const {root, file} = await project(t);
    const plan = await prepareCompiledAppProject(file, {host});
    const output = join(root, 'Direct C output');
    const emitted = await emitCompiledAppProject(file, output, {host});
    assert.deepEqual((await readdir(output)).sort(), ['app-plan.json', 'crispbasic-app-host.h', 'program.c']);
    const receipt = JSON.parse(await readFile(join(output, 'app-plan.json'), 'utf8'));
    assert.deepEqual(receipt, compiledAppReceipt(plan));
    assert.equal('c' in receipt, false);
    assert.equal('hostHeader' in receipt, false);
    assert.equal(receipt.readiness.nativePackage, false);
    assert.deepEqual(receipt.requirements.cancellation, plan.requirements.cancellation);
    for (const artifact of emitted.artifacts) {
        const bytes = await readFile(join(output, artifact.path));
        assert.equal(artifact.bytes, bytes.length);
        assert.equal(artifact.sha256, hash(bytes));
    }
    assert.equal(await readFile(join(output, 'crispbasic-app-host.h'), 'utf8'), COMPILED_APP_HOST_HEADER);
    await assert.rejects(emitCompiledAppProject(file, output, {host}), {code: 'app-output-unavailable'});
});

test('direct app CLI exposes host selection and keeps build unavailable', async t => {
    const {root} = await project(t);
    const run = args => {
        const result = spawnSync(process.execPath, [cli, 'app', ...args, '--json'],
            {cwd: root, encoding: 'utf8', timeout: 20000, env: {...process.env, PATH: root}});
        assert.ifError(result.error);
        assert.equal(result.signal, null);
        assert.equal(result.stderr, '');
        return {...result, value: JSON.parse(result.stdout)};
    };
    const check = run(['check', 'app.json', '--host', host]);
    assert.equal(check.status, 0, check.stdout);
    assert.equal(check.value.requirements.host.transport, 'direct-c');
    assert.equal(check.value.requirements.cancellation.entry, 'crispbasic_app_run_controlled');
    assert.equal(check.value.artifacts.length, 2);
    const emitted = run(['emit-c', 'app.json', '--host', host, '-o', 'output']);
    assert.equal(emitted.status, 0, emitted.stdout);
    assert.equal(emitted.value.status, 'c-emitted');
    assert.equal(emitted.value.readiness.nativePackage, false);
    const build = run(['build', 'app.json', '--host', host]);
    assert.equal(build.status, 1);
    assert.equal(build.value.error.code, 'app-host-unavailable');
    const invalid = run(['check', 'missing.json', '--host', 'imaginary']);
    assert.equal(invalid.value.error.code, 'unsupported-app-host');
    assert.equal(invalid.value.error.stage, 'options');
    const duplicate = run(['check', 'app.json', '--host', host, '--host', 'native-pipe']);
    assert.equal(duplicate.value.error.code, 'invalid-app-command');
    assert.deepEqual((await readdir(root)).sort(), ['app.json', 'main.bas', 'output']);
});

test('direct mode retains positioned capability and feature refusals', () => {
    for (const selected of ['native-pipe', host]) {
        assert.throws(() => prepareCompiledApp({descriptor, host: selected, source: '10 PRINT "x"\n20 k%=GET\n'}),
            {code: 'missing-app-capability', line: 2, basicLine: 20});
        assert.throws(() => prepareCompiledApp({descriptor, host: selected, source: '10 PRINT "x"\n20 CHAIN "other.bas"\n'}),
            {code: 'unsupported-app-feature', line: 2, basicLine: 20});
    }
    assert.throws(() => prepareCompiledApp({descriptor, source, host: 'imaginary'}),
        {code: 'unsupported-app-host', stage: 'options', field: 'host'});
});

test('low-level direct compiler entry rejects incompatible options and dynamic host operations', () => {
    const options = {target: 'native', numericProfile: 'binary64', allowNativeGraphics: true, nativeApp: true};
    for (const extra of [{nativeApp: 'true'}, {target: 'wasm32-wasi'}, {numericProfile: 'native-bbcsdl'},
        {allowNativeGraphics: false}, {allowFileIO: true}, {debug: true}, {libraries: []}, {allowCrispLibCRC16: true}])
        assert.throws(() => compileSource(source, {...options, ...extra}), TypeError);
    for (const source of ['CHAIN "child.bas"\n', 'PRINT EVAL("1")\n', 'PRINT FNmillis\n',
        'PRINT INKEY(-256)\n', 'ON TIME PRINT "tick":RETURN\n'])
        assert.throws(() => compileSource(source, options), {code: 'unsupported-app-feature'});
});
