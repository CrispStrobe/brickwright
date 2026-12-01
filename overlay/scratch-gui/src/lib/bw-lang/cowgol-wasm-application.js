// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';
import {buildWasmArtifact, compilerURL} from '../wasm-artifact-build.js';

export const COWGOL_APPLICATION_TARGETS = ['wasm32-wasi', 'wasm32-brickwright'];
export const COWGOL_APPLICATION_RUNS = Object.freeze([
    {target: 'wasm32-wasi', id: 'bw-cowgol-build-wasm-run', label: 'Cowgol · WASI console',
        german: 'Cowgol · WASI-Konsole'},
    {target: 'wasm32-brickwright', id: 'bw-cowgol-build-wasm-brickwright-run',
        label: 'Cowgol · Brickwright Wasm console', german: 'Cowgol · Brickwright-Wasm-Konsole'}
]);
let endpoint;
try { endpoint = process.env.BW_COWGOL_WASM_ENDPOINT; } catch { /* No compiler configured. */ }

export function cowgolWasmBuildAvailable () {
    try { return remoteToolchainsAllowed() && Boolean(compilerURL(endpoint)); }
    catch { return false; }
}

const validate = async (bytes, target) => {
    const url = new URL('static/cowgol-application/memory.mjs', document.baseURI).href;
    const {assertCowgolMemory} = await import(/* webpackIgnore: true */ url);
    assertCowgolMemory(bytes);
    const module = await WebAssembly.compile(bytes);
    const exports = WebAssembly.Module.exports(module);
    if (!exports.some(item => item.kind === 'function' && item.name === '_start') ||
        !exports.some(item => item.kind === 'memory' && item.name === 'memory')) {
        throw new Error('The compiler did not return a Cowgol command module.');
    }
    const imports = WebAssembly.Module.imports(module);
    if (imports.some(item => item.kind !== 'function' || (item.module !== 'wasi_snapshot_preview1' &&
        (target === 'wasm32-wasi' || item.module !== 'brickwright')))) {
        throw new Error('The compiled Cowgol application uses an unexpected host ABI.');
    }
};

export function buildCowgolApplication (source, target, options = {}) {
    return buildWasmArtifact(source, target, {endpointURL: endpoint, validateArtifact: validate, ...options,
        targets: COWGOL_APPLICATION_TARGETS, language: 'Cowgol'});
}
