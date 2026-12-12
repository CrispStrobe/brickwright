// SPDX-License-Identifier: BSD-3-Clause
// Independent WebAssembly ABI probes. Guest assertions trap on wrong errno,
// descriptor state or memory effects; no CrispBASIC emitter is used here.
import assert from 'node:assert/strict';
import test from 'node:test';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {createCompiledWasmSession, runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';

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

const debugImports = [
    {module: 'crispbasic_debug', name: 'write', signature: [[I32, I32], []]},
    {module: 'crispbasic_debug', name: 'read_command', signature: [[I32, I32], [I32]]}
];
const debugStop = (reason, depth = 0) => JSON.stringify({event: 'stopped', reason, line: 1, basicLine: 10, depth}) + '\n';
const entryStop = debugStop('entry');
const scalarEvent = '{"event":"variables","variables":[{"name":"n%%","kind":"integer","value":"9007199254740993"}]}\n';

// String operations send guest fragments. A command operation reads and checks
// the byte count, every wire byte and the NUL written to a nonzero-filled buffer.
function debugGuest(operations) {
    const data = [];
    const body = [];
    for (const operation of operations) {
        if (typeof operation === 'string') {
            const bytes = new TextEncoder().encode(operation);
            body.push(...constant(data.length), ...constant(bytes.length), 0x10, 0);
            data.push(...bytes);
            continue;
        }
        const {command, payload, address = 32768, capacity = 2048} = operation;
        const wire = JSON.stringify({cmd: command, ...payload});
        if (address === 32768) body.push(...constant(address), ...constant(255), ...constant(wire.length + 1), 0xfc, 11, 0);
        body.push(...equals([...constant(address), ...constant(capacity), 0x10, 1], wire.length));
        for (let index = 0; index <= wire.length; index++) {
            const byte = [...constant(address + index), 0x2d, 0, 0]; // i32.load8_u
            body.push(...equals(byte, index === wire.length ? 0 : wire.charCodeAt(index)));
        }
    }
    return probe({imports: debugImports, data, body});
}

test('direct WASM debugger reassembles fragmented events and writes exact commands into guest memory', async () => {
    const commands = ['inspect', 'step', 'stepOut', 'continue'];
    const wasm = debugGuest([entryStop.slice(0, -1), '\n', {command: 'inspect'}, scalarEvent, {command: 'step'},
        debugStop('step', 1), {command: 'stepOut'}, debugStop('step', 0), {command: 'continue'}]);
    const events = [];
    const result = await runCompiledWasm(wasm, {onDebug(event) {
        events.push(event);
        return commands[events.length - 1];
    }});
    assert.equal(result.exitCode, 0);
    assert.equal(events[1].variables[0].value, '9007199254740993');
    assert.deepEqual(events.filter(event => event.event === 'stopped').map(event => event.depth), [0, 1, 0]);
    await assert.rejects(runCompiledWasm(wasm), {code: 'missing-debug'});
});

test('direct WASM debugger validates breakpoint updates and reported stops', async () => {
    const update = {command: 'continue', lineKind: 'basic', breakpoints: [10]};
    const set = {command: 'setBasicBreakpoints', payload: {lines: [10]}};
    const resume = {command: 'continue'};
    const operations = [entryStop, set, resume, debugStop('breakpoint'), resume];
    let stops = 0;
    const result = await runCompiledWasm(debugGuest(operations), {onDebug() {
        return ++stops === 1 ? update : 'continue';
    }});
    assert.equal(result.exitCode, 0);
    assert.equal(stops, 2);
    for (const [invalid, reply] of [
        [[entryStop, set], update],
        [[entryStop, set, debugStop('breakpoint')], update],
        [[entryStop, set, resume, debugStop('breakpoint').replace('"basicLine":10', '"basicLine":20')], update],
        [[entryStop, set], {...update, breakpoints: [65280]}]
    ]) {
        await assert.rejects(runCompiledWasm(debugGuest(invalid), {onDebug: () => reply}), {code: 'invalid-debug'});
    }
});

test('an application may exit before reaching its first debug hook', async () => {
    const wasm = debugGuest([]);
    const options = {onDebug: () => assert.fail('no statement executed')};
    assert.equal((await runCompiledWasm(wasm, options)).exitCode, 0);
    assert.equal((await runCompiledWasmInWorker(wasm, options)).exitCode, 0);
});

test('direct WASM debugger rejects malformed, unsolicited and unfinished exchanges', async () => {
    for (const [label, operations, reply] of [
        ['unread event', [entryStop], 'continue'],
        ['partial event at exit', [entryStop.slice(0, -1)], 'continue'],
        ['non-entry first stop', [debugStop('step')], 'step'],
        ['event before command read', [entryStop, entryStop], 'continue'],
        ['missing inspection reply', [entryStop, {command: 'inspect'}], 'inspect'],
        ['command before event', [{command: 'step'}], 'step'],
        ['second command for one stop', [entryStop, {command: 'step'}, {command: 'step'}], 'step'],
        ['step-out to deeper frame', [entryStop, {command: 'stepOut'}, debugStop('step', 1)], 'stepOut'],
        ['step-over to deeper frame', [entryStop, {command: 'next'}, debugStop('step', 1)], 'next'],
        ['stop after continue', [entryStop, {command: 'continue'}, debugStop('step')], 'continue'],
        ['small reply buffer', [entryStop, {command: 'step', capacity: 1}], 'step'],
        ['invalid reply pointer', [entryStop, {command: 'step', address: 65535, capacity: 20}], 'step'],
        ['unsupported callback command', [entryStop, {command: 'pause'}], 'pause'],
        ['non-ASCII wire', ['ä\n'], 'step'],
        ['invalid JSON', ['x\n'], 'step'],
        ['trailing data after LF', [entryStop + entryStop], 'step']
    ]) {
        await assert.rejects(runCompiledWasm(debugGuest(operations), {onDebug: () => reply}), {code: 'invalid-debug'}, label);
    }
    const wasm = debugGuest([entryStop, {command: 'step'}]);
    await assert.rejects(runCompiledWasm(wasm, {onDebug: async () => { throw Error('rejected'); }}), {code: 'async-debug'});
    await assert.rejects(runCompiledWasm(wasm, {onDebug() { throw Error('refused'); }}), {code: 'debug-callback'});
});

test('direct WASM debugger checks the full import set and exact argument and result types', async () => {
    const graphics = {module: 'crispbasic_graphics', name: 'request', signature: [[I32, I32, I32, I32, I32], [I32]]};
    for (const imports of [[debugImports[0]], [debugImports[0], debugImports[0]], [...debugImports, graphics],
        [debugImports[0], {...debugImports[1], signature: [[I64, I32], [I32]]}],
        [{...debugImports[0], signature: [[I32, I32], [I32]]}, debugImports[1]]]) {
        await assert.rejects(runCompiledWasm(probe({imports}), {onDebug: () => 'continue'}), {code: 'invalid-abi'});
    }
    const millis = {module: 'crispbasic', name: 'millis', signature: [[], [I32]]};
    const mixed = probe({imports: [...debugImports, millis], body: call => [...call('millis'), 0x1a]});
    let calls = 0;
    const simulationHost = {millis() { calls++; return 0; }};
    const applications = [mixed, await WebAssembly.compile(mixed)];
    for (const application of applications) {
        await assert.rejects(runCompiledWasm(application, {onDebug: () => 'continue'}), {code: 'missing-simulation'});
        await assert.rejects(runCompiledWasm(application, {simulationHost}), {code: 'missing-debug'});
    }
    assert.equal(calls, 0);
    for (const application of applications) {
        const result = await runCompiledWasm(application, {onDebug: () => 'continue', simulationHost});
        assert.equal(result.exitCode, 0);
    }
    assert.equal(calls, 2);
});

test('Electron statement probe requires the full debugger ABI and an explicit mixed session', async () => {
    const hook = {module: 'crispbasic_debug', name: 'probe', signature: [[I32], [I32]]};
    const basic = {onDebug: () => 'continue'};
    const live = {assembler: 'nmos6502', machine: 'electron', onElectronStop: () => ({}), mixedDebug: true};
    for (const imports of [[hook], [hook, debugImports[0]], [hook, debugImports[1]], [...debugImports, hook, hook],
        [...debugImports, {...hook, signature: [[], [I32]]}], [...debugImports, {...hook, signature: [[I32], []]}]]) {
        await assert.rejects(runCompiledWasm(probe({imports}), live), {code: 'invalid-abi'});
    }
    const previous = probe({imports: debugImports});
    for (const wasm of [previous, await WebAssembly.compile(previous)])
        await assert.rejects(runCompiledWasm(wasm, live), {code: 'missing-debug'});

    // Ordinary onDebug callers can still run a new NMOS command. The probe
    // never requests an unprompted pause outside the mixed controller.
    const wasm = probe({imports: [...debugImports, hook], body: call => equals(call('probe', constant(5)), 0)});
    assert.equal((await runCompiledWasm(wasm, basic)).exitCode, 0);
    await assert.rejects(runCompiledWasm(wasm, {...basic, ...live}), {code: 'invalid-options'});
    await assert.rejects(runCompiledWasm(wasm, {mixedDebug: true}), {code: 'invalid-options'});
});

test('direct WASM debugger accepts a fragmented 1 MiB event and rejects the next payload byte', async () => {
    const page = 65536;
    const bytes = new TextEncoder().encode(entryStop);
    function paddedStop(extra) {
        return probe({imports: debugImports, memory: [1, 2, 2], data: bytes, body: call => {
            const writeSpaces = count => call('write', constant(page), constant(count));
            const instructions = [...constant(page), ...constant(32), ...constant(page), 0xfc, 11, 0]; // memory.fill
            for (let i = 0; i < 15; i++) instructions.push(...writeSpaces(page));
            instructions.push(...writeSpaces(page - (bytes.length - 1) + extra),
                ...call('write', constant(0), constant(bytes.length)),
                ...equals(call('read_command', constant(4096), constant(2048)), JSON.stringify({cmd: 'continue'}).length));
            return instructions;
        }});
    }
    const options = {onDebug: () => 'continue'};
    assert.equal((await runCompiledWasm(paddedStop(0), options)).exitCode, 0);
    await assert.rejects(runCompiledWasm(paddedStop(1), options), {code: 'debug-limit'});
});

test('worker debugger reports callback rejection, aborts a timed-out stop and accepts a fresh run', {timeout: 30000}, async t => {
    const session = createCompiledWasmSession({timeoutMs: 5000});
    t.after(() => session.dispose());
    const wasm = debugGuest([entryStop, {command: 'continue'}]);
    await assert.rejects(session.run(wasm, {onDebug: async () => { throw Error('editor closed'); }}),
        {code: 'debug-callback', message: /editor closed/});
    assert.equal(session.state, 'idle');

    let stoppedSignal;
    await assert.rejects(session.run(wasm, {timeoutMs: 3000, onDebug(event, {signal}) {
        assert.equal(event.reason, 'entry');
        stoppedSignal = signal;
        return new Promise(resolve => signal.addEventListener('abort', () => resolve('step'), {once: true}));
    }}), {code: 'timeout'});
    assert.ok(stoppedSignal?.aborted, 'the waiting callback observed the deadline');
    assert.equal(session.state, 'idle');

    const result = await session.run(wasm, {onDebug: async (event, {signal}) => {
        assert.equal(event.reason, 'entry');
        assert.equal(signal.aborted, false);
        return 'continue';
    }});
    assert.equal(result.exitCode, 0);
});

test('each guest module has an exact emit signature and a command may use only one CPU', async () => {
    const emit = (module, count) => ({module, name: 'emit', signature: [Array(count).fill(I32), [I32]]});
    const nmos = emit('crispbasic_6502', 9), cmos = emit('crispbasic_w65c02_v2', 10);
    const z80 = emit('crispbasic_z80_v3', 9);
    for (const [item, assembler, wrong] of [[nmos, 'nmos6502', 10], [cmos, 'w65c02', 9], [z80, 'z80', 10]]) {
        const valid = probe({imports: [item]});
        assert.equal((await runCompiledWasm(valid, {assembler})).exitCode, 0);
        await assert.rejects(runCompiledWasm(probe({imports: [emit(item.module, wrong)]}), {assembler}),
            {code: 'invalid-abi'});
        await assert.rejects(runCompiledWasm(probe({imports: [{...item, name: 'beginCall'}]}), {assembler}),
            {code: 'invalid-import'});
    }
    for (const imports of [[nmos, cmos], [nmos, z80], [cmos, z80]]) {
        const both = probe({imports});
        for (const input of [both, await WebAssembly.compile(both)])
            await assert.rejects(runCompiledWasm(input, {assembler: 'w65c02'}), {code: 'invalid-abi'});
    }
    const unknown = probe({imports: [z80], body: call =>
        [...call('emit', ...[0x123456, 0x2000, 0x2000, 2, 0, 0, 3, 30, 1].map(constant)), 0x1a]});
    await assert.rejects(runCompiledWasm(unknown, {assembler: 'z80'}),
        {code: 'host-error', message: /line 3:1 .*BASIC 30.*Unknown Z80 guest instruction/});
});
