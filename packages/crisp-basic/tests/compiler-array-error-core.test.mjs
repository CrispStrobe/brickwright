// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {arrayErrorCases} from './compiler-array-error-cases.mjs';

// Allow extra time for sanitizer process startup on macOS.
const sanitizerRunTimeout = process.platform === 'darwin' ? 45000 : 5000;

async function sanitized(t, source, numericProfile, {preamble = '', harness = ''} = {}) {
    const directory = await workspace(t), cPath = join(directory, 'array-errors.c');
    const binary = join(directory, 'array-errors');
    await writeFile(cPath, preamble + compileSource(source, {numericProfile}).c + harness);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', [
        '-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration',
        '-O1', '-g', '-fsanitize=address,undefined', '-fno-sanitize-recover=all',
        cPath, '-lm', '-o', binary
    ], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(binary, [], {timeout: sanitizerRunTimeout,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(run.error);
    assert.equal(run.signal, null);
    assert.equal(run.status, 0, run.stderr.toString());
    return run;
}

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const fixture of arrayErrorCases) {
        test(`array errors under ASan/UBSan ${numericProfile}: ${fixture.id}`, async t => {
            const run = await sanitized(t, fixture.source, numericProfile);
            assert.deepEqual(run.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(run.stderr.length, 0, run.stderr.toString());
        });
    }
}

test('array error paths retain the explicit C99 and compact target boundaries', () => {
    const selected = new Set(['dim-string', 'query-string', 'index-read-string', 'extra-index-write']);
    for (const fixture of arrayErrorCases.filter(fixture => selected.has(fixture.id))) {
        for (const target of listCompilerTargets()) {
            if (target.numericProfile === 'portable-integer') {
                // Compact discovery checks a DIM constant before emitting the
                // handler refusal; retain that earlier source-mapped boundary.
                const line = fixture.id === 'dim-string' ? 2 : 1;
                const column = fixture.id === 'dim-string' ? 9 : 2;
                assert.throws(() => compileSource(fixture.source, {target: target.id}), error =>
                    error instanceof CompileError && error.code === 'target-profile' &&
                    error.line === line && error.column === column);
            } else {
                assert.equal(compileSource(fixture.source, {target: target.id}).metadata.target, target.id);
            }
        }
    }
});

const allocationPreamble = '#include <stdlib.h>\n' +
    'static void *tracked_malloc(size_t); static void *tracked_realloc(void *,size_t); static void tracked_free(void *);\n' +
    '#define malloc tracked_malloc\n#define realloc tracked_realloc\n#define free tracked_free\n#define main cb_example_main\n';
const allocationHarness = `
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

// Catching an error abandons its C frame. Address sanitizers alone cannot
// establish that the evaluated string was released before that jump: count
// live owned allocations independently across repeated failures as well.
for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const [id, setup, statement] of [
        ['dim-bound', '', 'DIM a%(STRING$(8,"x"))'],
        ['dim-axis', 'DIM a%(1)\n', 'x=DIM(a%(),STRING$(8,"x"))'],
        ['read-index', 'DIM a%(1)\n', 'x=a%(STRING$(8,"x"))'],
        ['write-index', 'DIM a%(1)\n', 'a%(STRING$(8,"x"))=1'],
        ['member-index', 'DIM s{a%(1)}\n', 'x=s.a%(STRING$(8,"x"))'],
        ['redim-string-bound', 'DIM a%(1)\n', 'DIM a%(STRING$(8,"x"))'],
        ['redim-shape', 'DIM a$(1):a$(0)="retained"\n', 'DIM a$(2)']
    ]) {
        test(`caught array errors release temporaries ${numericProfile}: ${id}`, async t => {
            const counts = [];
            for (const iterations of [1, 25]) {
                const source = setup + `FOR i%=1 TO ${iterations}:PROCp:NEXT\nPRINT "done"\nEND\n` +
                    'DEF PROCp\nON ERROR LOCAL ENDPROC\n' + statement + '\nENDPROC\n';
                const run = await sanitized(t, source, numericProfile,
                    {preamble: allocationPreamble, harness: allocationHarness});
                assert.equal(run.stdout.toString('latin1'), 'done\r\n');
                assert.match(run.stderr.toString(), /^\d+\n$/);
                counts.push(Number(run.stderr.toString()));
            }
            assert.equal(counts[1], counts[0], `${numericProfile} ${id} retains an abandoned allocation`);
        });
    }
}
