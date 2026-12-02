// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {Worker as NodeWorker} from 'node:worker_threads';
import {runAckEmWorker} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const gui = new URL('../overlay/scratch-gui/', import.meta.url);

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
        for (const [name, value] of Object.entries({document: {baseURI: gui.href}, Worker: BrowserWorker})) {
            const previous = Object.getOwnPropertyDescriptor(globalThis, name);
            Object.defineProperty(globalThis, name, {value, configurable: true});
            t.after(() => {
                if (previous) Object.defineProperty(globalThis, name, previous);
                else delete globalThis[name];
            });
        }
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
