// SPDX-License-Identifier: BSD-3-Clause
import {parentPort} from 'node:worker_threads';

parentPort.once('message', ({runId, options}) => {
    const result = {exitCode: 0, stdout: new Uint8Array(), stderr: new Uint8Array(), text: '', memoryBytes: 65536};
    switch (options.env.PROBE) {
        case 'missing': break;
        case 'bad-name': result.workspace = {'../file.bbc': new Uint8Array()}; break;
        case 'bad-data': result.workspace = {'file.bbc': [0]}; break;
        case 'too-large': result.workspace = {'file.bbc': new Uint8Array(16 * 1024 * 1024 + 1)}; break;
        case 'failed': result.exitCode = 1; result.workspace = {}; break;
        default: result.workspace = {'file.bbc': Uint8Array.of(42)};
    }
    parentPort.postMessage({version: 1, type: 'result', runId, result});
});
