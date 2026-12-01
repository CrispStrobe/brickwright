// SPDX-License-Identifier: BSD-3-Clause
import {Worker} from 'node:worker_threads';

const wrap = new URL('./sqlite-browser-worker.mjs', import.meta.url);

export class SqliteBrowserWorker {
    constructor(url) {
        this.worker = new Worker(wrap, {workerData: url.href});
        this.worker.on('message', data => this.onmessage?.({data}));
        this.worker.on('messageerror', error => this.onmessageerror?.(error));
        this.worker.on('error', error => this.onerror?.(error));
    }
    postMessage(message, transfer) { this.worker.postMessage(message, transfer); }
    terminate() { return this.worker.terminate(); }
}
