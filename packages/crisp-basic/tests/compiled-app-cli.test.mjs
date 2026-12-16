// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {access, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));
const descriptor = overrides => ({schemaVersion: 1, id: 'org.brickwright.demo', name: 'Demo',
    entry: 'main.bas', profile: 'bbc-aot-v1', target: 'linux-x64', numericProfile: 'binary64',
    encoding: 'latin1', capabilities: ['bbc.vdu'], resources: [], build: {optimization: '2'}, ...overrides});

async function workspace(t, source = 'MODE 1\nGCOL 0,1\nMOVE 0,0\nDRAW 100,100\nPRINT "compiled"\nEND\n', overrides) {
    const root = await mkdtemp(join(tmpdir(), 'crisp-app-cli-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    await writeFile(join(root, 'main.bas'), source);
    await writeFile(join(root, 'app.json'), JSON.stringify(descriptor(overrides)) + '\n');
    return root;
}

function run(root, args, extraEnv = {}) {
    const result = spawnSync(process.execPath, [cli, 'app', ...args], {cwd: root, encoding: 'utf8',
        timeout: 20000, env: {...process.env, ...extraEnv}});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr);
    return result;
}

function jsonResult(root, args, extraEnv) {
    const result = run(root, [...args, '--json'], extraEnv);
    assert.equal(result.stderr, '', result.stderr);
    return {...result, value: JSON.parse(result.stdout)};
}

test('app check admits graphical source without creating files or requiring a compiler', async t => {
    const root = await workspace(t);
    const result = jsonResult(root, ['check', 'app.json'], {PATH: root, CC: join(root, 'absent-compiler')});
    assert.equal(result.status, 0, result.stdout);
    assert.equal(result.value.status, 'source-admitted');
    assert.equal(result.value.readiness.resourcesVerified, true);
    assert.equal(result.value.readiness.nativePackage, false);
    assert.equal(result.value.compiler.numericProfile, 'binary64');
    assert.deepEqual((await readdir(root)).sort(), ['app.json', 'main.bas']);
});

test('app emit-c writes a declared source artifact and receipt to a new directory with spaces', async t => {
    const root = await workspace(t);
    const result = jsonResult(root, ['emit-c', 'app.json', '--output', 'generated C'], {PATH: root});
    assert.equal(result.status, 0, result.stdout);
    assert.equal(result.value.status, 'c-emitted');
    assert.equal(result.value.readiness.nativePackage, false);
    assert.deepEqual((await readdir(join(root, 'generated C'))).sort(), ['app-plan.json', 'program.c']);
    assert.match(await readFile(join(root, 'generated C', 'program.c'), 'utf8'), /int main\(/);
    assert.equal(JSON.parse(await readFile(join(root, 'generated C', 'app-plan.json'), 'utf8')).inputs.source.path, 'main.bas');
    const again = jsonResult(root, ['emit-c', 'app.json', '-o', 'generated C']);
    assert.equal(again.status, 1);
    assert.equal(again.value.error.code, 'app-output-unavailable');
});

test('app build refuses an unavailable standalone host distinctly from source and target errors', async t => {
    const root = await workspace(t);
    const unavailable = jsonResult(root, ['build', 'app.json']);
    assert.equal(unavailable.status, 1);
    assert.equal(unavailable.value.error.code, 'app-host-unavailable');
    assert.equal(unavailable.value.error.stage, 'host');
    assert.deepEqual((await readdir(root)).sort(), ['app.json', 'main.bas']);
    await writeFile(join(root, 'app.json'), JSON.stringify(descriptor({target: 'android-arm64'})));
    const unsupported = jsonResult(root, ['build', 'app.json']);
    assert.equal(unsupported.status, 1);
    assert.equal(unsupported.value.error.code, 'unsupported-app-target');
    assert.equal(unsupported.value.error.stage, 'descriptor');
});

test('app CLI reports authored physical and BASIC lines for unsupported dynamic loading', async t => {
    const root = await workspace(t, '10 PRINT "hello"\n20 CHAIN "other.bas"\n30 END\n');
    const result = jsonResult(root, ['emit-c', 'app.json', '-o', 'must-not-exist']);
    assert.equal(result.status, 1);
    assert.equal(result.value.error.code, 'unsupported-app-feature');
    assert.equal(result.value.error.stage, 'source');
    assert.equal(result.value.error.filename, 'main.bas');
    assert.equal(result.value.error.line, 2);
    assert.equal(result.value.error.basicLine, 20);
    // Preserve the compiler's column convention: the unchanged statement
    // body begins immediately after the explicit BASIC line number.
    assert.equal(result.value.error.column, 2);
    assert.equal(result.value.error.diagnostics[0].basicLine, 20);
    await assert.rejects(access(join(root, 'must-not-exist')), {code: 'ENOENT'});
});

test('missing declared capability remains a positioned source failure', async t => {
    const root = await workspace(t, '10 PRINT "hello"\n20 key%=GET\n30 END\n');
    const result = jsonResult(root, ['check', 'app.json']);
    assert.equal(result.status, 1);
    assert.equal(result.value.error.code, 'missing-app-capability');
    assert.equal(result.value.error.stage, 'source');
    assert.equal(result.value.error.line, 2);
    assert.equal(result.value.error.basicLine, 20);
    assert.match(result.value.error.message, /bbc\.keyboard/);
});

test('ordinary BASIC syntax errors are not mislabeled as missing SDKs', async t => {
    const root = await workspace(t, '10 PRINT "hello"\n20 value%=\n30 END\n');
    const result = jsonResult(root, ['check', 'app.json']);
    assert.equal(result.status, 1);
    assert.equal(result.value.error.stage, 'source');
    assert.equal(result.value.error.line, 2);
    assert.notEqual(result.value.error.code, 'app-host-unavailable');
    assert.notEqual(result.value.error.code, 'unsupported-app-target');
});

test('app CLI reports invalid JSON and unreadable descriptor inputs as structured errors', async t => {
    const root = await workspace(t);
    await writeFile(join(root, 'app.json'), '{ invalid JSON');
    const malformed = jsonResult(root, ['check', 'app.json']);
    assert.equal(malformed.status, 1);
    assert.equal(malformed.value.error.code, 'invalid-app-descriptor');
    assert.equal(malformed.value.error.stage, 'descriptor');
    const missing = jsonResult(root, ['check', 'missing.json']);
    assert.equal(missing.status, 1);
    assert.equal(missing.value.error.code, 'app-input-unavailable');
    assert.equal(missing.value.error.stage, 'inputs');
    assert.equal(missing.value.error.field, 'descriptor');
});

test('app CLI refuses a FIFO descriptor without opening a blocking stream', {skip: process.platform === 'win32'}, async t => {
    const root = await workspace(t);
    const created = spawnSync('mkfifo', [join(root, 'pipe.json')], {encoding: 'utf8', timeout: 5000});
    if (created.error?.code === 'ENOENT') { t.skip('mkfifo is not installed'); return; }
    assert.ifError(created.error);
    assert.equal(created.status, 0, created.stderr);
    const result = jsonResult(root, ['check', 'pipe.json']);
    assert.equal(result.status, 1);
    assert.equal(result.value.error.code, 'invalid-app-input');
    assert.equal(result.value.error.stage, 'inputs');
});

test('app CLI validates command/output options before reading or writing projects', async t => {
    const root = await workspace(t);
    for (const args of [[], ['check'], ['unknown', 'app.json'], ['emit-c', 'app.json'],
        ['check', 'app.json', '-o', 'bad'], ['build', 'app.json', '-o', 'bad'],
        ['emit-c', 'app.json', '-o', 'first', '--output', 'second']]) {
        const result = jsonResult(root, args);
        assert.equal(result.status, 1, JSON.stringify(args));
        assert.equal(result.value.error.code, 'invalid-app-command');
        assert.equal(result.value.error.stage, 'options');
    }
    assert.deepEqual((await readdir(root)).sort(), ['app.json', 'main.bas']);
    const help = run(root, ['--help']);
    assert.equal(help.status, 0);
    assert.match(help.stdout, /app emit-c/);
    assert.match(help.stdout, /do not produce a runnable app/);
});
