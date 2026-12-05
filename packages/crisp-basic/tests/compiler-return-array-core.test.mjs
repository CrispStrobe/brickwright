// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {returnArrayCases} from './compiler-return-array-cases.mjs';

const source = returnArrayCases.find(fixture => fixture.id === 'fresh').source;
test('all C99 targets emit whole-array RETURN while compact targets keep their definition boundary', () => {
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer')
            assert.throws(() => compileSource(source, {target: target.id}), /PROC\/FN definitions require the full C99 profile/);
        else assert.equal(compileSource(source, {target: target.id}).metadata.target, target.id);
    }
});

test('RETURN array formals and actuals require adjacent named whole arrays', () => {
    for (const actual of ['1', 'a%', 'a%(0)', '(a%())', 'a% ()', 'FNvalue', 'a%()+1']) {
        const source = `DIM a%(0)\nPROCtake(${actual})\nEND\nDEF PROCtake(RETURN x%())\nENDPROC\nDEF FNvalue=0\n`;
        assert.throws(() => compileSource(source, {filename: 'return-array-actual.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.filename, 'return-array-actual.bas');
            assert.equal(error.line, 2);
            return true;
        }, actual);
    }
    for (const formal of ['RETURN a%(0)', 'RETURN a% ()', 'RETURN a%(),RETURN a%()', 'RETURN a%(),a%()']) {
        assert.throws(() => compileSource(`END\nDEF PROCtake(${formal})\nENDPROC\n`), CompileError, formal);
    }
});

test('RETURN arrays refuse mismatched element types instead of reinterpreting raw descriptors', () => {
    for (const [actual, formal] of [['a$()', 'v%()'], ['a%()', 'v()'], ['a#()', 'v()'], ['a&()', 'v%()']]) {
        assert.throws(() => compileSource(`10 PROCtake(${actual})\n20 END\n40 DEF PROCtake(RETURN ${formal})\n60 ENDPROC\n`,
            {filename: 'return-array-type.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.code, 'unsupported-return-array-type');
            assert.equal(error.line, 1);
            assert.equal(error.basicLine, 10);
            return true;
        });
    }
});

test('whole-array int64 RETURN compiles on binary64 and keeps the board refusal', () => {
    const source = 'PROCtake(a%%())\nEND\nDEF PROCtake(RETURN v%%())\nDIM v%%(0)\nENDPROC\n';
    compileSource(source, {numericProfile: 'binary64'});
    assert.throws(() => compileSource(source, {target: 'pico'}), error => {
        assert.ok(error instanceof CompileError);
        assert.equal(error.code, 'target-precision');
        return true;
    });
});

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const id of ['duplicate', 'recursive', 'laterdimension', 'later-swap', 'local-string-result', 'private-formal', 'churn']) {
        const fixture = returnArrayCases.find(item => item.id === id);
        test(`${numericProfile}: RETURN array ${id} with address and undefined-behavior checks`, async t => {
            const directory = await workspace(t), input = join(directory, 'return-array.c'), binary = join(directory, 'return-array');
            await writeFile(input, compileSource(fixture.source, {numericProfile}).c);
            const compiled = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
                    '-fno-sanitize-recover=all', input, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
            assert.ifError(compiled.error);
            assert.equal(compiled.status, 0, compiled.stderr);
            const actual = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000,
                env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
            assert.ifError(actual.error);
            assert.equal(actual.signal, null, actual.stderr.toString());
            assert.equal(actual.status, 0, actual.stderr.toString());
            assert.deepEqual(actual.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(actual.stderr.length, 0);
        });
    }
    test(`${numericProfile}: caller-local RETURN arrays release every allocation after repeated calls`, async t => {
        const directory = await workspace(t);
        const instrumentation = `
static long cb_test_live_allocations;
static void *cb_test_malloc(size_t size) {
    void *result = malloc(size);
    if (result) ++cb_test_live_allocations;
    return result;
}
static void cb_test_free(void *pointer) {
    if (pointer) --cb_test_live_allocations;
    free(pointer);
}
static void cb_test_allocation_report(void) {
    fprintf(stderr, "allocations=%ld\\n", cb_test_live_allocations);
}
#define malloc cb_test_malloc
#define free cb_test_free
`;
        for (const iterations of [5, 100]) {
            const fixture = returnArrayCases.find(item => item.id === 'churn');
            let generated = compileSource(fixture.source.replace('TO 100', `TO ${iterations}`), {numericProfile}).c;
            assert.ok(generated.includes('static unsigned long cb_line;'));
            generated = generated.replace('static unsigned long cb_line;', instrumentation + '\nstatic unsigned long cb_line;')
                .replace('int main(void) { cb_platform_init();', 'int main(void) { atexit(cb_test_allocation_report); cb_platform_init();');
            const input = join(directory, `return-array-${iterations}.c`), binary = join(directory, `return-array-${iterations}`);
            await writeFile(input, generated);
            const compiled = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-O2', input, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
            assert.ifError(compiled.error);
            assert.equal(compiled.status, 0, compiled.stderr);
            const actual = spawnSync(binary, [], {encoding: 'utf8', timeout: 5000});
            assert.ifError(actual.error);
            assert.equal(actual.status, 0, actual.stderr);
            assert.equal(actual.stdout, fixture.output);
            assert.equal(actual.stderr, 'allocations=0\n');
        }
    });
}
