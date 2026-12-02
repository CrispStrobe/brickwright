#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Execute independent ABI guests in actual browsers without requiring SDL,
// an interpreter, a C compiler, a display server, or a graphics driver. SDL
// rendering and BASIC-language parity retain their separate qualification gate.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, isAbsolute, join, relative, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import test, {after, before} from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const directory = resolve(process.env.CRISPBASIC_GRAPHICS_BROWSER_RESULTS || join(root, '.build'));
const engine = process.env.CRISPBASIC_BROWSER || 'chromium';
assert.ok(['chromium', 'firefox', 'webkit'].includes(engine), 'supported browser engine');
const digest = value => createHash('sha256').update(value).digest('hex');
const routes = new Map(), inputs = new Map();
async function include(name) {
    const filename = resolve(root, name), path = relative(root, filename).replaceAll('\\', '/');
    assert.ok(!path.startsWith('../') && !isAbsolute(path), 'local module stays in the repository');
    if (inputs.has(path)) return;
    const source = await readFile(filename);
    inputs.set(path, {path, bytes: source.length, sha256: digest(source)});
    routes.set('/' + path, source);
    if (!path.endsWith('.mjs')) return;
    for (const match of source.toString('utf8').matchAll(/\b(?:import|export)\s+(?:[^'";]*?\bfrom\s*)?(['"])([^'"]+)\1/g)) {
        if (match[2].startsWith('.')) await include(relative(root, resolve(dirname(filename), match[2])));
    }
}
for (const path of ['scripts/test-graphics-protocol-browser.mjs', 'src/compiled-wasm.mjs',
    'src/compiled-wasm-session.mjs', 'src/compiled-wasm-worker.mjs',
    'tests/fixtures/compiled-graphics-wasm.mjs']) await include(path);
const sourceInputs = [...inputs.values()].sort((a, b) => a.path.localeCompare(b.path));
const receipt = {schemaVersion: 1, suite: 'compiled-graphics-browser-transport', engine,
    scope: 'Independent ABI guests and custom providers; no SDL or BASIC-language parity claim',
    node: process.version, startedAt: new Date().toISOString(), sourceInputs, tests: []};
const registered = [];
let server, browser, origin;
const headers = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin'};
const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
<title>CrispBASIC graphics transport qualification</title><script type="module">
import {runCompiledWasm} from '/src/compiled-wasm.mjs';
import {createCompiledWasmSession} from '/src/compiled-wasm-session.mjs';
import {graphicsWasm, GRAPHICS_PREFIX} from '/tests/fixtures/compiled-graphics-wasm.mjs';
window.graphics={runCompiledWasm,createCompiledWasmSession,graphicsWasm,GRAPHICS_PREFIX};
</script>`;

before(async () => {
    await mkdir(directory, {recursive: true});
    server = createServer((request, response) => {
        const path = new URL(request.url, 'http://localhost').pathname;
        const page = path === '/' || path === '/ordinary';
        const source = page ? html : routes.get(path);
        response.writeHead(source === undefined ? 404 : 200, {
            ...(path === '/ordinary' ? {} : headers), 'Cache-Control': 'no-store',
            'Content-Type': page ? 'text/html' : path.endsWith('.json') ? 'application/json' : 'text/javascript'
        });
        response.end(source === undefined ? 'Not found' : source);
    });
    await new Promise((yes, no) => { server.once('error', no); server.listen(0, '127.0.0.1', yes); });
    origin = `http://127.0.0.1:${server.address().port}`;
    const override = process.env.CRISP_BASIC_PLAYWRIGHT;
    const engines = await import(override && isAbsolute(override) ? pathToFileURL(override).href : override || 'playwright');
    const executablePath = process.env['CRISP_BASIC_' + engine.toUpperCase()];
    browser = await engines[engine].launch({headless: true, ...(executablePath ? {executablePath} : {}),
        ...(engine === 'chromium' ? {args: ['--no-sandbox', '--disable-dev-shm-usage']} : {})});
    receipt.browserVersion = browser.version();
}, {timeout: 30000});

after(async () => {
    receipt.cleanupErrors = [];
    try { await browser?.close(); }
    catch (failure) { receipt.cleanupErrors.push({stage: 'browser', error: String(failure)}); }
    finally {
        if (server?.listening) {
            try {
                server.closeAllConnections();
                await new Promise((yes, no) => server.close(error => error ? no(error) : yes()));
            } catch (failure) { receipt.cleanupErrors.push({stage: 'server', error: String(failure)}); }
        }
        receipt.sourceInputsUnchanged = (await Promise.all(sourceInputs.map(async value =>
            digest(await readFile(join(root, value.path))) === value.sha256))).every(Boolean);
        receipt.expectedTests = registered.length;
        receipt.completedAt = new Date().toISOString();
        receipt.passed = receipt.cleanupErrors.length === 0 && receipt.sourceInputsUnchanged && receipt.tests.length === registered.length &&
            receipt.tests.every(value => value.status === 'passed');
        await writeFile(join(directory, `graphics-protocol-browser-${engine}.json`), JSON.stringify(receipt, null, 2) + '\n');
        assert.equal(receipt.passed, true, 'every graphics transport case must run with unchanged inputs');
    }
});

function verify(name, run, {isolated = true} = {}) {
    registered.push(name);
    test(`${engine}: ${name}`, {timeout: 30000}, async () => {
        const record = {name, status: 'running'}, started = performance.now();
        receipt.tests.push(record);
        const context = await browser.newContext(), page = await context.newPage(), errors = [];
        page.on('pageerror', failure => errors.push(failure.message));
        try {
            await page.goto(origin + (isolated ? '/' : '/ordinary'));
            await page.waitForFunction(() => window.graphics);
            assert.deepEqual(await page.evaluate(() => ({isolated: crossOriginIsolated,
                nodeGlobals: typeof process !== 'undefined' || typeof Buffer !== 'undefined'})),
                {isolated, nodeGlobals: false});
            await run(page, record);
            const until = performance.now() + 3000;
            while (page.workers().length && performance.now() < until) await new Promise(resolve => setTimeout(resolve, 10));
            assert.equal(page.workers().length, 0, 'every owned execution worker has stopped');
            assert.deepEqual(errors, [], 'no unhandled browser errors');
            record.status = 'passed';
        } catch (failure) { record.status = 'failed'; record.error = String(failure); throw failure; }
        finally {
            try { await context.close(); }
            catch (failure) { record.status = 'failed'; record.cleanupError = String(failure); throw failure; }
            finally { record.durationMs = Math.round(performance.now() - started); }
        }
    });
}

verify('fixed graphics operations preserve signed values and output order on pages and workers', async (page, record) => {
    const actual = await page.evaluate(async () => {
        const {runCompiledWasm, createCompiledWasmSession, graphicsWasm, GRAPHICS_PREFIX} = graphics;
        const shapes = [[2,1],[2,1],[1,1],[0,1],[0,3],[1,0],[4,0],[14,0],
            [0,0],[1,0],[0,0],[2,0],[0,1],[0,1],[2,1]];
        const results = [];
        for (const route of ['page', 'worker']) {
            const session = route === 'worker' ? createCompiledWasmSession() : null;
            try {
                for (let index = 0; index < shapes.length; index++) {
                    const [argsCount, resultCount] = shapes[index];
                    const args = Array.from({length: argsCount}, (_, i) => i % 2 ? -2147483648 : 2147483647);
                    const reply = [2147483647, -2147483648, -1].slice(0, resultCount), events = [];
                    const options = {onStdout: bytes => events.push(['output', [...bytes]]), onGraphics(operation, values) {
                        events.push(['request', operation, values.slice()]); values.fill(0);
                        return session ? Promise.resolve(reply) : reply;
                    }};
                    const wasm = graphicsWasm({operation: index + 1, args, resultCount});
                    const result = await (session ? session.run(wasm, options) : runCompiledWasm(wasm, options));
                    const view = new DataView(result.stdout.buffer, result.stdout.byteOffset, result.stdout.byteLength);
                    results.push({route, operation: index + 1, args, reply, events, exitCode: result.exitCode,
                        stderr: [...result.stderr], prefix: [...result.stdout.slice(0, GRAPHICS_PREFIX.length)],
                        values: Array.from({length: resultCount}, (_, i) => view.getInt32(GRAPHICS_PREFIX.length + i * 4, true)),
                        idle: session?.state ?? 'page'});
                }
            } finally { await session?.dispose(); }
        }
        return results;
    });
    assert.equal(actual.length, 30);
    for (const value of actual) {
        assert.equal(value.exitCode, 0); assert.deepEqual(value.stderr, []);
        assert.deepEqual(value.prefix, [0,128,255,13,10]); assert.deepEqual(value.values, value.reply);
        assert.deepEqual(value.events[1], ['request', value.operation, value.args]);
        assert.deepEqual(value.events.map(event => event[0]), value.reply.length ? ['output','request','output'] : ['output','request']);
        assert.equal(value.idle, value.route === 'worker' ? 'idle' : 'page');
    }
    record.executions = actual;
});

verify('WIDTH snapshots empty binary and maximum-size strings across repeated real requests', async (page, record) => {
    const actual = await page.evaluate(async () => {
        const {runCompiledWasm, createCompiledWasmSession, graphicsWasm, GRAPHICS_PREFIX} = graphics;
        const results = [];
        for (const route of ['page', 'worker']) {
            const session = route === 'worker' ? createCompiledWasmSession() : null;
            try {
                for (const bytes of [new Uint8Array(), Uint8Array.of(65,0,128,255),
                    Uint8Array.from({length: 65536}, (_, i) => i & 255)]) {
                    const events = [], observations = [];
                    const options = {onStdout: chunk => events.push('output'), onGraphics(operation, values) {
                        if (operation !== 16 || !(values instanceof Uint8Array) || values.length !== bytes.length ||
                            values.some((byte, i) => byte !== bytes[i])) throw Error('WIDTH bytes changed before reaching the browser provider');
                        observations.push({operation, bytes: values.length}); events.push('request');
                        values.fill(17); // A later request must still read the unmodified guest bytes.
                        return session ? new Promise(resolve => setTimeout(() => resolve([bytes.length * 16]), 1)) : [bytes.length * 16];
                    }};
                    const wasm = graphicsWasm({operation: 16, args: bytes, byteArguments: true,
                        resultPointer: Math.max(256, bytes.length + 40), requests: 2});
                    const result = await (session ? session.run(wasm, options) : runCompiledWasm(wasm, options));
                    const view = new DataView(result.stdout.buffer, result.stdout.byteOffset, result.stdout.byteLength);
                    results.push({route, bytes: bytes.length, events, observations, exitCode: result.exitCode,
                        stderr: [...result.stderr], prefix: [...result.stdout.slice(0, GRAPHICS_PREFIX.length)],
                        replies: [view.getInt32(GRAPHICS_PREFIX.length, true), view.getInt32(GRAPHICS_PREFIX.length + 4, true)]});
                }
            } finally { await session?.dispose(); }
        }
        return results;
    });
    assert.equal(actual.length, 6);
    for (const value of actual) {
        assert.equal(value.exitCode, 0); assert.deepEqual(value.stderr, []);
        assert.deepEqual(value.prefix, [0,128,255,13,10]);
        assert.deepEqual(value.replies, [value.bytes * 16, value.bytes * 16]);
        assert.deepEqual(value.observations, [{operation: 16, bytes: value.bytes}, {operation: 16, bytes: value.bytes}]);
        assert.deepEqual(value.events, ['output','request','output','request','output']);
    }
    record.executions = actual;
});

verify('invalid guest ranges and request budgets refuse browser effects and preserve prior bytes', async (page, record) => {
    const actual = await page.evaluate(async () => {
        const {runCompiledWasm, createCompiledWasmSession, graphicsWasm} = graphics;
        const results = [];
        const overrides = [{operation: 17}, {argsCount: -1}, {argsCount: 65537},
            {argsPointer: -1}, {argsPointer: 65535, argsCount: 2}, {resultPointer: 65535}, {resultCount: 0}];
        for (const route of ['page', 'worker']) {
            const session = route === 'worker' ? createCompiledWasmSession() : null;
            try {
                for (const override of [...overrides, {requests: 2}]) {
                    let calls = 0, failure;
                    const options = {maxGraphicsRequests: 1, onGraphics() { calls++; return [7]; }};
                    const wasm = graphicsWasm({operation: 16, args: [65,0,255], byteArguments: true, ...override});
                    try { await (session ? session.run(wasm, options) : runCompiledWasm(wasm, options)); }
                    catch (error) { failure = {code: error.code, stdout: [...error.stdout], stderr: [...error.stderr]}; }
                    results.push({route, override, calls, failure, idle: session?.state ?? 'page'});
                }
            } finally { await session?.dispose(); }
        }
        return results;
    });
    assert.equal(actual.length, 16);
    for (const value of actual) {
        const budget = value.override.requests === 2;
        assert.equal(value.calls, budget ? 1 : 0);
        assert.equal(value.failure?.code, budget ? 'graphics-limit' : 'invalid-graphics');
        assert.deepEqual(value.failure.stdout, budget ? [0,128,255,13,10,7,0,0,0] : [0,128,255,13,10]);
        assert.deepEqual(value.failure.stderr, []);
        assert.equal(value.idle, value.route === 'worker' ? 'idle' : 'page');
    }
    record.executions = actual;
});

verify('worker cancellation ignores late providers and permits fresh graphics sessions', async (page, record) => {
    const actual = await page.evaluate(async () => {
        const {createCompiledWasmSession, graphicsWasm} = graphics;
        const session = createCompiledWasmSession(), results = [];
        try {
            for (const late of ['resolve', 'reject']) {
                let entered, finish, observedSignal;
                const ready = new Promise(resolve => { entered = resolve; });
                const pending = session.run(graphicsWasm({operation: 16, args: [0,128,255], byteArguments: true}), {
                    onGraphics(operation, bytes, {signal}) {
                        observedSignal = signal; entered();
                        return new Promise((resolve, reject) => { finish = () => late === 'resolve' ? resolve([99]) : reject(Error('late provider')); });
                    }
                }).then(() => ({code: 'unexpected-success'}), error => ({code: error.code, stdout: [...error.stdout]}));
                await Promise.race([ready, pending.then(() => { throw Error('worker finished before provider entry'); })]);
                const accepted = session.cancel();
                const failure = await pending, signalAborted = observedSignal.aborted, afterCancel = session.state;
                const fresh = session.run(graphicsWasm({operation: 13, args: []}), {onGraphics: async () => [42]});
                finish();
                const result = await fresh;
                results.push({late, accepted, failure, signalAborted, afterCancel, stdout: [...result.stdout],
                    exitCode: result.exitCode, afterFresh: session.state});
            }
        } finally { await session.dispose(); }
        return results;
    });
    assert.equal(actual.length, 2);
    for (const value of actual) {
        assert.equal(value.accepted, true); assert.equal(value.signalAborted, true);
        assert.equal(value.failure.code, 'cancelled'); assert.deepEqual(value.failure.stdout, [0,128,255,13,10]);
        assert.equal(value.afterCancel, 'idle'); assert.equal(value.afterFresh, 'idle');
        assert.equal(value.exitCode, 0); assert.deepEqual(value.stdout, [0,128,255,13,10,42,0,0,0]);
    }
    record.executions = actual;
});

verify('provider failures and deadlines release real browser workers', async (page, record) => {
    const actual = await page.evaluate(async () => {
        const {createCompiledWasmSession, graphicsWasm} = graphics;
        const session = createCompiledWasmSession(), results = [];
        try {
            for (const mode of ['reject', 'invalid-reply', 'timeout']) {
                let called = false, signal;
                try {
                    await session.run(graphicsWasm({operation: 14, args: []}), {
                        timeoutMs: mode === 'timeout' ? 3000 : 10000,
                        onGraphics(operation, args, context) {
                            called = true; signal = context.signal;
                            if (mode === 'reject') return Promise.reject(Error('renderer unavailable'));
                            if (mode === 'invalid-reply') return Promise.resolve([2147483648]);
                            return new Promise(() => {});
                        }
                    });
                    results.push({mode, code: 'unexpected-success'});
                } catch (error) { results.push({mode, called, code: error.code, stdout: [...error.stdout],
                    signalAborted: signal?.aborted, idle: session.state}); }
            }
        } finally { await session.dispose(); }
        return results;
    });
    assert.equal(actual.length, 3);
    for (const value of actual) {
        assert.equal(value.called, true); assert.equal(value.signalAborted, true); assert.equal(value.idle, 'idle');
        assert.equal(value.code, value.mode === 'timeout' ? 'timeout' : 'graphics-callback');
        assert.deepEqual(value.stdout, [0,128,255,13,10]);
    }
    record.executions = actual;
});

verify('ordinary pages execute direct providers and diagnose unavailable worker isolation', async (page, record) => {
    const actual = await page.evaluate(async () => {
        const {runCompiledWasm, createCompiledWasmSession, graphicsWasm} = graphics;
        const wasm = graphicsWasm({operation: 13, args: []});
        const direct = await runCompiledWasm(wasm, {onGraphics: () => [7]});
        let calls = 0, code;
        const session = createCompiledWasmSession();
        try { await session.run(wasm, {onGraphics() { calls++; return [7]; }}); }
        catch (error) { code = error.code; }
        finally { await session.dispose(); }
        return {stdout: [...direct.stdout], exitCode: direct.exitCode, calls, code};
    });
    assert.deepEqual(actual, {stdout: [0,128,255,13,10,7,0,0,0], exitCode: 0, calls: 0, code: 'graphics-unavailable'});
    record.result = actual;
}, {isolated: false});
