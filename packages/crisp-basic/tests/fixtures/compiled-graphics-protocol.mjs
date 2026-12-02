// SPDX-License-Identifier: BSD-3-Clause
import {parentPort} from 'node:worker_threads';
parentPort.once('message', message => {
    const envelope = {version: 1, runId: message.runId};
    const send = record => parentPort.postMessage({...envelope, ...record});
    const request = {type: 'graphics', sequence: 1, operation: 1, args: [10, 20]};
    const result = {type: 'result', result: {exitCode: 0, stdout: new Uint8Array(),
        stderr: new Uint8Array(), text: '', memoryBytes: 65536}};
    switch (message.options.env.PROBE) {
        case 'sequence': send({...request, sequence: 2}); break;
        case 'operation': send({...request, operation: 17}); break;
        case 'text-type': send({...request, operation: 16, args: 'hello'}); break;
        case 'text-byte': send({...request, operation: 16, args: [0, 256]}); break;
        case 'text-limit': send({...request, operation: 16, args: new Uint8Array(65537)}); break;
        case 'arity': send({...request, args: [1]}); break;
        case 'value': send({...request, args: [1, NaN]}); break;
        case 'overlap': send(request); send({...request, sequence: 2}); break;
        case 'result': send(request); send(result); break;
        case 'output': send(request); send({type: 'output', sequence: 1, fd: 1, bytes: Uint8Array.of(1)}); break;
        case 'error': send(request); send({type: 'error', error: {code: 'example', message: 'early',
            stdout: new Uint8Array(), stderr: new Uint8Array()}}); break;
        case 'rejected': {
            const reply = new Int32Array(message.graphicsChannel);
            send(request);
            while (Atomics.load(reply, 0) === 0) Atomics.wait(reply, 0, 0);
            send(result); break;
        }
        default: send(request);
    }
});
setInterval(() => {}, 1000);
