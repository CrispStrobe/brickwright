// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {cp, link, mkdir, mkdtemp, readFile, rm, symlink, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test, {after, before} from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {classifyCorpusBytes, compareExternalExecution, isAcornTokenizedBbc,
    runBounded, validateExternalManifest} from '../scripts/audit-external-corpus.mjs';
import {isTokenizedBbc} from '../src/file-source.mjs';

let temporary, audit, compilerCheckout;
const russell = Buffer.from([9, 10, 0, 0xf1, 32, 34, 65, 34, 13, 0, 255, 255]);
const acorn = Buffer.from([13, 0, 10, 9, 0xf1, 32, 34, 65, 34, 13, 255]);

function git(root, args) {
    const result = spawnSync('git', ['-C', root, ...args], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
}

async function createRepository(files = {}) {
    const root = await mkdtemp(path.join(temporary, 'corpus-'));
    for (const [name, bytes] of Object.entries(files)) {
        await mkdir(path.dirname(path.join(root, name)), {recursive: true});
        await writeFile(path.join(root, name), bytes);
    }
    git(root, ['init', '--initial-branch=main']);
    git(root, ['add', '--', '.']);
    git(root, ['-c', 'user.name=Corpus test', '-c', 'user.email=corpus-test@example.invalid', '-c', 'commit.gpgsign=false',
        'commit', '--allow-empty', '-m', 'Synthetic audit fixture']);
    return root;
}

async function manifestFor(root, manifest) {
    const filename = path.join(root, 'selection.json');
    await writeFile(filename, JSON.stringify(manifest));
    return filename;
}

before(async () => {
    temporary = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-external-audit-'));
    // Audit provenance must still work when the package's own source suite is
    // run from an exported tree without .git. Exercise a real synthetic Git
    // checkout containing these exact compiler and audit sources instead.
    const checkout = await createRepository();
    compilerCheckout = checkout;
    await cp(fileURLToPath(new URL('../src', import.meta.url)), path.join(checkout, 'src'), {recursive: true});
    await mkdir(path.join(checkout, 'scripts'));
    await cp(fileURLToPath(new URL('../scripts/audit-external-corpus.mjs', import.meta.url)), path.join(checkout, 'scripts/audit-external-corpus.mjs'));
    git(checkout, ['add', '--', '.']);
    git(checkout, ['-c', 'user.name=Corpus test', '-c', 'user.email=corpus-test@example.invalid', '-c', 'commit.gpgsign=false',
        'commit', '-m', 'Compiler source under test']);
    ({auditExternalCorpus: audit} = await import(pathToFileURL(path.join(checkout, 'scripts/audit-external-corpus.mjs'))));
});
after(async () => { if (temporary) await rm(temporary, {recursive: true, force: true}); });

test('external byte classification preserves text precedence and distinguishes both binary record families', () => {
    const ambiguous = Buffer.from('10 ' + 'REM '.padEnd(45) + '\r');
    assert.equal(isTokenizedBbc(ambiguous), true);
    assert.equal(classifyCorpusBytes(ambiguous).format, 'utf8-text');
    assert.equal(classifyCorpusBytes(Buffer.from('PRINT "\u00e9"\n')).source, 'PRINT "\u00e9"\n');
    assert.equal(classifyCorpusBytes(russell).format, 'russell-tokenized');
    assert.equal(classifyCorpusBytes(acorn).format, 'acorn-tokenized');
    assert.equal(isAcornTokenizedBbc(acorn.subarray(0, acorn.length - 1)), false);
    assert.equal(isAcornTokenizedBbc(Buffer.concat([acorn, Buffer.from([0])])), false);
    assert.equal(classifyCorpusBytes(Buffer.from([0xc3, 0x28])).format, 'invalid-utf8');
    // Valid UTF-8 controls are passed to source preparation for its exact
    // diagnostic, never silently removed or mistaken for ordinary source.
    assert.equal(classifyCorpusBytes(Buffer.from([0, 65])).source, '\0A');
});

test('external manifests select exact tracked paths and refuse ambiguous or missing requirements', () => {
    const tracked = ['one.bas', 'two.BBC', 'extra/program.txt', 'notes.txt'];
    const selected = validateExternalManifest({schemaVersion: 1, additionalPaths: ['extra/program.txt'],
        execution: [{path: 'one.bas', input: '42\n', expectedText: '42\r\n'}]}, tracked);
    assert.deepEqual(selected.candidates, ['extra/program.txt', 'one.bas', 'two.BBC']);
    for (const manifest of [
        {schemaVersion: 2}, {schemaVersion: 1, unknown: true},
        {schemaVersion: 1, additionalPaths: ['../one.bas']},
        {schemaVersion: 1, additionalPaths: ['missing.bas']},
        {schemaVersion: 1, additionalPaths: ['one.bas', 'one.bas']},
        {schemaVersion: 1, execution: [{path: 'notes.txt'}]},
        {schemaVersion: 1, execution: [{path: 'one.bas'}, {path: 'one.bas'}]},
        {schemaVersion: 1, execution: [{path: 'one.bas', input: '\u03bb'}]}
    ]) assert.throws(() => validateExternalManifest(manifest, tracked));
});

test('a complete synthetic Git census records refusals, exclusions, source hashes and incremental receipts', async () => {
    const root = await createRepository({
        'ok.bas': 'PRINT 1\nEND\n', 'text.bbc': 'PRINT "text file"\nEND\n',
        'unsupported.bas': 'TRACE ON\n', 'invalid.bas': Buffer.from([0xc3, 0x28]),
        'mixed.bas': '10 PRINT 1\nEND\n', 'binary.bbc': russell,
        'riscos/program,ffb': acorn, 'extra/example.txt': 'PRINT 2\nEND\n', 'notes.txt': 'Excluded prose\n'
    });
    const manifest = await manifestFor(root, {schemaVersion: 1, additionalPaths: ['riscos/program,ffb', 'extra/example.txt']});
    const output = path.join(root, '.build/result.json');
    let progress = 0;
    const report = await audit({root, manifest, output, onProgress(value) {
        const saved = JSON.parse(readFileSync(output, 'utf8'));
        assert.equal(saved.status, 'running');
        assert.equal(saved.fixtures.length, value.completed);
        progress++;
    }});
    assert.equal(report.status, 'passed', JSON.stringify(report.failures));
    assert.equal(report.corpus.commit, git(root, ['rev-parse', 'HEAD']));
    assert.deepEqual(report.corpus.trackedChanges, []);
    assert.match(report.compiler.auditScriptSha256, /^[0-9a-f]{64}$/);
    assert.match(report.compiler.sources['src/compiler/index.mjs'], /^[0-9a-f]{64}$/);
    assert.equal(report.census.candidates, 8);
    assert.equal(progress, 8);
    assert.deepEqual(report.totals.formats, {'acorn-tokenized': 1, 'invalid-utf8': 1, 'russell-tokenized': 1, 'utf8-text': 5});
    assert.equal(report.totals.emitted, 12);
    assert.equal(report.totals.refused, 8);
    assert.equal(report.totals.excluded, 12);
    assert.equal(report.totals.nativeBuilds, 0);
    assert.equal(report.totals.exactComparisons, 0);
    const unsupported = report.fixtures.find(fixture => fixture.path === 'unsupported.bas');
    for (const result of Object.values(unsupported.compiler)) {
        assert.equal(result.status, 'refused');
        assert.equal(result.diagnostic.code, 'unsupported-syntax');
        assert.equal(result.diagnostic.line, 1);
        assert.equal(result.diagnostic.column, 1);
    }
    const board = report.fixtures.find(fixture => fixture.path === 'ok.bas').compiler.pico;
    assert.equal(board.validation.status, 'emit-only');
    assert.equal(board.validation.firmware, 'not-built');
    assert.equal(JSON.parse(await readFile(output, 'utf8')).status, 'passed');
});

test('curated execution has mandatory native and WASM prerequisites', async () => {
    const root = await createRepository({'program.bas': 'PRINT "hello"\nEND\n'});
    const manifest = await manifestFor(root, {schemaVersion: 1, execution: [{path: 'program.bas'}]});
    const report = await audit({root, manifest});
    assert.equal(report.status, 'failed');
    assert.match(report.failures[0].message, /requires --build-native, --native-executable and --wasm-module/);
    assert.equal(report.totals.exactComparisons, 0);
    assert.equal(JSON.parse(await readFile(path.join(root, '.build/crispbasic-external-audit.json'))).status, 'failed');
});

test('optional WASM census distinguishes interactive graphics acceptance from execution', async () => {
    const root = await createRepository({
        'console.bas': 'PRINT 42\nEND\n',
        'graphics.bas': 'PRINT POINT(0,0)\nEND\n',
        'unsupported.bas': 'GOTO 10\n',
        'binary.bbc': russell
    });
    const defaults = await audit({root});
    assert.deepEqual(defaults.census.profiles, ['native', 'binary64', 'pico', 'arduino-uno']);
    const report = await audit({root, includeWasm: true});
    assert.equal(report.status, 'passed', JSON.stringify(report.failures));
    assert.deepEqual(report.census.profiles, [...defaults.census.profiles, 'wasm32-wasi', 'wasm32-brickwright']);
    const graphics = report.fixtures.find(f => f.path === 'graphics.bas');
    for (const profile of defaults.census.profiles) {
        assert.equal(graphics.compiler[profile].status, 'refused');
        assert.equal(graphics.compiler[profile].diagnostic.code, 'unsupported-graphics-target');
    }
    for (const profile of ['wasm32-wasi', 'wasm32-brickwright']) {
        const result = graphics.compiler[profile];
        assert.equal(result.status, 'emitted');
        assert.equal(result.target, profile);
        assert.equal(result.numericProfile, 'binary64');
        assert.match(result.generatedC.sha256, /^[0-9a-f]{64}$/);
        assert.deepEqual(result.validation, {status: 'emit-only', firmware: 'not-built', execution: 'not-run'});
        assert.equal(result.build, undefined);
        assert.equal(report.fixtures.find(f => f.path === 'unsupported.bas').compiler[profile].status, 'refused');
        assert.equal(report.fixtures.find(f => f.path === 'binary.bbc').compiler[profile].status, 'excluded');
    }
    assert.equal(report.totals.nativeBuilds, 0);
    assert.equal(report.totals.exactComparisons, 0);
    assert.equal(report.totals.emitted, 8);
    assert.equal(report.totals.refused, 10);
    assert.equal(report.totals.excluded, 6);
    const invalid = await audit({root, includeWasm: 'true'});
    assert.equal(invalid.status, 'failed');
    assert.match(invalid.failures[0].message, /includeWasm must be a boolean/);
});

test('an audit report cannot replace a tracked source file', async () => {
    const source = 'PRINT "preserve this input"\nEND\n';
    const root = await createRepository({'program.bas': source});
    const report = await audit({root, output: path.join(root, 'program.bas')});
    assert.equal(report.status, 'failed');
    assert.equal(report.receipt.status, 'not-written');
    assert.equal(await readFile(path.join(root, 'program.bas'), 'utf8'), source);
});

test('a tracked symlink cannot read source from outside the corpus', {skip: process.platform === 'win32' && 'Windows symlink permission varies'}, async () => {
    const root = await createRepository({'program.bas': 'END\n'});
    const outside = path.join(temporary, 'outside.bas');
    await writeFile(outside, 'PRINT "outside"\n');
    await symlink(outside, path.join(root, 'linked.bas'));
    git(root, ['add', '--', 'linked.bas']);
    const report = await audit({root});
    assert.equal(report.status, 'failed');
    assert.ok(report.failures.some(failure => /regular file inside the corpus/.test(failure.message)));
    assert.equal(report.fixtures.find(fixture => fixture.path === 'linked.bas').source, undefined);
});

test('an aliased work directory cannot overwrite tracked input through generated C', {skip: process.platform === 'win32' && 'Windows symlink permission varies'}, async () => {
    const original = '// Preserve this tracked C input.\n';
    const root = await createRepository({'program.bas': 'END\n', 'tracked/00000-native.c': original});
    const workDir = path.join(root, 'work-alias');
    await symlink(path.join(root, 'tracked'), workDir, 'dir');
    const report = await audit({root, workDir, buildNative: true, cc: process.execPath});
    assert.equal(await readFile(path.join(root, 'tracked/00000-native.c'), 'utf8'), original);
    assert.equal(report.status, 'failed');
    assert.match(report.failures[0].message, /overlap|replace|alias/);
});

test('preexisting generated-C symlinks and hardlinks cannot replace corpus or compiler inputs', {skip: process.platform === 'win32' && 'Windows symlink permission varies'}, async () => {
    for (const [kind, compilerInput] of [['symlink', false], ['hardlink', false], ['symlink', true], ['hardlink', true]]) {
        const root = await createRepository({'program.bas': 'END\n', 'protected.c': '// Preserve this tracked C input.\n'});
        const protectedPath = compilerInput ? path.join(compilerCheckout, 'src/source.mjs') : path.join(root, 'protected.c');
        const original = await readFile(protectedPath, 'utf8');
        const workDir = path.join(root, '.build/work');
        await mkdir(workDir, {recursive: true});
        await (kind === 'symlink' ? symlink : link)(protectedPath, path.join(workDir, '00000-native.c'));
        const report = await audit({root, workDir, buildNative: true, cc: process.execPath});
        assert.equal(await readFile(protectedPath, 'utf8'), original, kind);
        assert.equal(report.status, 'failed');
        assert.match(report.failures[0].message, /overlap|replace|alias/);
    }
});

test('an audit report cannot replace its untracked selection manifest', async () => {
    const root = await createRepository({'program.bas': 'END\n'});
    const manifest = await manifestFor(root, {schemaVersion: 1});
    const original = await readFile(manifest);
    const report = await audit({root, manifest, output: manifest});
    assert.deepEqual(await readFile(manifest), original);
    assert.equal(report.status, 'failed');
    assert.equal(report.receipt.status, 'not-written');
});

const gcc = process.env.CRISP_BASIC_C99_CC || 'gcc';
const hasGcc = spawnSync(gcc, ['--version']).status === 0;
test('the build mode really compiles both native profiles and does not execute unselected loops', {skip: !hasGcc && 'GCC unavailable'}, async () => {
    const root = await createRepository({'hello.bas': 'PRINT "built"\nEND\n', 'loop.bas': 'WHILE TRUE\nENDWHILE\n'});
    const report = await audit({root, buildNative: true, cc: gcc, timeoutMs: 50});
    assert.equal(report.status, 'passed', JSON.stringify(report.failures));
    assert.equal(report.totals.nativeBuilds, 4);
    assert.equal(report.totals.exactComparisons, 0);
    const hello = report.fixtures.find(fixture => fixture.path === 'hello.bas');
    for (const id of ['native', 'binary64']) {
        assert.equal(hello.compiler[id].validation.status, 'build-only');
        const run = spawnSync(hello.compiler[id].build.executable.path, [], {encoding: 'utf8', timeout: 2000});
        assert.equal(run.status, 0, run.stderr);
        assert.equal(run.stdout, 'built\r\n');
    }
    assert.equal(hello.compiler.pico.build, undefined);
    assert.equal(hello.compiler['arduino-uno'].build, undefined);
});

test('C toolchain failures remain failures instead of becoming source refusals', async () => {
    const root = await createRepository({'program.bas': 'PRINT 1\nEND\n'});
    // Node accepts --version but rejects GCC arguments: a real failed process,
    // without relying on a particular installed broken compiler or shell.
    const report = await audit({root, buildNative: true, cc: process.execPath});
    assert.equal(report.status, 'failed');
    assert.equal(report.totals.emitted, 4);
    assert.equal(report.totals.refused, 0);
    assert.equal(report.totals.nativeBuilds, 0);
    assert.equal(report.failures.length, 2);
    assert.ok(report.fixtures[0].compiler.native.build.stderr.bytes > 0);
});

test('bounded child execution rejects timeouts and excessive output with bounded evidence', async () => {
    await assert.rejects(runBounded(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], {timeoutMs: 50}),
        error => error.code === 'process-timeout');
    await assert.rejects(runBounded(process.execPath, ['-e', 'process.stdout.write("x".repeat(4096))'], {maxOutputBytes: 128}),
        error => error.code === 'process-output-limit' && error.stdout.length + error.stderr.length <= 128);
});

test('execution comparison requires exact bytes, exits and an optional independent expected result', () => {
    const reference = {status: 'completed', exitCode: 7, output: Buffer.from([65, 0, 255, 13, 10])};
    const compiled = {exitCode: 7, signal: null, stdout: Buffer.from(reference.output), stderr: Buffer.alloc(0)};
    assert.equal(compareExternalExecution(reference, compiled, 'A\0\u00ff\r\n').status, 'passed');
    assert.throws(() => compareExternalExecution(reference, {...compiled, exitCode: 0}));
    assert.throws(() => compareExternalExecution(reference, {...compiled, stdout: Buffer.from('A\n')}));
    assert.throws(() => compareExternalExecution(reference, {...compiled, stderr: Buffer.from('error')}));
    assert.throws(() => compareExternalExecution(reference, compiled, 'different'));
    assert.throws(() => compareExternalExecution({...reference, status: 'timeout'}, compiled));
});

// Explicit execution qualification, separate from the source-only package
// suite. Selecting this mode makes both built interpreters mandatory.
if (process.env.CRISPBASIC_TEST_EXTERNAL_ORACLES === '1') {
    test('curated audit executes real native and WASM interpreters against both compiled profiles', async () => {
        const root = await createRepository({'program.bas': 'PRINT "check:";STR$(6*7)\nVDU 0,255\nEND\n'});
        const manifest = await manifestFor(root, {schemaVersion: 1,
            execution: [{path: 'program.bas', expectedText: 'check:42\r\n\0\u00ff'}]});
        const report = await audit({root, manifest, buildNative: true, cc: gcc,
            nativeExecutable: process.env.CRISP_BASIC_TEST_NATIVE_EXECUTABLE || fileURLToPath(new URL('../.build/crispbasic-native', import.meta.url)),
            wasmModule: process.env.CRISP_BASIC_TEST_WASM_MODULE || fileURLToPath(new URL('../.build/wasm/crispbasic.mjs', import.meta.url))});
        assert.equal(report.status, 'passed', JSON.stringify(report.failures));
        assert.equal(report.totals.nativeBuilds, 2);
        assert.equal(report.totals.exactComparisons, 2);
        for (const id of ['native', 'binary64']) {
            assert.equal(report.fixtures[0].compiler[id].reference.status, 'completed');
            assert.equal(report.fixtures[0].compiler[id].execution.status, 'passed');
        }
        assert.equal(report.fixtures[0].compiler.pico.validation.status, 'emit-only');
        assert.equal(report.fixtures[0].compiler['arduino-uno'].validation.status, 'emit-only');
    });
}
