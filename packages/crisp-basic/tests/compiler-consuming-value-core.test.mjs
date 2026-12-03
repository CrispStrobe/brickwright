// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {consumingValueCases} from './compiler-consuming-value-cases.mjs';

const allocationPreamble =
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
static void report_allocations(void) {
    unsigned int pending=0;
#ifdef CB_HAS_ERROR_TRAPPING
    pending=cb_pending_top!=NULL;
#endif
    fprintf(stderr,"live=%zu;pending=%u\\n",live_allocations,pending);
}
int main(void) { atexit(report_allocations); return cb_example_main(); }
`;

async function sanitized(t, source, numericProfile, track = false) {
    const directory = await workspace(t), file = join(directory, 'consuming-value.c'),
        binary = join(directory, 'consuming-value');
    let c = compileSource(source, {numericProfile}).c;
    if (track) {
        // Preserve the generated MinGW configuration before the libc headers.
        const anchor = 'static unsigned long cb_line;';
        assert.equal(c.split(anchor).length, 2);
        c = c.replace(anchor, allocationPreamble + anchor) + allocationHarness;
    }
    await writeFile(file, c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
            '-fno-sanitize-recover=all', file, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    // Explicit allocation accounting supplements ASan/UBSan on ptrace hosts;
    // it does not replace the unchanged full-strength hosted LeakSanitizer gate.
    const run = spawnSync(binary, [], {timeout: 5000,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(run.error);
    assert.equal(run.signal, null);
    assert.equal(run.status, 0, run.stderr.toString());
    return run;
}

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const fixture of consumingValueCases) {
        test(`consuming value ASan/UBSan ${numericProfile}: ${fixture.name}`, async t => {
            const run = await sanitized(t, fixture.source, numericProfile);
            assert.equal(run.stdout.toString('latin1'), fixture.output);
            assert.equal(run.stderr.length, 0, run.stderr.toString());
        });
    }
    for (const fixture of consumingValueCases.filter(item => item.allocationProbe)) {
        test(`consuming value bounded ownership ${numericProfile}: ${fixture.name}`, async t => {
            const counts = [];
            for (const iterations of [1, 25]) {
                const original = `TO ${fixture.allocationIterations}`;
                assert.equal(fixture.source.split(original).length, 2);
                const run = await sanitized(t, fixture.source.replace(original, `TO ${iterations}`), numericProfile, true);
                assert.equal(run.stdout.toString('latin1'), fixture.output);
                const match = /^live=(\d+);pending=0\n$/.exec(run.stderr.toString());
                assert.ok(match, run.stderr.toString());
                counts.push(Number(match[1]));
            }
            // Current bindings and REPORT$ can remain live. Repeated caught
            // failures must not retain old owned inputs or pending records.
            assert.equal(counts[1], counts[0], JSON.stringify({name: fixture.name, counts}));
        });
    }
}

test('consuming value cleanup preserves every C99 and compact target boundary', () => {
    const fixture = consumingValueCases.find(item =>
        item.name === 'consuming value retains caller coordinates after a successful FN result');
    assert.ok(fixture);
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(fixture.source, {target: target.id, filename: 'consuming-value.bas'}),
                error => error instanceof CompileError && error.code === 'target-profile' && error.line === 5 &&
                    error.basicLine === 100 && error.filename === 'consuming-value.bas');
        } else {
            const result = compileSource(fixture.source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.deepEqual(result.sourceMap, {10: 1, 20: 2, 30: 3, 40: 4, 100: 5, 110: 6});
        }
    }
});
