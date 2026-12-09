// SPDX-License-Identifier: BSD-3-Clause
import {runCompiledWasm} from '../crispbasic/src/compiled-wasm.mjs';
import {SIMULATION_MODES} from '../crispbasic/src/simulation-protocol.mjs';

addEventListener('message', async ({data: {bytes, buffer}}) => {
    const reply = new Int32Array(buffer);
    let requestId = 0;
    const request = (operation, first = 0, second = 0) => {
        Atomics.store(reply, 0, 0);
        postMessage({type: 'simulation-request', version: 1, runId: 1,
            requestId: ++requestId, operation, args: [first, second]});
        Atomics.wait(reply, 0, 0);
        if (Atomics.load(reply, 0) !== 1) throw new Error('Circuit rejected the operation');
        return Atomics.load(reply, 1);
    };
    try {
        const {exitCode} = await runCompiledWasm(bytes, {
            simulationHost: {
                pinMode: (pin, mode) => { request(1, pin, SIMULATION_MODES.indexOf(mode)); },
                digitalWrite: (pin, level) => { request(2, pin, level); },
                digitalRead: pin => request(3, pin),
                delay: milliseconds => { request(4, milliseconds); },
                millis: () => request(5),
                digitalToggle: pin => { request(6, pin); }
            },
            onStdout: bytes => postMessage({type: 'output', bytes}),
            onStderr: bytes => postMessage({type: 'output', bytes})
        });
        postMessage({type: 'finished', exitCode});
    } catch (error) {
        postMessage({type: 'error', message: String(error.message).slice(0, 4096)});
    }
}, {once: true});
