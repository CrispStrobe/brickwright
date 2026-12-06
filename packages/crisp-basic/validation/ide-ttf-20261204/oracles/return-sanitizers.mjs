// SPDX-License-Identifier: BSD-3-Clause
// The RETURN-call fixtures this step admits (tests/compiler-return-parameter-cases.mjs,
// ids restored-formal-*), compiled under UBSan and ASan+UBSan and checked
// against the bytes the native console reference printed for them.
// Usage: node return-sanitizers.mjs
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compileSource} from '../../../src/compiler/index.mjs';
import {returnParameterCases} from '../../../tests/compiler-return-parameter-cases.mjs';

const directory = mkdtempSync(join(tmpdir(), 'crispbasic-return-san-'));
const rows = [];
try {
    for (const fixture of returnParameterCases.filter(item => item.id.startsWith('restored-formal'))) {
        const c = join(directory, fixture.id + '.c');
        writeFileSync(c, compileSource(fixture.source, {filename: 'return-parameter.bas'}).c);
        for (const [label, flags] of [['ubsan', ['-fsanitize=undefined', '-fno-sanitize-recover=all']],
            ['asan+ubsan', ['-fsanitize=address,undefined', '-fno-sanitize-recover=all', '-fno-omit-frame-pointer']]]) {
            const exe = join(directory, `${fixture.id}-${label}`);
            const build = spawnSync(process.env.CC || 'cc', ['-std=c99', '-O1', '-g', ...flags, c, '-lm', '-o', exe], {encoding: 'utf8'});
            if (build.status !== 0) throw new Error(build.stderr);
            const run = spawnSync(exe, [], {encoding: 'latin1', env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
            const ok = run.status === 0 && run.stdout === fixture.output && run.stderr === '';
            rows.push({id: fixture.id, sanitizer: label, ok, status: run.status, stderr: run.stderr.slice(0, 500)});
        }
    }
} finally { rmSync(directory, {recursive: true, force: true}); }
console.log(JSON.stringify(rows, null, 1));
if (rows.some(row => !row.ok)) process.exitCode = 1;
