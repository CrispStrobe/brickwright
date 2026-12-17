// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runCompiledWasm, CompiledWasmError} from '../src/compiled-wasm.mjs';
import {workspaceTransport} from '../src/compiled-wasm-workspace.mjs';
import {createSDLIDEWebDebugger, prepareSDLIDEDebugProgram, prepareSDLIDEProfileProgram,
    readSDLIDEWebProfile, readSDLIDEWebVariables, SDLIDE_DEBUG_COMMAND, SDLIDE_DEBUG_STATUS, writeSDLIDEDebugCommand}
    from '../src/sdlide-web-debug.mjs';
import {createSimulationHost} from '../src/simulation-host.mjs';
import {compiledSessionFixture, SESSION_BYTES} from './fixtures/compiled-wasm-session-fixtures.mjs';

// Independently encode small WASI commands, including cases a C compiler will
// not deliberately emit. The host implementation is not used to construct them.
const uint = value => {
    const bytes = [];
    do { const byte = value & 127; value >>>= 7; bytes.push(byte | (value ? 128 : 0)); } while (value);
    return bytes;
};
const signed = value => {
    const bytes = [];
    while (true) {
        const byte = value & 127; value >>= 7;
        const last = value === 0 && !(byte & 64) || value === -1 && Boolean(byte & 64);
        bytes.push(byte | (last ? 0 : 128));
        if (last) return bytes;
    }
};
const vector = values => [...uint(values.length), ...values.flat()];
const string = value => { const bytes = new TextEncoder().encode(value); return [...uint(bytes.length), ...bytes]; };
const section = (id, values) => [id, ...uint(values.length), ...values];
const constant = value => [0x41, ...signed(value)];
const call = (index, ...args) => [...args.flatMap(constant), 0x10, ...uint(index)];
const drop = 0x1a;
const I32 = 0x7f, I64 = 0x7e;

test('workspace file creation refuses conflicting parents and children without changing the snapshot', () => {
    const snapshot = {'assets/font': Uint8Array.of(42), 'notes': Uint8Array.of(11)};
    const memory = new Uint8Array(256);
    const workspace = workspaceTransport(snapshot, (start, length) => memory.subarray(start, start + length));
    const open = (path, mode) => {
        const bytes = new TextEncoder().encode(path);
        memory.set(bytes);
        return workspace.request(0, mode, 0, bytes.length);
    };

    for (const mode of [1, 4]) {
        assert.equal(open('/workspace/assets', mode), 0);
        assert.equal(open('notes/chapter/section', mode), 0);
        assert.equal(workspace.takeChanges(), undefined);
        assert.deepEqual(workspace.snapshot(), snapshot);
    }

    const notes = open('/workspace/notes', 4);
    assert.ok(notes > 0);
    assert.equal(workspace.request(5, notes, 0, 0), 1);
    assert.equal(workspace.request(1, notes, 0, 0), 0);
    const temp = open('/tmp/notes/chapter', 4);
    assert.ok(temp > 0);
    assert.equal(workspace.request(1, temp, 0, 0), 0);
    assert.equal(open('/tmp/notes', 1), 0);
    const newFile = open('assets-extra/font', 1);
    assert.ok(newFile > 0);
    assert.deepEqual(workspace.takeChanges(), {files: {'assets-extra/font': new Uint8Array()}, deleted: []});
});

test('the SDLIDE debugger workspace presents complete records across the shared mailbox', () => {
    const bridge = createSDLIDEWebDebugger();
    const mailbox = new BigInt64Array(bridge.editorOptions.sdlideDebugMailbox);
    const memory = new Uint8Array(256);
    const transport = workspaceTransport({}, (pointer, length) => memory.subarray(pointer, pointer + length), mailbox);
    function open(name, mode) {
        const path = new TextEncoder().encode(name);
        memory.set(path);
        return transport.request(0, mode, 0, path.length);
    }

    assert.equal(open(SDLIDE_DEBUG_STATUS, 0), 0);
    Atomics.store(mailbox, 0, (0x204n << 32n) | 532n);
    const status = open(SDLIDE_DEBUG_STATUS, 0);
    assert.ok(status > 0);
    Atomics.store(mailbox, 0, (0x006n << 32n) | 561n);
    assert.equal(transport.request(2, status, 40, 10), 10);
    assert.deepEqual([...memory.subarray(40, 50)], [20, 2, 0, 0, 255, 255, 255, 255, 4, 2]);
    assert.equal(transport.request(1, status, 0, 0), 0);

    const command = open(SDLIDE_DEBUG_COMMAND, 1);
    assert.ok(command > 0);
    const data = new DataView(memory.buffer);
    data.setInt32(60, 545, true);
    data.setInt32(64, 562, true);
    assert.equal(transport.request(3, command, 60, 8), 8);
    assert.equal(Atomics.load(mailbox, 1), 0n);
    assert.equal(transport.request(1, command, 0, 0), 0);
    assert.equal(Atomics.load(mailbox, 1), (562n << 32n) | 545n);
    assert.deepEqual(transport.snapshot(), {});
});

test('SDLIDE debugger commands wake before the heartbeat and rejected commands retry on it', {
    skip: typeof Atomics.waitAsync !== 'function', timeout: 5000
}, async t => {
    t.mock.timers.enable({apis: ['setInterval']});
    const bridge = createSDLIDEWebDebugger();
    const mailbox = new BigInt64Array(bridge.editorOptions.sdlideDebugMailbox);
    const step = new Uint8Array(8);
    const stepWord = (0x10000000n << 32n) | 1n;
    new DataView(step.buffer).setBigInt64(0, stepWord, true);
    const sent = [];
    let accept = true, attempted = Promise.withResolvers();
    const close = bridge.connect({
        _crisp_sdl_debug_state: () => 2,
        _crisp_sdl_debug_position: () => 20,
        _crisp_sdl_debug_command(command) {
            sent.push(command);
            attempted.resolve();
            return accept;
        }
    });
    t.after(close);
    writeSDLIDEDebugCommand(mailbox, step);
    await attempted.promise;
    assert.deepEqual(sent, [3]);
    assert.equal(Atomics.load(mailbox, 0), 0n);
    assert.equal(Atomics.load(mailbox, 1), 0n);

    accept = false;
    attempted = Promise.withResolvers();
    writeSDLIDEDebugCommand(mailbox, step);
    await attempted.promise;
    assert.deepEqual(sent, [3, 3]);
    assert.equal(Atomics.load(mailbox, 1), stepWord);
    accept = true;
    t.mock.timers.tick(25);
    assert.deepEqual(sent, [3, 3, 3]);
    assert.equal(Atomics.load(mailbox, 0), (0x202n << 32n) | 532n);
    assert.equal(Atomics.load(mailbox, 1), 0n);

    accept = false;
    attempted = Promise.withResolvers();
    writeSDLIDEDebugCommand(mailbox, step);
    await attempted.promise;
    assert.equal(Atomics.load(mailbox, 1), stepWord);
    close();
    assert.equal(Atomics.notify(mailbox, 1), 0);
    assert.equal(Atomics.load(mailbox, 0), 0n);
});

test('the portable debugger preserves SDLIDE child offsets and commands posted during startup', t => {
    t.mock.timers.enable({apis: ['setInterval']});
    const encoder = new TextEncoder();
    const first = [...encoder.encode('P% = '), 0xa3, ...encoder.encode(' : '), 0xd6,
        ...encoder.encode(' @lib$+"sdldebug"')];
    const program = new Uint8Array(518);
    program.set([first.length + 4, 0, 0, ...first, 13]);
    program.set([5, 10, 0, 0xe0, 13, 0], 512);
    assert.equal(prepareSDLIDEDebugProgram({path: '/workspace/demo.bbc', program}), null);
    const prepared = prepareSDLIDEDebugProgram({path: '/tmp/demo.bbc.tmp', program});
    assert.equal(prepared.program.length, program.length);
    assert.deepEqual([...prepared.program.subarray(3, 7)], [0x0b, 32, 50, 48]);
    assert.equal(program[3], 80);
    assert.deepEqual(prepared.program.subarray(program[0] - 1), program.subarray(program[0] - 1));
    assert.deepEqual(prepared.environment, {CRISP_BASIC_DEBUG: '1', CRISP_BASIC_DEBUG_ENTRY_OFFSET: '512'});

    const bridge = createSDLIDEWebDebugger();
    const mailbox = new BigInt64Array(bridge.editorOptions.sdlideDebugMailbox);
    const launch = {path: '/tmp/demo.bbc.tmp', program};
    Atomics.store(mailbox, 1, (999n << 32n) | 800n);
    bridge.reset();
    assert.equal(Atomics.load(mailbox, 1), 0n);
    const range = (562n << 32n) | 545n;
    Atomics.store(mailbox, 1, range);
    const synchronized = bridge.prepareDebugProgram(launch);
    assert.deepEqual([...synchronized.program.subarray(3, 7)], [0x0b, 32, 48, 32]);
    assert.deepEqual(synchronized.environment, {CRISP_BASIC_DEBUG: '1', CRISP_BASIC_DEBUG_ENTRY_OFFSET: '512',
        CRISP_BASIC_DEBUG_RANGE_START: '33', CRISP_BASIC_DEBUG_RANGE_END: '50'});

    const commands = [];
    let state = 0;
    const runtime = {
        _crisp_sdl_debug_state: () => state,
        _crisp_sdl_debug_position: () => 0,
        _crisp_sdl_debug_command(command) { commands.push(command); return 1; }
    };
    const closeFirst = bridge.connect(runtime);
    t.after(closeFirst);
    assert.equal(Atomics.load(mailbox, 1), 0n, 'the startup environment already contains this range');
    closeFirst();

    bridge.reset();
    Atomics.store(mailbox, 1, range);
    bridge.prepareDebugProgram(launch);
    const stop = new Uint8Array(8);
    new DataView(stop.buffer).setInt32(0, -1, true);
    writeSDLIDEDebugCommand(mailbox, stop);
    const closeSecond = bridge.connect(runtime);
    t.after(closeSecond);
    assert.equal(Atomics.load(mailbox, 1), 0xffffffffn, 'a command during startup is preserved');
    state = 1;
    t.mock.timers.tick(25);
    assert.deepEqual(commands, [4]);
    assert.equal(Atomics.load(mailbox, 1), 0n);
    closeSecond();

    writeSDLIDEDebugCommand(mailbox, stop);
    t.after(bridge.connect(runtime));
    t.mock.timers.tick(25);
    assert.deepEqual(commands, [4], 'a connection without a launch reset discards stale commands');
});

test('the SDLIDE profile launch admits only the profiling prelude', () => {
    const first = [...Buffer.from('P% = '), 0xb9, ...Buffer.from(' : '), 0xd6,
        ...Buffer.from(' @lib$+"sdldebug"')];
    const program = new Uint8Array(518);
    program.set([first.length + 4, 0, 0, ...first, 13]);
    program.set([5, 10, 0, 0xe0, 13, 0], 512);
    const launch = {path: '/tmp/demo.bbc.tmp', program};
    assert.equal(prepareSDLIDEDebugProgram(launch), null);
    const prepared = prepareSDLIDEProfileProgram(launch);
    assert.deepEqual(prepared.environment, {CRISP_BASIC_PROFILE: '1', CRISP_BASIC_DEBUG_ENTRY_OFFSET: '512'});
    assert.deepEqual(prepared.program.subarray(512), program.subarray(512));
    assert.deepEqual([...prepared.program.subarray(3, 7)], [0x0b, 32, 48, 32]);
    program[8] = 0xa3; // FALSE
    assert.equal(prepareSDLIDEProfileProgram(launch), null);
});

test('the SDLIDE profiler copies only a completed report with valid record bounds', () => {
    const heap = new Uint8Array(40);
    const view = new DataView(heap.buffer);
    view.setUint32(8, 10, true);
    view.setUint32(24, 20, true);
    view.setUint32(28, 3, true);
    view.setFloat64(32, 121.25, true);
    let count = 2, state = 1;
    const runtime = {
        HEAPU8: heap,
        _crisp_sdl_debug_state: () => state,
        _crisp_sdl_profile_enabled: () => 1,
        _crisp_sdl_profile_records: () => 8,
        _crisp_sdl_profile_count: () => count,
        _crisp_sdl_profile_unattributed: () => 12,
        _crisp_sdl_profile_limited: () => 1
    };
    assert.equal(readSDLIDEWebProfile(runtime), null);
    state = 3;
    assert.deepEqual(readSDLIDEWebProfile(runtime), {
        lines: [{row: 2, line: 20, statements: 3, elapsedMs: 121.25}], unattributedMs: 12, limited: true
    });
    count = 3;
    assert.equal(readSDLIDEWebProfile(runtime), null);
});

test('the SDLIDE inspector reads complete paused snapshots and preserves wide integer text', () => {
    const integer = '9007199254740993';
    const bytes = Uint8Array.of(1, 4, integer.length, ...Buffer.from('n_%%' + integer));
    const heap = new Uint8Array(64);
    heap.set(bytes, 8);
    let state = 2, epoch = 4;
    const runtime = {
        HEAPU8: heap,
        _crisp_sdl_debug_state: () => state,
        _crisp_sdl_debug_variables_epoch: () => epoch,
        _crisp_sdl_debug_variables_length: () => bytes.length,
        _crisp_sdl_debug_variables: () => 8
    };
    assert.deepEqual(readSDLIDEWebVariables(runtime),
        {variables: [{name: 'n_%%', value: integer}], limited: true});
    state = 1;
    assert.equal(readSDLIDEWebVariables(runtime), null);
    state = 2;
    epoch = 5;
    assert.equal(readSDLIDEWebVariables(runtime), null);
    epoch = 6;
    heap[10] = 63;
    assert.equal(readSDLIDEWebVariables(runtime), null);
});

const imported = (name, parameters, returns = [I32], module = 'wasi_snapshot_preview1') => ({name, parameters, returns, module});
const write = imported('fd_write', [I32, I32, I32, I32]);
const exit = imported('proc_exit', [I32], []);
function seeded(...records) {
    const bytes = new Uint8Array(512), view = new DataView(bytes.buffer);
    for (const [pointer, value] of records) view.setUint32(pointer, value, true);
    return bytes;
}
function command(imports, code = [], {data = new Uint8Array(), pages = 1, maximum = pages, implicitStart = false,
    entryParameters = [], entryReturns = []} = {}) {
    const types = [...imports.map(item => [0x60, ...vector(item.parameters), ...vector(item.returns)]),
        [0x60, ...vector(entryParameters), ...vector(entryReturns)]];
    const body = [0, ...code, 0x0b];
    const bytes = Uint8Array.from([
        0, 97, 115, 109, 1, 0, 0, 0,
        ...section(1, vector(types)),
        ...(imports.length ? section(2, vector(imports.map((item, index) => [
            ...string(item.module), ...string(item.name), 0, ...uint(index)
        ]))) : []),
        ...section(3, [1, ...uint(imports.length)]),
        ...section(5, [1, maximum === null ? 0 : 1, ...uint(pages), ...(maximum === null ? [] : uint(maximum))]),
        ...section(7, vector([[...string('memory'), 2, 0], [...string('_start'), 0, ...uint(imports.length)]])),
        ...(implicitStart ? section(8, uint(imports.length)) : []),
        ...section(10, [1, ...uint(body.length), ...body]),
        ...(data.length ? section(11, [1, 0, ...constant(0), 0x0b, ...uint(data.length), ...data]) : [])
    ]);
    assert.equal(WebAssembly.validate(bytes), true, 'independently encoded fixture must be genuine WebAssembly');
    return bytes;
}
const hasCode = code => error => error instanceof CompiledWasmError && error.code === code;

test('direct host preserves every binary byte, Latin-1 code point and nonzero proc_exit', async () => {
    const bytes = Uint8Array.from({length: 256}, (_, index) => index);
    const result = await runCompiledWasm(compiledSessionFixture('echo'), {input: bytes});
    assert.deepEqual(result.stdout, bytes);
    assert.deepEqual([...result.text].map(character => character.charCodeAt(0)), [...bytes]);
    assert.deepEqual(result.stderr, new Uint8Array());
    assert.equal(result.exitCode, 0);
    assert.equal(result.memoryBytes, 65536);
    const exited = await runCompiledWasm(compiledSessionFixture('exit'));
    assert.equal(exited.exitCode, 23);
    assert.deepEqual(exited.stdout, SESSION_BYTES);
    const unsigned = await runCompiledWasm(command([exit], call(0, -1)));
    assert.equal(unsigned.exitCode, 0xffffffff);
});

test('Buffer input, nonzero-offset views and source bytes are snapshotted before asynchronous compilation', async () => {
    const source = compiledSessionFixture('echo');
    const backing = new Uint8Array(source.length + 12);
    backing.set(source, 7);
    const input = Buffer.from([0, 128, 255, 26]);
    const pending = runCompiledWasm(new DataView(backing.buffer, 7, source.length), {input});
    backing.fill(0); input.fill(0);
    assert.deepEqual((await pending).stdout, Uint8Array.of(0, 128, 255, 26));
    const mutable = Buffer.from([1, 2]);
    const error = new CompiledWasmError('example', 'Example', {stdout: mutable});
    mutable.fill(9);
    assert.deepEqual(error.stdout, Uint8Array.of(1, 2));
});

test('repeat and concurrent runs allocate fresh WASM memory and independent stdin state', async () => {
    const module = await WebAssembly.compile(compiledSessionFixture('fresh-memory'));
    const results = await Promise.all(Array.from({length: 4}, () => runCompiledWasm(module)));
    for (const result of results) assert.deepEqual(result.stdout, Uint8Array.of(1));
    const echo = await WebAssembly.compile(compiledSessionFixture('echo'));
    const [a, b, empty] = await Promise.all([
        runCompiledWasm(echo, {input: 'a'}), runCompiledWasm(echo, {input: 'b\0'}), runCompiledWasm(echo)
    ]);
    assert.equal(a.text, 'a'); assert.equal(b.text, 'b\0'); assert.equal(empty.text, '');
});

test('stdout and stderr share an exact output budget and failures retain the accepted prefix', async () => {
    const data = seeded([0, 64], [4, 3]); data.set([1, 2, 3], 64);
    const binary = command([write], [...call(0, 1, 0, 1, 32), drop, ...call(0, 2, 0, 1, 32), drop], {data});
    const successful = await runCompiledWasm(binary, {maxOutputBytes: 6});
    assert.deepEqual(successful.stdout, Uint8Array.of(1, 2, 3));
    assert.deepEqual(successful.stderr, Uint8Array.of(1, 2, 3));
    await assert.rejects(runCompiledWasm(binary, {maxOutputBytes: 5}), error => {
        assert.equal(error.code, 'output-limit');
        assert.deepEqual(error.stdout, Uint8Array.of(1, 2, 3));
        assert.deepEqual(error.stderr, Uint8Array.of(1, 2));
        assert.equal(error.memoryBytes, 65536); return true;
    });
    await assert.rejects(runCompiledWasm(binary, {maxOutputBytes: 0}), hasCode('output-limit'));
    await assert.rejects(runCompiledWasm(compiledSessionFixture('trap-after-output')), error => {
        assert.equal(error.code, 'wasm-trap'); assert.deepEqual(error.stdout, SESSION_BYTES); return true;
    });
});

test('invalid stdio descriptors return BADF and close state does not escape its run', async () => {
    const data = seeded([0, 64], [4, 1]); data[64] = 65;
    const closed = command([imported('fd_close', [I32]), write, exit], [
        ...call(0, 1), drop, ...call(1, 1, 0, 1, 32), ...call(2)
    ], {data});
    assert.equal((await runCompiledWasm(closed)).exitCode, 8);
    assert.deepEqual((await runCompiledWasm(compiledSessionFixture('output'))).stdout, SESSION_BYTES);
    for (const fd of [0, 3, -1]) {
        const result = await runCompiledWasm(command([write, exit], [...call(0, fd, 0, 1, 32), ...call(1)], {data}));
        assert.equal(result.exitCode, 8); assert.equal(result.stdout.length, 0);
    }
});

test('all output iovecs and count pointer are checked before any write, including unsigned overflow', async () => {
    const data = seeded([0, 64], [4, 1], [8, 65535], [12, 2]); data[64] = 65;
    for (const [pointer, count, countPointer] of [[0, 2, 32], [0, 1, 65534], [-4, 1, 32], [0, -1, 32]]) {
        const result = await runCompiledWasm(command([write, exit], [
            ...call(0, 1, pointer, count, countPointer), ...call(1)
        ], {data}));
        assert.equal(result.exitCode, 21); assert.equal(result.stdout.length, 0);
    }
});

test('failed reads leave stdin untouched and read vectors are snapshotted before overlapping writes', async () => {
    const data = seeded([0, 8], [4, 4], [8, 64], [12, 4], [16, 65535], [20, 2], [24, 8], [28, 4], [32, 64], [36, 4]);
    const read = imported('fd_read', [I32, I32, I32, I32]);
    const binary = command([read, write], [
        ...call(0, 0, 8, 2, 40), drop, // Valid first vector, invalid second: consume nothing.
        ...call(0, 0, 0, 2, 40), drop, // First vector overwrites the second vector's descriptor.
        ...call(1, 1, 24, 2, 40), drop
    ], {data});
    const result = await runCompiledWasm(binary, {input: Uint8Array.of(9, 8, 7, 6, 5, 4, 3, 2)});
    assert.deepEqual(result.stdout, Uint8Array.of(9, 8, 7, 6, 5, 4, 3, 2));
});

test('WASI arguments and environment use byte-counted UTF-8 with explicit trailing NUL', async () => {
    const data = seeded([0, 128], [4, 5], [8, 192], [12, 10]);
    const binary = command([
        imported('args_get', [I32, I32]), imported('environ_get', [I32, I32]), write
    ], [...call(0, 64, 128), drop, ...call(1, 80, 192), drop, ...call(2, 1, 0, 2, 40), drop], {data});
    const result = await runCompiledWasm(binary, {args: ['a', 'é'], env: {HELLO: '€'}});
    assert.deepEqual(result.stdout, new TextEncoder().encode('a\0é\0HELLO=€\0'));
    const sizes = seeded([0, 64], [4, 16]);
    const counted = await runCompiledWasm(command([
        imported('args_sizes_get', [I32, I32]), imported('environ_sizes_get', [I32, I32]), write
    ], [...call(0, 64, 68), drop, ...call(1, 72, 76), drop, ...call(2, 1, 0, 1, 40), drop], {data: sizes}),
    {args: ['a', 'é'], env: {HELLO: '€'}});
    const counts = new DataView(counted.stdout.buffer);
    assert.deepEqual([0, 4, 8, 12].map(offset => counts.getUint32(offset, true)), [2, 5, 1, 10]);
});

test('WASI argument pointer failures do not perform partial writes', async () => {
    const data = seeded([0, 64], [4, 8]); data.fill(0x55, 64, 72);
    const result = await runCompiledWasm(command([imported('args_get', [I32, I32]), write], [
        ...call(0, 64, 65535), drop, ...call(1, 1, 0, 1, 40), drop
    ], {data}), {args: ['two']});
    assert.deepEqual(result.stdout, new Uint8Array(8).fill(0x55));
});

test('fdstat reports closed-stdio capabilities and fd_seek reports a nonseekable stream', async () => {
    const data = seeded([0, 64], [4, 24]);
    const result = await runCompiledWasm(command([imported('fd_fdstat_get', [I32, I32]), write], [
        ...call(0, 1, 64), drop, ...call(1, 1, 0, 1, 40), drop
    ], {data}));
    const view = new DataView(result.stdout.buffer);
    assert.equal(view.getUint8(0), 2);
    assert.equal(view.getBigUint64(8, true), 64n);
    assert.equal(view.getBigUint64(16, true), 0n);
    const seek = imported('fd_seek', [I32, I64, I32, I32]);
    const sought = await runCompiledWasm(command([seek, exit], [
        ...constant(0), 0x42, 0, ...constant(0), ...constant(64), 0x10, 0, ...call(1)
    ]));
    assert.equal(sought.exitCode, 70);
});

test('WASI clock uses nanoseconds, validates pointers/IDs and rejects a negative host clock', async t => {
    const clock = imported('clock_time_get', [I32, I64, I32]);
    const data = seeded([0, 64], [4, 8]);
    const code = [...constant(0), 0x42, 0, ...constant(64), 0x10, 0, drop, ...call(1, 1, 0, 1, 40), drop];
    t.mock.method(Date, 'now', () => 1234567);
    const result = await runCompiledWasm(command([clock, write], code, {data}));
    assert.equal(new DataView(result.stdout.buffer).getBigUint64(0, true), 1234567000000n);
    for (const [id, pointer, expected] of [[9, 64, 28], [0, 65535, 21]]) {
        const checked = await runCompiledWasm(command([clock, exit], [
            ...constant(id), 0x42, 0, ...constant(pointer), 0x10, 0, ...call(1)
        ]));
        assert.equal(checked.exitCode, expected);
    }
    t.mock.method(Date, 'now', () => -1);
    await assert.rejects(runCompiledWasm(command([clock, write], code, {data})), hasCode('clock-error'));
});

test('declarations reject unsupported imports, incorrect signatures and implicit starts before execution', async () => {
    await assert.rejects(runCompiledWasm(command([imported('path_open', [])])), hasCode('invalid-import'));
    await assert.rejects(runCompiledWasm(command([imported('fd_write', [], [], 'other')])), hasCode('invalid-import'));
    await assert.rejects(runCompiledWasm(command([imported('millis', [], [0x7c], 'crispbasic')])), hasCode('invalid-abi'));
    await assert.rejects(runCompiledWasm(command([], [], {entryParameters: [I32]})), hasCode('invalid-abi'));
    await assert.rejects(runCompiledWasm(command([], constant(0), {entryReturns: [I32]})), hasCode('invalid-abi'));
    await assert.rejects(runCompiledWasm(command([], [], {implicitStart: true})), hasCode('invalid-abi'));
    await assert.rejects(runCompiledWasm(Uint8Array.of(0, 1, 2)), hasCode('invalid-wasm'));
});

test('byte inputs require declared bounded memory and Module inputs are checked at execution boundaries', async () => {
    await assert.rejects(runCompiledWasm(command([], [], {maximum: null})), hasCode('invalid-memory'));
    const bytes = command([], [], {pages: 1, maximum: 2});
    await assert.rejects(runCompiledWasm(bytes, {maxMemoryBytes: 65536}), hasCode('memory-limit'));
    const module = await WebAssembly.compile(command([], [...constant(1), 0x40, 0, drop], {pages: 1, maximum: 2}));
    await assert.rejects(runCompiledWasm(module, {maxMemoryBytes: 65536}), error => {
        assert.equal(error.code, 'memory-limit'); assert.equal(error.memoryBytes, 131072); return true;
    });
});

function simulationCommand() {
    const data = seeded([0, 64], [4, 8]);
    return command([
        imported('pin_mode', [I32, I32], [], 'crispbasic'),
        imported('digital_write', [I32, I32], [], 'crispbasic'),
        imported('delay', [I32], [], 'crispbasic'),
        imported('digital_toggle', [I32], [], 'crispbasic'),
        imported('digital_read', [I32], [I32], 'crispbasic'),
        imported('millis', [], [I32], 'crispbasic'), write
    ], [...call(0, 13, 1), ...call(1, 13, 1), ...call(2, 25), ...call(3, 13),
        ...constant(64), ...call(4, 13), 0x36, 2, 0,
        ...constant(68), ...call(5), 0x36, 2, 0,
        ...call(6, 1, 0, 1, 40), drop], {data});
}

test('compiled GPIO uses actual board-constrained fresh hosts and all six typed callbacks', async () => {
    const binary = simulationCommand();
    await assert.rejects(runCompiledWasm(binary), hasCode('missing-simulation'));
    const options = {simulation: {target: 'uno', fixture: {pins: [13]}}};
    const results = await Promise.all([runCompiledWasm(binary, options), runCompiledWasm(binary, options)]);
    for (const result of results) {
        assert.deepEqual([...result.stdout], [0, 0, 0, 0, 25, 0, 0, 0]);
        assert.equal(result.simulationTimeMs, 25);
        assert.deepEqual(result.simulationTrace.map(event => event.type),
            ['pin-mode', 'digital-write', 'delay', 'digital-toggle', 'digital-read']);
        assert.equal(result.simulationTrace[0].atMs, 0);
    }
    const pending = runCompiledWasm(binary, options);
    options.simulation.fixture.pins[0] = 2;
    assert.equal((await pending).simulationTimeMs, 25, 'declarative pins are captured before asynchronous compilation');
    await assert.rejects(runCompiledWasm(binary, {simulation: {target: 'uno', fixture: {pins: [2]}}}), hasCode('simulation-error'));
});

test('explicit synchronous hosts remain caller-owned; request limits and async/invalid replies are failures', async () => {
    const host = createSimulationHost({pins: [13]});
    assert.equal((await runCompiledWasm(simulationCommand(), {simulationHost: host})).simulationTimeMs, 25);
    assert.equal(host.state, 'ready');
    assert.equal((await runCompiledWasm(simulationCommand(), {simulationHost: host})).simulationTimeMs, 50);
    const milli = command([imported('millis', [], [I32], 'crispbasic')], [...call(0), drop]);
    for (const value of [-1, 1.5, 2147483648, NaN, undefined]) {
        await assert.rejects(runCompiledWasm(milli, {simulationHost: {millis: () => value}}), hasCode('invalid-simulation'));
    }
    await assert.rejects(runCompiledWasm(milli, {simulationHost: {millis: async () => 0}}), hasCode('async-simulation'));
    await assert.rejects(runCompiledWasm(milli, {simulationHost: {millis: () => Promise.reject(new Error('async failure'))}}), hasCode('async-simulation'));
    await assert.rejects(runCompiledWasm(simulationCommand(), {simulation: {target: 'uno', fixture: {maxRequests: 2}}}), error => {
        assert.equal(error.code, 'simulation-limit');
        assert.equal(error.simulationTimeMs, 0);
        assert.equal(error.simulationTrace.length, 2); return true;
    });
    host.dispose();
});

test('options reject ambiguous, oversized or non-byte input without hidden host capabilities', async () => {
    const binary = compiledSessionFixture('empty');
    const invalid = [null, [], {extra: true}, {input: '€'}, {input: []}, {args: [1]}, {args: ['x\0y']},
        {env: {'a=b': 'c'}}, {env: {a: 'b\0c'}}, {env: []}, {maxOutputBytes: -1}, {maxMemoryBytes: 65537},
        {maxSimulationRequests: 0}, {simulation: {target: 'uno', unknown: 1}}, {simulationHost: 1},
        {simulation: {target: 'uno'}, simulationHost: {}}];
    for (const options of invalid) await assert.rejects(runCompiledWasm(binary, options), hasCode('invalid-options'));
    await assert.rejects(runCompiledWasm(binary, {input: new Uint8Array(16 * 1024 * 1024 + 1)}), hasCode('input-limit'));
    await assert.rejects(runCompiledWasm(binary, {args: ['x'.repeat(1024 * 1024)]}), hasCode('argument-limit'));
    await assert.rejects(runCompiledWasm(binary, {args: Array(1025).fill('')}), hasCode('invalid-options'));
});
