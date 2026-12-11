// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {runInNewContext} from 'node:vm';
import {CompiledWasmError, runCompiledWasm} from '../src/compiled-wasm.mjs';
import {CompiledWasmSession, createCompiledWasmSession, runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';
import {compiledSessionFixture, SESSION_BYTES, SESSION_WORKSPACE_FILE} from './fixtures/compiled-wasm-session-fixtures.mjs';

test('worker returns actual WASI raw bytes and nonzero process exit unchanged', async () => {
    const result = await runCompiledWasmInWorker(compiledSessionFixture('exit'), {workspace: {}});
    assert.equal(result.exitCode, 23);
    assert.deepEqual(result.stdout, SESSION_BYTES);
    assert.deepEqual(result.stderr, new Uint8Array());
    assert.deepEqual([...result.text].map(char => char.charCodeAt(0)), [...SESSION_BYTES]);
    assert.equal(result.memoryBytes, 65536);
    assert.equal(Object.hasOwn(result, 'workspace'), false);
});

test('direct and worker deletion affects only the returned workspace', async () => {
    const wasm = compiledSessionFixture('workspace-delete');
    const workspace = {[SESSION_WORKSPACE_FILE]: Uint8Array.of(42), 'keep.bbc': Uint8Array.of(1)};
    for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
        const result = await run(wasm, {workspace});
        assert.deepEqual(result.workspace, {'keep.bbc': Uint8Array.of(1)});
        assert.deepEqual(workspace[SESSION_WORKSPACE_FILE], Uint8Array.of(42));
        await assert.rejects(run(wasm, {workspace: result.workspace}), {code: 'wasm-trap'});
    }
});

test('direct and worker workspaces accept Latin-1 paths and reject supplementary Unicode', async () => {
    const application = compiledSessionFixture('workspace');
    const name = 'caf\u00e9/\u00e9tude.bbc';
    const bytes = Uint8Array.of(0, 0x80, 0xff);
    const workspace = {[SESSION_WORKSPACE_FILE]: Uint8Array.of(0x80), [name]: bytes};
    for (const [run, error] of [
        [runCompiledWasm, {code: 'invalid-workspace'}],
        [runCompiledWasmInWorker, {name: 'TypeError', message: /Latin-1/}]
    ]) {
        await assert.rejects(run(application, {workspace: {...workspace, 'notes-\u{1f4a1}.bbc': bytes}}), error);
        const result = await run(application, {workspace});
        assert.equal(result.exitCode, 0);
        assert.deepEqual(result.workspace[name], bytes);
    }
});

test('workspaces accept plain records and Uint8Array views from another JavaScript realm', async () => {
    const application = compiledSessionFixture('workspace');
    const workspace = runInNewContext('({[filename]: Uint8Array.of(0, 0x80, 0xa5, 0).subarray(1, 3)})',
        {filename: SESSION_WORKSPACE_FILE});
    const clamped = runInNewContext('new Uint8ClampedArray(1)');
    const customRecord = runInNewContext('new (class { file = new Uint8Array(1) })');
    for (const [run, error] of [
        [runCompiledWasm, {code: 'invalid-workspace'}],
        [runCompiledWasmInWorker, {name: 'TypeError'}]
    ]) {
        const result = await run(application, {workspace});
        assert.deepEqual(result.workspace[SESSION_WORKSPACE_FILE], Uint8Array.of(0x80, 0xa5, 0xff));
        await assert.rejects(run(application, {workspace: {'clamped.bbc': clamped}}), error);
        await assert.rejects(run(application, {workspace: customRecord}), error);
    }
});

test('workspace snapshots use the actual bytes and length of typed-array views', async () => {
    const application = compiledSessionFixture('workspace');
    const bytes = Uint8Array.of(0, 0x80, 0xa5, 0).subarray(1, 3);
    bytes[Symbol.iterator] = function* () { yield 0; };
    const oversized = new Uint8Array(16 * 1024 * 1024 + 1);
    Object.defineProperty(oversized, 'byteLength', {value: 1});
    for (const [run, error] of [
        [runCompiledWasm, {code: 'invalid-workspace'}],
        [runCompiledWasmInWorker, {name: 'RangeError'}]
    ]) {
        const result = await run(application, {workspace: {[SESSION_WORKSPACE_FILE]: bytes}});
        assert.deepEqual(result.workspace[SESSION_WORKSPACE_FILE], Uint8Array.of(0x80, 0xa5, 0xff));
        await assert.rejects(run(application, {workspace: {'large.bbc': oversized}}), error);
    }
});

test('worker snapshots aliased workspace views and returns independent writable files', async () => {
    const backing = Uint8Array.of(0, 0x80, 0xa5, 0);
    const bytes = backing.subarray(1, 3);
    const pending = runCompiledWasmInWorker(compiledSessionFixture('workspace'), {
        workspace: {[SESSION_WORKSPACE_FILE]: bytes, 'copy.bbc': bytes}
    });
    backing.fill(13);
    const result = await pending;
    assert.equal(result.exitCode, 0);
    assert.deepEqual(result.workspace[SESSION_WORKSPACE_FILE], Uint8Array.of(0x80, 0xa5, 0xff));
    result.workspace[SESSION_WORKSPACE_FILE][0] = 9;
    assert.deepEqual(result.workspace['copy.bbc'], Uint8Array.of(0x80, 0xa5));
    assert.deepEqual(backing, Uint8Array.of(13, 13, 13, 13));
});

test('disposal during workspace snapshotting is terminal', async t => {
    const session = createCompiledWasmSession();
    t.after(() => session.dispose());
    let disposed;
    const workspace = {
        get 'data.bbc'() {
            disposed = session.dispose();
            return new Uint8Array();
        }
    };
    await assert.rejects(session.run(compiledSessionFixture('empty'), {workspace}), {code: 'disposed'});
    await disposed;
    assert.equal(session.state, 'disposed');
});

test('a run started during workspace snapshotting keeps ownership of the session', async t => {
    const session = createCompiledWasmSession();
    const controller = new AbortController();
    let nested;
    t.after(async () => {
        controller.abort();
        await nested?.catch(() => {});
        await session.dispose();
    });
    const workspace = {
        get 'data.bbc'() {
            nested = session.run(compiledSessionFixture('loop'), {signal: controller.signal});
            nested.catch(() => {});
            return new Uint8Array();
        }
    };
    await assert.rejects(session.run(compiledSessionFixture('empty'), {workspace}), {code: 'busy'});
    assert.equal(session.state, 'running');
    const cancelled = assert.rejects(nested, {code: 'cancelled'});
    assert.equal(session.cancel(), true);
    await cancelled;
    assert.equal(session.state, 'idle');
});

test('worker admits only valid workspace results from successful workspace runs', async t => {
    const workerURL = new URL('./fixtures/compiled-wasm-workspace-protocol.mjs', import.meta.url);
    const session = new CompiledWasmSession({workerURL});
    t.after(() => session.dispose());
    const application = compiledSessionFixture('empty');
    for (const probe of ['missing', 'bad-name', 'bad-data', 'too-large', 'failed']) {
        await assert.rejects(session.run(application, {workspace: {}, env: {PROBE: probe}}),
            {code: 'worker-protocol'}, probe);
        assert.equal(session.state, 'idle');
    }
    await assert.rejects(session.run(application, {env: {PROBE: 'unexpected'}}), {code: 'worker-protocol'});
    const result = await session.run(application, {workspace: {}, env: {PROBE: 'valid'}});
    assert.deepEqual(result.workspace, {'file.bbc': Uint8Array.of(42)});
});

test('worker copies application views and binary input before any asynchronous boundary', async () => {
    const source = compiledSessionFixture('echo');
    const backing = new Uint8Array(source.length + 10);
    backing.set(source, 5);
    const application = new DataView(backing.buffer, 5, source.length);
    const input = Uint8Array.from([255, 0, 26, 10, 128]);
    const expected = input.slice();
    const pending = runCompiledWasmInWorker(application, {input});
    backing.fill(0);
    input.fill(13);
    const result = await pending;
    assert.deepEqual(result.stdout, expected);
    assert.equal(backing.byteLength, source.length + 10, 'caller-owned application buffer remains attached');
    assert.equal(input.byteLength, expected.length, 'caller-owned input buffer remains attached');
});

test('worker snapshots shared byte views rather than sharing mutable application or input stores', async () => {
    const original = compiledSessionFixture('echo');
    const application = new Uint8Array(new SharedArrayBuffer(original.length));
    application.set(original);
    const input = new Uint8Array(new SharedArrayBuffer(3));
    input.set([4, 5, 6]);
    const pending = runCompiledWasmInWorker(application, {input});
    application.fill(0);
    input.fill(9);
    assert.deepEqual((await pending).stdout, Uint8Array.of(4, 5, 6));
});

test('compiled modules have fresh application memory on repeated and concurrent runs', async t => {
    const module = await WebAssembly.compile(compiledSessionFixture('fresh-memory'));
    const left = createCompiledWasmSession();
    const right = new CompiledWasmSession();
    t.after(async () => { await left.dispose(); await right.dispose(); });
    for (let index = 0; index < 2; index++) {
        const results = await Promise.all([left.run(module), right.run(module)]);
        for (const result of results) assert.deepEqual(result.stdout, Uint8Array.of(1));
        results[0].stdout[0] = 200;
        assert.deepEqual(results[1].stdout, Uint8Array.of(1));
        assert.equal(left.state, 'idle');
        assert.equal(right.state, 'idle');
    }
});

test('host errors survive worker serialization with bytes written before a trap', async () => {
    await assert.rejects(runCompiledWasmInWorker(compiledSessionFixture('trap-after-output')), error => {
        assert.ok(error instanceof CompiledWasmError);
        assert.equal(typeof error.code, 'string');
        assert.deepEqual(error.stdout, SESSION_BYTES);
        assert.deepEqual(error.stderr, new Uint8Array());
        return true;
    });
});

test('parent deadline terminates a tight WASM loop without host calls and permits reuse', {timeout: 10000}, async t => {
    const session = new CompiledWasmSession({timeoutMs: 200});
    t.after(() => session.dispose());
    const started = performance.now();
    await assert.rejects(session.run(compiledSessionFixture('loop')), {name: 'CompiledWasmError', code: 'timeout'});
    assert.ok(performance.now() - started < 5000, 'timeout is enforced outside the non-yielding WASM loop');
    assert.equal(session.state, 'idle');
    const result = await session.run(compiledSessionFixture(), {timeoutMs: 5000});
    assert.deepEqual(result.stdout, SESSION_BYTES);
});

test('explicit cancellation terminates active execution exactly once and permits reuse', async t => {
    const session = new CompiledWasmSession();
    t.after(() => session.dispose());
    const pending = session.run(compiledSessionFixture('loop'));
    const rejected = assert.rejects(pending, {name: 'CompiledWasmError', code: 'cancelled'});
    assert.equal(session.state, 'running');
    await delay(50);
    assert.equal(session.cancel(), true);
    assert.equal(session.cancel(), false);
    await rejected;
    assert.equal(session.state, 'idle');
    assert.equal(session.cancel(), false);
    assert.equal((await session.run(compiledSessionFixture('empty'))).exitCode, 0);
});

test('AbortSignal rejects before startup and terminates an already running application', async t => {
    const session = new CompiledWasmSession();
    t.after(() => session.dispose());
    const before = new AbortController();
    before.abort();
    await assert.rejects(session.run(compiledSessionFixture('loop'), {signal: before.signal}), {code: 'cancelled'});
    assert.equal(session.state, 'idle');
    const during = new AbortController();
    const pending = session.run(compiledSessionFixture('loop'), {signal: during.signal});
    const rejected = assert.rejects(pending, {code: 'cancelled'});
    await delay(50);
    during.abort();
    await rejected;
    assert.equal(session.state, 'idle');
});

test('reset stops the prior run, busy admission rejects overlap and disposal is terminal', async () => {
    const session = new CompiledWasmSession();
    const pending = session.run(compiledSessionFixture('loop'));
    const rejected = assert.rejects(pending, {code: 'cancelled'});
    await assert.rejects(session.run(compiledSessionFixture()), {code: 'busy'});
    await session.reset();
    await rejected;
    assert.equal(session.state, 'idle');
    const next = session.run(compiledSessionFixture('loop'));
    const nextRejected = assert.rejects(next, {code: 'cancelled'});
    await Promise.all([session.dispose(), session.dispose()]);
    await nextRejected;
    assert.equal(session.state, 'disposed');
    await assert.rejects(session.run(compiledSessionFixture()), {code: 'disposed'});
    await assert.rejects(session.reset(), {code: 'disposed'});
    assert.equal(session.cancel(), false);
});

test('worker admission rejects non-data options and invalid budgets without owning a run', async t => {
    const session = new CompiledWasmSession();
    t.after(() => session.dispose());
    await assert.rejects(session.run(compiledSessionFixture(), {simulationHost: {}}), /simulationHost/);
    await assert.rejects(session.run(compiledSessionFixture(), {simulation: {createHost() {}}}), /structured-cloneable/);
    await assert.rejects(session.run(compiledSessionFixture(), {timeoutMs: 0}), /timeoutMs/);
    await assert.rejects(session.run(compiledSessionFixture(), {signal: {aborted: false}}), /AbortSignal/);
    await assert.rejects(session.run(compiledSessionFixture(), {onDebug: true}), /onDebug must be a function/);
    await assert.rejects(session.run('https://example.test/never-fetch.wasm'), /WebAssembly.Module/);
    await assert.rejects(session.run(compiledSessionFixture(), {input: new Uint8Array(16 * 1024 * 1024 + 1)}), /input exceeds/);
    assert.equal(session.state, 'idle');
    assert.throws(() => new CompiledWasmSession({timeoutMs: Infinity}), /timeoutMs/);
    assert.throws(() => new CompiledWasmSession({maxMemoryBytes: 65537}), /maxMemoryBytes/);
    assert.throws(() => new CompiledWasmSession({maxOutputBytes: -1}), /maxOutputBytes/);
});

test('constructor budgets and per-run overrides reach the actual host', async t => {
    const session = new CompiledWasmSession({maxOutputBytes: 0, maxMemoryBytes: 65536});
    t.after(() => session.dispose());
    assert.equal((await session.run(compiledSessionFixture('empty'))).exitCode, 0);
    await assert.rejects(session.run(compiledSessionFixture()), error => {
        assert.ok(error instanceof CompiledWasmError);
        assert.match(error.code, /output/);
        assert.equal(error.stdout.length, 0);
        return true;
    });
    assert.deepEqual((await session.run(compiledSessionFixture(), {maxOutputBytes: SESSION_BYTES.length})).stdout, SESSION_BYTES);
});

test('missing trusted worker asset fails visibly and releases the session', async () => {
    const session = new CompiledWasmSession({workerURL: new URL('./fixtures/compiled-wasm-worker-does-not-exist.mjs', import.meta.url)});
    try {
        await assert.rejects(session.run(compiledSessionFixture()), error => {
            assert.ok(error instanceof CompiledWasmError);
            assert.match(error.code, /^worker-/);
            return true;
        });
        assert.equal(session.state, 'idle');
    } finally { await session.dispose(); }
});

test('cancellation during worker startup retains the cancellation result without an unhandled worker error', async () => {
    const session = new CompiledWasmSession({workerURL: new URL('./fixtures/compiled-wasm-worker-does-not-exist.mjs', import.meta.url)});
    try {
        const pending = session.run(compiledSessionFixture());
        const rejected = assert.rejects(pending, {code: 'cancelled'});
        assert.equal(session.cancel(), true);
        await rejected;
        assert.equal(session.state, 'idle');
    } finally { await session.dispose(); }
});

test('worker debugger rejects invalid events, replay, missing snapshots and overlapping channel deliveries', {timeout: 20000}, async t => {
    const workerURL = new URL('./fixtures/compiled-wasm-debug-protocol.mjs', import.meta.url);
    const session = new CompiledWasmSession({workerURL});
    t.after(() => session.dispose());
    for (const probe of ['sequence', 'oversized', 'malformed', 'unsolicited', 'snapshot-first', 'entry-depth',
        'duplicate', 'next-depth', 'missing-snapshot', 'overlap', 'output', 'result', 'error', 'wrong-error']) {
        const options = {env: {PROBE: probe}};
        if (probe !== 'unsolicited') {
            options.onDebug = () => {
                if (probe === 'duplicate' || probe === 'next-depth') return 'next';
                if (probe === 'missing-snapshot') return 'inspect';
                if (probe === 'wrong-error') throw new Error('callback failed');
                return new Promise(() => {});
            };
        }
        await assert.rejects(session.run(compiledSessionFixture(), options), {code: 'worker-protocol'}, probe);
        assert.equal(session.state, 'idle');
    }
});
