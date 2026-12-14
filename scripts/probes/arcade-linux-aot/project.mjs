// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {createAssetKindLookup} from '../../../overlay/scratch-gui/src/lib/bw-makecode/asset-kind-lookup.js';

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

export function arcadeProjectImageLookup (projectFiles) {
    const galleries = Object.create(null);
    for (const [filename, source] of Object.entries(projectFiles || {})) {
        if (!GALLERY.test(filename)) continue;
        const gallery = readRecord(source, filename);
        // The PXT project loader emits an image factory for the conventional
        // image gallery or another generated gallery that carries image metadata.
        if (filename === 'images.g.jres' || Object.entries(gallery).some(([id, entry]) =>
            id !== '*' && entry && !entry.tilemapTile && entry.mimeType && entry.mimeType !== 'application/mkcd-tilemap')) {
            galleries[filename] = source;
        }
    }
    return createAssetKindLookup(galleries);
}
