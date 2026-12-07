// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {bindingStructCases, bindingStructRefusals} from './compiler-struct-binding-cases.mjs';

const sanitizedCases = new Set([
    'nested-local-restores-data-without-error-handlers',
    'private-retains-values-and-restores-caller',
    'parameter-and-local-aliases-restore-without-error-handlers',
    'caught-local-error-restores-caller-after-discard'
]);

async function runBindingCase(t, fixture, numericProfile) {
    const directory = await workspace(t), file = join(directory, 'binding.c'), binary = join(directory, 'binding');
    await writeFile(file, compileSource(fixture.source, {numericProfile, filename: 'binding.bas'}).c);
    const sanitized = sanitizedCases.has(fixture.name);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', [
        '-std=c99', '-pedantic-errors', '-O1',
        ...(sanitized ? ['-g', '-fsanitize=address,undefined', '-fno-sanitize-recover=all'] : []),
        file, '-lm', '-o', binary
    ], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {
        timeout: 5000,
        env: {...process.env, ...(sanitized ? {ASAN_OPTIONS: 'detect_leaks=0'} : {})}
    });
    assert.ifError(result.error);
    return result;
}

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const fixture of bindingStructCases) {
        test(numericProfile + ': structure binding lifetime: ' + fixture.name, async t => {
            const run = await runBindingCase(t, fixture, numericProfile);
            assert.equal(run.status, 0, run.stderr.toString());
            assert.deepEqual(run.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(run.stderr.length, 0);
        });
    }
    for (const fixture of bindingStructRefusals) {
        test(numericProfile + ': explicit structure binding refusal: ' + fixture.name, async t => {
            const run = await runBindingCase(t, fixture, numericProfile);
            assert.equal(run.status, 1, run.stderr.toString());
            assert.deepEqual(run.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(run.stderr.toString(), `BASIC line ${fixture.line}: unsupported-structure-binding: ` +
                'undimensioned LOCAL structure; DIM it before use\n');
        });
    }
}
