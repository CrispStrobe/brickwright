// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from './distribution-policy.js';

export const CRISPBASIC_WASM_TARGETS = ['wasm32-wasi', 'wasm32-brickwright'];
export const CRISPBASIC_WASM_RUNS = Object.freeze([
    {target: 'wasm32-wasi', id: 'bw-crispbasic-wasm-build-run', label: 'Build Wasm and run in SDL',
        german: 'Wasm bauen und in SDL ausführen'},
    {target: 'wasm32-brickwright', id: 'bw-crispbasic-wasm-circuit', label: 'Build Wasm and run on Arduino Uno circuit',
        german: 'Wasm auf Arduino-Uno-Schaltung ausführen'}
]);

export const crispBasicWasmRunAvailable = () => crispBasicWasmBuildAvailable() &&
    globalThis.crossOriginIsolated && typeof SharedArrayBuffer === 'function';

const MAX_ARTIFACT_BYTES = 2 * 1024 * 1024;
const MAX_SOURCE_BYTES = 128 * 1024;
let endpoint;
try { endpoint = process.env.BW_CRISPBASIC_WASM_ENDPOINT; } catch { /* No compiler configured. */ }

function compilerURL (value) {
    if (!value) return null;
    const url = new URL(value);
    if (url.username || url.password || url.protocol !== 'https:' &&
        !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) {
        throw new Error('The CrispBASIC Wasm compiler URL must use HTTPS or local loopback.');
    }
    return url.href;
}

export function crispBasicWasmBuildAvailable () {
    try { return remoteToolchainsAllowed() && Boolean(compilerURL(endpoint)); }
    catch { return false; }
}

const sha256 = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)),
    byte => byte.toString(16).padStart(2, '0')).join('');

async function readBounded (response, limit) {
    const reader = response.body?.getReader();
    if (!reader) throw new Error('The Wasm compiler returned an empty response.');
    const chunks = [];
    let length = 0;
    try {
        for (;;) {
            const {done, value} = await reader.read();
            if (done) break;
            length += value.length;
            if (length > limit) {
                await reader.cancel();
                throw new Error('The Wasm compiler response exceeded its size limit.');
            }
            chunks.push(value);
        }
    } finally { reader.releaseLock(); }
    const result = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
        result.set(chunk, offset);
        offset += chunk.length;
    }
    return result;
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

export async function buildCrispBasicWasm (source, target, {signal, endpointURL = endpoint,
    fetcher = globalThis.fetch, validateArtifact = validate} = {}) {
    if (!remoteToolchainsAllowed()) throw new Error('Remote toolchains are disabled.');
    const url = compilerURL(endpointURL);
    if (!url || !CRISPBASIC_WASM_TARGETS.includes(target)) throw new Error('The CrispBASIC Wasm target is unavailable.');
    if (typeof source !== 'string' || !source.trim()) throw new Error('Write a BASIC program first.');
    const text = new TextEncoder().encode(source);
    if (text.length > MAX_SOURCE_BYTES) throw new Error('BASIC source exceeds 128 KiB.');
    const deadline = AbortSignal.timeout(25000);
    signal = signal ? AbortSignal.any([signal, deadline]) : deadline;
    const sourceDigest = await sha256(text);
    const response = await fetcher(url, {method: 'POST', signal, credentials: 'omit', redirect: 'error',
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify({source, target})});
    if (!response.ok) {
        let detail;
        try { detail = JSON.parse(new TextDecoder().decode(await readBounded(response, 4096))).error; }
        catch { /* A proxy can return a non-JSON response. */ }
        throw new Error(typeof detail === 'string' ? detail : `Wasm build failed (HTTP ${response.status}).`);
    }
    if (response.headers.get('Content-Type')?.split(';')[0] !== 'application/wasm' ||
        response.headers.get('X-Wasm-Target') !== target || response.headers.get('X-Source-SHA256') !== sourceDigest) {
        throw new Error('The Wasm compiler response did not match this source and target.');
    }
    const bytes = await readBounded(response, MAX_ARTIFACT_BYTES);
    const digest = await sha256(bytes);
    if (response.headers.get('X-Artifact-SHA256') !== digest) throw new Error('Wasm artifact SHA-256 mismatch.');
    await validateArtifact(bytes, target);
    signal?.throwIfAborted();
    return {bytes, target, sha256: digest};
}
