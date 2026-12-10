#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Real browser qualification of generated WASI applications and browser C
// emission. Run verify-compiled-wasm.mjs first to create the pinned manifest.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile, realpath, rename, writeFile} from 'node:fs/promises';
import {dirname, extname, isAbsolute, relative, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import test, {after, before} from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-target-catalog.mjs';
import {BOARD_PROFILE_CASES} from '../tests/fixtures/board-profile-cases.mjs';
import {CANONICAL_COMPILER_TARGETS} from '../tests/fixtures/compiler-target-cases.mjs';
import {consumingValueCases} from '../tests/compiler-consuming-value-cases.mjs';
import {numericStructCases} from '../tests/compiler-struct-numeric-cases.mjs';
import {blockIfContinuationCases} from '../tests/compiler-block-if-continuation-cases.mjs';
import {inlineIfContinuationCases} from '../tests/compiler-inline-if-continuation-cases.mjs';

const root = await realpath(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
const options = {directory: '.build/compiled-wasm-applications', errorTrapping: false};
for (let index = 2; index < process.argv.length; ++index) {
    const option = process.argv[index];
    if (option === '--error-trapping') options.errorTrapping = true;
    else if (option === '--directory' && process.argv[index + 1]) options.directory = process.argv[++index];
    else throw new TypeError('Usage: node scripts/test-compiled-wasm-browser.mjs [--error-trapping] [--directory DIR]');
}
const directory = await realpath(resolve(root, options.directory));
function contained(base, filename) {
    const path = relative(base, filename);
    return path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}
if (!contained(root, directory) || directory === root) throw new TypeError('Fixture directory must be inside the repository');
const engineName = process.env.CRISPBASIC_BROWSER || 'chromium';
if (!['chromium', 'firefox', 'webkit'].includes(engineName)) throw new TypeError('CRISPBASIC_BROWSER must be chromium, firefox, or webkit');
const digest = value => createHash('sha256').update(value).digest('hex');
const webPath = filename => '/' + relative(root, filename).split(sep).map(encodeURIComponent).join('/');
const manifestPath = resolve(directory, 'manifest.json');
const manifestBytes = await readFile(manifestPath);
const manifest = JSON.parse(manifestBytes);
assert.equal(manifest.schemaVersion, 1, 'compiled application manifest schema');
assert.ok(Array.isArray(manifest.fixtures) && manifest.fixtures.length, 'manifest has actual application fixtures');
const numericFixtures = new Map([
    ['numeric-palette', 'numeric palette array is addressable and zero-initialized'],
    ['numeric-nested-structure', 'nested numeric members and numeric array members compose'],
    ...(options.errorTrapping ? [['numeric-missing-member', 'absent numeric members preserve No such variable and error line']] : [])
].map(([name, referenceName]) => {
    const matches = numericStructCases.filter(fixture => fixture.name === referenceName);
    assert.equal(matches.length, 1, 'required independent numeric-member anchor: ' + referenceName);
    return [name, matches[0]];
}));
const numericApplications = new Map([...numericFixtures].flatMap(([name, reference]) =>
    ['wasm32-wasi', 'wasm32-brickwright'].map(target => [`${target}-${name}`, {target, reference}])));
const blockIfFixtures = new Map([
    'block-if-nested', 'block-if-return-array',
    ...(options.errorTrapping ? ['block-if-error-line'] : [])
].map(id => {
    const matches = blockIfContinuationCases.filter(fixture => fixture.compiledWasmId === id);
    assert.equal(matches.length, 1, 'required independent continued block-IF anchor: ' + id);
    return [id, matches[0]];
}));
const blockIfApplications = new Map([...blockIfFixtures].flatMap(([name, reference]) =>
    ['wasm32-wasi', 'wasm32-brickwright'].map(target => [`${target}-${name}`, {target, reference}])));
const inlineIfFixtures = new Map([
    'inline-if-skipped-call', 'inline-if-return-array', 'chain-guard-order', 'chain-return-frame',
    ...(options.errorTrapping ? ['inline-if-error-copyback', 'chain-error-copyback', 'chain-gosub-local-copyback'] : [])
].map(id => {
    const matches = inlineIfContinuationCases.filter(fixture => fixture.compiledWasmId === id);
    assert.equal(matches.length, 1, 'required independent continued inline-IF anchor: ' + id);
    return [id, matches[0]];
}));
const inlineIfApplications = new Map([...inlineIfFixtures].flatMap(([name, reference]) =>
    ['wasm32-wasi', 'wasm32-brickwright'].map(target => [`${target}-${name}`, {target, reference}])));
const requiredFixtureIds = [
    ...['portable', 'return-parameters', 'binary-vdu', 'binary-input', 'nonzero-exit',
        ...numericFixtures.keys(), ...blockIfFixtures.keys(), ...inlineIfFixtures.keys(),
        ...(options.errorTrapping ? ['error-trapping', 'val-decimal-overflow',
            ...consumingValueCases.filter(fixture => fixture.compiledWasmId).map(fixture => fixture.compiledWasmId)] : [])].flatMap(name =>
        ['wasm32-wasi', 'wasm32-brickwright'].map(target => `${target}-${name}`)),
    ...BOARD_PROFILE_CASES.map(profile => 'board-' + profile.id)
];
assert.equal(requiredFixtureIds.length, options.errorTrapping ? 68 : 44,
    'the complete requested console and board application matrix is required');
assert.deepEqual(manifest.fixtures.map(fixture => fixture.id).sort(), requiredFixtureIds.sort(),
    'browser qualification requires the complete application matrix, not a manifest-selected subset');
const ids = new Set();
function bytes(value, label) {
    assert.ok(Array.isArray(value) && value.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255), label);
    return value;
}
async function pinnedFile(name, expectedHash, expectedBytes) {
    assert.equal(typeof name, 'string', 'artifact path is a string');
    assert.match(expectedHash, /^[0-9a-f]{64}$/, 'artifact has a SHA-256 identity');
    assert.ok(!isAbsolute(name), 'artifact path is relative');
    const filename = await realpath(resolve(directory, name));
    assert.ok(contained(directory, filename) && filename !== directory, 'artifact is contained by its manifest directory');
    const data = await readFile(filename);
    assert.equal(digest(data), expectedHash, `pinned artifact ${name}`);
    if (expectedBytes !== undefined) assert.equal(data.length, expectedBytes, `artifact size ${name}`);
    return {path: name, sha256: expectedHash, bytes: data.length, url: webPath(filename)};
}
const fixtures = [];
for (const fixture of manifest.fixtures) {
    assert.match(fixture.id, /^[A-Za-z0-9._-]+$/, 'fixture has a stable identifier');
    assert.ok(!ids.has(fixture.id), `unique fixture ${fixture.id}`);
    ids.add(fixture.id);
    assert.ok(['wasm32-wasi', 'wasm32-brickwright'].includes(fixture.target), `WASM target for ${fixture.id}`);
    assert.ok(Number.isInteger(fixture.exitCode) && fixture.exitCode >= 0 && fixture.exitCode <= 0xffffffff);
    const input = bytes(fixture.input || [], 'fixture input bytes');
    const expected = bytes(fixture.expected, 'fixture expected stdout bytes');
    assert.ok(!(fixture.stderr && fixture.stderrBase64), 'provide only one expected stderr representation');
    const stderr = fixture.stderrBase64 === undefined ? bytes(fixture.stderr || [], 'fixture expected stderr bytes') :
        Array.from(Buffer.from(fixture.stderrBase64, 'base64'));
    const files = {
        wasm: await pinnedFile(fixture.file, fixture.sha256, fixture.bytes),
        source: await pinnedFile(fixture.sourceFile, fixture.sourceSha256),
        c: await pinnedFile(fixture.cFile, fixture.cSha256)
    };
    const anchoredApplication = numericApplications.get(fixture.id) || blockIfApplications.get(fixture.id) ||
        inlineIfApplications.get(fixture.id);
    if (anchoredApplication) {
        const reference = anchoredApplication.reference;
        assert.equal(fixture.target, anchoredApplication.target, fixture.id + ': exact language-anchor target');
        assert.equal(await readFile(resolve(directory, fixture.sourceFile), 'utf8'), reference.source,
            fixture.id + ': exact independent language-anchor source');
        assert.deepEqual(expected, Array.from(Buffer.from(reference.output, 'latin1')),
            fixture.id + ': exact independent language-anchor stdout');
        assert.deepEqual(input, [], fixture.id + ': language anchor has no input');
        assert.equal(fixture.exitCode, 0, fixture.id + ': language anchor completes normally');
        assert.equal(fixture.oracle, 'node-wasi-preview1', fixture.id + ': independent WASI comparison is required');
    }
    fixtures.push({...fixture, input, expected, stderr, files, url: files.wasm.url});
}

const catalogSourceFile = 'examples/compiler/targets/compact.bas';
const catalogSource = await readFile(resolve(root, catalogSourceFile), 'utf8');
const catalogFilename = 'browser-target-catalog.bas';
const catalog = listCompilerTargets();
const expectedEmissions = catalog.map(target => {
    const result = compileSource(catalogSource, {target: target.id, filename: catalogFilename});
    return {id: target.id, cSha256: digest(result.c), metadata: result.metadata};
});
assert.deepEqual(catalog.map(target => target.id).sort(), [...CANONICAL_COMPILER_TARGETS].sort(),
    'all canonical compiler targets are required, including the compact EM44 and EM22 routes');

async function moduleFingerprints() {
    const found = new Map();
    async function visit(name) {
        const filename = resolve(root, name);
        const key = relative(root, filename).split(sep).join('/');
        if (found.has(key)) return;
        assert.ok(contained(root, filename), 'source dependency stays inside the repository');
        const source = await readFile(filename);
        found.set(key, {path: key, bytes: source.length, sha256: digest(source)});
        if (!/\.(?:mjs|js)$/.test(filename)) return;
        for (const match of source.toString('utf8').matchAll(/\b(?:import|export)\s+(?:[^'";]*?\bfrom\s*)?(['"])([^'"]+)\1/g)) {
            if (match[2].startsWith('.')) await visit(relative(root, resolve(dirname(filename), match[2])));
        }
    }
    for (const name of ['browser.mjs', 'src/compiled-wasm-worker.mjs',
        'scripts/test-compiled-wasm-browser.mjs', 'tests/fixtures/compiled-wasm-session-fixtures.mjs', catalogSourceFile]) await visit(name);
    return [...found.values()].sort((left, right) => left.path.localeCompare(right.path));
}
const sourceInputs = await moduleFingerprints();
const receipt = {
    schemaVersion: 1, suite: 'compiled-wasm-browser', engine: engineName,
    startedAt: new Date().toISOString(), node: process.version,
    platform: process.platform, architecture: process.arch,
    manifest: {path: relative(root, manifestPath).split(sep).join('/'), sha256: digest(manifestBytes), bytes: manifestBytes.length},
    sourceInputs, fixtureFiles: fixtures.map(({id, target, files}) => ({id, target, files})),
    tests: []
};
let browser, server, origin;
const mime = new Map([['.mjs', 'text/javascript'], ['.js', 'text/javascript'],
    ['.json', 'application/json'], ['.wasm', 'application/wasm'], ['.html', 'text/html']]);
const pageSource = '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">' +
    '<title>CrispBASIC compiled WASM qualification</title><script type="module">' +
    'import * as crispbasic from "/browser.mjs";window.crispbasic=crispbasic;</script>';

before(async () => {
    server = createServer(async (request, response) => {
        try {
            if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405).end(); return; }
            const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
            let content, type;
            if (pathname === '/') { content = Buffer.from(pageSource); type = 'text/html'; }
            else {
                const candidate = resolve(root, `.${pathname}`);
                if (!contained(root, candidate)) { response.writeHead(403).end(); return; }
                const filename = await realpath(candidate);
                if (!contained(root, filename)) { response.writeHead(403).end(); return; }
                content = await readFile(filename);
                type = mime.get(extname(filename)) || 'application/octet-stream';
            }
            response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'});
            response.end(request.method === 'HEAD' ? undefined : content);
        } catch (error) { response.writeHead(error.code === 'ENOENT' ? 404 : 400).end(); }
    });
    await new Promise((resolveListen, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolveListen);
    });
    origin = `http://127.0.0.1:${server.address().port}`;
    const override = process.env.CRISP_BASIC_PLAYWRIGHT;
    const loaded = await import(override && isAbsolute(override) ? pathToFileURL(override).href : override || 'playwright');
    browser = await loaded[engineName].launch({headless: true,
        ...(engineName === 'chromium' ? {args: ['--no-sandbox', '--disable-dev-shm-usage'],
            ...(process.env.CRISP_BASIC_CHROMIUM ? {executablePath: process.env.CRISP_BASIC_CHROMIUM} : {})} : {})});
    receipt.browserVersion = browser.version();
}, {timeout: 30000});

after(async () => {
    try { await browser?.close(); }
    finally {
        if (server?.listening) {
            server.closeAllConnections();
            await new Promise((resolveClose, reject) => server.close(error => error ? reject(error) : resolveClose()));
        }
        const latestInputs = await moduleFingerprints();
        receipt.sourceInputsUnchanged = JSON.stringify(sourceInputs) === JSON.stringify(latestInputs);
        receipt.manifestUnchanged = digest(await readFile(manifestPath)) === receipt.manifest.sha256;
        receipt.changedFixtureFiles = [];
        for (const fixture of fixtures) for (const file of Object.values(fixture.files)) {
            try { await pinnedFile(file.path, file.sha256, file.bytes); }
            catch (error) { receipt.changedFixtureFiles.push({path: file.path, message: error.message}); }
        }
        receipt.fixtureFilesUnchanged = receipt.changedFixtureFiles.length === 0;
        receipt.completedAt = new Date().toISOString();
        receipt.passed = receipt.sourceInputsUnchanged && receipt.manifestUnchanged && receipt.fixtureFilesUnchanged &&
            receipt.tests.length === fixtures.length + 3 && receipt.tests.every(value => value.status === 'passed');
        receipt.executions = receipt.tests.flatMap(value => value.executions || []).length;
        const path = resolve(directory, engineName === 'chromium' ? 'browser-results.json' : `browser-results-${engineName}.json`);
        const temporary = `${path}.tmp-${process.pid}`;
        await writeFile(temporary, JSON.stringify(receipt, null, 2) + '\n');
        await rename(temporary, path);
        assert.ok(receipt.sourceInputsUnchanged, 'qualification source inputs changed during browser execution');
        assert.ok(receipt.manifestUnchanged, 'application manifest changed during browser execution');
        assert.ok(receipt.fixtureFilesUnchanged, 'compiled application, source or C files changed during browser execution');
    }
});

async function withPage(id, run) {
    const record = {id, status: 'running'};
    receipt.tests.push(record);
    const page = await browser.newPage();
    const errors = [], workers = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('worker', worker => {
        workers.add(worker);
        worker.once('close', () => workers.delete(worker));
    });
    try {
        await page.goto(origin);
        await page.waitForFunction(() => typeof window.crispbasic?.runCompiledWasm === 'function' &&
            typeof window.crispbasic?.createCompiledWasmSession === 'function');
        await run(page, record);
        const deadline = Date.now() + 3000;
        while ((workers.size || page.workers().length) && Date.now() < deadline) await delay(10);
        assert.equal(workers.size, 0, 'every owned browser worker has stopped');
        assert.equal(page.workers().length, 0, 'the page retains no completed execution worker');
        assert.deepEqual(errors, [], 'no browser page errors escaped the host');
        record.status = 'passed';
    } catch (error) {
        record.status = 'failed';
        record.error = {name: error.name, message: error.message, code: error.code};
        throw error;
    } finally { await page.close(); }
}

test(`real browser emits identical C and resolves aliases for all ${CANONICAL_COMPILER_TARGETS.length} compiler targets`, {timeout: 30000}, async () => {
    await withPage('all-target-catalog-and-emission', async (page, record) => {
        const actual = await page.evaluate(async ({source, filename}) => {
            const targets = crispbasic.listCompilerTargets();
            const hash = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))]
                .map(byte => byte.toString(16).padStart(2, '0')).join('');
            const emissions = [];
            const aliases = [];
            for (const target of targets) {
                const compiled = crispbasic.compileSource(source, {target: target.id, filename});
                emissions.push({id: target.id, cSha256: await hash(compiled.c), metadata: compiled.metadata});
                for (const name of [target.id, ...target.aliases]) aliases.push([name, crispbasic.resolveCompilerTarget(name.toUpperCase()).id]);
            }
            return {targets, emissions, aliases, nodeGlobals: typeof process !== 'undefined' || typeof Buffer !== 'undefined',
                isolated: crossOriginIsolated, windowsExtension: crispbasic.resolveCompilerTarget('native', {platform: 'win32'}).extension};
        }, {source: catalogSource, filename: catalogFilename});
        assert.equal(actual.nodeGlobals, false);
        assert.equal(actual.isolated, false, 'ordinary loopback hosting needs no cross-origin isolation');
        assert.deepEqual(actual.targets, catalog);
        assert.deepEqual(actual.emissions, expectedEmissions);
        assert.deepEqual(actual.aliases, catalog.flatMap(target => [target.id, ...target.aliases].map(name => [name, target.id])));
        assert.equal(actual.windowsExtension, '.exe');
        record.catalogSource = {path: catalogSourceFile, sha256: digest(catalogSource)};
        record.emissions = actual.emissions;
        record.aliases = actual.aliases;
        record.crossOriginIsolated = actual.isolated;
    });
});

for (const fixture of fixtures) test(`compiled ${fixture.target}: ${fixture.id} runs twice on page and in workers`, {timeout: 30000}, async () => {
    await withPage(fixture.id, async (page, record) => {
        const actual = await page.evaluate(async fixture => {
            const response = await fetch(fixture.url);
            if (!response.ok) throw new Error('Cannot fetch compiled application: ' + response.status);
            const bytes = new Uint8Array(await response.arrayBuffer());
            const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))]
                .map(byte => byte.toString(16).padStart(2, '0')).join('');
            if (sha256 !== fixture.sha256) throw new Error('Browser application hash mismatch');
            const module = await WebAssembly.compile(bytes);
            const executions = [];
            for (const route of ['page', 'worker']) {
                const session = route === 'worker' ? crispbasic.createCompiledWasmSession({timeoutMs: 10000}) : null;
                try {
                    for (let repetition = 1; repetition <= 2; repetition++) {
                        const started = performance.now();
                        const options = {input: Uint8Array.from(fixture.input),
                            ...(fixture.simulation ? {simulation: fixture.simulation} : {})};
                        const application = repetition === 1 ? bytes : module;
                        const result = session ? await session.run(application, options) : await crispbasic.runCompiledWasm(application, options);
                        executions.push({route, repetition, inputKind: repetition === 1 ? 'bytes' : 'module',
                            exitCode: result.exitCode, stdout: [...result.stdout], stderr: [...result.stderr],
                            textBytes: [...result.text].map(char => char.charCodeAt(0)), memoryBytes: result.memoryBytes,
                            ...(result.simulationTrace === undefined ? {} : {simulationTrace: result.simulationTrace}),
                            ...(result.simulationTimeMs === undefined ? {} : {simulationTimeMs: result.simulationTimeMs}),
                            durationMs: performance.now() - started});
                        if (session && session.state !== 'idle') throw new Error('Completed session did not become idle');
                    }
                } finally { await session?.dispose(); }
            }
            return {sha256, executions};
        }, {url: fixture.url, sha256: fixture.sha256, input: fixture.input, simulation: fixture.simulation});
        assert.equal(actual.sha256, fixture.sha256);
        record.executions = actual.executions;
        assert.equal(actual.executions.length, 4);
        for (const execution of actual.executions) {
            const label = `${fixture.id}/${execution.route}/${execution.repetition}`;
            assert.equal(execution.exitCode, fixture.exitCode, label + ' exit');
            assert.deepEqual(execution.stdout, fixture.expected, label + ' raw stdout');
            assert.deepEqual(execution.stderr, fixture.stderr, label + ' raw stderr');
            assert.deepEqual(execution.textBytes, fixture.expected, label + ' byte-preserving text');
            assert.equal(execution.memoryBytes, 16 * 1024 * 1024, label + ' fixed application memory');
            if (fixture.expectedTrace !== undefined) assert.deepEqual(execution.simulationTrace, fixture.expectedTrace, label + ' exact GPIO trace');
            if (fixture.expectedTimeMs !== undefined) assert.equal(execution.simulationTimeMs, fixture.expectedTimeMs, label + ' logical time');
        }
    });
});

test('browser worker deadlines, cancellation, snapshots and reuse execute real WASM', {timeout: 30000}, async () => {
    await withPage('worker-lifecycle', async (page, record) => {
        const actual = await page.evaluate(async () => {
            const {compiledSessionFixture, SESSION_BYTES} = await import('/tests/fixtures/compiled-wasm-session-fixtures.mjs');
            const session = crispbasic.createCompiledWasmSession();
            const result = {};
            const failureCode = async pending => {
                try { await pending; return 'unexpected-success'; }
                catch (error) { return error.code; }
            };
            try {
                result.timeout = await failureCode(session.run(compiledSessionFixture('loop'), {timeoutMs: 200}));
                result.afterTimeout = [...(await session.run(compiledSessionFixture())).stdout];
                const pending = session.run(compiledSessionFixture('loop'));
                const cancelled = failureCode(pending);
                result.busy = await failureCode(session.run(compiledSessionFixture()));
                await new Promise(resolve => setTimeout(resolve, 50));
                result.cancelAccepted = session.cancel();
                result.cancelAgain = session.cancel();
                result.cancelled = await cancelled;
                const controller = new AbortController();
                const aborting = failureCode(session.run(compiledSessionFixture('loop'), {signal: controller.signal}));
                setTimeout(() => controller.abort(), 50);
                result.aborted = await aborting;
                const module = await WebAssembly.compile(compiledSessionFixture('fresh-memory'));
                result.freshMemory = [];
                for (let index = 0; index < 2; index++) result.freshMemory.push([...(await session.run(module)).stdout]);
                const assembler = compiledSessionFixture('assembler');
                result.assemblerExit = (await session.run(assembler, {assembler: 'nmos6502'})).exitCode;
                result.assemblerRefusal = await failureCode(session.run(assembler));
                const application = compiledSessionFixture('echo');
                const input = Uint8Array.of(0, 128, 255, 26, 10);
                const copied = session.run(application, {input});
                application.fill(0); input.fill(13);
                result.snapshotted = [...(await copied).stdout];
                result.buffersAttached = application.byteLength > 0 && input.byteLength === 5;
                result.callbackRefusal = await session.run(compiledSessionFixture(), {simulationHost: {}})
                    .then(() => false, error => /simulationHost/.test(error.message));
                result.finalBytes = [...(await session.run(compiledSessionFixture())).stdout];
                result.idle = session.state;
                result.expected = [...SESSION_BYTES];
                const disposing = failureCode(session.run(compiledSessionFixture('loop')));
                await session.dispose();
                result.disposedRun = await disposing;
                result.disposedState = session.state;
                result.afterDispose = await failureCode(session.run(compiledSessionFixture()));
            } finally { await session.dispose(); }
            return result;
        });
        assert.equal(actual.timeout, 'timeout');
        assert.deepEqual(actual.afterTimeout, actual.expected);
        assert.equal(actual.busy, 'busy');
        assert.equal(actual.cancelAccepted, true);
        assert.equal(actual.cancelAgain, false);
        assert.equal(actual.cancelled, 'cancelled');
        assert.equal(actual.aborted, 'cancelled');
        assert.deepEqual(actual.freshMemory, [[1], [1]]);
        assert.equal(actual.assemblerExit, 0);
        assert.equal(actual.assemblerRefusal, 'missing-assembler');
        assert.deepEqual(actual.snapshotted, [0, 128, 255, 26, 10]);
        assert.equal(actual.buffersAttached, true);
        assert.equal(actual.callbackRefusal, true);
        assert.deepEqual(actual.finalBytes, actual.expected);
        assert.equal(actual.idle, 'idle');
        assert.equal(actual.disposedRun, 'cancelled');
        assert.equal(actual.disposedState, 'disposed');
        assert.equal(actual.afterDispose, 'disposed');
        record.result = actual;
    });
});

test('compiled WASM workers reopen a workspace saved across a browser reload', {timeout: 30000}, async () => {
    await withPage('workspace-reopen', async (page, record) => {
        async function run(reopen) {
            return page.evaluate(async reopen => {
                const {createCompiledWasmSession} = await import('/browser.mjs');
                const {compiledSessionFixture, SESSION_WORKSPACE_FILE: filename} =
                    await import('/tests/fixtures/compiled-wasm-session-fixtures.mjs');
                const db = await new Promise((resolve, reject) => {
                    const open = indexedDB.open('crispbasic-compiled-files', 1);
                    open.onupgradeneeded = () => open.result.createObjectStore('workspaces');
                    open.onsuccess = () => resolve(open.result);
                    open.onerror = () => reject(open.error);
                });
                function transact(mode, action) {
                    return new Promise((resolve, reject) => {
                        const transaction = db.transaction('workspaces', mode);
                        const request = action(transaction.objectStore('workspaces'));
                        transaction.oncomplete = () => resolve(request.result);
                        transaction.onabort = () => reject(transaction.error);
                    });
                }
                const session = createCompiledWasmSession();
                try {
                    const workspace = reopen ? await transact('readonly', store => store.get('example')) :
                        {[filename]: Uint8Array.of(0x80)};
                    const result = await session.run(compiledSessionFixture('workspace'), {workspace});
                    await transact('readwrite', store => store.put(result.workspace, 'example'));
                    return {exitCode: result.exitCode, before: [...workspace[filename]], after: [...result.workspace[filename]]};
                } finally {
                    db.close();
                    await session.dispose();
                }
            }, reopen);
        }
        const first = await run(false);
        assert.deepEqual(first, {exitCode: 0, before: [0x80], after: [0x80, 0xff]});
        await page.reload();
        const reopened = await run(true);
        assert.deepEqual(reopened, {exitCode: 0, before: [0x80, 0xff], after: [0x80, 0xff, 0xff]});
        record.result = {first, reopened};
    });
});
