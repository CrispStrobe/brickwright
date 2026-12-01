// SPDX-License-Identifier: BSD-3-Clause
// Run the production classic worker under Node's real worker scheduler.
import {readFileSync} from 'node:fs';
import {parentPort, workerData} from 'node:worker_threads';
import {runInThisContext} from 'node:vm';

const url = new URL(workerData);
globalThis.self = {
    location: url,
    postMessage: (message, transfer) => parentPort.postMessage(message, transfer)
};
globalThis.importScripts = path => {
    const script = new URL(path, url);
    runInThisContext(readFileSync(script, 'utf8'), {filename: script.pathname});
};
globalThis.fetch = async path => new Response(readFileSync(new URL(path, url)), {
    headers: {'Content-Type': 'application/wasm'}
});
globalThis.importScripts('./worker.js');
parentPort.on('message', data => self.onmessage({data}));
