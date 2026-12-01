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

function requestFixture({complete = true} = {}) {
    const f = fixture(), calls = [];
    let status = 0;
    Object.assign(f.runtime, {
        _crisp_sdl_request_buffer: () => 1024,
        _crisp_sdl_request_state: () => status,
        _crisp_sdl_request_submit(operation, argsCount, resultCount) {
            const view = new DataView(f.runtime.HEAPU8.buffer);
            calls.push({operation, args: Array.from({length: argsCount}, (_, i) => view.getInt32(1024 + i * 4, true)),
                priorBytes: f.bytes.slice()});
            for (let i = 0; i < resultCount; ++i) view.setInt32(1088 + i * 4, [7, -8, 3][i], true);
            status = complete ? 2 : 1;
            return 1;
        }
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
