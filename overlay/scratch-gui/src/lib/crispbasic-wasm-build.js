// SPDX-License-Identifier: BSD-3-Clause
import {forgetCheckpointArtifact, getCheckpointArtifact, putCheckpointArtifact} from './crispbasic-checkpoint-cache.js';
import {remoteToolchainsAllowed} from './distribution-policy.js';

export const CRISPBASIC_WASM_TARGETS = ['wasm32-wasi', 'wasm32-brickwright'];

// Run routes for a built artifact. WASI runs in Controller Widgets (full SDL
// when the page is cross-origin isolated, the WASI display otherwise). The
// Brickwright I/O ABI drives a loaded Arduino Uno circuit and needs isolation
// for its synchronous pin replies.
const RUN_LABELS = {
    en: {run: 'Build Wasm and run', circuit: 'Build Wasm and run on Arduino Uno circuit'},
    de: {run: 'Wasm bauen und ausführen', circuit: 'Wasm auf Arduino-Uno-Schaltung ausführen'}
};
export const CRISPBASIC_WASM_RUNS = Object.freeze([
    {target: 'wasm32-wasi', id: 'bw-crispbasic-wasm-build-run', label: RUN_LABELS.en.run,
        german: RUN_LABELS.de.run, kind: 'browser', isolated: false,
        execution: 'Compile WASI and run with SDL or the VDU canvas in Controller',
        requirement: 'Configured CrispBASIC Wasm compiler and toolchain access'},
    {target: 'wasm32-wasi', id: 'bw-crispbasic-wasm-arcade', label: 'Build Wasm and run with Arcade controls',
        german: 'Wasm bauen und mit Arcade-Tasten ausführen', kind: 'browser', isolated: true, arcade: true,
        execution: 'Compile WASI and run with the SDL D-pad and A/B controls in Controller',
        requirement: 'Configured CrispBASIC Wasm compiler, toolchain access and isolated preview'},
    {target: 'wasm32-brickwright', id: 'bw-crispbasic-wasm-circuit', label: RUN_LABELS.en.circuit,
        german: RUN_LABELS.de.circuit, kind: 'simulator', isolated: true,
        execution: 'Run the compiled program against the Arduino Uno circuit',
        requirement: 'Configured CrispBASIC Wasm compiler, isolated preview and a circuit with one Arduino Uno'}
]);
export const CRISPBASIC_WASM_EXPORTS = Object.freeze(CRISPBASIC_WASM_TARGETS.map(target => ({
    target, id: 'bw-crispbasic-build-' + target, kind: 'build', runnable: false,
    label: target === 'wasm32-wasi' ? 'Wasm · WASI' : 'Wasm · Brickwright I/O',
    execution: 'Download the compiled Wasm program',
    requirement: 'Configured CrispBASIC Wasm compiler and toolchain access'
})));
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

export function crispBasicWasmBuildAvailable (toolchains = remoteToolchainsAllowed()) {
    try { return toolchains && Boolean(compilerURL(endpoint)); }
    catch { return false; }
}

// Both Electron ABIs park the worker for keyboard and debugger replies.
// Refuse the build before sending editor text if that transport cannot run.
const electronTransportAvailable = () => typeof SharedArrayBuffer === 'function' &&
    typeof Atomics === 'object' && typeof Atomics.wait === 'function' &&
    (globalThis.crossOriginIsolated === true ||
        (typeof window === 'undefined' && globalThis.crossOriginIsolated === undefined));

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

// Import modules a CrispBASIC artifact may declare: WASI for the console
// target, plus the typed GPIO ABI for Brickwright I/O.
const ALLOWED_IMPORTS = {
    'wasm32-wasi': new Set(['wasi_snapshot_preview1']),
    'wasm32-brickwright': new Set(['wasi_snapshot_preview1', 'crispbasic'])
};

// Electron has a guest processor and a display, with no attached GPIO
// circuit on either target. The worker verifies exact signatures on load.
const electronImports = new Set(['alloc', 'load', 'store', 'emit', 'call']);
const electronImport = (item, debug) => item.kind === 'function' && (
    item.module === 'wasi_snapshot_preview1' ||
    (debug && item.module === 'crispbasic_debug' && ['probe', 'read_command', 'write'].includes(item.name)) ||
    (item.module === 'crispbasic_6502' && electronImports.has(item.name)) ||
    (item.module === 'crispbasic_graphics' && item.name === 'request')
);

const validate = async (bytes, target, assembler, debug) => {
    if (bytes.length < 8 || !WebAssembly.validate(bytes)) throw new Error('The compiler returned an invalid Wasm module.');
    const module = await WebAssembly.compile(bytes);
    const imports = WebAssembly.Module.imports(module);
    if (debug && !['probe', 'read_command', 'write'].every(name =>
        imports.filter(item => item.module === 'crispbasic_debug' && item.name === name).length === 1)) {
        throw new Error('The compiler did not return a mixed BASIC debug module.');
    }
    // Only the compiled graphics request function is provided by the SDL /
    // Electron display (compiled Starter editions use it without an assembler).
    // The ABI, signature and memory are validated by the worker.
    const graphicsRequest = item => item.module === 'crispbasic_graphics' && item.name === 'request' &&
        item.kind === 'function';
    const foreign = imports.find(item =>
        assembler ? !electronImport(item, debug) : !ALLOWED_IMPORTS[target].has(item.module) && !graphicsRequest(item));
    if (foreign) {
        throw new Error(target === 'wasm32-wasi' && foreign.module === 'crispbasic' ?
            'The compiler returned a Brickwright GPIO module for the WASI target.' :
            `The Wasm artifact imports an unsupported module: ${foreign.module}.`);
    }
    if (!WebAssembly.Module.exports(module).some(item => item.name === '_start' && item.kind === 'function')) {
        throw new Error('The Wasm artifact has no _start entry point.');
    }
};

// The serialized replay contains the history of instruction edits. The
// session recovers the original listing before asking for its module.
// No project-supplied bytes, URL or storage key enter the worker.
const fingerprint = fields => sha256(new TextEncoder().encode(JSON.stringify(fields)));
const checkpointKey = (url, target, history) =>
    fingerprint(['bw-electron-1', url, target, 'nmos6502', 'mixed-1', history]);

export async function forgetCrispBasicCheckpoint (target, history, endpointURL = endpoint) {
    try {
        const url = compilerURL(endpointURL);
        if (url && history) return forgetCheckpointArtifact(await checkpointKey(url, target, history));
    } catch { /* An unconfigured editor can still discard the recording. */ }
}

function checkpointBuild (url, target, sourceDigest, compiler, bytes, digest) {
    const original = bytes.slice();
    return {target, bytes, sha256: digest, async saveForCheckpoint (history) {
        if (typeof history !== 'string' || !history) return;
        const key = await checkpointKey(url, target, history);
        const binding = await fingerprint([key, sourceDigest, compiler, digest]);
        return putCheckpointArtifact(key, {bytes: original, sha256: digest, compiler, binding});
    }};
}

export async function buildCrispBasicWasm (source, target, {signal, endpointURL = endpoint, assembler, debug = false,
    checkpoint, fetcher = globalThis.fetch, validateArtifact = validate} = {}) {
    if (!remoteToolchainsAllowed()) throw new Error('Remote toolchains are disabled.');
    const url = compilerURL(endpointURL);
    if (!url || !CRISPBASIC_WASM_TARGETS.includes(target)) throw new Error('The CrispBASIC Wasm target is unavailable.');
    if (assembler !== undefined && assembler !== 'nmos6502') throw new Error('Unsupported Wasm assembler.');
    if (typeof debug !== 'boolean' || (debug && !assembler)) throw new Error('Mixed debugging needs the Electron assembler.');
    if (assembler && !electronTransportAvailable()) {
        throw new Error('Compiled Electron needs cross-origin isolation and SharedArrayBuffer.');
    }
    if (typeof source !== 'string' || !source.trim()) throw new Error('Write a BASIC program first.');
    const text = new TextEncoder().encode(source);
    if (text.length > MAX_SOURCE_BYTES) throw new Error('BASIC source exceeds 128 KiB.');
    const deadline = AbortSignal.timeout(25000);
    signal = signal ? AbortSignal.any([signal, deadline]) : deadline;
    const sourceDigest = await sha256(text);
    signal.throwIfAborted();
    const cacheable = debug && assembler === 'nmos6502' && validateArtifact === validate;
    if (cacheable && typeof checkpoint === 'string' && checkpoint) {
        const key = await checkpointKey(url, target, checkpoint);
        const cached = await getCheckpointArtifact(key);
        if (cached) {
            const {bytes, compiler, binding} = cached;
            const digest = await sha256(bytes);
            if (digest === cached.sha256 && binding === await fingerprint([key, sourceDigest, compiler, digest])) {
                try {
                    await validate(bytes, target, assembler, debug);
                    signal.throwIfAborted();
                    return checkpointBuild(url, target, sourceDigest, compiler, bytes, digest);
                } catch {
                    signal.throwIfAborted();
                    await forgetCheckpointArtifact(key);
                }
            }
        }
        signal.throwIfAborted();
        if (globalThis.navigator?.onLine === false) {
            throw new Error('No matching local build. Reconnect to the compiler to restore this checkpoint.');
        }
    }
    const response = await fetcher(url, {method: 'POST', signal, credentials: 'omit', redirect: 'error',
        headers: {'Content-Type': 'application/json'}, body: JSON.stringify({source, target, assembler, ...(debug && {debug})})});
    if (!response.ok) {
        let detail;
        try { detail = JSON.parse(new TextDecoder().decode(await readBounded(response, 4096))).error; }
        catch { /* A proxy can return a non-JSON response. */ }
        throw new Error(typeof detail === 'string' ? detail : `Wasm build failed (HTTP ${response.status}).`);
    }
    if (response.headers.get('Content-Type')?.split(';')[0] !== 'application/wasm' ||
        response.headers.get('X-Wasm-Target') !== target || response.headers.get('X-Source-SHA256') !== sourceDigest ||
        response.headers.get('X-Wasm-Debug') !== (debug ? 'mixed-1' : null) ||
        response.headers.get('X-Wasm-Assembler') !== (assembler ?? null)) {
        throw new Error('The Wasm compiler response did not match this source, target and assembler.');
    }
    const bytes = await readBounded(response, MAX_ARTIFACT_BYTES);
    const digest = await sha256(bytes);
    if (response.headers.get('X-Artifact-SHA256') !== digest) throw new Error('Wasm artifact SHA-256 mismatch.');
    await validateArtifact(bytes, target, assembler, debug);
    signal?.throwIfAborted();
    const compiler = response.headers.get('X-CrispBASIC-Revision');
    if (cacheable && /^[a-f0-9]{40}$/i.test(compiler)) {
        return checkpointBuild(url, target, sourceDigest, compiler, bytes, digest);
    }
    return {bytes, target, sha256: digest};
}

export const crispBasicWasmRunAvailable = (route = CRISPBASIC_WASM_RUNS[0], {remoteToolchains,
    isolatedSdl = globalThis.crossOriginIsolated === true && typeof SharedArrayBuffer === 'function'} = {}) =>
    crispBasicWasmBuildAvailable(remoteToolchains) && (!route.isolated || isolatedSdl);
