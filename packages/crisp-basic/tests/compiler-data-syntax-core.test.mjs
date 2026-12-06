// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {dataSyntaxCases} from './compiler-data-syntax-cases.mjs';

async function sanitized(t, source, numericProfile, {preamble = '', harness = ''} = {}) {
    const directory = await workspace(t), file = join(directory, 'data-syntax.c'), binary = join(directory, 'data-syntax');
    await writeFile(file, preamble + compileSource(source, {numericProfile}).c + harness);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
            '-fno-sanitize-recover=all', file, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(binary, [], {timeout: 5000,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr.toString());
    return run;
}

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    test(`numeric DATA syntax preserves error order and source records under ASan/UBSan: ${numericProfile}`, async t => {
        for (const fixture of dataSyntaxCases) {
            const run = await sanitized(t, fixture.source, numericProfile);
            assert.equal(run.stdout.toString('latin1'), fixture.output, fixture.id);
            assert.equal(run.stderr.length, 0, fixture.id + ': ' + run.stderr.toString());
        }
    });

    test(`caught DATA syntax errors release finished string operands: ${numericProfile}`, async t => {
        const preamble = '#include <stdlib.h>\n' +
            'static void *tracked_malloc(size_t); static void *tracked_realloc(void *,size_t); static void tracked_free(void *);\n' +
            '#define malloc tracked_malloc\n#define realloc tracked_realloc\n#define free tracked_free\n#define main cb_example_main\n';
        const harness = `
#undef malloc
#undef realloc
#undef free
#undef main
static size_t live_allocations;
static void *tracked_malloc(size_t n) { void *p=malloc(n); if(p)++live_allocations; return p; }
static void *tracked_realloc(void *old,size_t n) {
    int had_old=old!=NULL; void *p=realloc(old,n);
    if(p&&!had_old)++live_allocations;
    else if(!p&&!n&&had_old)--live_allocations;
    return p;
}
static void tracked_free(void *p) { if(p)--live_allocations; free(p); }
static void report_allocations(void) { fprintf(stderr,"%zu\\n",live_allocations); }
int main(void) { atexit(report_allocations); return cb_example_main(); }
`;
        for (const data of ['s$+)', 's$+("x"+)', '(s$', 's$+("x"+missing+)',
            '(s$+1)+', '(-s$)+', '(s$=1)+', '(1+s$)+', 's$+(s$+1)+']) {
            const counts = [];
            for (const iterations of [1, 25]) {
                const source = '10 s$=STRING$(128,"x")\n' +
                    `20 FOR i%=1 TO ${iterations}:PROCp:NEXT\n` +
                    '30 PRINT "done"\n40 END\n100 DEF PROCp\n' +
                    '110 ON ERROR LOCAL ENDPROC\n120 RESTORE 200:READ n%\n' +
                    '130 ENDPROC\n200 DATA ' + data + '\n';
                const run = await sanitized(t, source, numericProfile, {preamble, harness});
                assert.equal(run.stdout.toString('latin1'), 'done\r\n', data);
                assert.match(run.stderr.toString(), /^\d+\n$/);
                counts.push(Number(run.stderr.toString()));
            }
            // Global bindings and the current REPORT$ remain live; their count
            // must not grow with abandoned DATA-expression frames.
            assert.equal(counts[1], counts[0], data);
        }
        // Both transient ownership layers must be popped once when DATA
        // fails inside a later FN actual, after a structure-array argument
        // has already been retained by the existing call staging.
        const fixture = dataSyntaxCases.find(item => item.id === 'repeated-data-inside-structure-argument');
        const combinedCounts = [];
        for (const iterations of [1, 25]) {
            const source = fixture.source.replace('TO 3:', `TO ${iterations}:`);
            const run = await sanitized(t, source, numericProfile, {preamble, harness});
            assert.equal(run.stdout.toString('latin1'),
                '26:400:No such variable\r\n'.repeat(iterations) + 'retained:done\r\n');
            assert.match(run.stderr.toString(), /^\d+\n$/);
            combinedCounts.push(Number(run.stderr.toString()));
        }
        assert.equal(combinedCounts[1], combinedCounts[0], 'composed DATA and call staging');
    });
}

test('numeric DATA syntax retains all C99 target and compact refusal boundaries', () => {
    for (const target of listCompilerTargets()) {
        for (const fixture of [...dataSyntaxCases.slice(0, 2),
            dataSyntaxCases.find(item => item.id === 'two-owned-before-unknown'),
            ...dataSyntaxCases.filter(item => item.id.startsWith('unclosed-unknown-array'))]) {
            if (target.numericProfile === 'portable-integer') {
                // Compact discovery diagnoses this fixture's string binding
                // before its statement walk reaches the ON ERROR boundary.
                const line = fixture.id === 'two-owned-before-unknown' ? 2 : 1;
                assert.throws(() => compileSource(fixture.source, {target: target.id}), error =>
                    error instanceof CompileError && error.code === 'target-profile' && error.line === line);
            } else {
                const result = compileSource(fixture.source, {target: target.id});
                assert.equal(result.metadata.target, target.id);
                if (fixture.id === 'data-empty' || fixture.id === 'data-invalid')
                    assert.deepEqual(result.sourceMap, {10: 1, 20: 2, 30: 3, 40: 4, 100: 5});
            }
        }
    }
});

test('deferred DATA errors preserve explicit indirection, continuation and whole-array refusals', () => {
    for (const source of [
        'READ n%\nEND\nDATA !P%\n',
        'READ n%\nEND\nDATA 1\\\n',
        'READ s$\nEND\nDATA "literal"\\\n',
        'READ n%\nEND\nDATA missing()\n',
        'READ n%\nEND\nDATA a().b()\n'
    ]) {
        assert.throws(() => compileSource(source), error => error instanceof CompileError && error.line === 3);
    }
});
