// SPDX-License-Identifier: BSD-3-Clause
// Run the packaged Pascual translator worker script in a Node worker thread.
// The script is the exact Blob the Code tab builds (JSZip, the Emscripten
// module and worker.js); this shim supplies only the dedicated-worker globals
// it reads: self, self.location, postMessage and onmessage.
import {Worker} from 'node:worker_threads';

const BOOT = `
const {parentPort, workerData} = require('node:worker_threads');
const vm = require('node:vm');
globalThis.self = globalThis;
self.location = {href: 'blob:brickwright/pascual-translator'};
self.postMessage = (data, transfer) => parentPort.postMessage(data, transfer);
parentPort.on('message', data => self.onmessage({data}));
// Hide the CommonJS names so JSZip's UMD wrapper installs self.JSZip as in a browser worker.
vm.runInThisContext('(function (module, exports, require, define) {' + workerData.script + '\\n})',
    {filename: 'pascual-translator-worker.js'})();
parentPort.postMessage({__ready: true});
`;

export class NodeBlobWorker {
    constructor (blob) {
        this.onmessage = null;
        this.onerror = null;
        this.terminated = false;
        this.ready = blob.text().then(script => {
            if (this.terminated) return null;
            const thread = new Worker(BOOT, {eval: true, workerData: {script}});
            thread.on('message', data => {
                if (data?.__ready) return;
                this.onmessage?.({data});
            });
            thread.on('error', error => this.onerror?.({message: String(error?.message || error)}));
            this.thread = thread;
            return thread;
        });
    }
    postMessage (data, transfer) {
        this.ready.then(thread => thread?.postMessage(data, transfer));
    }
    terminate () {
        this.terminated = true;
        this.ready.then(thread => thread?.terminate());
    }
}

// translatePascalToDesktopC() options that keep the Blob instead of a URL.
export const nodeWorkerOptions = {WorkerImpl: NodeBlobWorker, createURL: blob => blob, revokeURL: () => {}};
