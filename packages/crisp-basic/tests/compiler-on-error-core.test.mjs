// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const smoke = '10 ON ERROR PRINT ERR;" ";REPORT$ : END\n20 ERROR 100, "ok"\n';

test('ON ERROR emits on all 21 C99 targets and explicitly refuses all 13 compact targets', () => {
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(smoke, {target: target.id, filename: 'on-error.bas'}), error =>
                error instanceof CompileError && error.code === 'target-profile' && error.line === 1);
        } else {
            const result = compileSource(smoke, {target: target.id});
            assert.equal(result.metadata.target, target.id);
        }
    }
});

test('ON ERROR LOCAL and LOCAL ERROR outside PROC/FN fail closed', () => {
    for (const source of ['ON ERROR LOCAL PRINT ERR\n', 'LOCAL ERROR\n']) {
        assert.throws(() => compileSource(source, {filename: 'err-scope.bas'}), error =>
            error instanceof CompileError && error.code === 'syntax' && error.line === 1);
    }
});

test('ASan/UBSan verifies nested LOCAL string and array unwinding across ON ERROR LOCAL', async t => {
    const source = [
        '10 FOR i% = 1 TO 20',
        '20 PROCouter(i%)',
        '30 NEXT',
        '40 PRINT "clean"',
        '50 END',
        '60 DEF PROCouter(n%)',
        '70 ON ERROR LOCAL ENDPROC',
        '80 PROCinner(n%)',
        '90 ENDPROC',
        '100 DEF PROCinner(n%)',
        '110 LOCAL s$, a$()',
        '120 DIM a$(4)',
        '130 s$ = "hello" + STR$(n%)',
        '140 a$(2) = s$ + "!"',
        '150 ERROR 99, "unwind" + STR$(n%)',
        '160 ENDPROC'
    ].join('\n') + '\n';
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const dir = await workspace(t), file = join(dir, `${numericProfile}.c`), bin = join(dir, numericProfile);
        await writeFile(file, compileSource(source, {numericProfile}).c);
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
            ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined', '-fno-sanitize-recover=all', file, '-lm', '-o', bin],
            {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const run = spawnSync(bin, [], {encoding: 'buffer', timeout: 5000, env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
        assert.ifError(run.error);
        assert.equal(run.status, 0, run.stderr.toString());
        assert.equal(run.stdout.toString('latin1'), 'clean\r\n');
    }
});
