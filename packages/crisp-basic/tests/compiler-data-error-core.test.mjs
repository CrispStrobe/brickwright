// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {dataErrorCases} from './compiler-data-error-cases.mjs';

const fixture = id => {
    const result = dataErrorCases.find(item => item.name === `array READ identity: ${id}`);
    assert.ok(result, id);
    return result;
};

test('numeric DATA error identity preserves all C99 and compact target boundaries', () => {
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(fixture('original').source, {target: target.id}), error =>
                error instanceof CompileError && error.code === 'target-profile' && error.line === 1);
        } else {
            const result = compileSource(fixture('original').source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.deepEqual(result.sourceMap, {10: 1, 20: 2, 30: 3, 70: 4, 100: 5, 200: 6});
        }
    }
});

async function sanitized(t, source, numericProfile, {preamble = '', harness = ''} = {}) {
    const directory = await workspace(t), file = join(directory, 'array-read.c'), binary = join(directory, 'array-read');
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
    test(`array read errors preserve ordering and null bindings under ASan/UBSan: ${numericProfile}`, async t => {
        for (const id of ['original', 'undefined-read-before-fn', 'undefined-write-before-fn',
            'null-local', 'after-local', 'after-local-dimensioned', 'return-null',
            'return-element-target', 'failed-dim', 'restore-and-read-cursor']) {
            const current = fixture(id), run = await sanitized(t, current.source, numericProfile);
            assert.equal(run.stdout.toString('latin1'), current.output, id);
            assert.equal(run.stderr.length, 0, id + ': ' + run.stderr.toString());
        }
    });

    test(`repeated failed numeric DATA reads retain no per-error allocations: ${numericProfile}`, async t => {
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
        const counts = [];
        for (const iterations of [1, 25]) {
            const source = fixture('repeated-read').source.replace('TO 3:', `TO ${iterations}:`);
            const run = await sanitized(t, source, numericProfile, {preamble, harness});
            assert.equal(run.stdout.toString('latin1'), '26:200:No such variable\r\n'.repeat(iterations));
            assert.match(run.stderr.toString(), /^\d+\n$/);
            counts.push(Number(run.stderr.toString()));
        }
        assert.equal(counts[1], counts[0], 'caught reads must not accumulate discarded ownership');
    });
}
