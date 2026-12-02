// SPDX-License-Identifier: BSD-3-Clause
import {runCompiledWasm} from '../crispbasic/src/compiled-wasm.mjs';

// Limit the queue as well as the bytes retained by the WASI host. A guest
// can write many one-byte messages without yielding to the Controller.
const MAX_OUTPUT_MESSAGES = 16384;
self.addEventListener('message', async ({data}) => {
    let messages = 0;
    const publish = type => bytes => {
        if (++messages > MAX_OUTPUT_MESSAGES) throw new Error('The application exceeded the Controller output message limit.');
        self.postMessage({type, bytes}, [bytes.buffer]);
    };
    try {
        self.postMessage({type: 'start'});
        const {exitCode} = await runCompiledWasm(data, {
            maxOutputBytes: 1024 * 1024,
            onStdout: publish('stdout'),
            onStderr: publish('stderr')
        });
        self.postMessage({type: 'done', exitCode});
    } catch (error) {
        self.postMessage({type: 'error', message: error.message});
    }
}, {once: true});
