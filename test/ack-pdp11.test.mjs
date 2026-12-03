// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ackInAppRoutes, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {PDP11_DEVICE, PDP11_IMAGE_BYTES, PDP11_IMAGE_SHA256, PDP11_PROGRAM_MAX_BYTES,
    readPdp11Disk, stagePdp11Program} from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack-pdp11.js';
import {createCompiler} from '../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs';
import {runV7} from '../overlay/scratch-gui/static/pdp11/v7.mjs';
import {runV7InWorker} from '../overlay/scratch-gui/static/pdp11/v7-browser.mjs';

const directory = new URL('../overlay/scratch-gui/static/pdp11/', import.meta.url);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const languages = ['c', 'pascal', 'modula2', 'ack-basic'];
const loadCompiler = async () => ({createCompiler: () => createCompiler({timeoutMs: 120000})});

test('PDP-11 assets and notices match the pinned Open SIMH manifest', async () => {
    const manifest = JSON.parse(await readFile(new URL('manifest.json', directory), 'utf8'));
    assert.equal(manifest.source, '8eb3e20b4ce734842f2d7f4f189f4cc1c33f1528');
    assert.equal(Object.keys(manifest.files).length, 13);
    for (const [file, {bytes, sha256: expected}] of Object.entries(manifest.files)) {
        const contents = await readFile(new URL(file, directory));
        assert.equal(contents.length, bytes, file);
        assert.equal(sha256(contents), expected, file);
    }
});

test('V7 has four explicit machine routes', () => {
    for (const lang of languages) {
        const route = ackRouteFor(lang, PDP11_DEVICE, 'pdpv7');
        assert.equal(route.format, 'out');
        assert.equal(route.requiresMachine, true);
        assert.ok(codeLanguageRoutes(lang, PDP11_DEVICE).some(candidate => candidate.id === 'ack:pdpv7'));
        assert.ok(!ackInAppRoutes(lang).some(candidate => candidate.platform === 'pdpv7'));
        assert.equal(examples.filter(example => example.language === lang && example.machine === PDP11_DEVICE).length, 12);
    }
});

test('V7 loader rejects incorrect media and staging rejects executable overflow', async () => {
    await assert.rejects(readPdp11Disk(new Blob([new Uint8Array(32)])), /10 MiB/);
    await assert.rejects(readPdp11Disk(new Blob([new Uint8Array(PDP11_IMAGE_BYTES)])), /differs/);
    const large = new Uint8Array(PDP11_PROGRAM_MAX_BYTES + 1);
    large.set([7, 1]);
    assert.throws(() => stagePdp11Program(new Uint8Array(), large), /exceeds/);
    const executable = new Uint8Array(16);
    executable.set([7, 1]);
    assert.throws(() => stagePdp11Program(new Uint8Array(), executable), /10 MiB RL02/);
});

const diskPath = process.env.BW_PDP11_V7_DISK;

for (const [label, complete, expected] of [
    ['preserves a null cancellation reason', (_worker, controller) => controller.abort(null), reason => reason === null],
    ['rejects a reply without a result', worker => worker.onmessage({data: {}}), /invalid response/]
]) {
    test(`the PDP-11 worker ${label}`, async t => {
        const workers = [];
        class WorkerStub {
            constructor () { workers.push(this); }
            postMessage () {}
            terminate () { this.stopped = true; }
        }
        const previous = Object.getOwnPropertyDescriptor(globalThis, 'Worker');
        Object.defineProperty(globalThis, 'Worker', {value: WorkerStub, configurable: true});
        t.after(() => {
            if (previous) Object.defineProperty(globalThis, 'Worker', previous);
            else delete globalThis.Worker;
        });
        const controller = new AbortController();
        const pending = runV7InWorker(new Uint8Array(), 'bwrun', {signal: controller.signal});
        complete(workers[0], controller);
        await assert.rejects(pending, expected);
        assert.equal(workers[0].stopped, true);
    });
}

for (const lang of languages) {
    test(`ACK ${lang} Code example boots on the original UNIX V7 RL02 image at -O0 and -O1`,
        {skip: !diskPath && 'Set BW_PDP11_V7_DISK to the original unix_v7_rl.dsk'}, async () => {
            const disk = await readPdp11Disk(new Blob([await readFile(diskPath)]));
            const {source} = examples.find(example => example.language === lang && example.machine === PDP11_DEVICE);
            for (const optimize of [0, 1]) {
                const artifact = await compileAck(source, ackRouteFor(lang, PDP11_DEVICE, 'pdpv7'), {
                    loadCompiler, optimize
                });
                assert.ok(artifact.length > 10 * 512, 'Fixture must use indirect data blocks');
                assert.deepEqual(await runV7(stagePdp11Program(disk, artifact), 'bwrun'), {
                    stdout: 'UNIX V7 42\n', exitCode: 0
                });
            }
            assert.equal(sha256(disk), PDP11_IMAGE_SHA256);
        });
}

test('V7 BASIC arithmetic executes at both optimization levels with the packaged signal fix',
    {skip: !diskPath && 'Set BW_PDP11_V7_DISK to the original unix_v7_rl.dsk'}, async () => {
        const disk = await readPdp11Disk(new Blob([await readFile(diskPath)]));
        const source = `10 LET S%=0
20 LET I%=1
30 LET S%=S%+I%*I%
40 LET I%=I%+1
50 IF I%<=5 THEN 30
60 PRINT "BASIC sum="; S%
70 END
`;
        for (const optimize of [0, 1]) {
            const artifact = await compileAck(source, ackRouteFor('ack-basic', PDP11_DEVICE, 'pdpv7'),
                {loadCompiler, optimize});
            assert.deepEqual(await runV7(stagePdp11Program(disk, artifact), 'bwrun'), {
                stdout: 'BASIC sum= 55 \n', exitCode: 0
            });
        }
        assert.equal(sha256(disk), PDP11_IMAGE_SHA256);
    });

test('the PDP-11 production worker boots the staged disk and stops on Abort',
    {skip: !diskPath && 'Set BW_PDP11_V7_DISK to the original unix_v7_rl.dsk'}, async t => {
        const {Worker: NodeWorker} = await import('node:worker_threads');
        const {runAckPdp11} = await import('../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js');
        const disk = await readPdp11Disk(new Blob([await readFile(diskPath)]));
        const source = examples.find(example => example.language === 'c').source;
        const program = await compileAck(source, ackRouteFor('c', PDP11_DEVICE, 'pdpv7'), {loadCompiler});
        const gui = new URL('../overlay/scratch-gui/', import.meta.url);
        const workers = [];
        class BrowserWorker {
            constructor (url, options) {
                assert.equal(url.href, new URL('static/pdp11/v7-worker.mjs', gui).href);
                assert.equal(options.type, 'module');
                const bootstrap = `
                    import {parentPort, workerData} from 'node:worker_threads';
                    globalThis.self = {postMessage: data => parentPort.postMessage(data)};
                    await import(workerData);
                    parentPort.on('message', data => self.onmessage({data}));
                `;
                this.worker = new NodeWorker(new URL(`data:text/javascript,${encodeURIComponent(bootstrap)}`), {workerData: url.href});
                this.worker.on('message', data => this.onmessage?.({data}));
                this.worker.on('error', error => this.onerror?.(error));
                workers.push(this);
            }
            postMessage (data, transfer) { this.worker.postMessage(data, transfer); }
            terminate () {
                this.stopped = true;
                return this.worker.terminate();
            }
        }
        for (const [name, value] of Object.entries({document: {baseURI: gui.href}, Worker: BrowserWorker})) {
            const previous = Object.getOwnPropertyDescriptor(globalThis, name);
            Object.defineProperty(globalThis, name, {value, configurable: true});
            t.after(() => {
                if (previous) Object.defineProperty(globalThis, name, previous);
                else delete globalThis[name];
            });
        }
        assert.deepEqual(await runAckPdp11(disk, program), {stdout: 'UNIX V7 42\n', exitCode: 0});
        assert.equal(workers[0].stopped, true);

        const controller = new AbortController();
        const pending = runAckPdp11(disk, program, {signal: controller.signal});
        await new Promise(resolve => setImmediate(resolve));
        controller.abort();
        await assert.rejects(pending, {name: 'AbortError'});
        assert.equal(workers[1].stopped, true);
        assert.equal(sha256(disk), PDP11_IMAGE_SHA256);
    });

test('staging writes direct and indirect data blocks on a copy of the RL02 image', () => {
    const disk = new Uint8Array(PDP11_IMAGE_BYTES);
    const view = new DataView(disk.buffer);
    const root = 1024 + 64, slot = root + 64, directory = 4 * 512;
    view.setUint16(root + 10, 16, true);
    disk[root + 13] = 4;
    view.setUint16(directory, 3, true);
    disk.set(new TextEncoder().encode('rkunix'), directory + 2);
    for (let index = 0; index < 10; index++) disk[slot + 13 + index * 3] = 8 + index;
    disk[slot + 43] = 20;
    view.setUint16(20 * 512 + 2, 21, true);

    const artifact = new Uint8Array(10 * 512 + 3);
    artifact.fill(42);
    artifact.set([7, 1]);
    const original = sha256(disk);
    const staged = stagePdp11Program(disk, artifact);
    assert.deepEqual(staged.subarray(8 * 512, 18 * 512), artifact.subarray(0, 10 * 512));
    assert.deepEqual(staged.subarray(21 * 512, 21 * 512 + 4), Uint8Array.of(42, 42, 42, 0));
    assert.equal(new DataView(staged.buffer).getUint16(slot + 10, true), artifact.length);
    assert.equal(new TextDecoder().decode(staged.subarray(directory + 2, directory + 7)), 'bwrun');
    assert.equal(sha256(disk), original);
});
