// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {CANONICAL_COMPILER_TARGETS} from './fixtures/compiler-target-cases.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {blockIfContinuationCases, blockIfContinuationOracleRefusals} from './compiler-block-if-continuation-cases.mjs';

const slash = '\\';
const source = (...lines) => lines.join('\n') + '\n';
// Windows native C toolchains use the supported binary64 profile. Keep the
// native-bbcsdl profile independently exercised on the Unix host jobs.
const richProfiles = process.platform === 'win32' ? ['binary64'] : ['native-bbcsdl', 'binary64'];

async function execute(t, code, numericProfile) {
    const directory = await workspace(t), file = join(directory, 'block-if.c');
    const binary = join(directory, process.platform === 'win32' ? 'block-if.exe' : 'block-if');
    await writeFile(file, compileSource(code, {numericProfile, filename: 'block-if.bas'}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', [
        numericProfile === 'portable-integer' ? '-std=c89' : '-std=c99',
        '-pedantic-errors', '-O2',
        ...(process.platform === 'win32' ? [] : ['-fsanitize=undefined', '-fno-sanitize-recover=all']),
        file, '-lm', '-o', binary
    ], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {timeout: 5000});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr.toString());
    return result;
}

for (const numericProfile of richProfiles) {
    for (const fixture of blockIfContinuationCases) {
        test(numericProfile + ': continued block IF fixed output: ' + fixture.name, async t => {
            const result = await execute(t, fixture.source, numericProfile);
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(result.stderr.length, 0);
        });
    }
}
for (const fixture of blockIfContinuationCases.filter(item => item.compact)) {
    test('portable-integer: continued block IF fixed output: ' + fixture.name, async t => {
        const result = await execute(t, fixture.source, 'portable-integer');
        assert.equal(result.status, 0, result.stderr.toString());
        assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'));
        assert.equal(result.stderr.length, 0);
    });
}

test('all catalog targets preserve integer block conditions and nested physical skips', () => {
    const targets = listCompilerTargets();
    assert.equal(targets.length, CANONICAL_COMPILER_TARGETS.length);
    for (const target of targets) {
        for (const id of ['nested-0-0', 'continued-outer-1-1', 'loops']) {
            const fixture = blockIfContinuationCases.find(item => item.id === id);
            const result = compileSource(fixture.source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.equal(result.metadata.numericProfile, target.numericProfile);
            assert.equal(result.metadata.independentImplementation, true);
            assert.equal(result.metadata.interpreterEmbedded, false);
        }
    }
});

test('continued structure conditions preserve the compact structure boundary on every target', () => {
    const fixture = blockIfContinuationCases.find(item => item.id === 'numeric-members');
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(fixture.source, {target: target.id}),
                error => error instanceof CompileError && error.code === 'target-profile' &&
                    /structures require the full C99 profile/.test(error.message));
        } else {
            const result = compileSource(fixture.source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.equal(result.metadata.interpreterEmbedded, false);
        }
    }
});

test('numbered continued block conditions retain the unchanged physical source map', () => {
    const fixture = blockIfContinuationCases.find(item => item.id === 'blank-record');
    const result = compileSource(fixture.source);
    assert.deepEqual(result.sourceMap, {10: 1, 70: 3, 100: 4, 150: 5, 170: 6, 210: 7, 300: 8});
});

const malformed = [
    {name: 'missing leading marker', column: 7, source: source(
        '10 IF 1+' + slash, '70 0 THEN', '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    {name: 'spaces after marker', column: 7, source: source(
        '10 IF 1+' + slash + ' ', '70 ' + slash + '0 THEN', '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    {name: 'space after THEN', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 THEN ', '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    {name: 'tab after THEN', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 THEN\t', '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    {name: 'THEN before marker', column: 12, source: source(
        '10 IF 1 THEN ' + slash, '70 ' + slash, '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    // A continued IF without THEN only evaluates its condition; it is compiled
    // (see continued-condition-only in compiler-control-forms-cases.mjs).
    {name: 'colon before header', column: 13, source: source(
        '10 x%=1:IF x%+' + slash, '70 ' + slash + '0 THEN', '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    {name: 'colon after THEN', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 THEN:', '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    {name: 'nested inline prefix', column: 17, source: source(
        '10 IF 1 THEN IF 1+' + slash, '70 ' + slash + '0 THEN', '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    {name: 'continued event handler', column: 21, source: source(
        '10 ON CLOSE PROCclose:' + slash, '70 ' + slash + 'END', '150 END', '200 DEF PROCclose', '210 ENDPROC')},
    {name: 'split call delimiter', column: 12, source: source(
        '10 IF FNvalue' + slash, '70 ' + slash + '(1) THEN', '100 PRINT "wrong"', '110 ENDIF', '150 END',
        '200 DEF FNvalue(n%)=n%')},
    {name: 'incomplete exponent', column: 5, source: source(
        '10 IF 1E' + slash, '70 ' + slash + '+2 THEN', '100 PRINT "wrong"', '110 ENDIF', '150 END')},
    {name: 'split comparison operator', column: 7, source: source(
        '10 IF 1<' + slash, '70 ' + slash + '=2 THEN', '100 PRINT "wrong"', '110 ENDIF', '150 END')}
];

for (const fixture of malformed) {
    test('all targets retain exact continued-block refusal location: ' + fixture.name, () => {
        for (const target of listCompilerTargets()) {
            assert.throws(() => compileSource(fixture.source, {target: target.id, filename: 'block-if-malformed.bas'}),
                error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                    error.filename === 'block-if-malformed.bas' && error.line === 1 &&
                    error.basicLine === 10 && error.column === fixture.column);
        }
    });
}
for (const fixture of blockIfContinuationOracleRefusals) {
    test('all targets retain observed physical-record refusal: ' + fixture.name, () => {
        for (const target of listCompilerTargets()) {
            assert.throws(() => compileSource(fixture.source, {target: target.id}),
                error => error instanceof CompileError && error.code === 'unsupported-continuation');
        }
    });
}

const jumpProgram = (jump, emptyMiddle = false, handler = false) => source(
    handler ? '10 ON ERROR PRINT "caught":END' : '10 PRINT "before"',
    '20 ' + jump,
    '30 IF 0+' + slash,
    '50 ' + slash + (emptyMiddle ? slash : '0+' + slash),
    '90 ' + slash + '0 THEN',
    '100 PRINT "wrong"',
    '110 ELSE',
    '120 PRINT "no"',
    '130 ENDIF',
    '140 END'
);

for (const targetLine of [50, 90]) for (const mode of ['GOTO', 'GOSUB']) {
    test('static ' + mode + ' refuses continued header record ' + targetLine + ' on every target', () => {
        for (const target of listCompilerTargets()) {
            assert.throws(() => compileSource(jumpProgram(mode + ' ' + targetLine), {target: target.id}),
                error => error instanceof CompileError && error.code === 'unsupported-jump' &&
                    error.line === 2 && error.basicLine === 20);
        }
    });
}
test('a static jump into a marker-only header record also refuses before C emission', () => {
    for (const target of listCompilerTargets()) {
        assert.throws(() => compileSource(jumpProgram('GOTO 50', true), {target: target.id}),
            error => error instanceof CompileError && error.code === 'unsupported-jump' && error.line === 2);
    }
});
test('unreachable literal jumps do not authorize a middle-of-header entry', () => {
    for (const target of listCompilerTargets()) {
        assert.throws(() => compileSource(jumpProgram('IF 0 THEN GOTO 90'), {target: target.id}),
            error => error instanceof CompileError && error.code === 'unsupported-jump');
    }
});

for (const numericProfile of richProfiles) {
    for (const targetLine of [50, 90]) for (const mode of ['GOTO', 'GOSUB']) {
        test(numericProfile + ': dynamic ' + mode + ' refuses continued header record ' + targetLine, async t => {
            const result = await execute(t, jumpProgram('n%=' + targetLine + ':' + mode + ' n%', false, true), numericProfile);
            assert.equal(result.status, 1);
            assert.equal(result.stdout.length, 0, 'terminal refusal must not enter the body or a BASIC error handler');
            assert.match(result.stderr.toString(),
                /^BASIC line 2: unsupported-jump: cannot enter a continued block-IF condition\r?\n$/);
        });
    }
    test(numericProfile + ': dynamic entry into a marker-only header record is a terminal refusal', async t => {
        const result = await execute(t, jumpProgram('n%=50:GOTO n%', true, true), numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stdout.length, 0);
        assert.match(result.stderr.toString(),
            /^BASIC line 2: unsupported-jump: cannot enter a continued block-IF condition\r?\n$/);
    });
    test(numericProfile + ': the first physical header record remains a valid static and dynamic jump target', async t => {
        for (const jump of ['GOTO 30', 'n%=30:GOTO n%']) {
            const result = await execute(t, jumpProgram(jump), numericProfile);
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from('before\r\nno\r\n'));
            assert.equal(result.stderr.length, 0);
        }
    });
}
