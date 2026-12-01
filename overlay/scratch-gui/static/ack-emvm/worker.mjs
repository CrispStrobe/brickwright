// SPDX-License-Identifier: BSD-3-Clause
import {executeEmvm} from './runtime.mjs';

self.onmessage = async ({data}) => {
    try {
        const response = await fetch(new URL('./emvm.wasm', import.meta.url));
        if (!response.ok) throw new Error(`EMVM runtime failed to load (HTTP ${response.status}).`);
        const module = await WebAssembly.compile(await response.arrayBuffer());
        const status = await executeEmvm(module, data, bytes => self.postMessage({type: 'output', bytes}, [bytes.buffer]));
        self.postMessage({type: 'done', status});
    } catch (error) {
        self.postMessage({type: 'error', message: error.message});
    }
};
