#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Build real C99 applications and compare independent WASI, portable and
// worker execution. --reuse verifies these same artifacts on another host.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {createCompiledWasmSession} from '../src/compiled-wasm-session.mjs';
import {consumingValueCases} from '../tests/compiler-consuming-value-cases.mjs';
import {numericStructCases} from '../tests/compiler-struct-numeric-cases.mjs';
import {blockIfContinuationCases} from '../tests/compiler-block-if-continuation-cases.mjs';
import {inlineIfContinuationCases} from '../tests/compiler-inline-if-continuation-cases.mjs';
import {largeDecimalValSource} from '../tests/compiler-decimal-range-cases.mjs';
import {BOARD_PROFILE_CASES, BOARD_PROFILE_EXPECTED_TEXT,
    boardProfileExample, boardProfileExpectedTrace} from '../tests/fixtures/board-profile-cases.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const sha256 = value => createHash('sha256').update(value).digest('hex');
const latin1 = value => [...Buffer.from(value, 'latin1')];
const targets = ['wasm32-wasi', 'wasm32-brickwright'];
const options = {directory: path.join(root, '.build/compiled-wasm-applications'), reuse: false, errorTrapping: false};
for (let index = 2; index < process.argv.length; ++index) {
    const option = process.argv[index];
    if (option === '--reuse') options.reuse = true;
    else if (option === '--error-trapping') options.errorTrapping = true;
    else if (option === '--directory' && process.argv[index + 1]) options.directory = path.resolve(process.argv[++index]);
    else throw new Error('Usage: verify-compiled-wasm.mjs [--reuse] [--error-trapping] [--directory DIR]');
}
const directory = options.directory;
await mkdir(directory, {recursive: true});

async function fixtures() {
    // Git may materialize CRLF on Windows. The qualification fixture is a
    // stable logical source shared with the Linux-built portable artifacts.
    const basicFixture = async relative => (await readFile(new URL(relative, import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
    const common = [
        {name: 'portable', source: await basicFixture('../examples/compiler/targets/portable.bas'),
            expected: latin1('CrispBASIC target qualification\r\n        55\r\n      3.75\r\n')},
        {name: 'return-parameters', source: await basicFixture('../examples/compiler/return-parameters.bas'),
            expected: latin1('8:go!:10\r\n8:2\r\n')},
        {name: 'binary-vdu', source: 'VDU 0,10,13,26,128,255\nEND\n', expected: [0, 10, 13, 26, 128, 255]},
        {name: 'binary-input', source: 'INPUT "" reply$\nPRINT reply$\nEND\n', input: [65, 255, 66, 10],
            expected: [13, 10, 65, 255, 66, 13, 10]},
        {name: 'nonzero-exit', source: 'PRINT "done"\nQUIT 7\n', expected: latin1('done\r\n'), exitCode: 7}
    ];
    const numericNames = [
        ['numeric-palette', 'numeric palette array is addressable and zero-initialized'],
        ['numeric-nested-structure', 'nested numeric members and numeric array members compose'],
        ...(options.errorTrapping ? [['numeric-missing-member', 'absent numeric members preserve No such variable and error line']] : [])
    ];
    common.push(...numericNames.map(([name, referenceName]) => {
        const matches = numericStructCases.filter(fixture => fixture.name === referenceName);
        assert.equal(matches.length, 1, 'required independent numeric-member anchor: ' + referenceName);
        return {name, source: matches[0].source, expected: latin1(matches[0].output)};
    }));
    const blockIfIds = ['block-if-nested', 'block-if-return-array',
        ...(options.errorTrapping ? ['block-if-error-line'] : [])];
    common.push(...blockIfIds.map(id => {
        const matches = blockIfContinuationCases.filter(fixture => fixture.compiledWasmId === id);
        assert.equal(matches.length, 1, 'required independent continued block-IF anchor: ' + id);
        return {name: id, source: matches[0].source, expected: latin1(matches[0].output)};
    }));
    const inlineIfIds = ['inline-if-skipped-call', 'inline-if-return-array', 'chain-guard-order', 'chain-return-frame',
        ...(options.errorTrapping ? ['inline-if-error-copyback', 'chain-error-copyback', 'chain-gosub-local-copyback'] : [])];
    common.push(...inlineIfIds.map(id => {
        const matches = inlineIfContinuationCases.filter(fixture => fixture.compiledWasmId === id);
        assert.equal(matches.length, 1, 'required independent continued inline-IF anchor: ' + id);
        return {name: id, source: matches[0].source, expected: latin1(matches[0].output)};
    }));
    // The pinned Emscripten route implements standalone setjmp/longjmp with
    // native Wasm exceptions. The separate clang/WASI route does not select
    // this qualification. Never infer support from nontrapping applications.
    if (options.errorTrapping) common.push({name: 'error-trapping', source: [
        '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
        '15 PROCcheck',
        '20 DIM a%("bad")',
        '100 END',
        '110 DEF PROCcheck',
        '120 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";REPORT$:ENDPROC',
        '130 DIM b%("bad")',
        '140 ENDPROC'
    ].join('\n') + '\n', expected: latin1('6:130:Type mismatch\r\n6:20:Type mismatch\r\n')});
    if (options.errorTrapping) {
        const ownedValues = consumingValueCases.filter(fixture => fixture.compiledWasmId);
        assert.deepEqual(ownedValues.map(fixture => fixture.compiledWasmId).sort(),
            ['consuming-abs', 'consuming-assignment', 'consuming-chr', 'consuming-colour', 'consuming-unary']);
        common.push(...ownedValues.map(fixture => ({name: fixture.compiledWasmId,
            source: fixture.source, expected: latin1(fixture.output)})));
        common.push({name: 'val-decimal-overflow', source: largeDecimalValSource,
            expected: latin1('20:Number too big\r\ndone\r\n')});
    }
    return [
        ...common.flatMap(fixture => targets.map(target => ({id: `${target}-${fixture.name}`, target,
            source: fixture.source, input: fixture.input || [], expected: fixture.expected,
            exitCode: fixture.exitCode || 0, oracle: 'node-wasi-preview1'}))),
        ...BOARD_PROFILE_CASES.map(profile => {
            const {source, fixture} = boardProfileExample(profile);
            return {id: 'board-' + profile.id, target: 'wasm32-brickwright', source, input: [],
                expected: latin1(BOARD_PROFILE_EXPECTED_TEXT), exitCode: 0,
                simulation: {target: profile.id, fixture}, expectedTrace: boardProfileExpectedTrace(profile.out, profile.input),
                expectedTimeMs: 30, oracle: 'independent-fixed-bytes-and-digital-trace'};
        })
    ];
}

async function fingerprintSources() {
    const paths = ['browser.mjs', 'index.mjs', 'package.json', 'scripts/verify-compiled-wasm.mjs',
        'tests/fixtures/board-profile-cases.mjs', 'tests/fixtures/compiler-wasm-runner.mjs',
        'tests/compiler-consuming-value-cases.mjs', 'tests/compiler-decimal-range-cases.mjs',
        'tests/compiler-struct-numeric-cases.mjs',
        'tests/compiler-block-if-continuation-cases.mjs', 'tests/compiler-inline-if-continuation-cases.mjs',
        'tests/compiler-chained-if-cases.mjs', 'tests/compiler-gosub-return-cases.mjs'];
    async function walk(relative) {
        for (const entry of await readdir(path.join(root, relative), {withFileTypes: true})) {
            const name = relative + '/' + entry.name;
            if (entry.isDirectory()) await walk(name);
            else if (entry.isFile() && /\.(m?js|json)$/.test(name)) paths.push(name);
        }
    }
    await walk('src');
    return Promise.all(paths.sort().map(async name => {
        const bytes = await readFile(path.join(root, name));
        return {path: name, bytes: bytes.length, sha256: sha256(bytes)};
    }));
}

function artifactPath(name) {
    assert.equal(typeof name, 'string');
    assert.match(name, /^[a-z0-9][a-z0-9_.-]*$/i, 'artifact filenames have no traversal or directory component');
    return path.join(directory, name);
}

function checkResult(result, fixture, route) {
    assert.equal(result.exitCode, fixture.exitCode, fixture.id + ' ' + route);
    assert.deepEqual([...result.stdout], fixture.expected, fixture.id + ' ' + route + ' stdout');
    assert.deepEqual([...result.stderr], [], fixture.id + ' ' + route + ' stderr');
    assert.equal(result.text, Buffer.from(fixture.expected).toString('latin1'));
    assert.equal(result.memoryBytes, 16 * 1024 * 1024);
    if (fixture.simulation) {
        assert.deepEqual(result.simulationTrace, fixture.expectedTrace, fixture.id + ' ' + route + ' trace');
        assert.equal(result.simulationTimeMs, fixture.expectedTimeMs);
    }
    return {route, exitCode: result.exitCode, stdoutBase64: Buffer.from(result.stdout).toString('base64'),
        stdoutSha256: sha256(result.stdout), stderrBase64: Buffer.from(result.stderr).toString('base64'),
        memoryBytes: result.memoryBytes,
        ...(fixture.simulation ? {simulationTimeMs: result.simulationTimeMs, simulationTrace: result.simulationTrace} : {})};
}

const sourceInputs = await fingerprintSources();
const expectedFixtures = await fixtures();
assert.equal(expectedFixtures.length, options.errorTrapping ? 68 : 44,
    'all existing applications and the explicitly requested error-handler programs are required');
let manifest;
if (options.reuse) {
    manifest = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
    assert.equal(manifest.schemaVersion, 1);
    assert.deepEqual(manifest.fixtures.map(entry => entry.id), expectedFixtures.map(entry => entry.id));
} else {
    const guestTests = spawnSync(process.execPath, ['--test', 'tests/assembler-wasm.test.mjs', 'tests/assembler-call.test.mjs'],
        {cwd: root, stdio: 'inherit'});
    if (guestTests.error) throw guestTests.error;
    assert.equal(guestTests.status, 0, 'compiled 6502 execution');
    const built = [];
    for (const fixture of expectedFixtures) {
        const sourceFile = fixture.id + '.bas', cFile = fixture.id + '.c', file = fixture.id + '.wasm';
        // Stable logical filenames keep generated C identical on Windows,
        // Linux and macOS and make cross-host source verification possible.
        const generated = compileSource(fixture.source, {target: fixture.target, filename: sourceFile});
        await writeFile(artifactPath(sourceFile), fixture.source);
        await writeFile(artifactPath(cFile), generated.c);
        const build = await buildCompiledC({target: fixture.target, sourcePath: artifactPath(cFile), output: artifactPath(file)});
        const bytes = await readFile(artifactPath(file));
        const buildFile = fixture.id + '.build.json';
        await writeFile(artifactPath(buildFile), JSON.stringify(build, null, 2) + '\n');
        const {source, ...contract} = fixture;
        built.push({...contract, file, bytes: bytes.length, sha256: sha256(bytes), sourceFile,
            sourceSha256: sha256(source), cFile, cSha256: sha256(generated.c), buildFile});
        console.log('Built ' + fixture.id + ': ' + bytes.length + ' bytes');
    }
    const git = spawnSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'});
    manifest = {schemaVersion: 1, createdAt: new Date().toISOString(), compilerRevision: git.status === 0 ? git.stdout.trim() : null,
        sourceInputs, fixtures: built};
    await writeFile(path.join(directory, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
}

const records = [];
const session = createCompiledWasmSession({timeoutMs: 10000});
try {
    for (let index = 0; index < expectedFixtures.length; ++index) {
        const expected = expectedFixtures[index], fixture = manifest.fixtures[index];
        const {source, ...contract} = expected;
        for (const [key, value] of Object.entries(contract)) assert.deepEqual(fixture[key], value, fixture.id + ': contract ' + key);
        const bytes = await readFile(artifactPath(fixture.file));
        assert.equal(bytes.length, fixture.bytes);
        assert.equal(sha256(bytes), fixture.sha256);
        const savedSource = await readFile(artifactPath(fixture.sourceFile), 'utf8');
        assert.equal(savedSource, source, fixture.id + ': source equals this revision\'s fixture');
        assert.equal(sha256(savedSource), fixture.sourceSha256);
        const generated = compileSource(source, {target: expected.target, filename: fixture.sourceFile}).c;
        assert.equal(sha256(generated), fixture.cSha256, fixture.id + ': target C unchanged across hosts');
        assert.equal(await readFile(artifactPath(fixture.cFile), 'utf8'), generated);
        const executionOptions = {input: Uint8Array.from(fixture.input), ...(fixture.simulation ? {simulation: fixture.simulation} : {})};
        const executions = [];
        let oracle;
        if (fixture.oracle === 'node-wasi-preview1') {
            const reference = spawnSync(process.execPath,
                [path.join(root, 'tests/fixtures/compiler-wasm-runner.mjs'), artifactPath(fixture.file)],
                {input: Buffer.from(fixture.input), timeout: 10000, maxBuffer: 1024 * 1024,
                    env: {...process.env, NODE_NO_WARNINGS: '1'}});
            assert.ifError(reference.error);
            assert.equal(reference.signal, null);
            assert.equal(reference.status, fixture.exitCode, reference.stderr?.toString());
            assert.deepEqual([...reference.stdout], fixture.expected);
            const metadata = JSON.parse(reference.stderr.toString().trim());
            assert.equal(metadata.status, fixture.exitCode);
            assert.equal(metadata.memoryBytes, 16 * 1024 * 1024);
            assert.deepEqual(metadata.events, []);
            oracle = {backend: fixture.oracle, ...metadata, stdoutBase64: reference.stdout.toString('base64')};
        }
        // Reuse a compiled Module and then raw byte input to exercise both
        // admitted input paths while always instantiating fresh guest memory.
        const module = await WebAssembly.compile(bytes);
        for (let boot = 1; boot <= 2; ++boot) {
            const application = boot === 1 ? bytes : module;
            executions.push({...checkResult(await runCompiledWasm(application, executionOptions), fixture, 'direct'), boot});
            executions.push({...checkResult(await session.run(application, executionOptions), fixture, 'worker'), boot});
            assert.equal(session.state, 'idle');
        }
        assert.equal(sha256(await readFile(artifactPath(fixture.file))), fixture.sha256, 'execution preserves the application');
        records.push({id: fixture.id, target: fixture.target, wasmSha256: fixture.sha256, ...(oracle ? {oracle} : {}), executions});
        console.log('Verified ' + fixture.id + ': two fresh direct and worker executions');
    }
} finally { await session.dispose(); }
assert.deepEqual(await fingerprintSources(), sourceInputs, 'qualification source inputs did not change during execution');
const receipt = {schemaVersion: 1, status: 'passed', createdAt: new Date().toISOString(),
    host: {platform: process.platform, architecture: process.arch, node: process.version},
    artifactSource: options.reuse ? 'verified-existing-artifacts' : 'fresh-local-toolchain-builds',
    manifestSha256: sha256(await readFile(path.join(directory, 'manifest.json'))), sourceInputs,
    programs: records.length, executions: records.reduce((sum, record) => sum + record.executions.length, 0),
    nodeWasiReferences: records.filter(record => record.oracle).length,
    logicalBoardProfiles: BOARD_PROFILE_CASES.length, records};
await writeFile(path.join(directory, `node-results-${process.platform}-${process.arch}.json`), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify({status: receipt.status, host: receipt.host, programs: receipt.programs,
    executions: receipt.executions, nodeWasiReferences: receipt.nodeWasiReferences, logicalBoardProfiles: receipt.logicalBoardProfiles}));
