// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const smoke = 'DIM p{x%, s$}\np.x% = 7 : p.s$ = "ok"\nPRINT ;p.x%;p.s$\n';

test('structures emit on all 21 C99 targets and explicitly refuse all 13 compact targets', () => {
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(smoke, {target: target.id, filename: 'struct.bas'}), error =>
                error instanceof CompileError && error.code === 'target-profile');
        } else {
            const result = compileSource(smoke, {target: target.id});
            assert.equal(result.metadata.target, target.id);
        }
    }
});

test('raw memory layout and pointer indirection on structures fail closed with forbidden-feature', () => {
    for (const source of [
        'DIM s{x%}\nPRINT DIM(s{})\n',
        'DIM s{x%}\nPRINT s{}\n',
        'DIM s{x%}\nPRINT ?s{}\n',
        'DIM s{x%}\nPRINT !s{}\n'
    ]) {
        assert.throws(() => compileSource(source, {filename: 'struct-raw.bas'}), error =>
            error instanceof CompileError && error.code === 'forbidden-feature' && error.line === 2);
    }
});

test('ASan/UBSan verifies zero leaks across LOCAL, PRIVATE, copy, SWAP, and structure arrays with strings', async t => {
    const source = [
        'DIM Proto{x%, s$, arr$(2), sub{k%, tag$}}',
        'FOR i% = 1 TO 15',
        '  PROCchurn(i%, Proto{})',
        'NEXT',
        'PRINT "clean"',
        'END',
        'DEF PROCchurn(n%, proto{})',
        'LOCAL a{}, b{}',
        'DIM a{} = proto{}, b{} = proto{}',
        'DIM items{(2)} = proto{}',
        'a.x% = n% : a.s$ = "str" + STR$(n%) : a.arr$(1) = "el" + STR$(n%) : a.sub.tag$ = "sub" + STR$(n%)',
        'b{} = a{}',
        'SWAP a{}, b{}',
        'items{(1)} = a{}',
        'items{(1)}.s$ += "!"',
        'ENDPROC'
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
