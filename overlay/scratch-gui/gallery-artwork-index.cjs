// SPDX-License-Identifier: BSD-3-Clause
const {createHash} = require('node:crypto');

const artworkDirectory = 'static/thumbnails/gallery-artwork';

function buildGalleryArtworkIndexes(manifest) {
    if (manifest?.schema !== 1 || [manifest.robots, manifest.circuits].some(group =>
        !group || typeof group !== 'object' || Array.isArray(group))) {
        throw new Error('Unsupported gallery artwork manifest');
    }
    const validArtwork = (record, filename) => typeof record?.artwork === 'string' && filename.test(record.artwork);
    const entries = {
        robots: Object.entries(manifest.robots)
            .filter(([, record]) => validArtwork(record, /^[a-f0-9]{64}\.png$/))
            .map(([key, record]) => [key, record.artwork]),
        circuits: Object.entries(manifest.circuits)
            .filter(([, record]) => validArtwork(record, /^[a-f0-9]{64}\.(?:png|svg)$/) &&
                typeof record.source === 'string' && record.source.length > 0)
            .map(([key, record]) => [key, [record.source, record.artwork]])
    };
    return Object.fromEntries(Object.entries(entries).map(([editor, records]) => {
        const bytes = JSON.stringify(Object.fromEntries(records.sort(([a], [b]) => (a > b) - (a < b))));
        const hash = createHash('sha256').update(bytes).digest('hex');
        return [editor, {path: `${artworkDirectory}/${editor}.${hash}.json`, bytes}];
    }));
}

module.exports = {artworkDirectory, buildGalleryArtworkIndexes};
