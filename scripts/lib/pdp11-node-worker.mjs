// SPDX-License-Identifier: BSD-3-Clause
import {Worker as NodeWorker} from 'node:worker_threads';

// Use the production PDP-11 worker with Node's message transport for CLI checks.
const bootstrap = new URL(`data:text/javascript,${encodeURIComponent(`
    import {parentPort, workerData} from 'node:worker_threads';
    globalThis.self = {postMessage: (data, transfer) => parentPort.postMessage(data, transfer)};
    await import(workerData);
    parentPort.on('message', data => self.onmessage({data}));
`)}`);

export class Pdp11NodeWorker {
    constructor (url) {
        this.worker = new NodeWorker(bootstrap, {workerData: url.href});
        this.worker.on('message', data => this.onmessage?.({data}));
        this.worker.on('messageerror', error => this.onmessageerror?.(error));
        this.worker.on('error', error => this.onerror?.(error));
    }

    postMessage (data, transfer) { this.worker.postMessage(data, transfer); }

    terminate () {
        this.stopped = true;
        return this.worker.terminate();
    }
}
