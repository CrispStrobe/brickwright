// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import JSZip from 'jszip';
import {PDP11_IMAGE_BYTES, PDP11_IMAGE_SHA256, PDP11_KIT_SHA256, downloadPdp11Disk, readPdp11Disk}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {createPdp11Terminal, runPdp11Command} from '../overlay/scratch-gui/src/lib/bw-machines/pdp11-terminal.js';
import {runV7Command} from '../overlay/scratch-gui/static/pdp11/command.mjs';

const disk = () => new Uint8Array(PDP11_IMAGE_BYTES);
const hashBytes = hash => Uint8Array.from(Buffer.from(hash, 'hex')).buffer;
const tick = () => new Promise(resolve => setImmediate(resolve));

test('V7 disk admission rejects an absent file and a missing reader with actionable errors', async () => {
    await assert.rejects(readPdp11Disk(null), /Choose the original/);
    await assert.rejects(readPdp11Disk({size: PDP11_IMAGE_BYTES}), /Choose a readable UNIX V7 RL02 disk/);
});

test('V7 disk admission checks the actual byte count', async () => {
    await assert.rejects(readPdp11Disk({size: PDP11_IMAGE_BYTES, arrayBuffer: async () => new ArrayBuffer(16)}),
        /size changed while reading/);
});

test('V7 disk admission requires an ArrayBuffer rather than a typed array', async () => {
    await assert.rejects(readPdp11Disk({size: PDP11_IMAGE_BYTES, arrayBuffer: async () => disk()}),
        /did not return an ArrayBuffer/);
});

test('the verified Code disk is independent of the file reader’s buffer', async t => {
    const bytes = disk();
    t.mock.method(crypto.subtle, 'digest', async () => {
        bytes[0] = 50;
        return hashBytes(PDP11_IMAGE_SHA256);
    });
    const admitted = await readPdp11Disk({size: bytes.length, arrayBuffer: async () => bytes.buffer});
    assert.equal(admitted[0], 0);
});

test('local V7 disk cancellation supersedes a stale read rejection', async () => {
    const stop = new AbortController();
    const reason = new Error('left PDP-11');
    const file = {size: PDP11_IMAGE_BYTES, arrayBuffer: async () => {
        stop.abort(reason);
        throw new Error('old file failure');
    }};
    await assert.rejects(readPdp11Disk(file, stop.signal), error => error === reason);
});

test('disk cancellation during digest does not publish an invalid-disk error', async t => {
    const stop = new AbortController();
    const reason = new Error('switched target');
    t.mock.method(crypto.subtle, 'digest', async () => {
        stop.abort(reason);
        return new ArrayBuffer(32);
    });
    await assert.rejects(readPdp11Disk(new Blob([disk()]), stop.signal), error => error === reason);
});

test('cancelling while opening the pinned kit stops before inflating its disk', async t => {
    const stop = new AbortController();
    const reason = new Error('closed Machines');
    t.mock.method(globalThis, 'fetch', async () => new Response(Uint8Array.of(1)));
    t.mock.method(crypto.subtle, 'digest', async () => hashBytes(PDP11_KIT_SHA256));
    t.mock.method(JSZip, 'loadAsync', async () => {
        stop.abort(reason);
        return {file: () => assert.fail('Cancelled kit was inflated')};
    });
    await assert.rejects(downloadPdp11Disk(stop.signal), error => error === reason);
});

test('the Controller terminal boots once and retains completed disk writes', async () => {
    const firstDisk = disk();
    const nextDisk = disk();
    nextDisk[0] = 42;
    const pending = Promise.withResolvers();
    const calls = [];
    const session = createPdp11Terminal(firstDisk, {run: async (bytes, command) => {
        calls.push({bytes, command});
        if (command === 'ls') return pending.promise;
        return {disk: nextDisk, stdout: '42\n', exitCode: 0};
    }});
    let text;
    session.subscribe(value => {text = value;});
    session.start();
    session.start();
    assert.equal(calls.length, 1);
    assert.equal(calls[0].command, 'ls');
    assert.notEqual(calls[0].bytes, firstDisk);
    assert.equal(session.send('cat /answer'), false);
    assert.throws(() => session.exportImage(), /current command/);
    pending.resolve({disk: nextDisk, stdout: 'rl2unix\n', exitCode: 0});
    await tick();
    assert.match(text, /rl2unix\n# $/);
    assert.equal(session.send('cat /answer'), true);
    assert.equal(calls[1].bytes, nextDisk);
    await tick();
    assert.match(text, /cat \/answer\n42\n# $/);
    session.dispose();
});

test('a command rejected by the guest leaves the previous disk available', async () => {
    const observed = [];
    const session = createPdp11Terminal(disk(), {run: (bytes, command) => {
        observed.push(bytes);
        if (command === 'cat') throw new Error('Worker deadline');
        return {disk: bytes, stdout: 'ok\n', exitCode: 2};
    }});
    let text;
    session.subscribe(content => {text = content;});
    assert.ok(session.send('cat'));
    await tick();
    assert.match(text, /Worker deadline/);
    assert.ok(session.send('false'));
    await tick();
    assert.equal(observed[0], observed[1]);
    assert.match(text, /Exit status 2/);
    session.dispose();
});

test('disposing the terminal aborts only its current run and suppresses late replies', async () => {
    const pending = Promise.withResolvers();
    let signal, text;
    const session = createPdp11Terminal(disk(), {run: (_disk, _command, options) => {
        signal = options.signal;
        return pending.promise;
    }});
    session.subscribe(value => {text = value;});
    session.send('cat');
    session.dispose();
    assert.equal(signal.aborted, true);
    assert.equal(session.send('ls'), false);
    pending.resolve({disk: disk(), stdout: 'late result\n', exitCode: 0});
    await tick();
    assert.doesNotMatch(text, /late result/);
});

test('the guest console and worker reject newline, Unicode and overlong input', async () => {
    const image = disk();
    const session = createPdp11Terminal(image, {run: () => assert.fail('Invalid command started')});
    for (const command of ['ls\n', 'ls\rls', 'echo å', 'x'.repeat(129)]) {
        assert.equal(session.send(command), false);
        await assert.rejects(runV7Command(image, command), /128 ASCII/);
    }
    await assert.rejects(runV7Command(image, "'".repeat(90)), /quoted command is too long/);
    session.dispose();
});

test('worker deadlines and malformed replies release the worker without detaching the mounted disk', async t => {
    const workers = [];
    class Worker {
        constructor (url) {
            assert.match(url.href, /static\/pdp11\/command-worker.mjs$/);
            workers.push(this);
        }

        postMessage (payload, transfer) { this.payload = structuredClone(payload, {transfer}); }
        terminate () { this.stopped = true; }
    }
    for (const [name, value] of Object.entries({Worker, document: {baseURI: 'https://brickwright.test/'}})) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {value, configurable: true});
        t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
    }
    const original = disk();
    const run = runPdp11Command(original, 'ls');
    workers[0].onmessage({data: {result: {stdout: '', exitCode: 0, disk: new Uint8Array(1)}}});
    await assert.rejects(run, /invalid response/);
    assert.equal(original.byteLength, PDP11_IMAGE_BYTES);
    assert.equal(workers[0].payload.disk.byteLength, PDP11_IMAGE_BYTES);
    assert.ok(workers[0].stopped);
    await assert.rejects(runPdp11Command(original, 'cat', {timeoutMs: 5}), /did not finish in time/);
    assert.ok(workers[1].stopped);
    const stop = new AbortController();
    const pending = runPdp11Command(original, 'cat', {signal: stop.signal});
    stop.abort(null);
    await assert.rejects(pending, reason => reason === null);
    assert.ok(workers[2].stopped);
});

test('switching a pending Code download to a local disk clears its spinner and forwards cancellation', async () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const start = source.indexOf('    async loadPdp11Disk (file, hosted = false) {');
    const end = source.indexOf('\n    async runGPascal', start);
    assert.ok(start >= 0 && end > start);
    const load = new Function('PDP11_DEVICE', 'downloadPdp11Disk', 'readPdp11Disk',
        'return (' + source.slice(start, end).replace('async loadPdp11Disk', 'async function') + ');');
    const selection = {};
    const buffers = {};
    const controller = new AbortController();
    const component = {
        _codeRunRoute: selection,
        _pdp11DiskRequest: {selection, buffers, controller},
        state: {buffers, pdp11DiskDownloading: true},
        codeDevice: () => 'pdp11-v7',
        setState (patch) { Object.assign(this.state, patch); }
    };
    const local = load('pdp11-v7', () => assert.fail('Unexpected download'), (_file, signal) => {
        assert.equal(signal, controller.signal);
        assert.equal(component.state.pdp11DiskDownloading, false);
        return new Uint8Array(1);
    });
    await local.call(component, new File(['x'], 'disk.dsk'));
    assert.equal(component.state.pdp11DiskLoaded, true);
    assert.equal(component.state.pdp11DiskDownloading, false);
});

test('Escape cancellation leaves the PDP-11 disk usable and rejects late writes from the cancelled run', async () => {
    const pending = Promise.withResolvers();
    const seen = [];
    const session = createPdp11Terminal(disk(), {run: (bytes, command, {signal}) => {
        seen.push({bytes, signal});
        return command === 'cat' ? pending.promise : {disk: bytes, stdout: 'continued\n', exitCode: 0};
    }});
    let text;
    session.subscribe(value => {text = value;});
    assert.equal(session.send('cat'), true);
    assert.equal(session.interrupt(), true);
    assert.equal(seen[0].signal.aborted, true);
    assert.match(text, /Command cancelled/);
    assert.equal(session.interrupt(), false);
    assert.equal(session.send('ls'), true);
    assert.equal(seen[0].bytes, seen[1].bytes);
    pending.resolve({disk: disk(), stdout: 'late cancelled output\n', exitCode: 0});
    await tick();
    assert.match(text, /continued/);
    assert.doesNotMatch(text, /late cancelled output/);
    session.dispose();
});
