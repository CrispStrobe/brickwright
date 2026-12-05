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

const integerSource = 'DIM a%(2)\na%()=9\na%()=1,\\\n\\a%(0)+1,a%(1)+1\n' +
    'PRINT ;a%(0);",";a%(1);",";a%(2)\nEND\n';

async function sanitized(t, source, numericProfile) {
    const directory = await workspace(t);
    const input = join(directory, 'array.c'), binary = join(directory, 'array');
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

test('all targets emit whole-array fills and staged lists through the shared parser', () => {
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
    test(`${numericProfile}: staged array values execute with undefined-behavior checks`, async t => {
        const result = await sanitized(t, integerSource, numericProfile);
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, '1,10,10\r\n');
        assert.equal(result.stderr, '');
    });
}

test('string initializer snapshots retain ownership through alias replacement', async t => {
    const result = await sanitized(t, 'DIM a$(2)\na$()="one","two","three"\n' +
        'a$()=a$(1),a$(0)\nPRINT a$(0);",";a$(1);",";a$(2)\n' +
        'a$()=a$(0)\nPRINT a$(0);",";a$(1);",";a$(2)\nEND\n', 'binary64');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'two,one,three\r\ntwo,two,two\r\n');
    assert.equal(result.stderr, '');
});

test('compact overlong initializers stop before evaluating the excess expression', async t => {
    const result = await sanitized(t, 'DIM a%(0)\nPRINT "before"\n' +
        'a%()=1,\\\n\\1 DIV 0\nEND\n', 'portable-integer');
    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'before\r\nBASIC line 3: too many array initializers\r\n');
    assert.equal(result.stderr, '');
});

test('whole-array string writes remain visible to the reentrant slice guard', () => {
    const source = 'DIM a$(1)\na$()="one","two"\nLEFT$(a$(0),1)=FNreplace$\n' +
        'END\nDEF FNreplace$\na$()="changed"\n="X"\n';
    assert.throws(() => compileSource(source, {filename: 'array-slice.bas'}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'reentrant-slice');
        assert.equal(error.line, 3);
        assert.equal(error.filename, 'array-slice.bas');
        return true;
    });
});

test('compact nested IF retains trailing-space THEN physical-record behavior', async t => {
    const result = await sanitized(t, 'IF 0 THEN \nIF 0 THEN\nPRINT "inner yes"\n' +
        'ELSE\nPRINT "inner no"\nENDIF\nELSE\nPRINT "outer no"\nENDIF\n' +
        'PRINT "tail"\nEND\n', 'portable-integer');
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'inner no\r\ntail\r\n');
    assert.equal(result.stderr, '');
});
