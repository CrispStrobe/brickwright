#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Sweep a directory of BBC BASIC programs across the Code tab's BASIC
// profiles and print an example × profile matrix (Markdown) plus JSON detail.
//
//   node --import ./scripts/lib/register-gui-scope.mjs scripts/basic-example-sweep.mjs \
//       <dir-with-.bas> [--json out.json] [--only bugzap,clock] [--legacy]
//
// --legacy runs the Z80 and 6502 legs without this branch's text host and
// dialect guard, to reproduce the pre-fix behaviour. The browser-only SDL leg
// is scripts/basic-example-sweep-sdl.mjs; docs/basic-example-sweep.md has the
// recorded matrix.
import {readdir, readFile, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {compileFor, runCpc, runEater, runInApp, runZ80} from './lib/basic-example-sweep.mjs';

const args = process.argv.slice(2);
const option = name => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const legacy = args.includes('--legacy');
const jsonOut = option('--json');
const only = option('--only')?.split(',');
const legs = option('--legs')?.split(',');
const dir = resolve(args.filter(arg => !arg.startsWith('--'))[0] || '.');

const COMPILED = [
    ['em44', 'CrispBASIC · EM44 (Controller)'],
    ['em22', 'CrispBASIC · EM22 / PC/XT (Controller)'],
    ['msdos', 'CrispBASIC · DOS 8086 (Controller) / i8086 source'],
    ['cpm8080', 'CrispBASIC · CP/M (8080) (Z80 bench)'],
    ['zx-spectrum-rom', 'CrispBASIC · Spectrum 48K/128K ROM'],
    ['eater6502', 'CrispBASIC · Ben Eater 6502 (source)'],
    ['kim1', 'CrispBASIC · expanded KIM-1'],
    ['pico', 'bbc-c99 / CrispBASIC · Pico (C99)'],
    ['riscv32', 'CrispBASIC · RISC-V'],
    ['native', 'CrispBASIC · native C99 source']
];

const LEGS = {
    'crispbasic': {label: 'CrispBASIC (in app)', run: (source, id) => runInApp(source, {id})},
    'bbc': {label: 'BBC BASIC (Z80) · Z80 bench', run: (source, id) => runZ80(source, {id, textHost: !legacy})},
    'crispbasic-cpc': {label: 'CrispBASIC CPC (open ROMs)', run: (source, id) => runCpc(source, {id})},
    'ms': {label: '6502 BASIC · Eater 6502', run: (source, id) => runEater(source, {id, guard: !legacy})},
    ...Object.fromEntries(COMPILED.map(([target, label]) => [`compile:${target}`, {label,
        run: async source => {
            const result = await compileFor(source, target);
            return legacy && result.raw ? {...result, status: 'error', error: result.raw} : result;
        }}]))
};

const files = (await readdir(dir)).filter(file => file.endsWith('.bas') && (!only || only.includes(basename(file, '.bas')))).sort();
const results = {};
for (const file of files) {
    const id = basename(file, '.bas');
    const source = await readFile(join(dir, file), 'latin1');
    results[id] = {};
    for (const [leg, {run}] of Object.entries(LEGS)) {
        if (legs && !legs.includes(leg)) continue;
        try { results[id][leg] = await run(source, id); }
        catch (error) { results[id][leg] = {status: 'crash', error: String(error?.stack || error).split('\n').slice(0, 3).join(' | ')}; }
        process.stderr.write(`${id} ${leg}: ${results[id][leg].status}${results[id][leg].error ? ` — ${results[id][leg].error.slice(0, 120)}` : ''}\n`);
    }
}

const cell = result => {
    if (!result) return '';
    const mark = {ok: 'runs, Q exits', 'ok-early': 'runs, exits early', compiles: 'compiles', refused: 'refused (clear)',
        error: 'error', timeout: 'no exit (timeout)', crash: 'crash', unclear: 'runs?'}[result.status] ?? result.status;
    const detail = result.error ? `: ${result.error.replace(/\|/g, '/').slice(0, 70)}` : '';
    const gaps = result.vdu?.unsupported?.length ? ` · preview cannot draw ${result.vdu.unsupported.slice(0, 3).join(', ')}` : '';
    const ignored = result.ignored?.length ? ` · ignored ${result.ignored.join(' ')}` : '';
    return `${mark}${detail}${ignored}${gaps}`;
};
const columns = Object.keys(LEGS).filter(leg => !legs || legs.includes(leg));
const lines = [`| example | ${columns.map(leg => LEGS[leg].label).join(' | ')} |`, `|---|${columns.map(() => '---').join('|')}|`];
for (const id of Object.keys(results)) lines.push(`| ${id} | ${columns.map(leg => cell(results[id][leg])).join(' | ')} |`);
process.stdout.write(`${lines.join('\n')}\n`);
if (jsonOut) await writeFile(jsonOut, `${JSON.stringify(results, null, 2)}\n`);
