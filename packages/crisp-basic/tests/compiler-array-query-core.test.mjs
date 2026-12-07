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

const integerSource = 'DIM a%(1,2)\na%()=1,2,3,4,5,6\n' +
    'PRINT ;DIM(a%());",";DIM(a%(),1);",";DIM(a%(),2);",";SUM(a%())\nEND\n';

async function sanitized(t, source, numericProfile) {
    const directory = await workspace(t);
    const input = join(directory, 'array-query.c'), binary = join(directory, 'array-query');
    await writeFile(input, compileSource(source, {numericProfile}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        [numericProfile === 'portable-integer' ? '-std=c89' : '-std=c99', '-pedantic-errors',
            '-O2', '-fsanitize=undefined', '-fno-sanitize-recover=all', input, '-lm', '-o', binary],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {encoding: 'utf8', timeout: 5000});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr);
    return result;
}

test('all targets emit array dimension queries and integer SUM through the shared parser', () => {
    const targets = listCompilerTargets();
    assert.equal(targets.length, CANONICAL_COMPILER_TARGETS.length);
    for (const target of targets) {
        const result = compileSource(integerSource, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.numericProfile, target.numericProfile);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

for (const numericProfile of ['native-bbcsdl', 'binary64', 'portable-integer']) {
    test(`${numericProfile}: array queries and reductions execute with undefined-behavior checks`, async t => {
        const result = await sanitized(t, integerSource, numericProfile);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, '2,1,2,21\r\n');
        assert.equal(result.stderr, '');
    });
}

test('compact SUM checks signed32 accumulation overflow', async t => {
    const result = await sanitized(t, 'DIM a%(1)\na%()=2147483647,1\n' +
        'PRINT "before"\nPRINT ;SUM(a%())\nEND\n', 'portable-integer');
    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'before\r\nBASIC line 4: portable-integer overflow\r\n');
    assert.equal(result.stderr, '');
});

test('compact DIM queries check execution of the static declaration before axis arithmetic', async t => {
    const result = await sanitized(t, 'IF 0 THEN DIM a%(1)\nPRINT "before"\n' +
        'PRINT ;DIM(a%(),1 DIV 0)\nEND\n', 'portable-integer');
    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'before\r\nBASIC line 3: array not dimensioned\r\n');
    assert.equal(result.stderr, '');
});

test('compact DIM rejects invalid axes without unchecked memory access', async t => {
    const result = await sanitized(t, 'DIM a%(1,2)\nPRINT "before"\n' +
        'PRINT ;DIM(a%(),0)\nEND\n', 'portable-integer');
    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'before\r\nBASIC line 3: array dimension out of range\r\n');
    assert.equal(result.stderr, '');
});

test('string SUM owns its result across array replacement and LOCAL destruction', async t => {
    const result = await sanitized(t, 'DIM a$(1)\na$()="ab","cd"\n' +
        'a$()=SUM(a$())\ns$=SUM(a$())+FNlocal$\na$()="gone"\n' +
        'PRINT s$;":";SUMLEN(a$())\nEND\nDEF FNlocal$\n' +
        'LOCAL a$()\nDIM a$(1)\na$()="!","?"\n=SUM(a$())\n', 'binary64');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'abcdabcd!?:8\r\n');
    assert.equal(result.stderr, '');
});

for (const operation of ['SUM', 'SUMLEN']) {
    test(`${operation} explicitly rejects a combined string length above signed32`, async t => {
        // Scalar fill shares the one-megabyte string in the compiled runtime,
        // so this exercises the size guard without allocating two gigabytes.
        // The upstream interpreter's signed int overflow is not an oracle.
        const result = await sanitized(t, 'DIM a$(2048)\na$()=STRING$(1048576,"x")\n' +
            `PRINT "before"\nPRINT ${operation}(a$())\nEND\n`, 'binary64');
        assert.equal(result.status, 1);
        assert.equal(result.stdout, 'before\r\n');
        assert.match(result.stderr, /BASIC line 4: array string reduction exceeds signed32 length/);
        assert.doesNotMatch(result.stderr, /runtime error:/);
    });
}

test('array queries and reductions explicitly reject scalar, slice, and expression operands', () => {
    for (const expression of ['DIM(1)', 'DIM(a%(0))', 'SUM(1)', 'SUM(a%(0))',
        'SUM(a%(0 TO 1))', 'SUM(a%()+b%())', 'SUMLEN("text")', '1 SUM 2',
        'DIM(a% (),1)', 'SUM a% ()', 'DIM(a%() ,1)', 'DIM((a%()),1)']) {
        assert.throws(() => compileSource(`DIM a%(1),b%(1)\nPRINT ;${expression}\nEND\n`,
            {filename: 'array-query-boundary.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.filename, 'array-query-boundary.bas');
            assert.equal(error.line, 2);
            return true;
        }, expression);
    }
});

test('compact array reductions retain their explicit integer-only boundary', () => {
    for (const source of ['DIM a$(1)\nPRINT SUM(a$())\nEND\n',
        'DIM a%(1)\nPRINT SUMLEN(a%())\nEND\n',
        'DIM a%(1)\nPRINT DIM(a%(),1.5)\nEND\n']) {
        assert.throws(() => compileSource(source, {numericProfile: 'portable-integer'}), CompileError);
    }
});

test('binary64 reductions admit int64 arrays on qualified routes only', () => {
    const source = 'DIM a%%(1)\na%%()=1,2\nPRINT SUM(a%%())\nEND\n';
    assert.equal(compileSource(source, {numericProfile: 'binary64'}).metadata.numericProfile, 'binary64');
    assert.throws(() => compileSource(source, {target: 'pico'}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'target-precision');
        return true;
    });
});
