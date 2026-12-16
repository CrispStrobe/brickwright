#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Print the SPIKE runtime content key and its validated pins as GITHUB_OUTPUT lines
// (key, tag, firmware, runtime, resources, macos_workflow), or with --json the full
// inputs record that the release manifest embeds. See scripts/lib/spike-runtime-key.mjs.
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {computeKey} from './lib/spike-runtime-key.mjs';

export function keyOutputs ({key, tag, pins}) {
    return [`key=${key}`, `tag=${tag}`, `firmware=${pins.firmware}`, `runtime=${pins.runtime}`,
        `resources=${pins.renodeResources}`, `macos_workflow=${pins.macosRenodeWorkflow}`].join('\n') + '\n';
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const args = process.argv.slice(2);
    if (args.some(a => a !== '--json')) throw new Error('Usage: spike-runtime-key.mjs [--json]');
    const result = computeKey(resolve(dirname(fileURLToPath(import.meta.url)), '..'));
    process.stdout.write(args.includes('--json')
        ? JSON.stringify({schema: 1, key: result.key, tag: result.tag, pins: result.pins, recipe: result.recipe}, null, 2) + '\n'
        : keyOutputs(result));
}
