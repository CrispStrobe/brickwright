// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// Loads the LDraw files a model needs from the app's vendored subset
// (static/ldraw/, scripts/sync-ldraw-parts.mjs) into memory, so the
// synchronous geometry reader (ldraw-geometry.js) and the scene builder can
// use them. Same-origin only; the closure is discovered by parsing each file's
// type-1 references, in waves, so a model costs one round trip per nesting
// level rather than one per file.
//
// A part beyond the vendored subset (one added from the LDraw catalogue,
// part-meta/catalog-parts.js) resolves through the fallback (setLDrawFallback):
// the whole library, read file by file from the ldraw-stl mirror (ldraw-catalog.js).
// The vendored file list (ldraw-lock.json) tells us which files are here,
// including primitives, without speculative 404s.

import {visualAssembly} from './visual-assemblies.js';
import {OWNED_PART_FILES} from './owned-parts.js';
import {parseLDraw, refKey, SEARCH_DIRS} from './ldraw-geometry.js';

export const LDRAW_BASE = 'static/ldraw/';

let defaultFallback = null;
/**
 * Where files the vendored subset lacks come from: {library: Promise<catalogue>, local?: Promise<Set<string>>},
 * or null (only the vendored files). sim-lab.js sets it once a learner uses the LDraw catalogue.
 * @param {object|null} fallback
 */
export const setLDrawFallback = fallback => {
    defaultFallback = fallback;
};

/** The vendored files (ldraw-lock.json's list), lower case, for a fallback's `local`. */
export const vendoredFiles = async ({fetchImpl = globalThis.fetch, base = LDRAW_BASE} = {}) => {
    const text = await fetchText(fetchImpl, `${base}ldraw-lock.json`);
    if (text === null) return null;
    try {
        const {files} = JSON.parse(text);
        if (!files || typeof files !== 'object' || Array.isArray(files)) throw new Error('Invalid LDraw lock file');
        return new Set(Object.keys(files).map(refKey));
    } catch (error) {
        fetched.get(fetchImpl).delete(`${base}ldraw-lock.json`);
        throw error;
    }
};

/**
 * A vendored file's text (null when it is not there), fetched once per fetch function: a big model's parts share their
 * primitives (the stud, the pin hole's rings), and each part's closure asked for them again (the 4x4 Off-Roader:
 * 2,266 requests). A failed request is forgotten, so it may be tried again.
 */
const fetched = new WeakMap();
const fetchText = (fetchImpl, url) => {
    if (!fetched.has(fetchImpl)) fetched.set(fetchImpl, new Map());
    const cache = fetched.get(fetchImpl);
    if (!cache.has(url)) {
        const request = Promise.resolve().then(() => fetchImpl(url)).then(response => {
            if (response.ok) return response.text();
            if (response.status !== undefined && response.status !== 404 && response.status !== 410) {
                throw new Error(`LDraw ${url}: HTTP ${response.status}`);
            }
            return null;
        });
        cache.set(url, request);
        request.then(text => { if (text === null) cache.delete(url); }, () => cache.delete(url));
    }
    return cache.get(url);
};

const searchPaths = key => /^(?:parts|p)\//.test(key) ? [key] : SEARCH_DIRS.filter(Boolean).map(dir => dir + key);

const loadClosure = async (parts, {fetchImpl = globalThis.fetch, base = LDRAW_BASE, withConfig = false,
    fallback = defaultFallback, local = fallback?.local} = {}, own = new Map()) => {
    const files = new Map();
    const missing = [];
    const tried = new Set();
    const fromCatalogue = new Set();
    const knownLocal = await Promise.resolve(local ?? vendoredFiles({fetchImpl, base})).catch(() => null);
    const ownOf = path => own.get(path) ?? own.get(path.replace(/^(?:parts\/|p\/)/, ''));
    const read = path => {
        const key = refKey(path);
        return ownOf(key) ?? files.get(key);
    };
    let library;
    const catalogue = () => {
        if (library === undefined) library = Promise.resolve().then(() => fallback?.library).catch(() => null);
        return library;
    };
    // Embedded MPD files take precedence, including when reached through a library part.
    const resolveOne = async key => {
        const candidates = searchPaths(key);
        const embedded = candidates.find(path => ownOf(path) !== undefined);
        if (embedded) return embedded;

        const localName = key.replace(/^parts\//, '');
        if (base === LDRAW_BASE && OWNED_PART_FILES.includes(localName)) {
            const path = 'parts/' + localName;
            if (files.has(path)) return path;
            const text = await fetchText(fetchImpl, 'static/sim-lab/parts/' + localName);
            if (text === null) return null;
            files.set(path, text);
            return path;
        }
        let localError;
        for (const path of candidates) {
            if (files.has(path)) return path;
            if (knownLocal && !knownLocal.has(path)) continue;
            try {
                const text = await fetchText(fetchImpl, `${base}${path}`);
                if (text !== null) {
                    files.set(path, text);
                    return path;
                }
            } catch (error) {
                localError ??= error;
            }
        }
        const lib = fallback ? await catalogue() : null;
        for (const path of lib ? candidates : []) {
            if (!lib.has(path)) continue;
            files.set(path, await lib.read(path));
            fromCatalogue.add(path);
            return path;
        }
        if (localError) throw localError;
        return null;
    };
    let wave = [...new Set(parts.flatMap(name => {
        const key = refKey(name);
        if (searchPaths(key).some(path => ownOf(path) !== undefined)) return [key];
        const prefix = key.startsWith('parts/') ? 'parts/' : '';
        return [key, prefix + visualAssembly(key.slice(prefix.length))];
    }))];
    while (wave.length) {
        wave.forEach(key => tried.add(key));
        const found = await Promise.all(wave.map(resolveOne));
        const next = new Set();
        for (const [index, path] of found.entries()) {
            if (!path) {
                missing.push(wave[index]);
                continue;
            }
            for (const ref of parseLDraw(read(path)).refs) {
                const key = refKey(ref.file);
                if (!tried.has(key)) next.add(key);
            }
        }
        wave = [...next];
    }
    if (withConfig) {
        const text = await fetchText(fetchImpl, `${base}LDConfig.ldr`);
        if (text === null) missing.push('LDConfig.ldr');
        else files.set('ldconfig.ldr', text);
    }
    return {read, files, missing, fromCatalogue: [...fromCatalogue]};
};

/**
 * @param {string[]} parts part file names, e.g. ['45601.dat', '54696p01.dat']
 * @param {object} [options]
 * @param {typeof fetch} [options.fetchImpl]
 * @param {string} [options.base]
 * @param {boolean} [options.withConfig] also load LDConfig.ldr (the colour table), readable as 'LDConfig.ldr'
 * @param {object|null} [options.fallback] the LDraw catalogue for files not vendored (setLDrawFallback's)
 * @param {Promise<Set<string>|null>} [options.local] an index read from the same source as fetchImpl
 * @returns {Promise<{read: (path: string) => string|undefined, files: Map<string, string>, missing: string[], fromCatalogue: string[]}>}
 *          read() takes library-relative paths ('parts/3001.dat', 'p/4-4cyli.dat');
 *          missing lists references found in no search directory; fromCatalogue the paths the fallback supplied
 */
export const fetchLDrawClosure = (parts, options) => loadClosure(parts, options);

/**
 * Fetch a model's visual parts and decoration, following references through its
 * embedded MPD parts and the library. Unused MPD sections need no downloads.
 */
export const fetchModelDrawing = (model, options) => {
    const own = new Map(Object.entries(model.files || {}).map(([name, text]) => [refKey(name), text]));
    const names = [...model.parts.map(p => p.part), ...(model.decor || []).map(d => d.part)];
    return loadClosure(names, options, own);
};
