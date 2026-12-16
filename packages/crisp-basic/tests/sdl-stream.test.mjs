import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createSDLStream, SDLStreamError} from '../src/sdl-stream.mjs';
import {GRAPHICS_OPERATIONS} from '../src/graphics-protocol.mjs';

const canvas = {getContext() {}};
globalThis.crossOriginIsolated = true;

for (const failure of ['none', 'context', 'browser', 'abort']) {
    test(`SDL browser receipt includes ${failure === 'none' ? 'successful teardown' : failure + ' failure'}`, async t => {
        const directory = await mkdtemp(join(tmpdir(), 'crispbasic-sdl-receipt-'));
        t.after(() => rm(directory, {recursive: true, force: true}));
        const destination = join(directory, 'receipt.json');
        const helper = new URL('../scripts/browser-qualification-receipt.mjs', import.meta.url).href;
        const child = spawnSync(process.execPath, ['--input-type=module', '-e', `
            import {writeFile} from 'node:fs/promises';
            import {runRecordedBrowserCase, finalizeBrowserReceipt} from ${JSON.stringify(helper)};
            const failure = ${JSON.stringify(failure)}, destination = ${JSON.stringify(destination)};
            await writeFile(destination, JSON.stringify({passed: true, stale: true}));
            const record = {name: 'real assertions passed'}, report = {tests: [record]};
            const controller = new AbortController();
            try {
                await runRecordedBrowserCase(record, async scope => {
                    scope.after(() => { if (failure === 'context') throw Error('injected context close failure'); });
                    scope.after(() => { report.remainingCaseCleanupRan = true; });
                    if (failure === 'abort') controller.abort(Error('injected timeout'));
                }, {signal: controller.signal});
            } catch (error) { report.caseError = error.message; }
            await finalizeBrowserReceipt(report, {
                cleanups: [['browser', () => { if (failure === 'browser') throw Error('injected browser close failure'); }],
                    ['server', () => { report.serverCleanupRan = true; }]],
                inspectInputs: async () => ({sourceInputsUnchanged: true, runtimeUnchanged: true}),
                expectedTests: 1,
                writeReceipt: value => writeFile(destination, JSON.stringify(value))
            });
        `], {encoding: 'utf8', timeout: 10000});
        assert.equal(child.signal, null, child.stderr);
        assert.equal(child.status, failure === 'none' ? 0 : 1, child.stderr);
        const receipt = JSON.parse(await readFile(destination, 'utf8'));
        assert.equal(receipt.passed, failure === 'none');
        assert.equal(receipt.stale, undefined, 'the previous green receipt was replaced');
        assert.equal(receipt.remainingCaseCleanupRan, true, 'all per-case cleanup callbacks ran');
        assert.equal(receipt.serverCleanupRan, true, 'server cleanup ran even after browser failure');
        assert.equal(receipt.tests[0].status, ['context', 'abort'].includes(failure) ? 'failed' : 'passed');
        assert.equal(receipt.cleanupErrors.length, failure === 'browser' ? 1 : 0);
        if (failure === 'context') {
            assert.match(receipt.tests[0].cleanupErrors[0].error, /injected context close failure/);
            assert.match(receipt.caseError, /injected context close failure/);
        }
        if (failure === 'browser') assert.match(child.stderr, /injected browser close failure/);
        if (failure === 'abort') assert.match(receipt.tests[0].error, /aborted/);
    });
}

function fixture({accept = true, ready = true, shared = false} = {}) {
    const bytes = [], memory = new Uint8Array(shared ? new SharedArrayBuffer(2 << 20) : 2 << 20);
    let finished = 0, closed = false, terminated = 0, stops = 0, overflow = 0, exitCode = 0;
    const lifetime = [];
    const runtime = {
        FS: {mkdirTree() {}, writeFile() {}}, ENV: {}, HEAPU8: memory,
        PThread: {terminateAllThreads() { terminated++; lifetime.push('terminate'); }},
        _crisp_sdl_stream_buffer: () => 0,
        _crisp_sdl_stream_capacity: () => 4,
        _crisp_sdl_stream_is_ready: () => Number(ready),
        _crisp_sdl_stream_write(length) {
            if (!accept || closed) return 0;
            bytes.push(...memory.slice(0, length));
            memory.set(bytes, 4096);
            return length;
        },
        _crisp_sdl_stream_close() { closed = true; finished = 1; },
        _crisp_sdl_stop() { stops++; },
        _crisp_sdl_dispose() { lifetime.push('dispose'); },
        _crisp_sdl_finished: () => finished,
        _crisp_sdl_startup_failed: () => 0,
        _crisp_sdl_exit_code: () => exitCode,
        _crisp_sdl_output: () => 4096,
        _crisp_sdl_output_length: () => bytes.length,
        _crisp_sdl_output_overflow: () => overflow
    };
    const options = {canvas, mainScriptUrlOrBlob: '/trusted-runtime.js', capture: true,
        createModule: async options => { options.preRun[0](runtime); return runtime; }};
    return {options, runtime, bytes, lifetime, get terminated() { return terminated; }, get stops() { return stops; },
        resume() { accept = true; }, finish(code = 0) { exitCode = code; finished = 1; },
        overflow() { overflow = 1; }};
}

test('SDL stream exposes the selected application command line while loading its bootstrap', async () => {
    for (const commandLine of ['', 'demo.bbc', undefined]) {
        const f = fixture();
        const stream = await createSDLStream({...f.options, commandLine, createModule(options) {
            assert.deepEqual(options.arguments, [commandLine ?? '/program.bas']);
            return f.options.createModule(options);
        }});
        assert.equal(f.runtime.ENV.CRISP_BASIC_SOURCE, '/program.bas');
        await stream.dispose();
    }
});

test('SDL stream rejects workspace paths that require a file to be a directory before allocation', async () => {
    const bytes = Uint8Array.of(1);
    let calls = 0;
    const createModule = () => { calls++; throw Error('unexpected renderer allocation'); };
    for (const names of [['assets', 'assets/fonts/demo.fnt'], ['assets/fonts/demo.fnt', 'assets']]) {
        const workspace = Object.fromEntries(names.map(name => [name, bytes]));
        await assert.rejects(createSDLStream({canvas, mainScriptUrlOrBlob: '/trusted-runtime.js', createModule, workspace}),
            {code: 'workspace-path', message: /"assets" is also a parent of "assets\/fonts\/demo\.fnt"/});
    }
    assert.equal(calls, 0);
});

test('SDL stream stages nested files alongside files with a shared name prefix', async () => {
    const f = fixture(), staged = new Map(), directories = [];
    f.runtime.FS.mkdirTree = path => { directories.push(path); };
    f.runtime.FS.writeFile = (path, bytes) => { staged.set(path, [...bytes]); };
    const stream = await createSDLStream({...f.options, workspace: {
        assets: Uint8Array.of(1), 'assets-extra/fonts/demo.fnt': Uint8Array.of(2, 3)
    }});
    try {
        assert.ok(directories.includes('/workspace/assets-extra/fonts'));
        assert.deepEqual(staged.get('/workspace/assets'), [1]);
        assert.deepEqual(staged.get('/workspace/assets-extra/fonts/demo.fnt'), [2, 3]);
    } finally { await stream.dispose(); }
});

test('SDL lifecycle notifications wake startup and asynchronous drain', {skip: typeof Atomics.waitAsync !== 'function'}, async () => {
    const f = fixture({shared: true});
    const address = 2048, lifecycle = new Int32Array(f.runtime.HEAPU8.buffer, address, 1);
    f.runtime._crisp_sdl_stream_lifecycle_address = () => address;
    let ready = false, starting, draining;
    const checkedReady = new Promise(resolve => { starting = resolve; });
    const requestedClose = new Promise(resolve => { draining = resolve; });
    f.runtime._crisp_sdl_stream_is_ready = () => { starting(); return Number(ready); };
    f.runtime._crisp_sdl_stream_close = () => { draining(); };
    const notify = () => {
        Atomics.add(lifecycle, 0, 1);
        assert.equal(Atomics.notify(lifecycle, 0, 1), 1);
    };
    const opening = createSDLStream(f.options);
    await checkedReady;
    ready = true;
    notify();
    const stream = await opening;
    await stream.write(Uint8Array.of(0, 255));
    const closing = stream.close();
    await requestedClose;
    f.finish();
    notify();
    assert.deepEqual([...(await closing).output], [0, 255]);
    await stream.dispose();
});

test('SDL lifecycle reports capture overflow while idle', {skip: typeof Atomics.waitAsync !== 'function'}, async () => {
    const f = fixture({shared: true});
    const address = 2048, lifecycle = new Int32Array(f.runtime.HEAPU8.buffer, address, 1);
    f.runtime._crisp_sdl_stream_lifecycle_address = () => address;
    const stream = await createSDLStream(f.options);
    f.overflow();
    Atomics.add(lifecycle, 0, 1);
    assert.equal(Atomics.notify(lifecycle, 0, 1), 1);
    await assert.rejects(stream.closed, {code: 'capture-limit'});
    assert.equal(f.terminated, 1);
    await stream.dispose();
});

test('live SDL snapshots typed-array subviews and serializes concurrent binary writes', async () => {
    const f = fixture(), stream = await createSDLStream(f.options);
    assert.equal(f.runtime.ENV.CRISP_BASIC_VDU_STREAM, '1');
    const source = new Uint8Array([99, 0, 255, 13, 10, 128, 99]);
    const first = stream.write(source.subarray(1, 6));
    source.fill(7);
    const second = stream.write(new Uint8Array([22, 8]));
    const closing = stream.close();
    await assert.rejects(stream.write(new Uint8Array([3])), {code: 'closed'});
    await Promise.all([first, second]);
    const result = await closing;
    assert.deepEqual([...result.output], [0, 255, 13, 10, 128, 22, 8]);
    assert.equal(result.bytesWritten, 7);
    assert.equal(stream.queuedBytes, 0);
    assert.equal(stream.state, 'completed');
    assert.equal(f.stops, 0, 'close keeps the rendering loop active for the retained canvas');
    assert.equal(f.terminated, 0, 'close keeps the SDL display until explicit disposal');
    assert.deepEqual(f.lifetime, []);
    result.output[0] = 9;
    assert.equal(stream.output[0], 0);
    await stream.dispose();
    assert.equal(f.stops, 1);
    assert.deepEqual(f.lifetime, ['dispose', 'terminate']);
    assert.equal(stream.state, 'disposed');
    assert.equal(stream.output[0], 0);
});

test('live SDL queue limit is immediate and does not poison accepted writes', async () => {
    const f = fixture({accept: false}), stream = await createSDLStream({...f.options, maxQueuedBytes: 4});
    const pending = stream.write(new Uint8Array([0, 1, 2, 255]));
    await assert.rejects(stream.write(new Uint8Array([4])), {code: 'queue-limit'});
    assert.equal(stream.queuedBytes, 4);
    f.resume(); await pending;
    await stream.write(new Uint8Array([4]));
    assert.deepEqual([...(await stream.close()).output], [0, 1, 2, 255, 4]);
    await stream.dispose();
});

test('SDL stages each block once when the renderer accepts only part of the block', async () => {
    const f = fixture();
    const attempts = [];
    let stagingCalls = 0;
    f.runtime._crisp_sdl_stream_buffer = () => { stagingCalls++; return 0; };
    f.runtime._crisp_sdl_stream_write_slice = (start, length) => {
        attempts.push([start, length]);
        const written = attempts.length === 2 ? 0 : Math.min(2, length);
        f.bytes.push(...f.runtime.HEAPU8.subarray(start, start + written));
        f.runtime.HEAPU8.set(f.bytes, 4096);
        return written;
    };
    const stream = await createSDLStream(f.options);
    const first = stream.write(Uint8Array.of(0, 255, 13, 10, 4));
    const second = stream.write(Uint8Array.of(5, 6));
    await Promise.all([first, second]);
    assert.deepEqual(attempts, [[0, 4], [2, 2], [2, 2], [0, 1], [0, 2]]);
    assert.equal(stagingCalls, 3);
    assert.deepEqual([...(await stream.close()).output], [0, 255, 13, 10, 4, 5, 6]);
    await stream.dispose();
});

test('live SDL cancellation interrupts a blocked write, pending close and worker lifetime', async () => {
    const f = fixture({accept: false}), controller = new AbortController();
    const stream = await createSDLStream({...f.options, signal: controller.signal});
    const writing = stream.write(new Uint8Array([0, 255]));
    const closing = stream.close();
    controller.abort();
    await assert.rejects(writing, {code: 'cancelled'});
    await assert.rejects(closing, {code: 'cancelled'});
    assert.equal(stream.queuedBytes, 0);
    assert.ok(f.terminated);
    await stream.dispose();
});

test('live SDL refuses an old runtime, lack of isolation and invalid API values', async () => {
    const f = fixture();
    delete f.runtime._crisp_sdl_stream_write;
    await assert.rejects(createSDLStream(f.options), {code: 'unsupported-runtime'});
    assert.ok(f.terminated);
    globalThis.crossOriginIsolated = false;
    try { await assert.rejects(createSDLStream(fixture().options), {code: 'isolation-required'}); }
    finally { globalThis.crossOriginIsolated = true; }
    await assert.rejects(createSDLStream({...fixture().options, capture: 1}), TypeError);
    await assert.rejects(createSDLStream({...fixture().options, maxQueuedBytes: 0}), RangeError);
    const stream = await createSDLStream(fixture().options);
    await assert.rejects(stream.write('text'), TypeError);
    await stream.dispose();
    await assert.rejects(stream.closed, SDLStreamError);
});

test('live SDL reports the renderer startup failure ahead of later shutdown warnings', async () => {
    const f = fixture({ready: false});
    f.runtime._crisp_sdl_startup_failed = () => 1;
    await assert.rejects(createSDLStream({...f.options, createModule(options) {
        options.printErr("CrispBASIC SDL startup: Couldn't find matching render driver");
        options.printErr('Blocking on the main thread is very dangerous');
        return f.options.createModule(options);
    }}), {code: 'startup-failed', message: "Couldn't find matching render driver"});
    assert.ok(f.terminated);
});

test('live SDL times out startup and releases a late runtime', async () => {
    const f = fixture();
    await assert.rejects(createSDLStream({...f.options, startupTimeoutMs: 5,
        createModule: async () => {
            await new Promise(resolve => setTimeout(resolve, 20));
            return f.runtime;
        }}), {code: 'startup-timeout'});
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.ok(f.terminated);
});

test('live SDL cancellation before the factory runs skips renderer allocation', async () => {
    const f = fixture(), controller = new AbortController();
    let calls = 0;
    const pending = createSDLStream({...f.options, signal: controller.signal,
        createModule(options) { calls++; return f.options.createModule(options); }});
    controller.abort();
    await assert.rejects(pending, {code: 'cancelled'});
    assert.equal(calls, 0);
});

test('live SDL cancellation before preRun releases preloaded workers without calling uninitialized C exports', async () => {
    const f = fixture(), controller = new AbortController();
    const entered = Promise.withResolvers(), preload = Promise.withResolvers();
    let loading;
    f.runtime._crisp_sdl_stop = () => { f.lifetime.push('stop'); };
    const pending = createSDLStream({...f.options, signal: controller.signal,
        createModule(options) {
            loading = preload.promise.then(() => {
                options.preRun[0](f.runtime);
                return f.runtime;
            });
            entered.resolve();
            return loading;
        }});
    await entered.promise;
    controller.abort();
    await assert.rejects(pending, {code: 'cancelled'});
    preload.resolve();
    await assert.rejects(loading, {code: 'cancelled'});
    assert.equal(f.terminated, 1);
    assert.deepEqual(f.lifetime, ['terminate']);
});

test('live SDL empty EOF is empty and capture is optional', async () => {
    const f = fixture(), stream = await createSDLStream({...f.options, capture: false});
    const result = await stream.close();
    assert.equal(result.bytesWritten, 0);
    assert.deepEqual([...result.output], []);
    assert.equal(result.captured, false);
    assert.deepEqual(f.bytes, []);
    await stream.dispose();
});

test('live SDL capture overflow and premature renderer exit fail explicitly', async () => {
    for (const [trigger, code] of [['overflow', 'capture-limit'], ['finish', 'runtime-exit']]) {
        const f = fixture(), stream = await createSDLStream(f.options);
        f[trigger]();
        await assert.rejects(stream.closed, {code});
        assert.ok(f.terminated);
        await stream.dispose();
    }
});

test('live SDL polling exceptions settle completion and release its workers', async () => {
    const f = fixture(), stream = await createSDLStream(f.options);
    await stream.write(new Uint8Array([0, 128, 255]));
    const failure = new Error('renderer export trapped');
    f.runtime._crisp_sdl_finished = () => { throw failure; };
    await assert.rejects(stream.closed, actual => actual === failure);
    assert.equal(stream.state, 'failed');
    assert.ok(f.terminated && f.stops);
    await stream.dispose();
    assert.deepEqual([...stream.output], [0, 128, 255]);
});

test('live SDL close-export failures settle both promises and retain partial capture', async () => {
    const f = fixture(), stream = await createSDLStream(f.options);
    await stream.write(new Uint8Array([26, 13, 10]));
    const failure = new Error('EOF publication failed');
    f.runtime._crisp_sdl_stream_close = () => { throw failure; };
    await assert.rejects(stream.close(), actual => actual === failure);
    await assert.rejects(stream.closed, actual => actual === failure);
    assert.equal(stream.state, 'failed');
    assert.ok(f.terminated && f.stops);
    await stream.dispose();
    assert.deepEqual([...stream.output], [26, 13, 10]);
});

test('live SDL cancellation keeps byte snapshots after disposal and repeated disposal is harmless', async () => {
    const f = fixture(), controller = new AbortController();
    const stream = await createSDLStream({...f.options, signal: controller.signal});
    await stream.write(new Uint8Array([0, 26, 255]));
    controller.abort();
    await assert.rejects(stream.closed, {code: 'cancelled'});
    assert.deepEqual([...stream.output], [0, 26, 255]);
    const returned = stream.output;
    returned.fill(9);
    await stream.dispose();
    await stream.dispose();
    assert.equal(stream.state, 'disposed');
    assert.equal(f.stops, 1);
    assert.deepEqual(f.lifetime, ['dispose', 'terminate']);
    assert.deepEqual([...stream.output], [0, 26, 255]);
});

test('live SDL invalid capture does not replace the original renderer failure', async () => {
    const f = fixture(), stream = await createSDLStream(f.options);
    const failure = new Error('original renderer failure');
    f.runtime._crisp_sdl_output_length = () => 1 << 29;
    f.runtime._crisp_sdl_finished = () => { throw failure; };
    await assert.rejects(stream.closed, actual => actual === failure);
    await stream.dispose();
    assert.deepEqual([...stream.output], []);
});

function requestFixture({complete = true, revision = 1} = {}) {
    const f = fixture(), calls = [];
    let status = 0;
    Object.assign(f.runtime, {
        _crisp_sdl_request_buffer: () => 1024,
        _crisp_sdl_request_state: () => status,
        _crisp_sdl_request_submit(operation, argsCount, resultCount) {
            const view = new DataView(f.runtime.HEAPU8.buffer);
            calls.push({operation, args: operation === 16 ? [...f.runtime.HEAPU8.slice(65536, 65536 + argsCount)] :
                Array.from({length: argsCount}, (_, i) => view.getInt32(1024 + i * 4, true)),
                priorBytes: f.bytes.slice()});
            for (let i = 0; i < resultCount; ++i) view.setInt32(1088 + i * 4, [7, -8, 3][i], true);
            status = complete ? 2 : 1;
            return 1;
        }
    });
    if (revision !== 1) Object.assign(f.runtime, {
        _crisp_sdl_request_revision: () => revision,
        _crisp_sdl_request_bytes_buffer: () => 65536,
        _crisp_sdl_request_bytes_capacity: () => 65536
    });
    return {...f, calls, finishRequest(value = 2) { status = value; }};
}

test('SDL graphics requests preserve byte/query order, snapshots and three-value replies', async () => {
    const f = requestFixture(), stream = await createSDLStream(f.options);
    assert.equal(stream.supportsRequests, true);
    const drawing = stream.write(Uint8Array.of(22, 8, 18, 0, 1));
    const args = [40, -60], request = stream.request(1, args);
    args.fill(999);
    const later = stream.write(Uint8Array.of(65));
    assert.deepEqual(await request, [7]);
    await Promise.all([drawing, later]);
    assert.deepEqual(f.calls, [{operation: 1, args: [40, -60], priorBytes: [22, 8, 18, 0, 1]}]);
    assert.deepEqual(await stream.request(5), [7, -8, 3]);
    assert.deepEqual(await stream.request(9), []);
    assert.equal(stream.queuedRequests, 0);
    assert.deepEqual([...(await stream.close()).output], [22, 8, 18, 0, 1, 65]);
    await stream.dispose();
});

test('disposing the editor aborts a pending browser launch and releases the ordered queue', async () => {
    const f = requestFixture(), controller = new AbortController();
    let started;
    const entered = new Promise(resolve => { started = resolve; });
    const stream = await createSDLStream({...f.options, onRun(program, {signal}) {
        signal.addEventListener('abort', () => { void stream.dispose(); }, {once: true});
        started({program, signal});
        return new Promise(() => {});
    }});
    const path = '/tmp/child.tmp';
    const tokenized = Uint8Array.of(5, 10, 0, 0xe0, 13, 0);
    const running = stream.request(GRAPHICS_OPERATIONS.WEB_RUN, Buffer.from(path), {
        signal: controller.signal, workspaceProgram: {path, program: tokenized, workspace: {}}
    });
    tokenized.fill(0);
    const {program, signal} = await entered;
    assert.deepEqual([...program.program], [5, 10, 0, 0xe0, 13, 0]);
    assert.equal(signal.aborted, false);
    controller.abort();
    await assert.rejects(running, {code: 'cancelled'});
    await stream.dispose();
    assert.equal(signal.aborted, true);
    assert.equal(stream.queuedRequests, 0);
    assert.deepEqual(f.calls, []);
    assert.deepEqual(f.lifetime, ['dispose', 'terminate']);
});

test('startup retries and repeated host requests keep cancellation subscriptions bounded', async t => {
    const f = requestFixture();
    const race = t.mock.method(Promise, 'race');
    let readinessChecks = 0;
    f.runtime._crisp_sdl_stream_is_ready = () => ++readinessChecks === 6;
    const onRequest = async () => {};
    const stream = await createSDLStream({...f.options, onRun: onRequest, onOpenURL: onRequest});
    t.after(() => stream.dispose());
    assert.equal(readinessChecks, 6);
    const startupRaces = race.mock.callCount();
    assert.equal(startupRaces, 2);

    const path = '/tmp/child.tmp';
    const program = Uint8Array.of(5, 10, 0, 0xe0, 13, 0);
    for (let index = 0; index < 24; index++) {
        assert.deepEqual(await stream.request(GRAPHICS_OPERATIONS.WEB_RUN, Buffer.from(path), {
            workspaceProgram: {path, program, workspace: {}}
        }), [0]);
        assert.deepEqual(await stream.request(GRAPHICS_OPERATIONS.WEB_OPEN_URL, Buffer.from('https://example.com/')), [0]);
    }
    assert.equal(race.mock.callCount(), startupRaces);
});

test('SDL request admission and queue limits leave already accepted work intact', async () => {
    const f = requestFixture({complete: false}), stream = await createSDLStream({...f.options, maxQueuedRequests: 1});
    const pending = stream.request(4);
    await assert.rejects(stream.request(4), {code: 'queue-limit'});
    await assert.rejects(stream.request(1, [1]), TypeError);
    await assert.rejects(stream.request(99), RangeError);
    await new Promise(resolve => setTimeout(resolve, 3));
    assert.equal(stream.queuedRequests, 1);
    f.finishRequest(); assert.deepEqual(await pending, [7]);
    assert.equal(stream.queuedRequests, 0);
    await stream.close();
    await assert.rejects(stream.request(4), {code: 'closed'});
    await stream.dispose();
});

test('SDL revision 17 bounds toolbar fields and preserves pre-revision admission', async () => {
    const old = requestFixture({revision: 15}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(64, [16]), {code: 'unsupported-runtime'});
    await assert.rejects(oldStream.request(65, [64, -1]), {code: 'unsupported-runtime'});
    await assert.rejects(oldStream.request(77, [8]), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 17}), stream = await createSDLStream(f.options);
    await assert.rejects(stream.request(77, [208]), /outside the browser mailbox/);
    assert.deepEqual(await stream.request(64, [20]), [7]);
    assert.deepEqual(await stream.request(65, [64, -1]), []);
    assert.deepEqual(await stream.request(77, [16]), [7]);
    await stream.dispose();
});

test('SDL revision 18 admits only byte pushes and the two keyboard queue cursors', async () => {
    const old = requestFixture({revision: 17}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(78, [0]), {code: 'unsupported-runtime'});
    await assert.rejects(oldStream.request(79, [65]), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 18}), stream = await createSDLStream(f.options);
    await assert.rejects(stream.request(78, [2]), /keyboard queue index/);
    await assert.rejects(stream.request(79, [-1]), /keyboard queue byte/);
    await assert.rejects(stream.request(79, [256]), /keyboard queue byte/);
    assert.deepEqual(await stream.request(78, [0]), [7]);
    assert.deepEqual(await stream.request(78, [1]), [7]);
    assert.deepEqual(await stream.request(79, [255]), []);
    await stream.dispose();
});

test('SDL character metric scopes require revision 19 and the font dimension offsets', async () => {
    const old = requestFixture({revision: 18}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(81, [216, 0]), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 19}), stream = await createSDLStream(f.options);
    await assert.rejects(stream.request(81, [208, 0]), /character metric scope/);
    await assert.rejects(stream.request(81, [216, -2147483648]), /character metric scope/);
    await assert.rejects(stream.request(65, [216, 15]), /outside the browser mailbox/);
    assert.deepEqual(await stream.request(81, [216, 0]), [7]);
    assert.deepEqual(await stream.request(81, [216, 7]), [7]);
    assert.deepEqual(await stream.request(81, [220, -8]), [7]);
    await stream.dispose();
});

test('SDL VDU snapshot requests require revision 20 and a ticket for restore and release', async () => {
    const old = requestFixture({revision: 19}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(82, [0, 0]), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 20}), stream = await createSDLStream(f.options);
    for (const args of [[-1, 0], [3, 0], [0, 1], [1, 0], [2, -1]])
        await assert.rejects(stream.request(82, args), /Invalid SDL VDU snapshot/);
    assert.deepEqual(await stream.request(82, [0, 0]), [7]);
    assert.deepEqual(await stream.request(82, [1, 7]), [7]);
    assert.deepEqual(await stream.request(82, [2, 7]), [7]);
    await stream.dispose();
});

test('SDL VDU region transfers require revision 21 and complete payloads', async () => {
    const old = requestFixture({revision: 20}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(83, [0, 0]), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 21}), stream = await createSDLStream(f.options);
    for (const args of [[0, 4], [1, 1], [1, -1], [2, 0]])
        await assert.rejects(stream.request(83, args), /Invalid SDL VDU region or block/);
    const palette = new Uint8Array(65), clip = new Uint8Array(17).fill(1);
    for (const bytes of [palette.subarray(0, 64), clip.subarray(0, 16), new Uint8Array(17)])
        await assert.rejects(stream.request(84, bytes), /Invalid SDL VDU region payload/);
    for (const args of [[0, 2], [1, -1], [2, 0]])
        await assert.rejects(stream.request(85, args), /Invalid SDL VDU resource request/);
    assert.deepEqual(await stream.request(84, palette), [7]);
    assert.deepEqual(await stream.request(84, clip), [7]);
    assert.deepEqual(await stream.request(85, [1, 0]), [7]);
    await stream.dispose();
});

test('SDL graphics origin VDU fields require revision 22 and are read-only', async () => {
    const old = requestFixture({revision: 21}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(64, [0]), {code: 'unsupported-runtime'});
    await assert.rejects(oldStream.request(64, [4]), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 22}), stream = await createSDLStream(f.options);
    assert.deepEqual(await stream.request(64, [0]), [7]);
    assert.deepEqual(await stream.request(64, [4]), [7]);
    await assert.rejects(stream.request(65, [0, 7]), /outside the browser mailbox/);
    await assert.rejects(stream.request(77, [4]), /outside the browser mailbox/);
    await stream.dispose();
});

test('SDL text preparation checks revision, blend arity and NUL-free font text', async () => {
    const old = requestFixture({revision: 22}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(86, [8, 4, 1, 1, 2, 1]), {code: 'unsupported-runtime'});
    await assert.rejects(oldStream.request(87, Uint8Array.of(65)), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 23}), stream = await createSDLStream(f.options);
    await assert.rejects(stream.request(86, [8, 4, 1, 1, 2]), TypeError);
    await assert.rejects(stream.request(87, Uint8Array.of(65, 0)), /without embedded NULs/);
    await assert.rejects(stream.request(87, new Uint8Array(65535)), /65534 bytes/);
    assert.deepEqual(await stream.request(86, [8, 4, 1, 1, 2, 1]), [7]);
    assert.deepEqual(await stream.request(87, Uint8Array.of(0xc3, 0xa9)), [7, -8, 3]);
    await stream.dispose();
});

test('SDL glyph surfaces and texture tickets require revision 24 and bounded requests', async () => {
    const payload = Uint8Array.of(1, 255, 255, 255, 255, 0, 0, 0, 255, 65);
    const old = requestFixture({revision: 23}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(88, payload), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 24}), stream = await createSDLStream(f.options);
    await assert.rejects(stream.request(88, payload.subarray(0, 9)), /Invalid SDL font surface payload/);
    await assert.rejects(stream.request(88, Uint8Array.from([...payload, 0])), /Invalid SDL font surface payload/);
    await assert.rejects(stream.request(89, [7, 1, 0, 0, 0, 0, 0, 0, 0, 0]), /Invalid SDL text texture action or ticket/);
    await assert.rejects(stream.request(89, [0, -1, 0, 0, 0, 0, 0, 0, 0, 0]), /Invalid SDL text texture action or ticket/);
    assert.deepEqual(await stream.request(88, payload), [7]);
    assert.deepEqual(await stream.request(89, [0, 7, 0, 0, 0, 0, 0, 0, 0, 0]), [7, -8, 3]);
    await stream.dispose();
});

test('SDL request completion can wake a shared-memory waiter', {skip: typeof Atomics.waitAsync !== 'function'}, async () => {
    const f = requestFixture({complete: false, revision: 17});
    f.runtime.HEAPU8 = new Uint8Array(new SharedArrayBuffer(f.runtime.HEAPU8.length));
    const address = 2048, state = new Int32Array(f.runtime.HEAPU8.buffer, address, 1);
    f.runtime._crisp_sdl_request_state_address = () => address;
    const submit = f.runtime._crisp_sdl_request_submit;
    let started;
    const submitted = new Promise(resolve => { started = resolve; });
    f.runtime._crisp_sdl_request_submit = (...args) => {
        Atomics.store(state, 0, 1);
        const result = submit(...args);
        started();
        return result;
    };
    const stream = await createSDLStream(f.options);
    const reading = stream.request(77, [64]);
    await submitted;
    f.finishRequest();
    Atomics.store(state, 0, 2);
    assert.equal(Atomics.notify(state, 0, 1), 1);
    assert.deepEqual(await reading, [7]);
    await stream.dispose();
});

test('SDL shutdown wakes a pending mailbox even when the renderer cannot reply', {
    skip: typeof Atomics.waitAsync !== 'function', timeout: 5000
}, async () => {
    const failures = [
        ['cancelled', ({controller}) => controller.abort()],
        ['capture-limit', ({f}) => f.overflow()],
        ['escape', ({f}) => f.finish(17)]
    ];
    for (const [code, trigger] of failures) {
        const f = requestFixture({complete: false});
        f.runtime.HEAPU8 = new Uint8Array(new SharedArrayBuffer(f.runtime.HEAPU8.length));
        const lifecycleAddress = 2048, requestAddress = 2052;
        const lifecycle = new Int32Array(f.runtime.HEAPU8.buffer, lifecycleAddress, 1);
        const mailbox = new Int32Array(f.runtime.HEAPU8.buffer, requestAddress, 1);
        f.runtime._crisp_sdl_stream_lifecycle_address = () => lifecycleAddress;
        let started;
        const waiting = new Promise(resolve => { started = resolve; });
        f.runtime._crisp_sdl_request_state_address = () => {
            started();
            return requestAddress;
        };
        const controller = new AbortController();
        const stream = await createSDLStream(f.options);
        Atomics.store(mailbox, 0, 1);
        const reading = stream.request(4, [], {signal: controller.signal});
        const failed = assert.rejects(reading, {code});
        await waiting;
        trigger({controller, f});
        if (code !== 'cancelled') {
            Atomics.add(lifecycle, 0, 1);
            assert.equal(Atomics.notify(lifecycle, 0, 1), 1);
        }
        await failed;
        await assert.rejects(stream.closed, {code});
        assert.equal(Atomics.load(mailbox, 0), 1, 'shutdown wakes without writing the renderer state');
        assert.equal(Atomics.notify(mailbox, 0), 0);
        assert.equal(stream.queuedRequests, 0);
        assert.deepEqual(f.lifetime, ['dispose', 'terminate']);
        await stream.dispose();
    }
});

test('a full SDL stream resumes when the renderer makes room', {skip: typeof Atomics.waitAsync !== 'function'}, async () => {
    for (const readyBeforeWait of [false, true]) {
        const f = fixture({accept: false, shared: true});
        const address = 2048, space = new Int32Array(f.runtime.HEAPU8.buffer, address, 1);
        let armed;
        const waiting = new Promise(resolve => { armed = resolve; });
        f.runtime._crisp_sdl_stream_wait_space = () => {
            Atomics.store(space, 0, readyBeforeWait ? 0 : 1);
            if (readyBeforeWait) f.resume();
            armed();
            return address;
        };
        const stream = await createSDLStream(f.options);
        const write = stream.write(Uint8Array.of(0, 7, 255));
        await waiting;
        if (!readyBeforeWait) {
            f.resume();
            Atomics.store(space, 0, 0);
            assert.equal(Atomics.notify(space, 0, 1), 1);
        }
        await write;
        assert.deepEqual([...(await stream.close()).output], [0, 7, 255]);
        await stream.dispose();
    }
});

test('a full SDL stream waits for space or a renderer exit notification', {
    skip: typeof Atomics.waitAsync !== 'function', timeout: 5000
}, async () => {
    for (const exit of [false, true]) {
        const f = fixture({accept: false, shared: true});
        const lifecycleAddress = 2048, spaceAddress = 2052;
        const lifecycle = new Int32Array(f.runtime.HEAPU8.buffer, lifecycleAddress, 1);
        const space = new Int32Array(f.runtime.HEAPU8.buffer, spaceAddress, 1);
        f.runtime._crisp_sdl_stream_lifecycle_address = () => lifecycleAddress;
        let started, arms = 0;
        const waiting = new Promise(resolve => { started = resolve; });
        f.runtime._crisp_sdl_stream_wait_space = () => {
            arms++;
            Atomics.store(space, 0, 1);
            started();
            return spaceAddress;
        };
        const stream = await createSDLStream(f.options);
        try {
            const writing = stream.write(Uint8Array.of(0, 7, 255));
            const done = exit ? assert.rejects(writing, {code: 'escape'}) : writing;
            await waiting;
            await new Promise(resolve => setTimeout(resolve, 45));
            assert.equal(arms, 1);
            if (exit) {
                f.finish(17);
                Atomics.add(lifecycle, 0, 1);
                assert.equal(Atomics.notify(lifecycle, 0, 1), 1);
            } else {
                f.resume();
                Atomics.store(space, 0, 0);
                assert.equal(Atomics.notify(space, 0, 1), 1);
            }
            await done;
            assert.equal(Atomics.notify(space, 0), 0);
            assert.equal(stream.queuedBytes, 0);
            if (!exit) assert.deepEqual([...(await stream.close()).output], [0, 7, 255]);
        } finally {
            await stream.dispose();
        }
    }
});

test('a write retries before the next timer when the renderer already made room', {
    skip: typeof Atomics.waitAsync !== 'function', timeout: 5000
}, async () => {
    const f = fixture({accept: false, shared: true}), stream = await createSDLStream(f.options);
    let timer;
    try {
        const timerFired = new Promise(resolve => {
            f.runtime._crisp_sdl_stream_wait_space = () => {
                f.resume();
                timer = setTimeout(() => resolve(true), 0);
                return 0;
            };
        });
        const writing = stream.write(Uint8Array.of(0, 7, 255));
        assert.equal(await Promise.race([timerFired, writing.then(() => false)]), false);
        assert.deepEqual([...(await stream.close()).output], [0, 7, 255]);
    } finally {
        clearTimeout(timer);
        await stream.dispose();
    }
});

test('a renderer that keeps declining to arm its space signal still yields to cancellation', {
    skip: typeof Atomics.waitAsync !== 'function', timeout: 5000
}, async () => {
    const f = fixture({accept: false, shared: true});
    const controller = new AbortController();
    const stream = await createSDLStream({...f.options, signal: controller.signal});
    let arms = 0, timer;
    try {
        f.runtime._crisp_sdl_stream_wait_space = () => {
            if (++arms === 1) timer = setTimeout(() => controller.abort(), 0);
            return 0;
        };
        await assert.rejects(stream.write(Uint8Array.of(255)), {code: 'cancelled'});
        assert.equal(arms, 2);
        assert.equal(stream.queuedBytes, 0);
    } finally {
        clearTimeout(timer);
        await stream.dispose();
    }
});

test('cancelling an active SDL request releases its wait, queued output and full display lifetime', async () => {
    const f = requestFixture({complete: false}), stream = await createSDLStream(f.options);
    const controller = new AbortController();
    const request = stream.request(4, [], {signal: controller.signal});
    const writing = stream.write(Uint8Array.of(65)), closing = stream.close();
    await new Promise(resolve => setTimeout(resolve, 3));
    controller.abort();
    await assert.rejects(request, {code: 'cancelled'});
    await assert.rejects(writing, {code: 'cancelled'});
    await assert.rejects(closing, {code: 'cancelled'});
    assert.equal(stream.queuedRequests, 0); assert.equal(stream.queuedBytes, 0);
    assert.deepEqual(f.lifetime.slice(0, 2), ['dispose', 'terminate']);
    await stream.dispose();
});

test('old SDL packs remain one-way compatible and reject interactive requests explicitly', async () => {
    const f = fixture(), stream = await createSDLStream(f.options);
    assert.equal(stream.supportsRequests, false);
    await assert.rejects(stream.request(4), {code: 'unsupported-runtime'});
    await stream.write(Uint8Array.of(0, 255));
    assert.deepEqual([...(await stream.close()).output], [0, 255]);
    await stream.dispose();
});

test('extended SDL queries share the output queue and own exact WIDTH byte snapshots', async () => {
    const f = requestFixture({revision: 2}), stream = await createSDLStream(f.options);
    assert.equal(stream.graphicsRevision, 2);
    assert.ok([13, 14, 15, 16].every(operation => stream.supportsOperation(operation)));
    // A revision-2 runtime predates the Escape-state request; refuse it
    // before touching the mailbox instead of silently ignoring *ESC.
    assert.equal(stream.supportsOperation(17), false);
    await assert.rejects(stream.request(17, [1]), {code: 'unsupported-runtime'});
    const write = stream.write(Uint8Array.of(22, 8, 31, 4, 2));
    const bytes = Uint8Array.of(9, 65, 0, 128, 255, 9);
    const width = stream.request(16, bytes.subarray(1, 5)); bytes.fill(7);
    const later = stream.write(Uint8Array.of(66));
    assert.deepEqual(await width, [7]); await Promise.all([write, later]);
    assert.deepEqual(f.calls, [{operation: 16, args: [65, 0, 128, 255], priorBytes: [22, 8, 31, 4, 2]}]);
    for (const [operation, args] of [[13, []], [14, []], [15, [-4, 2147483647]], [16, []]])
        assert.deepEqual(await stream.request(operation, args), [7]);
    assert.equal(stream.queuedBytes, 0);
    await stream.close(); await stream.dispose();
});

test('WIDTH consumes the bounded queue and releases capacity after completion or cancellation', async () => {
    for (const cancel of [false, true]) {
        const f = requestFixture({revision: 2, complete: false});
        const stream = await createSDLStream({...f.options, maxQueuedBytes: 4});
        const controller = new AbortController();
        const pending = stream.request(16, Uint8Array.of(65, 0, 128, 255), {signal: controller.signal});
        assert.equal(stream.queuedBytes, 4);
        await assert.rejects(stream.request(16, Uint8Array.of(1)), {code: 'queue-limit'});
        await assert.rejects(stream.write(Uint8Array.of(1)), {code: 'queue-limit'});
        if (cancel) {
            controller.abort(); await assert.rejects(pending, {code: 'cancelled'});
        } else {
            await new Promise(resolve => setTimeout(resolve, 3));
            f.finishRequest(); assert.deepEqual(await pending, [7]); await stream.close();
        }
        assert.equal(stream.queuedBytes, 0); assert.equal(stream.queuedRequests, 0);
        await stream.dispose();
    }
});

test('revision-one and unknown-revision SDL hosts refuse new queries before reading mailbox memory', async () => {
    for (const revision of [1, 0, 6, 16, 1.5]) {
        const f = requestFixture({revision}), stream = await createSDLStream(f.options);
        f.runtime._crisp_sdl_request_buffer = () => { throw Error('Must not inspect unsupported memory'); };
        assert.equal(stream.supportsOperation(16), false);
        for (const [operation, args] of [[13, []], [14, []], [15, [0, 0]], [16, Uint8Array.of(65)], [17, [1]]])
            await assert.rejects(stream.request(operation, args), {code: 'unsupported-runtime'});
        assert.deepEqual(f.calls, []); assert.equal(stream.state, 'open');
        await stream.write(Uint8Array.of(65)); await stream.close(); await stream.dispose();
    }
});

test('SDL web pan and zoom require revision 9 and check their field before submission', async () => {
    const old = requestFixture({revision: 8});
    const oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(60, [2]), {code: 'unsupported-runtime'});
    await assert.rejects(oldStream.request(61, [0, -20]), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 9});
    const stream = await createSDLStream(f.options);
    assert.equal(stream.supportsOperation(57), true);
    await assert.rejects(stream.request(60, [-1]), /display transform field/);
    await assert.rejects(stream.request(61, [3, 0]), /display transform field/);
    assert.deepEqual(f.calls, []);
    assert.deepEqual(await stream.request(61, [0, -20]), []);
    assert.deepEqual(await stream.request(60, [2]), [7]);
    assert.deepEqual(f.calls.map(({operation, args}) => [operation, args]), [[61, [0, -20]], [60, [2]]]);
    await stream.dispose();
});

test('SDL web window and VDU field requests require revision 10', async () => {
    const old = requestFixture({revision: 9});
    const oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(62), {code: 'unsupported-runtime'});
    await assert.rejects(oldStream.request(64, [208]), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 10}), stream = await createSDLStream(f.options);
    await assert.rejects(stream.request(62, [1]), /exactly 0 signed 32-bit integers/);
    await assert.rejects(stream.request(64, [56]), /VDU field/);
    await assert.rejects(stream.request(65, [208, 1]), /VDU field/);
    assert.deepEqual(f.calls, []);
    assert.deepEqual(await stream.request(62), [7]);
    assert.deepEqual(await stream.request(63, [4097]), [7]);
    assert.deepEqual(await stream.request(64, [208]), [7]);
    assert.deepEqual(await stream.request(65, [74, 128]), []);
    await stream.dispose();
});

test('mouse capture requires revision 14 and preserves the signed SDL argument', async () => {
    const old = requestFixture({revision: 13}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(73, [-1]), {code: 'unsupported-runtime'});
    await oldStream.dispose();

    const f = requestFixture({revision: 14}), stream = await createSDLStream(f.options);
    assert.deepEqual(await stream.request(73, [-1]), [7]);
    assert.deepEqual(f.calls, [{operation: 73, args: [-1], priorBytes: []}]);
    await stream.dispose();
});

test('window identity comparison requires revision 15 and accepts one signed word', async () => {
    const old = requestFixture({revision: 14}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(74, [-1]), {code: 'unsupported-runtime'});
    await oldStream.dispose();

    const f = requestFixture({revision: 15}), stream = await createSDLStream(f.options);
    await assert.rejects(stream.request(74, [4294967295]), /exactly 1 signed 32-bit integers/);
    assert.deepEqual(await stream.request(74, [-1]), [7]);
    assert.deepEqual(f.calls, [{operation: 74, args: [-1], priorBytes: []}]);
    await stream.dispose();
});

test('palette mailbox rejects stale runtimes and unaligned or out-of-range byte offsets', async () => {
    const old = requestFixture({revision: 12}), oldStream = await createSDLStream(old.options);
    await assert.rejects(oldStream.request(70, [0]), {code: 'unsupported-runtime'});
    await assert.rejects(oldStream.request(72, [207]), {code: 'unsupported-runtime'});
    await oldStream.dispose();

    const f = requestFixture({revision: 13}), stream = await createSDLStream(f.options);
    for (const offset of [-4, 1, 1024])
        await assert.rejects(stream.request(71, [offset, 1]), /aligned word/);
    await assert.rejects(stream.request(72, [206]), /outside the browser mailbox/);
    assert.deepEqual(f.calls, []);
    assert.deepEqual(await stream.request(70, [1020]), [7]);
    assert.deepEqual(await stream.request(71, [0, -16777216]), []);
    assert.deepEqual(await stream.request(72, [207]), [7]);
    await stream.dispose();
});

test('SDLIDE startup operations require a revision-12 web mailbox', async () => {
    const old = requestFixture({revision: 11}), oldStream = await createSDLStream(old.options);
    for (const [operation, args] of [[67, Uint8Array.of(65)], [68, []], [69, Uint8Array.of(49)]]) {
        assert.equal(oldStream.supportsOperation(operation), false);
        await assert.rejects(oldStream.request(operation, args), {code: 'unsupported-runtime'});
    }
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 12}), stream = await createSDLStream(f.options);
    assert.deepEqual(await stream.request(68), [7, -8]);
    assert.deepEqual(f.calls, [{operation: 68, args: [], priorBytes: []}]);
    await stream.dispose();
});

test('SDL web CHAIN seals producer input only after a successful revision-11 response', async () => {
    const old = requestFixture({revision: 10}), oldStream = await createSDLStream(old.options);
    assert.equal(oldStream.supportsOperation(66), false);
    await assert.rejects(oldStream.request(66, Uint8Array.of(1)), {code: 'unsupported-runtime'});
    await oldStream.dispose();

    const f = requestFixture({revision: 11});
    const submit = f.runtime._crisp_sdl_request_submit;
    let response = 214;
    f.runtime._crisp_sdl_request_submit = (operation, length, results) => {
        assert.equal(operation, 66);
        assert.deepEqual(f.runtime.HEAPU8.slice(65536, 65536 + length), Uint8Array.of(1));
        const status = submit(operation, length, results);
        new DataView(f.runtime.HEAPU8.buffer).setInt32(1088, response, true);
        return status;
    };
    const stream = await createSDLStream(f.options);
    assert.deepEqual(await stream.request(66, Uint8Array.of(1)), [214]);
    await stream.write(Uint8Array.of(65));
    response = 0;
    const accepted = stream.request(66, Uint8Array.of(1));
    const queuedWrite = assert.rejects(stream.write(Uint8Array.of(66)), {code: 'closed'});
    const queuedRequest = assert.rejects(stream.request(13), {code: 'closed'});
    assert.deepEqual(await accepted, [0]);
    await Promise.all([queuedWrite, queuedRequest]);
    assert.deepEqual([...(await stream.close()).output], [65]);
    await stream.dispose();
});

test('SDL web audio lifecycle requests require revision 8 and carry no device arguments', async () => {
    const old = requestFixture({revision: 7});
    const oldStream = await createSDLStream(old.options);
    for (const operation of [57, 58, 59])
        await assert.rejects(oldStream.request(operation), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 8});
    const stream = await createSDLStream(f.options);
    for (const operation of [57, 58, 59])
        await assert.rejects(stream.request(operation, [7]), /exactly 0 signed 32-bit integers/);
    assert.deepEqual(f.calls, []);
    assert.deepEqual(await stream.request(57), [7]);
    assert.deepEqual(await stream.request(58), []);
    assert.deepEqual(await stream.request(59), []);
    assert.deepEqual(f.calls.map(({operation, args}) => [operation, args]), [[57, []], [58, []], [59, []]]);
    await stream.dispose();
});

test('only a revision-7 web mailbox accepts ordered display-origin requests', async () => {
    const old = requestFixture({revision: 5});
    const oldStream = await createSDLStream(old.options);
    for (const [operation, args] of [[55, [0]], [56, [1, -8]]])
        await assert.rejects(oldStream.request(operation, args), {code: 'unsupported-runtime'});
    assert.deepEqual(old.calls, []);
    await oldStream.dispose();

    const f = requestFixture({revision: 7});
    const stream = await createSDLStream(f.options);
    for (const operation of [22, 50, 51, 52, 53, 54, 80]) assert.equal(stream.supportsOperation(operation), false);
    await assert.rejects(stream.request(55, [2]), /display origin axis/);
    await assert.rejects(stream.request(56, [-1, 0]), /display origin axis/);
    assert.deepEqual(f.calls, []);
    const bytes = stream.write(Uint8Array.of(22, 8));
    const set = stream.request(56, [1, -8]), get = stream.request(55, [0]);
    await bytes;
    assert.deepEqual(await set, []);
    assert.deepEqual(await get, [7]);
    assert.deepEqual(f.calls, [
        {operation: 56, args: [1, -8], priorBytes: [22, 8]},
        {operation: 55, args: [0], priorBytes: [22, 8]}
    ]);
    await stream.dispose();
});

test('invalid SDL byte mailboxes fail without writing fixed request or unrelated runtime memory', async () => {
    for (const [name, value] of [['_crisp_sdl_request_bytes_buffer', -1],
        ['_crisp_sdl_request_bytes_buffer', 1024], ['_crisp_sdl_request_bytes_buffer', 2 << 20],
        ['_crisp_sdl_request_bytes_capacity', 65535], ['_crisp_sdl_request_bytes_capacity', 1 << 29]]) {
        const f = requestFixture({revision: 2}); f.runtime[name] = () => value;
        const stream = await createSDLStream(f.options);
        await assert.rejects(stream.request(16, Uint8Array.of(65, 0, 255)), {code: 'invalid-runtime'});
        assert.deepEqual(f.calls, []); assert.equal(stream.queuedBytes, 0);
        assert.deepEqual(f.lifetime.slice(0, 2), ['dispose', 'terminate']);
        await stream.dispose();
    }
});

test('invalid SDL request memory, submission and completion fail without leaking an active stream', async () => {
    for (const [name, value] of [['_crisp_sdl_request_buffer', 3], ['_crisp_sdl_request_submit', 0],
        ['_crisp_sdl_request_state', 4]]) {
        const f = requestFixture(); f.runtime[name] = () => value;
        const stream = await createSDLStream(f.options);
        await assert.rejects(stream.request(1, [1, 2]), {code: 'invalid-runtime'});
        await assert.rejects(stream.closed, {code: 'invalid-runtime'});
        assert.deepEqual(f.lifetime.slice(0, 2), ['dispose', 'terminate']);
        await stream.dispose();
    }
});

test('SDL sound reserves the user gesture before asynchronous startup and releases its audio owner', async t => {
    const events = [], document = new EventTarget();
    class AudioContext {
        state = 'suspended';
        constructor() { events.push('create'); }
        async resume() { this.state = 'running'; events.push('resume'); }
        async close() { this.state = 'closed'; events.push('close'); }
    }
    const previousAudio = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
    Object.defineProperty(globalThis, 'AudioContext', {configurable: true, writable: true, value: AudioContext});
    t.after(() => {
        if (previousAudio) Object.defineProperty(globalThis, 'AudioContext', previousAudio);
        else delete globalThis.AudioContext;
    });
    const f = fixture();
    const pending = createSDLStream({...f.options, canvas: {...canvas, ownerDocument: document},
        createModule: async options => {
            assert.deepEqual(events, ['create', 'resume']);
            assert.equal(options.SDL2.audioContext.state, 'running');
            options.preRun[0](f.runtime); return f.runtime;
        }});
    assert.deepEqual(events, ['create', 'resume'], 'the audio owner is created before the first await');
    const stream = await pending;
    assert.equal(stream.audioState, 'running');
    await stream.close(); assert.deepEqual(events, ['create', 'resume']);
    await stream.dispose(); assert.deepEqual(events, ['create', 'resume', 'close']);
    document.dispatchEvent(new Event('pointerdown'));
    assert.deepEqual(events, ['create', 'resume', 'close']);
});
