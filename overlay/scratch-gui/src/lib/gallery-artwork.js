// SPDX-License-Identifier: BSD-3-Clause
const ROOT = 'static/thumbnails/gallery-artwork/';
const empty = Object.freeze({});
const noArtwork = Promise.resolve(empty);
const indexRequests = new Map();

export function galleryArtworkUrl(name) {
    return typeof name === 'string' && /^[0-9a-f]{64}\.(?:png|svg)$/.test(name) ? ROOT + name : undefined;
}

const circuitRecord = record => Array.isArray(record) && record.length === 2 &&
    typeof record[0] === 'string' && record[0].length > 0 && Boolean(galleryArtworkUrl(record[1]));

function artworkRecords(editor, index) {
    if (!index || typeof index !== 'object' || Array.isArray(index)) throw new Error('Invalid gallery artwork index');
    const entries = Object.entries(index);
    const valid = entries.filter(([, record]) => editor === 'robots' ?
        typeof record === 'string' && record.endsWith('.png') && galleryArtworkUrl(record) : circuitRecord(record));
    if (entries.length && !valid.length) throw new Error('Invalid gallery artwork records');
    return Object.freeze(Object.fromEntries(valid.map(([key, record]) => [
        key, Array.isArray(record) ? Object.freeze([...record]) : record
    ])));
}

export function loadGalleryArtwork(editor) {
    if (editor !== 'robots' && editor !== 'circuits') return noArtwork;
    const url = process.env.BW_GALLERY_ARTWORK_INDEXES?.[editor];
    if (!url) return noArtwork;
    const key = `${editor}:${url}`;
    if (!indexRequests.has(key)) {
        const request = Promise.resolve()
            .then(() => fetch(url))
            .then(response => {
                if (!response.ok) throw new Error('Gallery artwork unavailable');
                return response.json();
            })
            .then(index => artworkRecords(editor, index))
            .catch(() => {
                indexRequests.delete(key);
                return empty;
            });
        indexRequests.set(key, request);
    }
    return indexRequests.get(key);
}

export function circuitExamplesWithArtwork(examples, records) {
    if (!records) return examples;
    let any = false;
    const decorated = examples.map(example => {
        if (!Object.prototype.hasOwnProperty.call(records, example.id)) return example;
        const record = records[example.id];
        const artworkUrl = circuitRecord(record) && record[0] === (example.artworkSource || example.files?.circuit) &&
            galleryArtworkUrl(record[1]);
        if (!artworkUrl || example.artworkUrl === artworkUrl) return example;
        any = true;
        return {...example, artworkUrl};
    });
    return any ? decorated : examples;
}
