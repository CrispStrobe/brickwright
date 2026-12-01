// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from './distribution-policy.js';
import {buildWasmArtifact, compilerURL} from './wasm-artifact-build.js';

export const CRISPBASIC_WASM_TARGETS = ['wasm32-wasi', 'wasm32-brickwright'];
export const CRISPBASIC_WASM_RUNS = Object.freeze([
    {target: 'wasm32-wasi', id: 'bw-crispbasic-wasm-build-run', label: 'Build Wasm and run in SDL',
        german: 'Wasm bauen und in SDL ausführen',
        portable: {label: 'Build Wasm and show VDU output', german: 'Wasm bauen und VDU-Ausgabe anzeigen'}},
    {target: 'wasm32-brickwright', id: 'bw-crispbasic-wasm-circuit', label: 'Build Wasm and run on Arduino Uno circuit',
        german: 'Wasm auf Arduino-Uno-Schaltung ausführen'}
]);

export const crispBasicFullSdlAvailable = () =>
    Boolean(globalThis.crossOriginIsolated && typeof SharedArrayBuffer === 'function');

export const crispBasicWasmRunAvailable = route => crispBasicWasmBuildAvailable() &&
    (Boolean(route?.portable) || crispBasicFullSdlAvailable());

export const crispBasicWasmRunLabel = (route, german) =>
    (route.portable && !crispBasicFullSdlAvailable() ? route.portable : route)[german ? 'german' : 'label'];

let endpoint;
try { endpoint = process.env.BW_CRISPBASIC_WASM_ENDPOINT; } catch { /* No compiler configured. */ }

export function crispBasicWasmBuildAvailable () {
    try { return remoteToolchainsAllowed() && Boolean(compilerURL(endpoint)); }
    catch { return false; }
}

const validate = async (bytes, target) => {
    const moduleURL = new URL('static/crispbasic-sdl/compiled-wasm.mjs', document.baseURI).href;
    const {inspectCompiledWasmDeclarations} = await import(/* webpackIgnore: true */ moduleURL);
    inspectCompiledWasmDeclarations(bytes, 16 * 1024 * 1024);
    const module = await WebAssembly.compile(bytes);
    if (target === 'wasm32-wasi' && WebAssembly.Module.imports(module).some(item => item.module === 'crispbasic')) {
        throw new Error('The compiler returned a Brickwright GPIO module for the WASI target.');
    }
};

export function buildCrispBasicWasm (source, target, options = {}) {
    return buildWasmArtifact(source, target, {endpointURL: endpoint, validateArtifact: validate, ...options,
        targets: CRISPBASIC_WASM_TARGETS, language: 'BASIC'});
}
