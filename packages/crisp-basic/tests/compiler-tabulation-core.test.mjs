// SPDX-License-Identifier: BSD-3-Clause
import {CANONICAL_COMPILER_TARGETS} from './fixtures/compiler-target-cases.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {tabulationCases} from './compiler-tabulation-cases.mjs';

const smoke = 'n%=2\nPRINT "a";SPCn%;TAB(6);TAB(13,10);COUNT\nEND\n';

test('all compiler targets emit PRINT spacing and both tabulation forms', () => {
    const targets = listCompilerTargets();
    assert.equal(targets.length, CANONICAL_COMPILER_TARGETS.length);
    for (const target of targets) {
        const result = compileSource(smoke, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.numericProfile, target.numericProfile);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

for (const fixture of tabulationCases.filter(item => item.compact)) {
    test(`compact C89 tabulation under undefined-behavior checks: ${fixture.name}`, async t => {
        const directory = await workspace(t), file = join(directory, 'print.c'), binary = join(directory, 'print');
        await writeFile(file, compileSource(fixture.source, {numericProfile: 'portable-integer'}).c);
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
            ['-std=c89', '-pedantic-errors', '-O2', '-fsanitize=undefined', '-fno-sanitize-recover=all', file, '-o', binary],
            {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const run = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000});
        assert.ifError(run.error);
        assert.equal(run.status, 0, run.stderr.toString());
        assert.deepEqual(run.stdout, Buffer.from(fixture.output, 'latin1'));
        assert.equal(run.stderr.length, 0);
    });
}

test('SPC and TAB used as statements, expressions and INPUT prompts have mapped refusals', () => {
    for (const [statement, column] of [
        ['SPC(3)', 1], ['TAB(3)', 1], ['x%=SPC(3)', 4], ['x%=TAB(3)', 4],
        ['INPUT SPC(3)a%', 7], ['INPUT TAB(3)a%', 7], ['INPUT LINE TAB(3)a$', 12]
    ]) {
        for (const numericProfile of ['native-bbcsdl', 'binary64', 'portable-integer']) {
            assert.throws(() => compileSource(`10 REM header\n120 ${statement}\n130 END\n`,
                {filename: 'print-context.bas', numericProfile}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.code, 'unsupported-print-format');
                assert.equal(error.line, 2);
                assert.equal(error.basicLine, 120);
                assert.equal(error.column, column + 1);
                return true;
            });
        }
    }
});

test('malformed print format arguments retain their exact offending token', () => {
    for (const [statement, column] of [
        ['PRINT SPC()', 11], ['PRINT TAB()', 11], ['PRINT TAB(1,2,3)', 14], ['PRINT TAB(1,)', 13]
    ]) {
        assert.throws(() => compileSource(`10 REM header\n120 ${statement}\n130 END\n`,
            {filename: 'print-arguments.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.line, 2);
            assert.equal(error.basicLine, 120);
            assert.equal(error.column, column + 1);
            return true;
        });
    }
});
