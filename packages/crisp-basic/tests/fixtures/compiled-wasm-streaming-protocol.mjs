// SPDX-License-Identifier: BSD-3-Clause
// An intentionally incorrect trusted-worker stand-in for protocol admission.
import {parentPort} from 'node:worker_threads';
import {SESSION_BYTES} from './compiled-wasm-session-fixtures.mjs';

parentPort.once('message', message => {
    const envelope = {version: 1, runId: message.runId};
    const probe = message.options.env.PROBE;
    const send = record => parentPort.postMessage({...envelope, ...record});
    const output = {type: 'output', sequence: 1, fd: 1, bytes: SESSION_BYTES};
    const result = {type: 'result', result: {exitCode: 0, stdout: SESSION_BYTES,
        stderr: new Uint8Array(), text: '', memoryBytes: 65536}};
    if (probe === 'sequence') send({...output, sequence: 2});
    else if (probe === 'oversized') send({...output, bytes: new Uint8Array(65537)});
    else if (probe === 'overlap') { send(output); send({...output, sequence: 2}); }
    else if (probe === 'premature-result') { send(output); send(result); }
    else if (probe === 'premature-error') { send(output); send({type: 'error', error: {
        code: 'example', message: 'Premature', stdout: SESSION_BYTES, stderr: new Uint8Array()
    }}); }
    else if (probe === 'shared-output') {
        const ack = new Int32Array(message.outputChannel);
        const bytes = new Uint8Array(new SharedArrayBuffer(SESSION_BYTES.length));
        bytes.set(SESSION_BYTES);
        send({...output, bytes});
        while (Atomics.load(ack, 0) === 0) Atomics.wait(ack, 0, 0);
        bytes.fill(0);
        send(result);
    }
    else if (probe === 'different-result' || probe === 'after-rejection') {
        const ack = new Int32Array(message.outputChannel);
        send(output);
        while (Atomics.load(ack, 0) === 0) Atomics.wait(ack, 0, 0);
        if (probe === 'different-result') send({...result, result: {...result.result, stdout: new Uint8Array()}});
        else send({...output, sequence: 2});
    } else send(output);
    // The parent always owns termination; keep this stand-in alive until its
    // invalid message is processed rather than racing an early worker exit.
});
setInterval(() => {}, 1000);
