// SPDX-License-Identifier: BSD-3-Clause
// A worker stand-in that sends malformed or out-of-order debugger records.
import {parentPort} from 'node:worker_threads';

parentPort.once('message', message => {
    const send = record => parentPort.postMessage({version: 1, runId: message.runId, ...record});
    const stop = {event: 'stopped', reason: 'entry', line: 1, basicLine: 10, depth: 0};
    const debug = (event, sequence = 1) => send({type: 'debug', sequence, event: JSON.stringify(event)});
    const result = () => send({type: 'result', result: {exitCode: 0, stdout: new Uint8Array(),
        stderr: new Uint8Array(), text: '', memoryBytes: 65536}});
    const waitForCommand = () => {
        const reply = new Int32Array(message.debugChannel);
        while (Atomics.load(reply, 0) === 0) Atomics.wait(reply, 0, 0);
    };
    switch (message.options.env.PROBE) {
        case 'sequence': debug(stop, 2); break;
        case 'oversized': send({type: 'debug', sequence: 1, event: ' '.repeat(1024 * 1024 + 1)}); break;
        case 'malformed': debug({...stop, line: 0}); break;
        case 'unsolicited': debug(stop); break;
        case 'snapshot-first': debug({event: 'variables', variables: []}); break;
        case 'entry-depth': debug({...stop, depth: 1}); break;
        case 'duplicate': debug(stop); waitForCommand(); debug(stop); break;
        case 'next-depth': debug(stop); waitForCommand(); debug({...stop, reason: 'step', depth: 1}, 2); break;
        case 'missing-snapshot': debug(stop); waitForCommand(); result(); break;
        case 'overlap': debug(stop); debug(stop, 2); break;
        case 'output': debug(stop); send({type: 'output', sequence: 1, fd: 1, bytes: Uint8Array.of(70)}); break;
        case 'result': debug(stop); result(); break;
        case 'error':
        case 'wrong-error':
            debug(stop);
            if (message.options.env.PROBE === 'wrong-error') waitForCommand();
            send({type: 'error', error: {code: 'trap', message: 'Unexpected',
            stdout: new Uint8Array(), stderr: new Uint8Array()}}); break;
    }
});
// The parent owns termination, including when it rejects a message.
setInterval(() => {}, 1000);
