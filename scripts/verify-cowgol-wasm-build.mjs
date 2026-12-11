#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// The in-app Cowgol compiler refuses any stage whose bytes differ from
// src/lib/cowgol-wasm/pins.js, so a build step that rewrites them (Terser on
// the .mjs glue, a hash pass) ships a Cowgol tab that fails on every program
// with "failed SHA-256 verification". Check the emitted bytes, not the config.
//
//   node scripts/verify-cowgol-wasm-build.mjs packages/scratch-gui/build
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {COWGOL_WASM_PINS} from '../overlay/scratch-gui/src/lib/cowgol-wasm/pins.js';

const build = resolve(process.argv[2] || 'packages/scratch-gui/build');
const files = Object.entries(COWGOL_WASM_PINS.bundled.files);
const failures = [];
for (const [path, {bytes, sha256}] of files) {
    let data;
    try {
        data = await readFile(join(build, 'static/cowgol-wasm', path));
    } catch {
        failures.push(`${path}: missing`);
        continue;
    }
    const digest = createHash('sha256').update(data).digest('hex');
    if (data.length !== bytes || digest !== sha256) {
        failures.push(`${path}: ${data.length} bytes ${digest.slice(0, 12)}…, pinned ${bytes} bytes ${sha256.slice(0, 12)}…`);
    }
}
if (failures.length) {
    console.error(`Cowgol assets in ${build} do not match their pins:\n  ${failures.join('\n  ')}`);
    process.exit(1);
}
console.log(`All ${files.length} pinned Cowgol assets in ${build} are byte-identical.`);
