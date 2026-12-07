// SPDX-License-Identifier: BSD-3-Clause
// INPUT# into indirection targets (SDLIDE 1671: INPUT #F%, cx%, cy%, $^b&(0)),
// compiled (memory profile 1, native-bbcsdl) and run in the native console
// reference with the same file. CB_CFLAGS selects sanitizers.
// Usage: node input-indirection.mjs   (prints the cases and exits 1 on a mismatch)
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compileSource} from '../../../src/compiler/index.mjs';
import {createNativeSession} from '../../../src/native-session.mjs';
import {nativeOptions} from '../../../tests/native-test-target.mjs';

export const inputIndirectionCases = [
    {id: 'sdlide-1671', lines: ['DIM b&(255)', 'F% = OPENOUT(@FILE@)', 'PRINT #F%, 12, -3, "find text"', 'CLOSE #F%',
        'F% = OPENIN(@FILE@)', 'INPUT #F%, cx%, cy%, $^b&(0) : b&(LEN$^b&(0)) = 0', 'CLOSE #F%',
        'PRINT cx%, cy%, LEN$$^b&(0), $$^b&(0)', 'FOR i% = 0 TO 11 : PRINT ;b&(i%);" "; : NEXT : PRINT',
        // After the NUL, $ finds no CR: error 19 on both sides.
        'PRINT LEN$^b&(0)']},
    {id: 'numeric-and-strings', lines: ['DIM m%% 40', 'F% = OPENOUT(@FILE@)', 'PRINT #F%, 2.5, 1E10, 7, -1, "ab", ""', 'CLOSE #F%',
        'F% = OPENIN(@FILE@)', 'INPUT #F%, !m%%, |(m%%+4), m%%?20, m%%!24, $(m%%+28), $(m%%+32)', 'CLOSE #F%',
        'PRINT !m%%, |(m%%+4), m%%?20, m%%!24, $(m%%+28);"|";$(m%%+32);"|"', 'PRINT ~m%%?31, ~m%%?32']},
    {id: 'empty-file-string', lines: ['DIM m%% 8', '$m%% = "xyz"', 'F% = OPENOUT(@FILE@)', 'CLOSE #F%',
        'F% = OPENIN(@FILE@)', 'INPUT #F%, $m%%', 'CLOSE #F%', 'PRINT LEN$m%%, ~m%%?0']},
];

const directory = mkdtempSync(join(tmpdir(), 'crispbasic-input-indirection-'));
let failed = false;
try {
    for (const item of inputIndirectionCases) {
        const file = join(directory, item.id + '.dat');
        const source = item.lines.join('\n').replaceAll('@FILE@', JSON.stringify(file)) + '\n';
        const session = createNativeSession(nativeOptions());
        const reference = await session.run(source, {filename: item.id + '.bas'});
        await session.dispose();
        rmSync(file, {force: true});
        const c = join(directory, item.id + '.c'), exe = join(directory, item.id);
        writeFileSync(c, compileSource(source, {allowFileIO: true, filename: item.id + '.bas'}).c);
        const flags = (process.env.CB_CFLAGS || '-O1').split(/\s+/).filter(Boolean);
        const build = spawnSync(process.env.CC || 'cc', ['-std=c99', '-pedantic-errors', ...flags, c, '-lm', '-o', exe], {encoding: 'utf8'});
        if (build.status !== 0) throw new Error(build.stderr);
        const run = spawnSync(exe, [], {encoding: 'latin1'});
        const expected = Buffer.from(reference.output).toString('latin1');
        // A reference error must be the same error at the same line.
        const ok = run.stdout === expected && (reference.status === 'completed' ? run.status === 0 && run.stderr === ''
            : run.status === 1 && run.stderr === `BASIC line ${reference.error.line}: error ${reference.error.code}: ${reference.error.message}\n`);
        failed ||= !ok;
        console.log(JSON.stringify({id: item.id, ok, status: reference.status, error: reference.error?.message, reference: expected, compiled: run.stdout, stderr: run.stderr.slice(0, 400)}));
    }
} finally { rmSync(directory, {recursive: true, force: true}); }
if (failed) process.exitCode = 1;
