import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const compactSource = [
    '10 s% = 0 : i% = 1',
    '20 IF i% > 4 THEN 60',
    '30 ON i% GOSUB 100, 110, 120 ELSE s% += 100',
    '40 i% += 1 : GOTO 20',
    '60 PRINT ;s%',
    '70 END',
    '100 s% += 1 : RETURN',
    '110 s% += 10 : RETURN',
    '120 s% += 20 : RETURN'
].join('\n') + '\n';

test('line flow emits on all 21 C99 targets and all 14 compact targets for static integer jumps', () => {
    for (const target of listCompilerTargets()) {
        const result = compileSource(compactSource, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

test('compact C89 compiles and executes GOTO, GOSUB/RETURN, and ON GOSUB cleanly under UBSan', async t => {
    const dir = await workspace(t), file = join(dir, 'flow.c'), bin = join(dir, 'flow');
    await writeFile(file, compileSource(compactSource, {numericProfile: 'portable-integer'}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c89', '-pedantic-errors', '-O1', '-g', '-fsanitize=undefined', '-fno-sanitize-recover=all', file, '-o', bin],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(bin, [], {encoding: 'buffer', timeout: 5000});
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr.toString());
    assert.equal(run.stdout.toString('latin1'), '131\r\n');
});

test('C99 ASan/UBSan verifies GOSUB stack cleanup and CASE string release on GOTO exit', async t => {
    const source = [
        '10 FOR k% = 1 TO 10',
        '20 GOSUB 100',
        '30 NEXT',
        '40 PRINT "ok"',
        '50 END',
        '100 CASE "tag" + STR$(k%) OF',
        '110 WHEN "tag5": GOTO 130',
        '120 ENDCASE',
        '130 RETURN'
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
        assert.equal(run.stdout.toString('latin1'), 'ok\r\n');
    }
});

test('cross-frame jumps, jumps into FOR/CASE, and missing static targets fail closed', () => {
    for (const [source, code] of [
        ['10 GOTO 40\n20 END\n30 DEF PROCp\n40 PRINT 1\n50 ENDPROC\n', 'unsupported-jump'],
        ['10 GOTO 30\n20 END\n30 DEF PROCp\n40 ENDPROC\n', 'unsupported-jump'],
        ['10 GOTO 30\n20 FOR i% = 1 TO 3\n30 PRINT i%\n40 NEXT\n', 'unsupported-jump'],
        ['10 GOTO 30\n20 CASE 1 OF\n30 WHEN 1: PRINT 1\n40 ENDCASE\n', 'unsupported-jump'],
        ['10 GOTO 999\n20 END\n', 'no-such-line']
    ]) {
        assert.throws(() => compileSource(source, {filename: 'jump-boundary.bas'}), error =>
            error instanceof CompileError && error.code === code && error.line === 1);
    }
});
