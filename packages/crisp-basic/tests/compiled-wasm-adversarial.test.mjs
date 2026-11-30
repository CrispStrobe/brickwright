// SPDX-License-Identifier: BSD-3-Clause
// Independent WebAssembly ABI probes. Guest assertions trap on wrong errno,
// descriptor state or memory effects; no CrispBASIC emitter is used here.
import assert from 'node:assert/strict';
import test from 'node:test';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';

const I32 = 0x7f, I64 = 0x7e;
const unsigned = value => {
    const bytes = [];
    do { const byte = value & 127; value >>>= 7; bytes.push(byte | (value ? 128 : 0)); } while (value);
    return bytes;
};
const signed = value => {
    const bytes = [];
    for (;;) {
        const byte = value & 127;
        value >>= 7;
        const done = value === 0 && !(byte & 64) || value === -1 && (byte & 64);
        bytes.push(byte | (done ? 0 : 128));
        if (done) return bytes;
    }
};
const vector = values => [...unsigned(values.length), ...values.flat()];
const text = value => { const bytes = new TextEncoder().encode(value); return [...unsigned(bytes.length), ...bytes]; };
const section = (id, body) => [id, ...unsigned(body.length), ...body];
const constant = value => [0x41, ...signed(value)];
const i64 = value => [0x42, ...signed(value)];
const load = address => [...constant(address), 0x28, 2, 0];
const store = (address, value) => [...constant(address), ...constant(value), 0x36, 2, 0];
const equals = (actual, expected) => [...actual, ...constant(expected), 0x47, 0x04, 0x40, 0x00, 0x0b];
const WASI = {
    fd_read: [[I32, I32, I32, I32], [I32]], fd_write: [[I32, I32, I32, I32], [I32]],
    fd_close: [[I32], [I32]], fd_seek: [[I32, I64, I32, I32], [I32]],
    args_sizes_get: [[I32, I32], [I32]], args_get: [[I32, I32], [I32]],
    environ_sizes_get: [[I32, I32], [I32]], environ_get: [[I32, I32], [I32]],
    proc_exit: [[I32], []]
};

function probe({imports = [], memory = [1, 1, 1], data = [], body, startResults = []} = {}) {
    const types = [[0x60, 0, ...vector(startResults)]];
    const imported = imports.map((entry, index) => {
        const item = typeof entry === 'string' ? {name: entry, signature: WASI[entry]} : entry;
        types.push([0x60, ...vector(item.signature[0]), ...vector(item.signature[1])]);
        return [...text(item.module || 'wasi_snapshot_preview1'), ...text(item.name), 0, ...unsigned(index + 1)];
    });
    const call = (name, ...args) => {
        const index = imports.findIndex(item => (typeof item === 'string' ? item : item.name) === name);
        assert.ok(index >= 0, 'test import exists: ' + name);
        return [...args.flat(), 0x10, ...unsigned(index)];
    };
    const instructions = typeof body === 'function' ? body(call) : body || [];
    const code = [0, ...instructions, 0x0b];
    return Uint8Array.from([
        0, 97, 115, 109, 1, 0, 0, 0,
        ...section(1, vector(types)),
        ...(imports.length ? section(2, vector(imported)) : []),
        ...section(3, [1, 0]),
        ...section(5, [1, ...memory]),
        ...section(7, vector([[...text('memory'), 2, 0], [...text('_start'), 0, ...unsigned(imports.length)]])),
        ...section(10, [1, ...unsigned(code.length), ...code]),
        ...(data.length ? section(11, [1, 0, ...constant(0), 0x0b, ...unsigned(data.length), ...data]) : [])
    ]);
}

function initialData(iovecs, payload = []) {
    const data = new Uint8Array(512);
    const view = new DataView(data.buffer);
    for (const [index, [address, length]] of iovecs.entries()) {
        view.setUint32(index * 8, address, true);
        view.setUint32(index * 8 + 4, length, true);
    }
    data.set(payload, 128);
    return data;
}

test('malformed later iovecs cannot partially write output or consume finite input', async () => {
    const wasm = probe({imports: ['fd_read', 'fd_write'], data: initialData([[128, 3], [0xfffffff0, 32]]),
        body: call => [
            ...equals(call('fd_read', constant(0), constant(0), constant(2), constant(64)), 21),
            ...equals(call('fd_write', constant(1), constant(0), constant(2), constant(64)), 21),
            ...equals(call('fd_read', constant(0), constant(0), constant(1), constant(64)), 0),
            ...equals(load(64), 3),
            ...equals(call('fd_write', constant(1), constant(0), constant(1), constant(68)), 0)
        ]});
    const result = await runCompiledWasm(wasm, {input: Uint8Array.of(0, 128, 255, 88)});
    assert.deepEqual(result.stdout, Uint8Array.of(0, 128, 255));
    assert.equal(result.exitCode, 0);
});

test('signed pointers, descriptor numbers and large vector counts return guest errno without wrapping', async () => {
    const wasm = probe({imports: ['fd_read', 'fd_write', 'fd_seek'], data: initialData([[128, 1]], [90]),
        body: call => [
            ...equals(call('fd_write', constant(1), constant(-8), constant(1), constant(64)), 21),
            ...equals(call('fd_write', constant(1), constant(0), constant(65537), constant(64)), 21),
            ...equals(call('fd_write', constant(1), constant(0), constant(1), constant(-1)), 21),
            ...equals(call('fd_write', constant(-1), constant(0), constant(1), constant(64)), 8),
            ...equals(call('fd_read', constant(1), constant(0), constant(1), constant(64)), 8),
            ...equals(call('fd_seek', constant(0), i64(-1), constant(0), constant(64)), 70),
            ...equals(call('fd_seek', constant(0), i64(0), constant(3), constant(64)), 28),
            ...equals(call('fd_write', constant(1), constant(0), constant(1), constant(64)), 0)
        ]});
    assert.deepEqual((await runCompiledWasm(wasm)).stdout, Uint8Array.of(90));
});

test('partial reads preserve EOF and descriptor close state, while the next run starts fresh', async () => {
    const wasm = probe({imports: ['fd_read', 'fd_write', 'fd_close'], data: initialData([[128, 5]]),
        body: call => [
            ...equals(call('fd_read', constant(0), constant(0), constant(1), constant(64)), 0),
            ...equals(load(64), 3), ...store(4, 3),
            ...equals(call('fd_read', constant(0), constant(0), constant(1), constant(64)), 0),
            ...equals(load(64), 0),
            ...equals(call('fd_close', constant(0)), 0),
            ...equals(call('fd_close', constant(0)), 8),
            ...equals(call('fd_read', constant(0), constant(0), constant(1), constant(64)), 8),
            ...equals(call('fd_write', constant(1), constant(0), constant(1), constant(68)), 0),
            ...equals(call('fd_close', constant(1)), 0),
            ...equals(call('fd_write', constant(1), constant(0), constant(1), constant(68)), 8)
        ]});
    for (const input of [Uint8Array.of(26, 13, 10), Uint8Array.of(255, 0, 128)])
        assert.deepEqual((await runCompiledWasm(wasm, {input})).stdout, input);
});

test('WASI argument and environment counts use UTF-8 bytes and invalid destinations do not corrupt tables', async () => {
    const wasm = probe({imports: ['args_sizes_get', 'args_get', 'environ_sizes_get', 'environ_get', 'fd_write'],
        data: initialData([[128, 8], [160, 4]]), body: call => [
            ...equals(call('args_sizes_get', constant(64), constant(68)), 0),
            ...equals(load(64), 2), ...equals(load(68), 8),
            ...store(72, 0x12345678),
            ...equals(call('args_get', constant(72), constant(65534)), 21),
            ...equals(load(72), 0x12345678),
            ...equals(call('args_get', constant(72), constant(128)), 0),
            ...equals(load(72), 128), ...equals(load(76), 131),
            ...equals(call('environ_sizes_get', constant(64), constant(68)), 0),
            ...equals(load(64), 1), ...equals(load(68), 4),
            ...equals(call('environ_get', constant(80), constant(160)), 0),
            ...equals(load(80), 160),
            ...equals(call('fd_write', constant(1), constant(0), constant(2), constant(64)), 0)
        ]});
    const result = await runCompiledWasm(wasm, {args: ['é', '𐀀'], env: {K: 'v'}});
    assert.deepEqual(result.stdout, new TextEncoder().encode('é\0𐀀\0K=v\0'));
});

test('stdout and stderr share one exact byte limit and retain the accepted prefix on failure', async () => {
    const wasm = probe({imports: ['fd_write'], data: initialData([[128, 3], [131, 4]], [1, 2, 3, 4, 5, 6, 7]),
        body: call => [
            ...equals(call('fd_write', constant(1), constant(0), constant(1), constant(64)), 0),
            ...call('fd_write', constant(2), constant(8), constant(1), constant(64)), 0x1a
        ]});
    for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
        await assert.rejects(run(wasm, {maxOutputBytes: 5}), error => {
            assert.equal(error.code, 'output-limit');
            assert.deepEqual(error.stdout, Uint8Array.of(1, 2, 3));
            assert.deepEqual(error.stderr, Uint8Array.of(4, 5));
            return true;
        });
    }
});

test('owned memory growth refreshes WASI views and never exceeds a declared byte-input maximum', async () => {
    const wasm = probe({imports: ['fd_write'], memory: [1, 1, 2], data: initialData([[65536, 1]]), body: call => [
        ...equals([...constant(1), 0x40, 0], 1),
        ...constant(65536), ...constant(127), 0x3a, 0, 0,
        ...equals(call('fd_write', constant(1), constant(0), constant(1), constant(64)), 0),
        ...equals([...constant(1), 0x40, 0], -1)
    ]});
    await assert.rejects(runCompiledWasm(wasm, {maxMemoryBytes: 65536}), {code: 'memory-limit'});
    const result = await runCompiledWasm(wasm, {maxMemoryBytes: 131072});
    assert.deepEqual(result.stdout, Uint8Array.of(127));
    assert.equal(result.memoryBytes, 131072);
    const withoutMaximum = probe({memory: [0, 1]});
    await assert.rejects(runCompiledWasm(withoutMaximum), {code: 'invalid-memory'});
});

test('invalid byte signatures refuse before execution; caller-validated modules still check entry and memory after execution', async () => {
    const returnsValue = probe({startResults: [I32], body: constant(42)});
    await assert.rejects(runCompiledWasm(returnsValue), {code: 'invalid-abi'});
    await assert.rejects(runCompiledWasm(await WebAssembly.compile(returnsValue)), {code: 'invalid-abi'});
    const growsOverBudget = probe({memory: [1, 1, 2], body: [...constant(1), 0x40, 0, 0x1a]});
    await assert.rejects(runCompiledWasm(await WebAssembly.compile(growsOverBudget), {maxMemoryBytes: 65536}),
        {code: 'memory-limit'});
    const badImport = probe({imports: [{name: 'fd_write', signature: [[I32], [I32]]}]});
    await assert.rejects(runCompiledWasm(badImport), {code: 'invalid-abi'});
});

test('proc_exit preserves all unsigned i32 bits and a trap remains an execution error', async () => {
    const exit = probe({imports: ['proc_exit'], body: call => [...call('proc_exit', constant(-1)), 0x00]});
    assert.equal((await runCompiledWasm(exit)).exitCode, 0xffffffff);
    await assert.rejects(runCompiledWasm(probe({body: [0x00]})), {code: 'wasm-trap'});
});

test('custom simulation request budgets stop before another callback and reject asynchronous results without unhandled rejection', async () => {
    const repeated = probe({imports: [{module: 'crispbasic', name: 'millis', signature: [[], [I32]]}],
        body: call => [...call('millis'), 0x1a, ...call('millis'), 0x1a, ...call('millis'), 0x1a]});
    let calls = 0;
    await assert.rejects(runCompiledWasm(repeated, {maxSimulationRequests: 2,
        simulationHost: {millis() { calls++; return 0; }}}), {code: 'simulation-limit'});
    assert.equal(calls, 2);
    for (const value of [-1, 0x80000000, 0.5, NaN, Infinity, undefined]) {
        await assert.rejects(runCompiledWasm(repeated, {simulationHost: {millis() { return value; }}}),
            {code: 'invalid-simulation'});
    }
    await assert.rejects(runCompiledWasm(repeated, {simulationHost: {millis() { return Promise.reject(new Error('async failure')); }}}),
        {code: 'async-simulation'});
    await new Promise(resolve => setImmediate(resolve));
    await assert.rejects(runCompiledWasm(repeated, {simulationHost: {millis() { throw new Error('device failure'); }}}),
        error => error.code === 'simulation-error' && /device failure/.test(error.message));
});

test('direct execution copies caller input and application bytes before asynchronous compilation', async () => {
    const bytes = probe({imports: ['fd_read', 'fd_write'], data: initialData([[128, 3]]), body: call => [
        ...equals(call('fd_read', constant(0), constant(0), constant(1), constant(64)), 0),
        ...equals(call('fd_write', constant(1), constant(0), constant(1), constant(64)), 0)
    ]});
    const input = Uint8Array.of(255, 26, 0);
    const expected = input.slice();
    const pending = runCompiledWasm(new DataView(bytes.buffer), {input});
    bytes.fill(0); input.fill(13);
    assert.deepEqual((await pending).stdout, expected);
});
