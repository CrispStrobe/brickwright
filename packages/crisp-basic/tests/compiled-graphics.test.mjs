// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {CompiledWasmSession, runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';
import {verifyCompiledWasm} from '../src/compiler-extended-targets.mjs';
import {graphicsWasm, GRAPHICS_PREFIX} from './fixtures/compiled-graphics-wasm.mjs';
import {graphicsArguments, graphicsArgumentByteLength, MAX_GRAPHICS_TEXT_BYTES} from '../src/graphics-protocol.mjs';

const integers = bytes => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return Array.from({length: bytes.length / 4}, (_, index) => view.getInt32(index * 4, true));
};
const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return {promise, resolve, reject};
};

test('typed graphics ABI works in both builders and direct execution, preserves signed values and callback identity', async () => {
    const wasm = graphicsWasm(), events = [];
    assert.ok(WebAssembly.validate(wasm));
    for (const target of ['wasm32-wasi', 'wasm32-brickwright'])
        assert.ok(verifyCompiledWasm(wasm, target, 65536).imports.some(item => item.module === 'crispbasic_graphics'));
    const options = {onStdout: bytes => events.push(['output', [...bytes]]), onGraphics(operation, args) {
        events.push(['request', operation, args.slice()]); args[0] = 999; return [-2147483648];
    }};
    const pending = runCompiledWasm(wasm, options);
    options.onGraphics = () => { throw Error('Must snapshot the callback before awaiting'); };
    const result = await pending;
    assert.deepEqual(events.map(event => event[0]), ['output', 'request', 'output']);
    assert.deepEqual(events[1], ['request', 1, [320, -120]]);
    assert.deepEqual(result.stdout.slice(0, GRAPHICS_PREFIX.length), GRAPHICS_PREFIX);
    assert.deepEqual(integers(result.stdout.slice(GRAPHICS_PREFIX.length)), [-2147483648]);
});

test('graphics ABI refuses missing hosts and wrong signatures before any output', async () => {
    for (const [wasm, options, code] of [
        [graphicsWasm(), {}, 'missing-graphics'],
        [graphicsWasm({wrongSignature: true}), {onGraphics: () => [0]}, 'invalid-abi']
    ]) await assert.rejects(runCompiledWasm(wasm, options), error => {
        assert.equal(error.code, code); assert.equal(error.stdout.length, 0); return true;
    });
    assert.throws(() => verifyCompiledWasm(graphicsWasm({wrongSignature: true}), 'wasm32-wasi', 65536), {code: 'invalid-abi'});
});

test('invalid opcode, count or guest pointer produces no host effects and keeps prior output', async () => {
    for (const override of [{operation: 0}, {operation: -1}, {operation: 22}, {operation: 17},
        {argsCount: 1}, {argsCount: -1}, {resultCount: 3}, {resultCount: -1},
        {argsPointer: 65533}, {resultPointer: 65535}, {argsPointer: -1}]) {
        let called = false;
        await assert.rejects(runCompiledWasm(graphicsWasm(override), {onGraphics() { called = true; return [0]; }}), error => {
            assert.equal(error.code, 'invalid-graphics'); assert.deepEqual(error.stdout, GRAPHICS_PREFIX); return true;
        });
        assert.equal(called, false, JSON.stringify(override));
    }
});

test('direct replies require complete int32 arrays and reject asynchronous results without unhandled rejections', async () => {
    for (const reply of [undefined, 1, [], [1, 2], [NaN], [0.5], [2147483648], [-2147483649]])
        await assert.rejects(runCompiledWasm(graphicsWasm(), {onGraphics: () => reply}), {code: 'invalid-graphics'});
    for (const onGraphics of [async () => [1], () => Promise.reject(Error('late rejection'))])
        await assert.rejects(runCompiledWasm(graphicsWasm(), {onGraphics}), {code: 'async-graphics'});
    for (const onGraphics of [null, 1])
        await assert.rejects(runCompiledWasm(graphicsWasm(), {onGraphics}), {code: 'invalid-options'});
    await assert.rejects(runCompiledWasm(graphicsWasm(), {onGraphics() { throw Error('display lost'); }}), error => {
        assert.equal(error.code, 'graphics-callback'); assert.match(error.message, /display lost/);
        assert.deepEqual(error.stdout, GRAPHICS_PREFIX); return true;
    });
});

test('all ABI operation shapes, including commands and three-value mouse replies, execute as declared', async () => {
    const shapes = [[2, 1], [2, 1], [1, 1], [0, 1], [0, 3], [1, 0],
        [4, 0], [14, 0], [0, 0], [1, 0], [0, 0], [2, 0], [0, 1], [0, 1], [2, 1]];
    for (let index = 0; index < shapes.length; ++index) {
        const [argumentsCount, resultCount] = shapes[index];
        const args = Array.from({length: argumentsCount}, (_, i) => i - 7);
        const replies = [2147483647, -2147483648, 7].slice(0, resultCount);
        const result = await runCompiledWasm(graphicsWasm({operation: index + 1, args, resultCount}), {
            onGraphics(operation, observed) { assert.equal(operation, index + 1); assert.deepEqual(observed, args); return replies; }
        });
        assert.deepEqual(integers(result.stdout.slice(GRAPHICS_PREFIX.length)), replies);
    }
});

test('graphics requests have an independent exact budget', async () => {
    for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
        let calls = 0;
        await assert.rejects(run(graphicsWasm({requests: 2}), {maxGraphicsRequests: 1,
            onGraphics() { calls++; return [7]; }}), {code: 'graphics-limit'});
        assert.equal(calls, 1);
    }
});

test('WIDTH owns exact raw bytes through direct and asynchronous worker hosts', async () => {
    for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
        for (const bytes of [new Uint8Array(), Uint8Array.of(65, 0, 128, 255),
            Uint8Array.from({length: MAX_GRAPHICS_TEXT_BYTES}, (_, i) => i & 255)]) {
            const events = [];
            const result = await run(graphicsWasm({operation: 16, args: bytes, byteArguments: true}), {
                onStdout: output => { events.push(['output', [...output]]); },
                onGraphics(operation, args) {
                    assert.equal(operation, 16); assert.ok(args instanceof Uint8Array);
                    assert.deepEqual(args, bytes); events.push(['request', args.length]);
                    args.fill(17);
                    return run === runCompiledWasm ? [512] : Promise.resolve([512]);
                }
            });
            assert.deepEqual(events.map(event => event[0]), ['output', 'request', 'output']);
            assert.deepEqual(integers(result.stdout.slice(GRAPHICS_PREFIX.length)), [512]);
        }
    }
});

test('WIDTH counts and guest ranges fail before callbacks, including oversize and unsigned overflow', async () => {
    for (const override of [{argsCount: -1}, {argsCount: 65537}, {argsCount: 0x7fffffff},
        {argsPointer: 65535, argsCount: 2}, {argsPointer: -1}, {resultCount: 0}, {resultPointer: 65535}]) {
        for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
            let called = false;
            await assert.rejects(run(graphicsWasm({operation: 16, args: [65, 0, 255], byteArguments: true, ...override}), {
                onGraphics() { called = true; return [0]; }
            }), {code: 'invalid-graphics'});
            assert.equal(called, false, JSON.stringify(override));
        }
    }
});

test('graphics text validation preserves byte subviews and rejects text, sparse arrays and coercions', () => {
    const bytes = Uint8Array.of(9, 0, 128, 255, 9);
    const args = graphicsArguments(16, bytes.subarray(1, 4)); bytes.fill(7);
    assert.deepEqual(args, Uint8Array.of(0, 128, 255));
    assert.deepEqual(graphicsArguments(16, [65, 0, 255]), Uint8Array.of(65, 0, 255));
    assert.equal(graphicsArgumentByteLength(16, 65536), 65536);
    assert.equal(graphicsArgumentByteLength(15, 2), 8);
    for (const value of ['abc', null, new Int32Array([65]), [256], [-1], [1.5], [NaN], ['65'],
        new Array(1), new Uint8Array(MAX_GRAPHICS_TEXT_BYTES + 1)])
        assert.throws(() => graphicsArguments(16, value), TypeError);
    for (const count of [-1, 65537, NaN, 0.5])
        assert.throws(() => graphicsArgumentByteLength(16, count), RangeError);
});

test('worker awaits asynchronous graphics and output in original program order', {timeout: 10000}, async () => {
    const entered = deferred(), released = deferred(), events = [];
    let done = false;
    const result = runCompiledWasmInWorker(graphicsWasm({requests: 2}), {
        async onStdout(bytes) { events.push(['output', [...bytes]]); },
        async onGraphics(operation, args, {signal}) {
            events.push(['request', operation, args]); assert.equal(signal.aborted, false);
            if (events.length === 2) { entered.resolve(); await released.promise; }
            return [42];
        }
    }).then(value => { done = true; return value; });
    await entered.promise;
    assert.equal(done, false); assert.equal(events.length, 2);
    released.resolve();
    assert.deepEqual(integers((await result).stdout.slice(GRAPHICS_PREFIX.length)), [42, 42]);
    assert.deepEqual(events.map(event => event[0]), ['output', 'request', 'output', 'request', 'output']);
});

test('worker cancellation aborts the host request, keeps delivered bytes, and allows a fresh session run', {timeout: 10000}, async t => {
    const session = new CompiledWasmSession(); t.after(() => session.dispose());
    const entered = deferred(), cancelled = deferred();
    const pending = session.run(graphicsWasm(), {onGraphics(operation, args, {signal}) {
        entered.resolve();
        signal.addEventListener('abort', () => cancelled.resolve(), {once: true});
        return new Promise(() => {});
    }});
    const rejected = assert.rejects(pending, error => {
        assert.equal(error.code, 'cancelled'); assert.deepEqual(error.stdout, GRAPHICS_PREFIX); return true;
    });
    await entered.promise; session.cancel(); await rejected; await cancelled.promise;
    assert.equal(session.state, 'idle');
    const result = await session.run(graphicsWasm(), {onGraphics: async () => [99]});
    assert.deepEqual(integers(result.stdout.slice(GRAPHICS_PREFIX.length)), [99]);
});

test('deadline expires while the real worker is blocked in a graphics callback', {timeout: 10000}, async t => {
    t.mock.timers.enable({apis: ['setTimeout']});
    const entered = deferred();
    const pending = runCompiledWasmInWorker(graphicsWasm(), {timeoutMs: 200,
        onGraphics() { entered.resolve(); return new Promise(() => {}); }});
    const rejected = assert.rejects(pending, error => {
        assert.equal(error.code, 'timeout'); assert.deepEqual(error.stdout, GRAPHICS_PREFIX); return true;
    });
    await entered.promise;
    t.mock.timers.tick(200);
    await rejected;
});

test('rejected worker graphics callbacks preserve the original error and output prefix', async () => {
    for (const reply of [() => Promise.reject(Error('renderer failed')), () => [2 ** 32]]) {
        await assert.rejects(runCompiledWasmInWorker(graphicsWasm(), {onGraphics: reply}), error => {
            assert.equal(error.code, 'graphics-callback'); assert.deepEqual(error.stdout, GRAPHICS_PREFIX); return true;
        });
    }
});

test('worker graphics protocol rejects malformed, overlapping and premature messages', {timeout: 10000}, async t => {
    const session = new CompiledWasmSession({workerURL: new URL('./fixtures/compiled-graphics-protocol.mjs', import.meta.url)});
    t.after(() => session.dispose());
    for (const probe of ['unsolicited', 'sequence', 'operation', 'arity', 'value', 'overlap',
        'result', 'output', 'error', 'rejected', 'text-type', 'text-byte', 'text-limit']) {
        const options = {env: {PROBE: probe}};
        if (probe !== 'unsolicited') options.onGraphics = probe === 'rejected'
            ? () => { throw Error('rejected'); } : () => new Promise(() => {});
        await assert.rejects(session.run(graphicsWasm(), options), {code: 'worker-protocol'}, probe);
        assert.equal(session.state, 'idle');
    }
});
