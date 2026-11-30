import test from 'node:test';
import assert from 'node:assert/strict';
import {createSDLStream, SDLStreamError} from '../src/sdl-stream.mjs';

const canvas = {getContext() {}};
globalThis.crossOriginIsolated = true;

function fixture({accept = true, ready = true} = {}) {
    const bytes = [], memory = new Uint8Array(2 << 20);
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

test('live SDL cancellation before preRun releases preloaded workers without calling uninitialized C exports', async () => {
    const f = fixture(), controller = new AbortController();
    f.runtime._crisp_sdl_stop = () => { throw Error('C exports are not initialized'); };
    f.runtime._crisp_sdl_dispose = () => { throw Error('C exports are not initialized'); };
    const pending = createSDLStream({...f.options, signal: controller.signal,
        createModule: async options => {
            await new Promise(resolve => setTimeout(resolve, 10));
            options.preRun[0](f.runtime);
            return f.runtime;
        }});
    controller.abort();
    await assert.rejects(pending, {code: 'cancelled'});
    await new Promise(resolve => setTimeout(resolve, 20));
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
