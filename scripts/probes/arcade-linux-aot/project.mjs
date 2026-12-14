// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {createAssetKindLookup} from '../../../overlay/scratch-gui/src/lib/bw-makecode/asset-kind-lookup.js';
import {parseAnimationJres} from '../../../overlay/scratch-gui/src/lib/bw-makecode/arcade-animation-assets.js';
import {ANIMATION_JRES_MIME} from '../../../overlay/scratch-gui/src/lib/bw-makecode/animation-jres.js';
import {decodeMkcdImage} from '../../../overlay/scratch-gui/src/lib/bw-makecode/arcade-assets.js';
import {BUILTIN_IMAGES} from '../../../overlay/scratch-gui/src/lib/bw-makecode/arcade-builtin-images.js';
import {parseTileAssetEntries} from '../../../overlay/scratch-gui/src/lib/bw-makecode/tile-assets.js';

const GALLERY = /^[A-Za-z0-9][A-Za-z0-9_.-]*\.g\.jres$/;

function readRecord (text, filename) {
    let record;
    try {
        record = JSON.parse(text);
    } catch (error) {
        throw new Error(`${filename}: ${error.message}`, {cause: error});
    }
    if (!record || typeof record !== 'object' || Array.isArray(record)) {
        throw new Error(`${filename}: Expected a JSON object.`);
    }
    return record;
}

export async function readArcadeProbeProject (manifestPath) {
    const raw = await readFile(manifestPath, 'utf8');
    const config = readRecord(raw, manifestPath);
    const files = config.files;
    if (!Array.isArray(files) || !files.includes('main.ts') || new Set(files).size !== files.length) {
        throw new Error(`${manifestPath}: List main.ts and each project file exactly once.`);
    }
    const dependencies = config.dependencies ?? {};
    if (typeof dependencies !== 'object' || Array.isArray(dependencies) ||
        Object.entries(dependencies).some(([name, version]) => name !== 'device' || version !== '*')) {
        throw new Error(`${manifestPath}: The Linux Arcade probe supports the built-in device dependency only.`);
    }
    const projectFiles = Object.create(null);
    for (const name of files) {
        const imageResource = typeof name === 'string' && GALLERY.test(name);
        if (!imageResource && !['main.ts', 'main.blocks', 'README.md'].includes(name)) {
            throw new Error(`${manifestPath}: Unsupported Linux Arcade project file ${JSON.stringify(name)}.`);
        }
        const path = join(dirname(manifestPath), name);
        const text = await readFile(path, 'utf8');
        if (imageResource) readRecord(text, path);
        projectFiles[name] = text;
    }
    projectFiles['pxt.json'] = raw;
    return projectFiles;
}

export function arcadeProjectAssetLookup (projectFiles) {
    const galleries = Object.create(null);
    const animationGalleries = [];
    const mapGalleries = Object.create(null);
    const tilemaps = new Map(), tiles = new Map();
    for (const [filename, source] of Object.entries(projectFiles || {})) {
        if (!GALLERY.test(filename)) continue;
        const gallery = readRecord(source, filename);
        const maps = Object.values(gallery).filter(entry => entry?.mimeType === 'application/mkcd-tilemap');
        if (maps.length) {
            mapGalleries[filename] = source;
            for (const map of maps) {
                for (const key of [map.displayName, map.id]) {
                    if (typeof key === 'string' && key && !tilemaps.has(key)) tilemaps.set(key, map);
                }
            }
            for (const {key, tile} of parseTileAssetEntries(source)) {
                const member = `myTiles.${key.split('.').at(-1)}`;
                if (tiles.has(member)) throw new Error(`${filename}: Duplicate project tile member ${member}.`);
                tiles.set(member, tile);
            }
        }
        // The PXT project loader emits an image factory for the conventional
        // image gallery or another generated gallery that carries image metadata.
        if (filename === 'images.g.jres' || Object.entries(gallery).some(([id, entry]) =>
            id !== '*' && entry && !entry.tilemapTile && entry.mimeType && entry.mimeType !== 'application/mkcd-tilemap')) {
            galleries[filename] = source;
            // PXT emits animation factories for explicitly typed entries.
            const entries = Object.entries(gallery).filter(([id, entry]) => id === '*' || entry?.mimeType === ANIMATION_JRES_MIME);
            if (entries.some(([id]) => id !== '*')) animationGalleries.push(Object.fromEntries(entries));
        }
    }
    const images = createAssetKindLookup(galleries);
    const tileFactories = createAssetKindLookup(mapGalleries);
    let animations;
    const diagnostics = [];
    return {
        animation(key) {
            if (!animations) {
                animations = new Map();
                for (const gallery of animationGalleries) {
                    const result = parseAnimationJres(JSON.stringify(gallery));
                    diagnostics.push(...result.unsupported);
                    for (const resource of result.animations) {
                        for (const alias of resource.aliases) {
                            if (!animations.has(alias)) animations.set(alias, resource);
                        }
                    }
                }
            }
            const asset = animations.get(key);
            if (!asset && diagnostics.length) throw new Error(diagnostics.join(' '));
            return asset;
        },
        lookup: (kind, key) => (kind === 'tile' ? tileFactories : images).lookup(kind, key),
        tilemap: key => tilemaps.get(key),
        tileImage: id => tiles.get(id) || (Object.hasOwn(BUILTIN_IMAGES, id) ? decodeMkcdImage(BUILTIN_IMAGES[id]) : null)
    };
}
