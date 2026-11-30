// SPDX-License-Identifier: BSD-3-Clause
/**
 * Web Worker host for the offline Cowgol compiler. One request at a time;
 * the page terminates the worker to cancel or time out a compile, because a
 * running WebAssembly stage cannot be interrupted from inside.
 *
 * Message in:  {id, bundledBase, gplBase, req: {language, code, target, format}}
 * Message out: {id, response} (the hosted /compile JSON shape) or
 *              {id, error, unavailable: boolean}
 */
import {createCowgolWasmToolchain} from './runtime.js';

let toolchain = null;
let key = null;

const cpmTargets = {
    'z80-cpm': {target: 'cpmz80', toolchain: 'cowgol-cpmz'},
    'i8080-cpm': {target: 'cpm8080', toolchain: 'cowgol-cpm'}
};

async function compileCpm (request, base) {
    const {target, toolchain} = cpmTargets[request.target];
    const url = new URL('../cowgol-cpm/cowgol-cpm.mjs', base).href;
    let compile;
    try {
        ({compileCowgolCpm: compile} = await import(/* webpackIgnore: true */ url));
    } catch (error) {
        return toolchainUnavailable(error);
    }
    try {
        const {com} = await compile(request.code, {target, tpaEnd: 0xd000});
        const data = Array.from(com, byte => String.fromCharCode(byte)).join('');
        return {success: true, base64: btoa(data), bytes: com.length, origin: 0x100,
            artifact_kind: 'executable', language: request.language, toolchain,
            target: request.target, format: request.format};
    } catch (error) {
        const log = error.diagnostics?.map(stage => stage.stderr || stage.stdout).filter(Boolean).join('\n') || '';
        return {success: false, error: log.trim() || error.message, log};
    }
}

function toolchainUnavailable (error) {
    const failure = new Error(`Packaged Cowgol CP/M could not load: ${error.message}`);
    failure.name = 'CowgolWasmUnavailable';
    throw failure;
}
self.onmessage = async ({data}) => {
    const {id, bundledBase, gplBase = null, req} = data || {};
    try {
        if (Object.hasOwn(cpmTargets, req.target)) {
            const response = await compileCpm(req, bundledBase);
            self.postMessage({id, response});
            return;
        }
        const wanted = `${bundledBase}\n${gplBase || ''}`;
        if (!toolchain || key !== wanted) {
            toolchain = createCowgolWasmToolchain({bundledBase, gplBase});
            key = wanted;
        }
        const response = await toolchain.compile(req);
        self.postMessage({id, response});
    } catch (error) {
        self.postMessage({id, error: String(error?.message || error), unavailable: error?.name === 'CowgolWasmUnavailable'});
    }
};
