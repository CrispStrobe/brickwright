// SPDX-License-Identifier: BSD-3-Clause
const CACHE = 'brickwright-rendered-thumbnails-v1';
const LIMIT = 384;
const PNG = 'data:image/png;base64,';
const MAX_LENGTH = 256 * 1024;

export const isPartThumbnail = image => {
    if (typeof image !== 'string' || image.length > MAX_LENGTH || !image.startsWith(PNG + 'iVBORw0KGgo')) return false;
    const base64 = image.slice(PNG.length);
    return base64.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(base64);
};
let pendingWrites = Promise.resolve();

const requestKey = key => new URL(`/__brickwright-rendered-thumbnails/${encodeURIComponent(key)}`, location.href).href;
const open = () => globalThis.caches?.open(CACHE);

export const readPartThumbnail = async key => {
    try {
        const cache = await open();
        if (!cache) return null;
        const image = await (await cache.match(requestKey(key)))?.text();
        return isPartThumbnail(image) ? image : null;
    } catch {
        return null;
    }
};

export const writePartThumbnail = (key, image) => {
    if (!isPartThumbnail(image) || !globalThis.caches) return;
    pendingWrites = pendingWrites.then(async () => {
        const cache = await open();
        await cache.put(requestKey(key), new Response(image));
        const keys = await cache.keys();
        for (const old of keys.slice(0, Math.max(0, keys.length - LIMIT))) await cache.delete(old);
    }).catch(() => {});
    return pendingWrites;
};
