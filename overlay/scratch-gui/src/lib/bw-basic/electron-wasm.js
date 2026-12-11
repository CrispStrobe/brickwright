// SPDX-License-Identifier: BSD-3-Clause
// The picker supplies an entry from the build-time catalogue. No executable
// URL, digest or permission to run comes from the BASIC text or project.
async function verify (bytes, length, expected) {
    if (bytes.length !== length) throw new Error('Incorrect Electron asset length.');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if (Array.from(hash, b => b.toString(16).padStart(2, '0')).join('') !== expected) {
        throw new Error('Electron asset failed verification.');
    }
    return bytes;
}

async function readAsset (response, length, expected) {
    if (!response.ok) throw new Error('Could not load the compiled Electron edition.');
    const bytes = new Uint8Array(length);
    const reader = response.body.getReader();
    let offset = 0;
    try {
        for (;;) {
            const {done, value} = await reader.read();
            if (done) break;
            if (value.length > length - offset) {
                await reader.cancel();
                throw new Error('Oversized Electron asset.');
            }
            bytes.set(value, offset);
            offset += value.length;
        }
    } finally {
        reader.releaseLock();
    }
    return verify(bytes.subarray(0, offset), length, expected);
}

export function verifyApplication (entry, bytes) {
    return verify(bytes, entry.bytes, entry.sha256);
}

// File-aware PicoBB editions are staged with the CrispBASIC package.
// The other activities and INTRO continue to use the Wasm source texts.
export async function loadElectronSource (entry, {base = document.baseURI, fetcher = fetch, signal, picoSources} = {}) {
    const timeout = AbortSignal.timeout(20000);
    const record = picoSources?.[entry.source];
    const folder = record ? 'static/crispbasic/electron-pico/' : 'static/electron-wasm/';
    const url = new URL(entry.source, new URL(folder, base));
    const response = await fetcher(url, {redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout});
    const {sourceBytes, sourceSha256} = record || entry;
    const bytes = await readAsset(response, sourceBytes, sourceSha256);
    return new TextDecoder('utf-8', {fatal: true}).decode(bytes);
}

export async function loadElectronWasm (entry, {base = document.baseURI, fetcher = fetch, signal} = {}) {
    const timeout = AbortSignal.timeout(20000);
    const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const folder = new URL('static/electron-wasm/', base);
    const read = (name, length, digest) => fetcher(new URL(name, folder), {
        redirect: 'error', signal: requestSignal
    }).then(response => readAsset(response, length, digest));
    const [listing, packed] = await Promise.all([
        read(entry.source, entry.sourceBytes, entry.sourceSha256),
        read(entry.module, entry.gzipBytes, entry.gzipSha256)
    ]);
    // Authenticate the compressed bytes before inflating. Check the exact
    // executable as well, independent of any transport compression.
    const stream = new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
    const application = await readAsset(new Response(stream), entry.bytes, entry.sha256);
    const source = new TextDecoder('utf-8', {fatal: true}).decode(listing);
    return {source, application, filename: entry.source};
}
