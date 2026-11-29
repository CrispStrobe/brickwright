#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Snapshot only the canonical upstream pad data, never its solver implementation.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';

const HEADER = '// SPDX-License-Identifier: MIT\n' +
    '// Generated from the exact bw-board pin by scripts/sync-board-targets.mjs.\n' +
    '// Do not edit profile data here; change the owning upstream and regenerate.\n';
const OUTPUT = new URL('../src/board-target-catalog.mjs', import.meta.url);
// CrispBASIC's own supplier pins. Standalone, nothing outside this repository
// decides which bw-board revision the catalog is derived from. A consumer that
// also pins bw-board (Brickwright, in its own pin file) moves this file with it:
// its identity test asserts the catalog commit equals its own pin.
export const PINS = new URL('../pins.json', import.meta.url);

export function readBoardPin(pinsURL = PINS) {
    const pin = JSON.parse(readFileSync(pinsURL, 'utf8'))['bw-board'];
    if (typeof pin !== 'string' || !/^[0-9a-f]{40}$/.test(pin)) throw new Error('pins.json must name bw-board as a full 40-hex commit');
    return pin;
}

export function renderBoardTargetCatalog({profiles, pin, source}) {
    if (!Array.isArray(profiles) || profiles.length === 0) throw new Error('Missing upstream GPIO profiles');
    if (typeof pin !== 'string' || !/^[0-9a-f]{40}$/.test(pin)) throw new Error('bw-board must have an exact commit pin');
    const bytes = Buffer.isBuffer(source) ? source : Buffer.from(source);
    const blobSha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
    const catalog = {schemaVersion: 1, provenance: {
        repository: 'CrispStrobe/bw-board', commit: pin, path: 'src/portable-gpio.js', blobSha
    }, profiles};
    return HEADER + 'export default ' + JSON.stringify(catalog, null, 2) + ';\n';
}

const USAGE = 'usage: node scripts/sync-board-targets.mjs --bw-board-dir PATH [--check]\n' +
    '  PATH is a clean bw-board checkout at the pins.json commit (a blobless clone is fine).';

export async function main(argv = process.argv.slice(2)) {
    const {values, positionals} = parseArgs({args: argv, options: {
        check: {type: 'boolean'}, 'bw-board-dir': {type: 'string'}, 'board-dir': {type: 'string'}
    }, strict: true});
    if (positionals.length) throw new Error('Unexpected positional argument\n' + USAGE);
    const dir = values['bw-board-dir'] ?? values['board-dir'];
    // The catalog is only ever judged against the real supplier source. There
    // is no offline mode: comparing the catalog with its own recorded
    // provenance would pass whatever the catalog says.
    if (dir === undefined) throw new Error('Missing --bw-board-dir\n' + USAGE);
    const pin = readBoardPin();
    const directory = resolve(dir);
    const git = args => execFileSync('git', ['-C', directory, ...args], {encoding: 'utf8'}).trim();
    if (git(['rev-parse', 'HEAD']) !== pin) {
        throw new Error('--bw-board-dir must be checked out at pins.json bw-board=' + pin);
    }
    if (git(['status', '--porcelain', '--untracked-files=no'])) {
        throw new Error('--bw-board-dir has tracked changes; regenerate from the clean pinned upstream');
    }
    const sourcePath = resolve(directory, 'src/portable-gpio.js');
    const source = readFileSync(sourcePath);
    const {PORTABLE_GPIO_PROFILES} = await import(pathToFileURL(sourcePath).href);
    const expected = renderBoardTargetCatalog({profiles: PORTABLE_GPIO_PROFILES, pin, source});
    if (values.check) {
        if (readFileSync(OUTPUT, 'utf8') !== expected) {
            throw new Error('CrispBASIC target catalog differs from bw-board ' + pin + '; ' +
                'regenerate with --bw-board-dir after moving pins.json');
        }
        console.log('CrispBASIC target catalog matches bw-board ' + pin);
    } else {
        writeFileSync(OUTPUT, expected);
        console.log('Regenerated CrispBASIC target catalog from bw-board ' + pin);
    }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
