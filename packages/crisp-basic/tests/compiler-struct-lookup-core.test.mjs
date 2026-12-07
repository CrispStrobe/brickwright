// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {lookupStructCases} from './compiler-struct-lookup-cases.mjs';

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const fixture of lookupStructCases) {
        test(numericProfile + ': fixed structure lookup: ' + fixture.name, async t => {
            const dir = await workspace(t), file = join(dir, 'struct-lookup.c'), bin = join(dir, 'struct-lookup');
            await writeFile(file, compileSource(fixture.source, {numericProfile, filename: 'struct-lookup.bas'}).c);
            const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-O2', file, '-lm', '-o', bin],
                {encoding: 'utf8', timeout: 30000});
            assert.ifError(built.error);
            assert.equal(built.status, 0, built.stderr);
            const run = spawnSync(bin, [], {timeout: 5000});
            assert.ifError(run.error);
            assert.equal(run.status, 0, run.stderr.toString());
            assert.deepEqual(run.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(run.stderr.length, 0);
        });
    }
}

