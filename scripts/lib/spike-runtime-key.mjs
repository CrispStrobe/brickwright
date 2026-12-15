// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Content key of the pre-built SPIKE runtime (own NuttX package + Renode runtimes).
//
// spike-runtime-pins.json is the single source of the inputs that decide the bytes:
// the firmware and Runtime commits, the renode-resources commit, the pinned commit of
// renode-spike-prime's macOS build workflow, and the recipe files. The key hashes the
// pins plus the bytes of every recipe file (and, for .mjs entries, every local module
// they import), so a change to any of them names a new release `spike-runtime-<key>`.
// Producer (spike-runtime-release.yml) and consumers (release.yml,
// scripts/fetch-spike-runtime.mjs) compute it the same way from the same checkout.
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {join, posix} from 'node:path';

export const PINS_FILE = 'spike-runtime-pins.json';
export const TAG_PREFIX = 'spike-runtime-';
export const SHA_PINS = ['firmware', 'runtime', 'renodeResources', 'macosRenodeWorkflow'];
export const PLATFORMS = Object.freeze({
    'macos-arm64': 'renode-spike-macos-osx-arm64.tar.gz',
    'linux-x64': 'renode-spike-linux-x64.tar.gz'
});
export const NUTTX_ASSET = 'spike-nuttx-package.tar.gz';
export const MANIFEST_ASSET = 'spike-runtime-manifest.json';
export const SUMS_ASSET = 'SHA256SUMS';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

/** Validate a parsed pins object; throws naming the first bad field. */
export function validatePins (pins) {
    if (!pins || pins.schema !== 1) throw new Error(`${PINS_FILE}: expected schema 1`);
    for (const name of SHA_PINS) {
        const sha = pins[name];
        if (typeof sha !== 'string' || !/^[0-9a-f]{40}$/.test(sha)) throw new Error(`${name}: missing or invalid full SHA`);
    }
    if (!Array.isArray(pins.recipe) || pins.recipe.length === 0) throw new Error('recipe: expected a non-empty list');
    for (const path of pins.recipe) {
        if (typeof path !== 'string' || path.startsWith('/') || path.split('/').includes('..')) {
            throw new Error(`recipe: invalid path ${JSON.stringify(path)}`);
        }
    }
    return pins;
}

export const readPins = root => validatePins(JSON.parse(readFileSync(join(root, PINS_FILE), 'utf8')));

/** Local modules an .mjs file imports statically ('./x.mjs', '../lib/y.mjs'), repo-relative. */
export function localImports (path, text) {
    const out = [];
    for (const m of text.matchAll(/^\s*(?:import|export)\b[^'"]*?\bfrom\s*['"](\.{1,2}\/[^'"]+)['"]|^\s*import\s*['"](\.{1,2}\/[^'"]+)['"]/gm)) {
        out.push(posix.normalize(posix.join(posix.dirname(path), m[1] || m[2])));
    }
    return out;
}

/** Every recipe file: the listed ones plus the transitive local imports of .mjs entries, sorted. */
export function recipeFiles (root, pins) {
    const seen = new Set();
    const queue = [...pins.recipe];
    while (queue.length) {
        const path = queue.shift();
        if (seen.has(path)) continue;
        const file = join(root, path);
        if (!existsSync(file)) throw new Error(`recipe file missing: ${path}`);
        seen.add(path);
        if (path.endsWith('.mjs')) queue.push(...localImports(path, readFileSync(file, 'utf8')));
    }
    return [...seen].sort();
}

/** {key, tag, pins, recipe: [{path, sha256}]} for a checkout. Pure over the files it reads. */
export function computeKey (root) {
    const pins = readPins(root);
    const recipe = recipeFiles(root, pins).map(path => ({path, sha256: sha256(readFileSync(join(root, path)))}));
    const inputs = {schema: 1, pins: Object.fromEntries(SHA_PINS.map(name => [name, pins[name]])), recipe};
    const key = sha256(JSON.stringify(inputs)).slice(0, 16);
    return {key, tag: TAG_PREFIX + key, pins, recipe};
}

/** Parse a SHA256SUMS text ("<hex>  <name>" per line) into a Map name -> hex. */
export function parseSums (text) {
    const sums = new Map();
    for (const line of text.split('\n')) {
        if (!line.trim()) continue;
        const m = line.match(/^([0-9a-f]{64}) [ *]([A-Za-z0-9._-]+)$/);
        if (!m) throw new Error(`SHA256SUMS: malformed line ${JSON.stringify(line)}`);
        if (sums.has(m[2])) throw new Error(`SHA256SUMS: duplicate entry ${m[2]}`);
        sums.set(m[2], m[1]);
    }
    return sums;
}

/**
 * Verify downloaded files in `dir` against SHA256SUMS: every name in `required` must be
 * listed and match. Returns the verified digests; throws on any mismatch or omission.
 */
export function verifySums (dir, required) {
    const sums = parseSums(readFileSync(join(dir, SUMS_ASSET), 'utf8'));
    const verified = {};
    for (const name of required) {
        const want = sums.get(name);
        if (!want) throw new Error(`SHA256SUMS lacks ${name}`);
        const file = join(dir, name);
        if (!existsSync(file)) throw new Error(`missing download ${name}`);
        const got = sha256(readFileSync(file));
        if (got !== want) throw new Error(`checksum mismatch for ${name}: expected ${want}, got ${got}`);
        verified[name] = got;
    }
    return verified;
}

/** Check a release manifest against the key (and, unless `expected.pins` is null, the pins) of this checkout. */
export function checkManifest (manifest, expected) {
    if (manifest?.schema !== 1) throw new Error('manifest: expected schema 1');
    if (manifest.key !== expected.key) throw new Error(`manifest key ${manifest.key} != expected ${expected.key}`);
    for (const name of expected.pins ? SHA_PINS : []) {
        if (manifest.pins?.[name] !== expected.pins[name]) throw new Error(`manifest pin ${name} differs from ${PINS_FILE}`);
    }
    return manifest;
}
