#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
/**
 * Measure Brickwright's Cowgol Z80 assembler (cowasm-z80 wasm) on the CPC
 * part of a private Z80 corpus, before and after the CPC syntax reader.
 *
 *   node scripts/measure-cpc-asm-syntax.mjs <asmz80-corpus checkout> [--json out.json] [--only <id substring>]
 *
 * The corpus is never copied: its `cpc/reports/cpc-asm-runs.json` names the
 * entries the corpus runner sent through cowasm (every non-sdasz80 entry) and
 * the SHA-256 of the reference assembler's image (rasm/abasm/sjasmplus);
 * `cpc/index/sources.json` gives each file's path. Each file goes, alone and
 * unchanged, through `assembleZ80Native` twice: syntax 'cowasm' (the text as
 * it is: the "before") and syntax 'cpc' (the default: the "after").
 */
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createCowgolWasmToolchain} from '../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = name => { const i = argv.indexOf(name); return i === -1 ? undefined : argv[i + 1]; };
const corpus = argv[0];
if (!corpus || corpus.startsWith('--')) {
    console.error('usage: node scripts/measure-cpc-asm-syntax.mjs <asmz80-corpus> [--json out.json] [--only substr]');
    process.exit(2);
}
const runs = JSON.parse(readFileSync(path.join(corpus, 'cpc/reports/cpc-asm-runs.json'), 'utf8'));
const index = new Map(JSON.parse(readFileSync(path.join(corpus, 'cpc/index/sources.json'), 'utf8')).map(r => [r.id, r]));
const toolchain = createCowgolWasmToolchain({
    bundledBase: pathToFileURL(path.join(ROOT, 'overlay/scratch-gui/src/lib/cowgol-wasm/dist/')).href});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const only = opt('--only');

const entries = runs.filter(r => 'cowasm_status' in r && (!only || r.id.includes(only)));
const tally = {entries: entries.length, withReference: 0, before: {assembled: 0, identical: 0}, after: {assembled: 0, identical: 0}};
const firstErrors = new Map();
const rows = [];
for (const r of entries) {
    const code = readFileSync(path.join(corpus, index.get(r.id).corpus_path)).toString('latin1');
    const ref = r.ref_bytes > 0 ? r.ref_sha256 : '';
    if (ref) tally.withReference++;
    const row = {id: r.id, dialect: r.dialect, reference: Boolean(ref)};
    for (const [phase, syntax] of [['before', 'cowasm'], ['after', 'cpc']]) {
        const res = await toolchain.compile({target: 'z80-asm', code, syntax});
        const image = res.success ? Buffer.from(res.base64, 'base64') : null;
        const identical = Boolean(image && ref && sha(image) === ref);
        if (image) tally[phase].assembled++;
        if (identical) tally[phase].identical++;
        row[phase] = {assembled: Boolean(image), identical, bytes: image?.length || 0,
            error: res.success ? undefined : String(res.error).replace(/^.*?error at line \d+: /, '').slice(0, 70)};
        if (phase === 'after' && !image) firstErrors.set(row.after.error, (firstErrors.get(row.after.error) || 0) + 1);
    }
    if (row.reference && row.after.assembled && !row.after.identical) row.after.mismatch = true;
    rows.push(row);
}
console.log(`entries ${tally.entries} (with a reference image: ${tally.withReference})`);
for (const phase of ['before', 'after']) {
    console.log(`${phase.padEnd(6)} assembled ${tally[phase].assembled}/${tally.entries}, ` +
        `byte-identical to the reference ${tally[phase].identical}/${tally.withReference}`);
}
const mismatches = rows.filter(r => r.after.mismatch);
if (mismatches.length) console.log(`assembled but different from the reference: ${mismatches.map(r => r.id).join(', ')}`);
console.log('remaining first errors (after):');
for (const [msg, n] of [...firstErrors].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log(`  ${String(n).padStart(4)}  ${msg}`);
if (opt('--json')) writeFileSync(opt('--json'), JSON.stringify({tally, rows}, null, 1));
