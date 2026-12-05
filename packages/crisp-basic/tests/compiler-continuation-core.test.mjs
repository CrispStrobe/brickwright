// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {CANONICAL_COMPILER_TARGETS} from './fixtures/compiler-target-cases.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {structureDelimiterRefusals} from './compiler-continuation-cases.mjs';

const slash = '\\';
const source = (...lines) => lines.join('\n') + '\n';
const integerProgram = source('DIM grid%(2,2)', 'grid%(1,2)=7',
    'total%=grid%(1,' + slash, slash + '2)+' + slash, slash + '5*2',
    'PRINT "value=";' + slash, slash + 'total%', 'END');

async function execute(t, code, numericProfile) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-continuation-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const file = join(directory, 'program.c'), binary = join(directory, 'program');
    await writeFile(file, compileSource(code, {numericProfile, filename: 'continuation.bas'}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        [numericProfile === 'portable-integer' ? '-std=c89' : '-std=c99', '-pedantic-errors',
            '-O2', '-fsanitize=undefined', '-fno-sanitize-recover=all', file, '-lm', '-o', binary],
        {encoding: 'utf8', timeout: 30000});
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {encoding: 'latin1', timeout: 5000});
    assert.equal(result.signal, null, result.stderr);
    return result;
}

test('all compiler targets emit conventional integer continuations through the shared parser', () => {
    const targets = listCompilerTargets();
    assert.equal(targets.length, CANONICAL_COMPILER_TARGETS.length);
    for (const target of targets) {
        const result = compileSource(integerProgram, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.numericProfile, target.numericProfile);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

for (const profile of ['native-bbcsdl', 'binary64', 'portable-integer']) {
    test(`${profile}: continued arrays, arithmetic and PRINT execute with undefined-behavior checks`, async t => {
        const result = await execute(t, integerProgram, profile);
        assert.equal(result.status, 0);
        assert.equal(result.stdout, 'value=17\r\n');
        assert.equal(result.stderr, '');
    });
}

test('compact C89 runtime diagnostics follow continuation lookahead before DIV', async t => {
    const result = await execute(t, source('PRINT "before"', 'x%=1 DIV 0' + slash,
        slash + '+1', 'END'), 'portable-integer');
    assert.equal(result.status, 1);
    assert.match(result.stdout, /^before\r\nBASIC line 3: division by zero\r\n$/);
    assert.equal(result.stderr, '');
});

for (const [name, expression, operand] of [
    ['negative constant', '-', '0'], ['positive constant', '+', '0'],
    ['NOT constant', 'NOT', '-1'], ['literal builtin', 'LEN(', '"")']
]) test(`compact C89 retains the consumed line when folding a continued ${name}`, async t => {
    const result = await execute(t, source('PRINT "before"', 'x%=1 DIV ' + expression + slash,
        slash + operand, 'END'), 'portable-integer');
    assert.equal(result.status, 1);
    assert.match(result.stdout, /^before\r\nBASIC line 3: division by zero\r\n$/);
    assert.equal(result.stderr, '');
});

for (const operand of ['0', '1 DIV 0']) {
    test(`compact C89 checks an early array bound before the later continued ${operand} subscript`, async t => {
        const result = await execute(t, source('DIM a%(1,1)', 'PRINT "before"',
            'a%(2,' + slash, slash + operand + ')=3', 'END'), 'portable-integer');
        assert.equal(result.status, 1);
        assert.equal(result.stdout, 'before\r\nBASIC line 3: subscript out of range\r\n');
        assert.equal(result.stderr, '');
    });
}

test('compact C89 checks DIM state before evaluating continued subscripts', async t => {
    const result = await execute(t, source('PRINT "before"', 'a%(0+' + slash,
        slash + '0)=3', 'END', 'DIM a%(1)'), 'portable-integer');
    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'before\r\nBASIC line 2: array not dimensioned\r\n');
    assert.equal(result.stderr, '');
});

test('continuation diagnostics preserve numbered source positions and the unchanged source map', () => {
    const code = source('10 value%=1+' + slash, '', '90 ' + slash + '2', '150 PRINT value%', '200 END');
    const result = compileSource(code, {filename: 'numbered.bas'});
    assert.deepEqual(result.sourceMap, {10: 1, 90: 3, 150: 4, 200: 5});
    assert.throws(() => compileSource(code.replace('\\2', '\\USR(2)'), {filename: 'numbered.bas'}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.filename, 'numbered.bas');
        assert.equal(error.code, 'forbidden-feature');
        assert.equal(error.line, 3);
        assert.equal(error.basicLine, 90);
        assert.equal(error.column, 3);
        return true;
    });
});

test('string contents at continuation boundaries cannot be mistaken for compound operators', async t => {
    const result = await execute(t, source('PRINT "+"' + slash, slash + '"="',
        'word$="name":PRINT word$' + slash, slash + '"("', 'END'), 'binary64');
    assert.equal(result.status, 0);
    assert.equal(result.stdout, '+=\r\nname(\r\n');
    assert.equal(result.stderr, '');
});


test('continued DIM structure delimiters fail at the join marker on all targets', () => {
    for (const target of listCompilerTargets()) for (const fixture of structureDelimiterRefusals) {
        assert.throws(() => compileSource(fixture.source, {target: target.id, filename: 'continued-struct.bas'}),
            error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                error.filename === 'continued-struct.bas' && error.line === fixture.markerLine &&
                error.basicLine === fixture.markerBasicLine && error.column === fixture.markerColumn);
    }
});
