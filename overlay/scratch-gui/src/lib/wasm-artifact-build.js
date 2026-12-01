// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from './distribution-policy.js';

const MAX_ARTIFACT_BYTES = 2 * 1024 * 1024;
const MAX_SOURCE_BYTES = 128 * 1024;
export function compilerURL (value) {
    if (!value) return null;
    const url = new URL(value);
    if (url.username || url.password || url.protocol !== 'https:' &&
        !(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) {
        throw new Error('The Wasm compiler URL must use HTTPS or local loopback.');
    }
    return url.href;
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

export async function buildWasmArtifact (source, target, {signal, endpointURL, targets, language,
    fetcher = globalThis.fetch, validateArtifact} = {}) {
    if (!remoteToolchainsAllowed()) throw new Error('Remote toolchains are disabled.');
    const url = compilerURL(endpointURL);
    if (!url || !targets.includes(target)) throw new Error(`The ${language} Wasm target is unavailable.`);
    if (typeof source !== 'string' || !source.trim()) throw new Error(`Write a ${language} program first.`);
    const text = new TextEncoder().encode(source);
    if (text.length > MAX_SOURCE_BYTES) throw new Error(`${language} source exceeds 128 KiB.`);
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
