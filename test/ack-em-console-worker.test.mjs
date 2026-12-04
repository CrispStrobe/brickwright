// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {Worker as NodeWorker} from 'node:worker_threads';
import {runAckEmWorker, runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import codeExampleStage from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const gui = new URL('../overlay/scratch-gui/', import.meta.url);

function installBrowserWorker (t, Worker) {
    for (const [name, value] of Object.entries({document: {baseURI: gui.href}, Worker})) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {value, configurable: true});
        t.after(() => {
            if (previous) Object.defineProperty(globalThis, name, previous);
            else delete globalThis[name];
        });
    }
}

test('the ACK EM console assets match the pinned interpreter and patch manifest', async () => {
    const directory = new URL('static/ack-em22/', gui);
    const manifest = JSON.parse(await readFile(new URL('manifest.json', directory), 'utf8'));
    const digest = async url => createHash('sha256').update(await readFile(url)).digest('hex');
    assert.match(manifest.revision, /^[a-f0-9]{40}$/);
    assert.deepEqual(Object.keys(manifest.assets).sort(), ['ACK-Copyright.txt', 'stage-em-int.mjs', 'stage-em-int.wasm']);
    for (const [file, hash] of Object.entries(manifest.assets)) assert.equal(await digest(new URL(file, directory)), hash);
    assert.equal(await digest(new URL('../scripts/patches/ack-em22-console.patch', import.meta.url)), manifest.patchSha256);
});

for (const [platform, target] of [['em24', 'ack-em22'], ['emvm', 'ack-emvm']]) {
    test(`the ${platform} worker streams bytes, reports status and terminates on Abort`, async t => {
        const route = ackRouteFor('c', null, platform);
        const bytes = await compileAck('#include <stdio.h>\nint main(void) { puts("worker"); return 17; }', route,
            {loadCompiler: loadAckCompiler});
        const fixture = [];
        class BrowserWorker {
            constructor (url, options) {
                assert.equal(url.href, new URL(`static/${target}/worker.mjs`, gui).href);
                assert.equal(options.type, 'module');
                const bootstrap = `
                    import {parentPort, workerData} from 'node:worker_threads';
                    import {readFile} from 'node:fs/promises';
                    globalThis.self = {postMessage: (data, transfer) => parentPort.postMessage(data, transfer)};
                    globalThis.fetch = async url => new Response(await readFile(url));
                    await import(workerData);
                    parentPort.on('message', data => self.onmessage({data}));
                `;
                this.worker = new NodeWorker(new URL(`data:text/javascript,${encodeURIComponent(bootstrap)}`), {workerData: url.href});
                this.worker.on('message', data => this.onmessage?.({data}));
                this.worker.on('messageerror', error => this.onmessageerror?.(error));
                this.worker.on('error', error => this.onerror?.(error));
                fixture.push(this);
            }
            postMessage (data, transfer) {
                this.worker.postMessage(data, transfer);
            }
            terminate () {
                this.terminated = true;
                return this.worker.terminate();
            }
        }
        installBrowserWorker(t, BrowserWorker);
        const chunks = [];
        const size = bytes.length;
        const status = await runAckEmWorker(platform, bytes, {onOutput: chunk => chunks.push(chunk)});
        assert.equal(status, 17);
        assert.equal(Buffer.concat(chunks).toString(), 'worker\n');
        assert.equal(bytes.length, size);
        assert.equal(fixture[0].terminated, true);

        const controller = new AbortController();
        const run = runAckEmWorker(platform, bytes, {signal: controller.signal, onOutput: () => assert.fail('aborted output')});
        controller.abort();
        await assert.rejects(run, {name: 'AbortError'});
        assert.equal(fixture[1].terminated, true);
    });
}

function mockEmWorker (t) {
    const workers = [];
    class BrowserWorker {
        constructor () {
            workers.push(this);
        }

        postMessage () {}

        terminate () {
            this.terminated = true;
        }

        receive (data) {
            this.onmessage({data});
        }
    }
    installBrowserWorker(t, BrowserWorker);
    return workers;
}

test('aborting an ACK console rejects with any abort reason, including null', async t => {
    const workers = mockEmWorker(t);
    const controller = new AbortController();
    const completion = runAckEmWorker('em24', new Uint8Array([0]), {signal: controller.signal});
    controller.abort(null);
    const result = await completion.then(
        status => ({resolved: true, status}),
        reason => ({resolved: false, reason})
    );
    assert.deepEqual(result, {resolved: false, reason: null});
    assert.equal(workers[0].terminated, true);
});

test('an ACK console caller can wait for exit without subscribing to output', async t => {
    const workers = mockEmWorker(t);
    const completion = runAckEmWorker('emvm', new Uint8Array([0]));
    workers[0].receive({type: 'output', bytes: new Uint8Array([65])});
    workers[0].receive({type: 'done', status: 17});
    assert.equal(await completion, 17);
    assert.equal(workers[0].terminated, true);
});

test('an ACK console output callback failure cannot become a successful exit', async t => {
    const workers = mockEmWorker(t);
    const completion = runAckEmWorker('em24', new Uint8Array([0]), {onOutput: () => { throw 0; }});
    workers[0].receive({type: 'output', bytes: new Uint8Array([65])});
    const result = await completion.then(
        status => ({resolved: true, status}),
        reason => ({resolved: false, reason})
    );
    assert.deepEqual(result, {resolved: false, reason: 0});
    assert.equal(workers[0].terminated, true);
});

test('every portable console lesson runs on both CrispBASIC EM profiles offline', async t => {
    const expected = {
        greeting: 'HELLO, BRICKWRIGHT!', 'rectangle-area': '42', 'count-up': '1|2|3|4|5',
        'count-down': '5|4|3|2|1|GO!', 'choose-message': 'LEVEL COMPLETE', sum: '15',
        squares: '1|4|9|16|25', coordinates: '11|12|13|21|22|23',
        'powers-of-two': '1|2|4|8|16|32', swap: '2514',
        'reading-average': '24', 'account-balance': '39|37|34|30'
    };
    const loadRunner = () => import(new URL('em.mjs', ackWasmBundle));
    const options = {loadCompiler: loadAckCompiler, fetcher: () => assert.fail('Unexpected hosted compilation')};
    for (const target of ['em44', 'em22']) {
        const prefix = `basic-crispbasic-${target}-`;
        const examples = codeExampleStage.filter(example => example.profile === `crispbasic-${target}` && !example.routes);
        assert.deepEqual(examples.map(example => example.id.slice(prefix.length)).sort(), Object.keys(expected).sort());
        const route = ackRouteFor('c', null, target);
        for (const {id, source} of examples) await t.test(id, async () => {
            const built = await prepareCompiledBasic({source, device: target,
                baseURL: new URL('../packages/crisp-basic/', import.meta.url)});
            assert.equal(built.standard, 'C89');
            const image = await compileAck(built.c, route, options);
            const result = await runAckExternalEm(image, {loadRunner});
            assert.equal(result.exitCode, 0);
            assert.equal(result.model, target);
            const output = Buffer.from(result.stdout).toString().trim().split(/\r?\n/)
                .map(line => line.trim().replace(/ +/g, ' '));
            assert.equal(output.join('|'), expected[id.slice(prefix.length)]);
            if (id === `${prefix}sum`) {
                await assert.rejects(compileAck(built.c, ackRouteFor('c', null, 'em24'), options),
                    {code: 'ack-crispbasic-profile'});
            }
        });
    }
});
