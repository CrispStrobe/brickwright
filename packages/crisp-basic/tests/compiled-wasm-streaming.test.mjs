// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {CompiledWasmSession, runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';
import {compiledSessionFixture, SESSION_BYTES} from './fixtures/compiled-wasm-session-fixtures.mjs';

const joined = chunks => Uint8Array.from(chunks.flatMap(bytes => [...bytes]));
const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return {promise, resolve, reject};
};

test('direct output callbacks observe raw bytes in fd_write order and cannot mutate retained output', async () => {
    const calls = [];
    const options = {
        onStdout(bytes) { calls.push(['out', bytes.slice()]); bytes.fill(9); },
        onStderr(bytes) { calls.push(['err', bytes.slice()]); bytes.fill(8); }
    };
    const pending = runCompiledWasm(compiledSessionFixture('stream-sequence'), options);
    options.onStdout = () => { throw Error('callbacks must have been snapshotted'); };
    const result = await pending;
    assert.deepEqual(calls.map(([fd]) => fd), ['out', 'err', 'out']);
    for (const [, bytes] of calls) assert.deepEqual(bytes, SESSION_BYTES);
    assert.deepEqual(result.stdout, joined([SESSION_BYTES, SESSION_BYTES]));
    assert.deepEqual(result.stderr, SESSION_BYTES);
});

test('direct output callbacks are bounded and retain only the accepted prefix when consumers fail', async () => {
    const chunks = [];
    const result = await runCompiledWasm(compiledSessionFixture('long-output'), {
        onStdout(bytes) { chunks.push(bytes); }
    });
    assert.deepEqual(chunks.map(bytes => bytes.length), [65536, 65472]);
    assert.deepEqual(joined(chunks), result.stdout);
    assert.deepEqual(result.stdout.slice(0, SESSION_BYTES.length), SESSION_BYTES);
    assert.ok(result.stdout.slice(SESSION_BYTES.length).every(byte => byte === 0));
    await assert.rejects(runCompiledWasm(compiledSessionFixture('stream-sequence'), {
        onStdout() { throw new Error('display disconnected'); }
    }), error => {
        assert.equal(error.code, 'output-callback');
        assert.match(error.message, /onStdout: display disconnected/);
        assert.deepEqual(error.stdout, SESSION_BYTES);
        assert.deepEqual(error.stderr, new Uint8Array());
        return true;
    });
});

test('direct host rejects promises without leaking their rejection and validates callback types', async () => {
    for (const onStdout of [async () => {}, () => Promise.reject(new Error('async consumer'))]) {
        await assert.rejects(runCompiledWasm(compiledSessionFixture(), {onStdout}), error => {
            assert.equal(error.code, 'async-output');
            assert.deepEqual(error.stdout, SESSION_BYTES);
            return true;
        });
    }
    for (const options of [{onStdout: null}, {onStderr: true}]) {
        await assert.rejects(runCompiledWasm(compiledSessionFixture('empty'), options), {code: 'invalid-options'});
    }
});

test('worker delivers output before a nonterminating guest completes and cancellation retains delivered bytes', {timeout: 10000}, async t => {
    const session = new CompiledWasmSession();
    t.after(() => session.dispose());
    const output = deferred();
    const pending = session.run(compiledSessionFixture('output-loop'), {onStdout: bytes => output.resolve(bytes)});
    const rejected = assert.rejects(pending, error => {
        assert.equal(error.code, 'cancelled');
        assert.deepEqual(error.stdout, SESSION_BYTES);
        return true;
    });
    assert.deepEqual(await output.promise, SESSION_BYTES);
    assert.equal(session.state, 'running');
    assert.equal(session.cancel(), true);
    await rejected;
    assert.equal(session.state, 'idle');
    assert.deepEqual((await session.run(compiledSessionFixture())).stdout, SESSION_BYTES);
});

test('worker awaits each asynchronous consumer before allowing the producer to write again', {timeout: 10000}, async () => {
    const entered = deferred(), release = deferred(), events = [];
    let completed = false;
    const pending = runCompiledWasmInWorker(compiledSessionFixture('stream-sequence'), {
        async onStdout(bytes) {
            events.push(['out', bytes.slice()]);
            bytes.fill(12);
            structuredClone(bytes.buffer, {transfer: [bytes.buffer]});
            if (events.length === 1) { entered.resolve(); await release.promise; }
        },
        async onStderr(bytes) { events.push(['err', bytes.slice()]); await delay(1); }
    }).then(result => { completed = true; return result; });
    await entered.promise;
    await delay(20);
    assert.equal(completed, false);
    assert.equal(events.length, 1, 'producer cannot enqueue further output while the consumer is pending');
    release.resolve();
    const result = await pending;
    assert.deepEqual(events.map(([fd]) => fd), ['out', 'err', 'out']);
    for (const [, bytes] of events) assert.deepEqual(bytes, SESSION_BYTES);
    assert.deepEqual(result.stdout, joined([SESSION_BYTES, SESSION_BYTES]));
    assert.deepEqual(result.stderr, SESSION_BYTES);
});

test('worker bounds large deliveries and covers streams without a registered consumer', async () => {
    const chunks = [];
    const result = await runCompiledWasmInWorker(compiledSessionFixture('long-output'), {
        onStdout(bytes) { chunks.push(bytes); }
    });
    assert.deepEqual(chunks.map(bytes => bytes.length), [65536, 65472]);
    assert.deepEqual(joined(chunks), result.stdout);
    const errors = [];
    const mixed = await runCompiledWasmInWorker(compiledSessionFixture('stream-sequence'), {
        onStderr: bytes => errors.push(bytes)
    });
    assert.deepEqual(joined(errors), SESSION_BYTES);
    assert.deepEqual(mixed.stdout, joined([SESSION_BYTES, SESSION_BYTES]));
});

test('consumer rejection preserves the worker output prefix and original diagnostic, then permits reuse', async t => {
    const session = new CompiledWasmSession();
    t.after(() => session.dispose());
    const seen = [];
    await assert.rejects(session.run(compiledSessionFixture('stream-sequence'), {
        onStdout: bytes => seen.push(bytes),
        async onStderr() { throw new Error('paint rejected'); }
    }), error => {
        assert.equal(error.code, 'output-callback');
        assert.equal(error.message, 'onStderr: paint rejected');
        assert.deepEqual(error.stdout, SESSION_BYTES);
        assert.deepEqual(error.stderr, SESSION_BYTES);
        return true;
    });
    assert.equal(seen.length, 1);
    assert.equal(session.state, 'idle');
    assert.deepEqual((await session.run(compiledSessionFixture())).stdout, SESSION_BYTES);
});

test('deadline and disposal terminate a producer waiting on a consumer that never completes', {timeout: 10000}, async t => {
    const session = new CompiledWasmSession();
    t.after(() => session.dispose());
    const stalled = () => new Promise(() => {});
    await assert.rejects(session.run(compiledSessionFixture(), {timeoutMs: 2000, onStdout: stalled}), error => {
        assert.equal(error.code, 'timeout');
        assert.deepEqual(error.stdout, SESSION_BYTES);
        return true;
    });
    const entered = deferred(), release = deferred();
    const pending = session.run(compiledSessionFixture(), {onStdout() { entered.resolve(); return release.promise; }});
    const rejected = assert.rejects(pending, {code: 'cancelled'});
    await entered.promise;
    await session.dispose();
    await rejected;
    release.reject(new Error('late consumer failure must be handled'));
    await delay(0);
    assert.equal(session.state, 'disposed');
});

test('streamed failures preserve the exact output limit and guest traps', async () => {
    const chunks = [];
    await assert.rejects(runCompiledWasmInWorker(compiledSessionFixture(), {
        maxOutputBytes: 3, onStdout: bytes => chunks.push(bytes)
    }), error => {
        assert.equal(error.code, 'output-limit');
        assert.deepEqual(error.stdout, SESSION_BYTES.slice(0, 3));
        return true;
    });
    assert.deepEqual(joined(chunks), SESSION_BYTES.slice(0, 3));
    await assert.rejects(runCompiledWasmInWorker(compiledSessionFixture('trap-after-output'), {onStdout() {}}), error => {
        assert.equal(error.code, 'wasm-trap');
        assert.deepEqual(error.stdout, SESSION_BYTES);
        return true;
    });
});

test('worker output admission fails without affecting no-callback execution', async t => {
    const session = new CompiledWasmSession();
    t.after(() => session.dispose());
    for (const options of [{onStdout: null}, {onStderr: 1}])
        await assert.rejects(session.run(compiledSessionFixture(), options), /must be functions/);
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'SharedArrayBuffer');
    try {
        Object.defineProperty(globalThis, 'SharedArrayBuffer', {...descriptor, value: undefined});
        await assert.rejects(session.run(compiledSessionFixture(), {onStdout() {}}), {code: 'streaming-unavailable'});
        await assert.rejects(session.run(compiledSessionFixture(), {onDebug() {}}), {code: 'debug-unavailable'});
        assert.deepEqual((await session.run(compiledSessionFixture())).stdout, SESSION_BYTES);
    } finally { Object.defineProperty(globalThis, 'SharedArrayBuffer', descriptor); }
    assert.equal(session.state, 'idle');
});

test('worker output protocol rejects unsolicited, out-of-order, oversized, overlapping and premature deliveries', {timeout: 10000}, async t => {
    const session = new CompiledWasmSession({workerURL: new URL('./fixtures/compiled-wasm-streaming-protocol.mjs', import.meta.url)});
    t.after(() => session.dispose());
    for (const probe of ['unsolicited', 'sequence', 'oversized', 'overlap', 'premature-result', 'premature-error', 'different-result', 'after-rejection', 'overbudget']) {
        const options = {env: {PROBE: probe}};
        if (probe !== 'unsolicited') {
            options.onStdout = probe === 'after-rejection' ? () => { throw Error('rejected'); } :
                ['overlap', 'premature-result', 'premature-error'].includes(probe) ? () => new Promise(() => {}) : () => {};
        }
        if (probe === 'overbudget') options.maxOutputBytes = 3;
        await assert.rejects(session.run(compiledSessionFixture(), options), {code: 'worker-protocol'}, probe);
        assert.equal(session.state, 'idle');
    }
});

test('shared output from a custom worker is isolated from callbacks and captured results', {timeout: 10000}, async t => {
    const session = new CompiledWasmSession({workerURL: new URL('./fixtures/compiled-wasm-streaming-protocol.mjs', import.meta.url)});
    t.after(() => session.dispose());
    const result = await session.run(compiledSessionFixture(), {
        env: {PROBE: 'shared-output'},
        onStdout(bytes) {
            assert.ok(bytes.buffer instanceof ArrayBuffer);
            assert.deepEqual(bytes, SESSION_BYTES);
            bytes.fill(42);
        }
    });
    assert.deepEqual(result.stdout, SESSION_BYTES);
});
