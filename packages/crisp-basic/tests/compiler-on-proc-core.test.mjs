// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {onProcedureCases} from './compiler-on-proc-cases.mjs';

const smoke = 'index%=2\nON index% PROCadd(1),PROCadd(7) ELSE PRINT "fallback"\nEND\n' +
    'DEF PROCadd(n%)\nPRINT ;n%\nENDPROC\n';

test('all 21 C99 targets emit computed static PROC dispatch through the shared compiler', () => {
    const targets = listCompilerTargets().filter(target => target.numericProfile !== 'portable-integer');
    assert.equal(targets.length, 21);
    for (const target of targets) {
        const result = compileSource(smoke, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

test('all 16 compact targets keep a mapped computed-PROC boundary even for builtins', () => {
    const targets = listCompilerTargets().filter(target => target.numericProfile === 'portable-integer');
    assert.equal(targets.length, 16);
    for (const target of targets) {
        assert.throws(() => compileSource('10 REM header\n120 ON 1 PROCdelay(1) ELSE PRINT "fallback"\n130 END\n',
            {target: target.id, filename: 'on-profile.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.code, 'target-profile');
            assert.equal(error.line, 2);
            assert.equal(error.basicLine, 120);
            assert.match(error.message, /computed PROC dispatch requires the full C99 profile/);
            return true;
        });
    }
});

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const name of [
        'selected scalar RETURN parameters retain staged copyback',
        'selected array references mutate only the selected storage',
        'fallback returns retain owned FN string results and LOCAL lifetimes',
        'fallback EXIT FOR preserves enclosing CASE string ownership'
    ]) {
        const fixture = onProcedureCases.find(item => item.name === name);
        test(`${numericProfile}: ON PROC lifetime checks: ${name}`, async t => {
            const directory = await workspace(t), file = join(directory, 'on.c'), binary = join(directory, 'on');
            await writeFile(file, compileSource(fixture.source, {numericProfile}).c);
            const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
                    '-fno-sanitize-recover=all', file, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
            assert.ifError(built.error);
            assert.equal(built.status, 0, built.stderr);
            const run = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000,
                env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
            assert.ifError(run.error);
            assert.equal(run.status, 0, run.stderr.toString());
            assert.deepEqual(run.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(run.stderr.length, 0);
        });
    }
}

test('ON event handlers remain explicit source-mapped refusals', () => {
    for (const statement of ['ON TIMER 1', 'ON CLOSE PRINT "x"', 'ON MOUSE PRINT "m"']) {
        assert.throws(() => compileSource(`10 REM header\n120 ${statement}\n130 END\n`,
            {filename: 'on-boundary.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.line, 2);
            assert.equal(error.basicLine, 120);
            return true;
        });
    }
});

test('each dispatch entry requires a complete named call with nonempty adjacent argument parentheses', () => {
    for (const statement of ['ON 1 PROCa,b', 'ON 1 PROC a,PROCb', 'ON 1 PROCa(),PROCb',
        'ON 1 PROCa (3),PROCb', 'ON 1 PROCa,', 'ON 1 ^PROCptr']) {
        assert.throws(() => compileSource(`${statement}\nEND\nDEF PROCa\nENDPROC\nDEF PROCb\nENDPROC\n`,
            {filename: 'on-form.bas'}), error => error instanceof CompileError && error.line === 1);
    }
});

test('all dispatch destinations are statically checked even when an arm is unselected', () => {
    for (const [statement, code] of [
        ['ON 1 PROCa,PROCmissing', 'undefined-procedure'],
        ['ON 1 PROCa,PROCb(1)', 'arity']
    ]) {
        assert.throws(() => compileSource(`${statement}\nEND\nDEF PROCa\nENDPROC\nDEF PROCb\nENDPROC\n`),
            error => error instanceof CompileError && error.code === code && error.line === 1);
    }
});

test('computed ON retains the physical-line continuation boundary', () => {
    assert.throws(() => compileSource('ON 1 PROCadd(1),\\\n\\PROCadd(2)\nEND\nDEF PROCadd(n%)\nENDPROC\n'),
        error => error instanceof CompileError && error.code === 'unsupported-continuation' && error.line === 1);
});
