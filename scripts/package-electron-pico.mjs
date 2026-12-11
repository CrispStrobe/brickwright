// SPDX-License-Identifier: BSD-3-Clause
// Pin the 24 file-aware listings separately from the standalone Wasm texts.
// package:crispbasic stages the actual BASIC alongside the Z80 editions.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {createCrispBasicPackage} from './package-crispbasic.mjs';

const target = new URL('../overlay/scratch-gui/src/lib/bw-basic/electron-pico.json', import.meta.url);
export function picoCatalogue(manifest) {
    const result = {};
    for (const [path, {bytes, sha256}] of Object.entries(manifest.files)) {
        if (!path.startsWith('electron-pico/')) continue;
        const source = path.split('/')[1];
        result[source] = {sourceBytes: bytes, sourceSha256: sha256};
    }
    return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {manifest} = await createCrispBasicPackage(undefined, {bundled: true});
    const output = JSON.stringify(picoCatalogue(manifest), null, 2) + '\n';
    if (process.argv.includes('--check')) assert.equal(await readFile(target, 'utf8'), output);
    else await writeFile(target, output);
}
