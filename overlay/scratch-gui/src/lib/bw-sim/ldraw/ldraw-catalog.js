// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The whole LDraw.org Parts Library, read on demand: the Robot Lab vendors only the
// parts its palette ships (static/ldraw/, scripts/sync-ldraw-parts.mjs); any other of
// the ~23,700 catalogue parts is fetched from the ldraw-stl mirror when a learner adds
// it (the palette's "+", part-meta/catalog-parts.js).
//
// The mirror (https://github.com/CrispStrobe/ldraw-stl, scripts/build-library.mjs) is
// the CC BY files of the official complete.zip, unmodified: one zip cut into chunks,
// with an index of where each file's compressed bytes are (files.json), the catalogue
// (catalog.json: number, title, category, keywords, type) and manifest.json (source
// complete.zip, its sha256 and date). A file is one HTTP range request on a chunk,
// inflated here; a server that ignores Range gets each chunk fetched once instead.
// GitHub Pages answers cross-origin GETs with Access-Control-Allow-Origin: *, and a
// single-range Range header needs no preflight.

export const LDRAW_CATALOG_BASE = 'https://crispstrobe.github.io/ldraw-stl/library/';

/** Inflates raw deflate bytes in a browser (DecompressionStream); node --test passes zlib's. */
export const browserInflateRaw = async bytes => {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
};

const concat = parts => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let o = 0;
    for (const p of parts) {
        out.set(p, o);
        o += p.length;
    }
    return out;
};

/**
 * @param {object} [options]
 * @param {string} [options.base] the mirror's library/ URL (with the trailing slash)
 * @param {typeof fetch} [options.fetchImpl]
 * @param {(bytes: Uint8Array) => Promise<Uint8Array>|Uint8Array} [options.inflateRaw]
 * @returns {Promise<{manifest: object, tag: string, has: (path: string) => boolean,
 *          read: (path: string) => Promise<string>, catalog: () => Promise<object[]>, fetched: () => string[]}>}
 *          paths are library-relative and lower case ('parts/3001.dat', 'p/stud.dat');
 *          catalog() lists {part: '3001.dat', title, category, keywords, type}
 */
export const openLDrawCatalog = async ({base = LDRAW_CATALOG_BASE, fetchImpl = globalThis.fetch, inflateRaw = browserInflateRaw} = {}) => {
    const json = async file => {
        const response = await fetchImpl(`${base}${file}`);
        if (!response.ok) throw new Error(`LDraw catalogue ${file}: HTTP ${response.status}`);
        return response.json();
    };
    const [manifest, files] = await Promise.all([json('manifest.json'), json('files.json')]);
    const {chunkSize, chunks, source, zip} = manifest || {};
    if (typeof source?.date !== 'string' || typeof zip?.sha256 !== 'string') {
        throw new Error('LDraw catalogue: invalid manifest');
    }
    if (!Number.isSafeInteger(chunkSize) || chunkSize <= 0 || !Array.isArray(chunks) ||
        chunks.some(chunk => !chunk || typeof chunk.file !== 'string' || !chunk.file ||
            !Number.isSafeInteger(chunk.size) || chunk.size <= 0 || chunk.size > chunkSize) ||
        chunks.slice(0, -1).some(chunk => chunk.size !== chunkSize)) {
        throw new Error('LDraw catalogue: invalid chunk layout');
    }
    const archiveSize = chunks.reduce((total, chunk) => total + chunk.size, 0);
    if (!Number.isSafeInteger(archiveSize) || (zip.bytes !== undefined && zip.bytes !== archiveSize) ||
        !files || typeof files !== 'object' || Array.isArray(files)) {
        throw new Error('LDraw catalogue: invalid file index');
    }

    const whole = new Map();
    const texts = new Map();
    const fetched = new Set();
    let ranges = null; // Discover support with one initial request, even when a model opens many parts.
    let probe = null;
    let catalog = null;

    const cached = (cache, key, load) => {
        if (!cache.has(key)) {
            cache.set(key, Promise.resolve().then(load).catch(error => {
                cache.delete(key);
                throw error;
            }));
        }
        return cache.get(key);
    };

    const readWhole = async (c, response) => {
        const {file, size} = chunks[c];
        if (!response.ok) throw new Error(`LDraw catalogue ${file}: HTTP ${response.status}`);
        const data = new Uint8Array(await response.arrayBuffer());
        if (data.length !== size) throw new Error(`LDraw catalogue ${file}: expected ${size} chunk bytes, got ${data.length}`);
        return data;
    };
    const wholeChunk = c => cached(whole, c, async () => readWhole(c, await fetchImpl(`${base}${chunks[c].file}`)));

    const requestSlice = async (c, start, end) => {
        const {file, size} = chunks[c];
        const response = await fetchImpl(`${base}${file}`, {headers: {Range: `bytes=${start}-${end - 1}`}});
        if (response.status === 206) {
            const range = response.headers?.get?.('Content-Range');
            const bounds = range && /^bytes (\d+)-(\d+)\/(\d+|\*)$/i.exec(range);
            const validRange = !range || (bounds && Number(bounds[1]) === start && Number(bounds[2]) === end - 1 &&
                (bounds[3] === '*' || Number(bounds[3]) === size));
            const data = new Uint8Array(await response.arrayBuffer());
            if (data.length !== end - start || !validRange) {
                throw new Error(`LDraw catalogue ${file}: invalid range response for bytes ${start}-${end - 1}`);
            }
            if (ranges === null) ranges = true;
            return data;
        }
        if (response.status !== 200 || !response.ok) throw new Error(`LDraw catalogue ${file}: HTTP ${response.status}`);
        ranges = false;
        // The 200 response already has the whole chunk. Share its pending body read too.
        return (await cached(whole, c, () => readWhole(c, response))).subarray(start, end);
    };
    const slice = async (c, start, end) => {
        if (ranges === false || whole.has(c)) return (await wholeChunk(c)).subarray(start, end);
        if (ranges === true) return requestSlice(c, start, end);
        if (probe) {
            // An unrelated read should still get its own chance after a failed probe.
            await probe.catch(() => {});
            return slice(c, start, end);
        }
        probe = requestSlice(c, start, end).finally(() => { probe = null; });
        return probe;
    };
    const bytes = async (start, end) => {
        if (start === end) return new Uint8Array();
        const parts = [];
        for (let c = Math.floor(start / chunkSize); c * chunkSize < end; c++) {
            parts.push(await slice(c, Math.max(start, c * chunkSize) - c * chunkSize, Math.min(end, (c + 1) * chunkSize) - c * chunkSize));
        }
        return parts.length === 1 ? parts[0] : concat(parts);
    };
    const has = path => Object.hasOwn(files, path);
    const read = path => cached(texts, path, async () => {
        if (!has(path)) throw new Error(`LDraw catalogue: no ${path}`);
        const entry = files[path];
        const [start, compressedSize, size, method] = Array.isArray(entry) ? entry : [];
        if (![start, compressedSize, size].every(value => Number.isSafeInteger(value) && value >= 0) ||
            start > archiveSize || compressedSize > archiveSize - start) {
            throw new Error(`LDraw catalogue ${path}: invalid file bounds`);
        }
        if (method !== 0 && method !== 8) throw new Error(`LDraw catalogue ${path}: unsupported compression method ${method}`);
        if (method === 0 && compressedSize !== size) throw new Error(`LDraw catalogue ${path}: invalid stored file size`);
        const compressed = await bytes(start, start + compressedSize);
        const data = method === 8 ? await inflateRaw(compressed) : compressed;
        if (data.length !== size) throw new Error(`LDraw catalogue ${path}: expected ${size} decoded bytes, got ${data.length}`);
        fetched.add(path);
        return new TextDecoder().decode(data);
    });
    return {
        manifest,
        /** Names this library build (a stored part remembers which one it was derived from). */
        tag: `${source.date}/${zip.sha256.slice(0, 12)}`,
        has,
        read,
        catalog: () => {
            if (!catalog) {
                catalog = json('catalog.json').then(({parts}) => {
                    if (!Array.isArray(parts) || parts.some(row => !Array.isArray(row) || typeof row[0] !== 'string' || !row[0])) {
                        throw new Error('LDraw catalogue: invalid part list');
                    }
                    return parts.map(([name, title, category, keywords, type]) =>
                        ({part: `${name}.dat`, title, category, keywords, type}));
                }).catch(error => {
                    catalog = null;
                    throw error;
                });
            }
            return catalog;
        },
        /** The library paths read so far (their attribution is in each file's header). */
        fetched: () => [...fetched]
    };
};
