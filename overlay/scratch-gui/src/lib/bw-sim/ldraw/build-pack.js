// SPDX-License-Identifier: BSD-3-Clause
import {fetchLDrawClosure, vendoredFiles} from './ldraw-fetch.js';

/** Build needs the vendored palette ready for synchronous drag-to-place. Load its files together. */
export const fetchBuildLDraw = async (parts, {fetchImpl = globalThis.fetch, Decompress = globalThis.DecompressionStream} = {}) => {
    let files;
    if (typeof Decompress === 'function') {
        try {
            const response = await fetchImpl(`static/sim-lab/robot-build-ldraw.pack?v=${encodeURIComponent(process.env.BW_VERSION || 'local')}`);
            if (response.ok && response.body) {
                const data = await new Response(response.body.pipeThrough(new Decompress('gzip'))).json();
                if (Array.isArray(data) && data.every(entry => Array.isArray(entry) && entry.length === 2 &&
                    typeof entry[0] === 'string' && typeof entry[1] === 'string')) {
                    const packed = new Map(data);
                    if (packed.size === data.length) files = packed;
                }
            }
        } catch {
            // Older hosts and partial distributions still have the original individual files.
        }
    }
    const read = files ? url => {
        const text = files.get(url.slice('static/'.length));
        return url.startsWith('static/') && typeof text === 'string' ? new Response(text) : fetchImpl(url);
    } : fetchImpl;
    if (files) {
        // Read the lock through the same source as the geometry, even after the
        // remote catalogue has installed its own default fallback.
        const packed = await fetchLDrawClosure(parts, {fetchImpl: read, withConfig: true, local: vendoredFiles({fetchImpl: read})});
        if (!packed.missing.length) return packed;
    }
    return fetchLDrawClosure(parts, {fetchImpl, withConfig: true, local: vendoredFiles({fetchImpl})});
};
