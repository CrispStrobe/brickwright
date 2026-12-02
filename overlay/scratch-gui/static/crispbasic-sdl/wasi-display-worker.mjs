// SPDX-License-Identifier: BSD-3-Clause
import {runCompiledWasm} from '../crispbasic/src/compiled-wasm.mjs';

const MAX_OUTPUT_MESSAGES = 16384;
const MAX_OUTPUT_BYTES = 1024 * 1024;

async function runCowgol (bytes, publish) {
    const module = await WebAssembly.compile(bytes);
    if (!WebAssembly.Module.imports(module).some(entry => entry.module === 'brickwright')) {
        return runCompiledWasm(bytes, wasiOutput(publish));
    }
    const [{runCowgolWasm}, {assertCowgolMemory}, {createCowgolCanvasBindings}] = await Promise.all([
        import('../cowgol-application/application-host.mjs'),
        import('../cowgol-application/memory.mjs'),
        import('../cowgol-application/canvas-bindings.mjs')
    ]);
    assertCowgolMemory(bytes);
    const encoder = new TextEncoder();
    const print = value => {
        publish({type: 'stdout', bytes: encoder.encode(String(value) + '\n')});
    };
    const drawings = createCowgolCanvasBindings((operation, args) => publish({type: 'draw', operation, args}));
    const brickwright = {...drawings, print_text: print, print_number: print};
    for (const entry of WebAssembly.Module.imports(module)) {
        if (entry.module === 'brickwright' && !Object.hasOwn(brickwright, entry.name.slice('cowgol_bw_'.length))) {
            throw new Error('This Cowgol file requires a Circuit or timing callback. Choose a canvas-only Wasm application.');
        }
    }
    const result = await runCowgolWasm(module, {
        brickwright, maxCallbackCalls: MAX_OUTPUT_MESSAGES, maxOutputBytes: MAX_OUTPUT_BYTES
    });
    publish({type: 'stdout', bytes: result.stdout});
    publish({type: 'stderr', bytes: result.stderr});
    return {exitCode: result.status};
}

function wasiOutput (publish) {
    const output = type => bytes => publish({type, bytes});
    return {maxOutputBytes: MAX_OUTPUT_BYTES, onStdout: output('stdout'), onStderr: output('stderr')};
}

// Bound the queue as well as the bytes retained by the WASI host. A guest
// can write many one-byte messages without yielding to the Controller.
self.addEventListener('message', async ({data}) => {
    let messages = 0;
    const publish = packet => {
        if (++messages > MAX_OUTPUT_MESSAGES) throw new Error('The application exceeded the Controller output message limit.');
        self.postMessage(packet, packet.bytes ? [packet.bytes.buffer] : []);
    };
    try {
        self.postMessage({type: 'start'});
        const {exitCode} = data instanceof Uint8Array ? await runCompiledWasm(data, wasiOutput(publish)) :
            await runCowgol(data.application, publish);
        self.postMessage({type: 'done', exitCode});
    } catch (error) {
        self.postMessage({type: 'error', message: error.message});
    }
}, {once: true});
