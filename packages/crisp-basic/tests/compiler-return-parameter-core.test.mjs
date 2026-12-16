// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {returnParameterCases, returnParameterRefusals} from './compiler-return-parameter-cases.mjs';

const scalarSource = 'a%=1\nPROCchange(a%)\nPRINT ;a%\nEND\n' +
    'DEF PROCchange(RETURN x%)\nx%+=3\nENDPROC\n';

async function sanitized(t, fixture, numericProfile) {
    const directory = await workspace(t);
    const input = join(directory, 'return-parameter.c'), binary = join(directory, 'return-parameter');
    await writeFile(input, compileSource(fixture.source, {numericProfile}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
            '-fno-sanitize-recover=all', input, '-lm', '-o', binary],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    // Process-lifetime globals are retained by the existing runtime. These
    // checks exercise RETURN destination and temporary string/array ownership.
    const result = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr.toString());
    assert.equal(result.status, 0, result.stderr.toString());
    assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'));
    assert.equal(result.stderr.length, 0);
}

test('all 21 C99 targets emit scalar RETURN parameters through the shared compiler', () => {
    const targets = listCompilerTargets().filter(target => target.numericProfile !== 'portable-integer');
    assert.equal(targets.length, 21);
    for (const target of targets) {
        const result = compileSource(scalarSource, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.numericProfile, target.numericProfile);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

test('all 17 compact targets keep the explicit PROC and FN definition boundary', () => {
    const targets = listCompilerTargets().filter(target => target.numericProfile === 'portable-integer');
    assert.equal(targets.length, 17);
    for (const target of targets) {
        for (const source of [scalarSource,
            'a%=1\nPRINT ;FNchange(a%)\nEND\nDEF FNchange(RETURN x%)\nx%=3\n=x%\n']) {
            assert.throws(() => compileSource(source, {target: target.id}), error => {
                assert.ok(error instanceof CompileError);
                assert.match(error.message, /PROC\/FN definitions require the full C99 profile/);
                return true;
            }, target.id);
        }
    }
});

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const id of ['fn-recursive-string', 'array-swap-later-argument',
        'fn-result-with-local', 'actual-local-string']) {
        const fixture = returnParameterCases.find(item => item.id === id);
        assert.ok(fixture);
        test(`${numericProfile}: ${fixture.name} with address and undefined-behavior checks`, async t => {
            await sanitized(t, fixture, numericProfile);
        });
    }
}

test('RETURN parameters require named formals and preserve the duplicate-formal boundary', () => {
    for (const parameters of ['RETURN x%(0)', 'RETURN',
        'RETURN RETURN x%', 'RETURN x%,RETURN x%', 'RETURN x%,x%']) {
        for (const kind of ['PROC', 'FN']) {
            const source = `END\nDEF ${kind}take(${parameters})\n${kind === 'PROC' ? 'ENDPROC' : '=0'}\n`;
            assert.throws(() => compileSource(source, {filename: 'return-formal-boundary.bas'}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.filename, 'return-formal-boundary.bas');
                assert.equal(error.line, 2);
                return true;
            }, `${kind} ${parameters}`);
        }
    }
});

test('RETURN actuals require writable scalar variables or array elements', () => {
    // Whole-array RETURN scalars are supported by native memory profile 1
    // and both WASM targets. Native binary64 still has no array-pointer
    // binding; keep its refusal alongside the nonwritable-value diagnostics.
    for (const [actual, options] of [['1'], ['a%+1'], ['(a%)'], ['FNvalue'],
        ['a%()', {target: 'native', numericProfile: 'binary64'}], ['TIME'], ['?100']]) {
        const source = `DIM a%(0)\na%=1\nPROCtake(${actual})\nEND\n` +
            'DEF PROCtake(RETURN x%)\nx%=2\nENDPROC\nDEF FNvalue\n=1\n';
        assert.throws(() => compileSource(source, {filename: 'return-actual-boundary.bas', ...options}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.filename, 'return-actual-boundary.bas');
            assert.equal(error.line, 3);
            assert.equal(error.code, actual === 'a%()' ? 'unsupported-array-argument' : 'unsupported-return-argument');
            return true;
        }, actual);
    }
});

test('pointer-sensitive string formal argument side effects remain explicit compiler refusals', () => {
    for (const fixture of returnParameterRefusals) {
        // BBCSDL's pointer-movement guard and in-place saved-string mutation
        // have distinct observed outcomes. The bounded compiled subset refuses
        // both rather than substituting its immutable-string value semantics.
        assert.throws(() => compileSource(fixture.source, {filename: 'return-string-side-effect.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.filename, 'return-string-side-effect.bas');
            assert.equal(error.code, 'unsupported-return-string-side-effect');
            assert.equal(error.line, 3);
            return true;
        }, fixture.name);
    }
});

test('RETURN int64 input compiles on binary64 routes and stays refused on boards', () => {
    const fixture = returnParameterCases.find(item => item.id === 'native-int64-return');
    for (const target of ['native', 'wasm32-wasi', 'wasm32-brickwright'])
        compileSource(fixture.source, {target, numericProfile: 'binary64'});
    assert.throws(() => compileSource(fixture.source, {target: 'arduino-uno'}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'target-precision');
        return true;
    });
});

test('numbered scalar RETURN source keeps the original source map', () => {
    const source = '10 a%=1\n20 PROCchange(a%)\n30 END\n100 DEF PROCchange(RETURN x%)\n' +
        '110 x%=2\n200 ENDPROC\n';
    const result = compileSource(source, {filename: 'numbered-return.bas'});
    assert.deepEqual(result.sourceMap, {10: 1, 20: 2, 30: 3, 100: 4, 110: 5, 200: 6});
});

test('continued RETURN formal declarations retain the established DEF continuation boundary', () => {
    assert.throws(() => compileSource('END\nDEF PROCtake(RETURN \\\n\\x%)\nENDPROC\n'), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'unsupported-continuation');
        assert.equal(error.line, 2);
        return true;
    });
});
