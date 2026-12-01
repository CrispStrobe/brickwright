// SPDX-License-Identifier: BSD-3-Clause
import createModule from './stage-em-int.mjs';
import {executeEm22} from './runtime.mjs';

self.onmessage = async ({data}) => {
    let outputLimited = false;
    const fail = error => self.postMessage({type: 'error', message: error.message});
    try {
        const response = await fetch(new URL('./stage-em-int.wasm', import.meta.url));
        if (!response.ok) throw new Error(`EM22 runtime failed to load (HTTP ${response.status}).`);
        const binary = new Uint8Array(await response.arrayBuffer());
        const status = await executeEm22(createModule, binary, data,
            bytes => self.postMessage({type: 'output', bytes}, [bytes.buffer]),
            error => {
                outputLimited = true;
                fail(error);
            });
        self.postMessage({type: 'done', status});
    } catch (error) {
        if (!outputLimited) fail(error);
    }
};
