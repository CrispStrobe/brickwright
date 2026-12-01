// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runCircuitWasm} from '../overlay/scratch-gui/static/crispbasic-sdl/circuit-client.mjs';

const request = (requestId, operation, args) => ({type: 'simulation-request', version: 1, runId: 1,
    requestId, operation, args});
const fixture = () => ({
    worker: {
        stopped: false,
        postMessage({buffer}) { this.reply = new Int32Array(buffer); },
        terminate() { this.stopped = true; },
        send(data) { return this.onmessage({data}); }
    },
    abort: new AbortController()
});

test('compiled Circuit worker receives typed pin replies and returns output', async () => {
    const {worker, abort} = fixture();
    const seen = [];
    const execution = runCircuitWasm(new Uint8Array(), {
        pinMode: (...args) => seen.push(args),
        digitalRead: () => 1,
        delay: async ms => seen.push(ms)
    }, {signal: abort.signal, makeWorker: () => worker, onOutput: bytes => seen.push(...bytes)});
    await worker.send(request(1, 1, [2, 2]));
    assert.deepEqual([...worker.reply], [1, 0]);
    await worker.send(request(2, 3, [2, 0]));
    assert.deepEqual([...worker.reply], [1, 1]);
    await worker.send(request(3, 4, [25, 0]));
    await worker.send({type: 'output', bytes: Uint8Array.of(42)});
    await worker.send({type: 'finished', exitCode: 0});
    assert.equal(await execution, 0);
    assert.deepEqual(seen, [[2, 'input-pullup'], 25, 42]);
    assert.ok(worker.stopped);
});

test('aborting compiled Circuit execution drops an in-flight reply and terminates', async () => {
    const {worker, abort} = fixture();
    let releaseDelay;
    const pending = new Promise(resolve => { releaseDelay = resolve; });
    const execution = runCircuitWasm(new Uint8Array(), {delay: () => pending},
        {signal: abort.signal, makeWorker: () => worker});
    const message = worker.send(request(1, 4, [10, 0]));
    abort.abort();
    await assert.rejects(execution, {name: 'AbortError'});
    releaseDelay();
    await message;
    assert.deepEqual([...worker.reply], [0, 0]);
    assert.ok(worker.stopped);
});

test('compiled Circuit rejects unrecognized, invalid and out-of-order pin requests', async () => {
    for (const invalid of [request(1, 99, [2, 0]), request(1, 2, [13, 2]), request(3, 3, [2, 0])]) {
        const {worker, abort} = fixture();
        const execution = runCircuitWasm(new Uint8Array(), {}, {signal: abort.signal, makeWorker: () => worker});
        await worker.send(invalid);
        await assert.rejects(execution, /Invalid Circuit Wasm worker message/);
        assert.ok(worker.stopped);
    }
});
