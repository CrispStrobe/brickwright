#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// *LOWERCASE probe: run every fixture of tests/compiler-lowercase-cases.mjs in
// the pinned native console interpreter and as compiled native programs
// (each listed numeric profile, plain and under ASan+UBSan), and record the
// bytes. Usage: node lowercase-probe.mjs > comparison.json
import {spawnSync} from 'node:child_process';
import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createNativeSession} from '../../../index.mjs';
import {compileSource} from '../../../src/compiler/index.mjs';
import {executable} from '../../../tests/native-test-target.mjs';
import {lowercaseCases} from '../../../tests/compiler-lowercase-cases.mjs';

const work = mkdtempSync(join(tmpdir(), 'crispbasic-lowercase-probe-'));
const session = createNativeSession({executable});
const results = [];
try {
    for (const fixture of lowercaseCases) {
        const reference = await session.run(fixture.source, {filename: 'lower.bas', input: fixture.input ?? ''});
        const referenceOutput = Buffer.from(reference.output).toString('latin1');
        const compiled = [];
        for (const numericProfile of fixture.profiles)
            for (const sanitize of [[], ['-fsanitize=address,undefined', '-fno-sanitize-recover=all', '-g']]) {
                const file = join(work, 'p.c'), binary = join(work, 'p');
                writeFileSync(file, compileSource(fixture.source, {numericProfile, filename: 'lower.bas'}).c);
                const built = spawnSync(process.env.CC || 'cc', ['-std=c99', '-pedantic-errors', '-O1', ...sanitize, file, '-lm', '-o', binary], {encoding: 'utf8'});
                if (built.status) throw new Error(built.stderr);
                const run = spawnSync(binary, [], {input: fixture.input ?? '', encoding: 'latin1'});
                compiled.push({numericProfile, sanitizers: sanitize.length ? 'address,undefined' : 'none', status: run.status,
                    stderr: run.stderr, identical: run.stdout === referenceOutput});
            }
        results.push({name: fixture.name, reference: {status: reference.status, output: referenceOutput,
            matchesRecorded: referenceOutput === fixture.output}, compiled});
    }
} finally {
    session.dispose();
    rmSync(work, {recursive: true, force: true});
}
const mismatches = results.flatMap(r => [!r.reference.matchesRecorded, ...r.compiled.map(c => !c.identical || c.status !== 0 || c.stderr)]).filter(Boolean).length;
console.log(JSON.stringify({schemaVersion: 1, referenceExecutable: 'crispbasic-native (BBCSDL 6c302988 console, macOS arm64)',
    host: `${process.platform}-${process.arch}`, fixtures: results.length, compiledRuns: results.reduce((n, r) => n + r.compiled.length, 0),
    mismatches, results}, null, 1));
