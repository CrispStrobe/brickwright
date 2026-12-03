// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {arrayLookupCases} from './compiler-array-lookup-cases.mjs';

async function sanitized(t, source, numericProfile, {preamble = '', harness = ''} = {}) {
    const directory = await workspace(t), file = join(directory, 'lookup.c'), binary = join(directory, 'lookup');
    await writeFile(file, preamble + compileSource(source, {numericProfile}).c + harness);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', [
        '-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
        '-fno-sanitize-recover=all', file, '-lm', '-o', binary
    ], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(binary, [], {timeout: 5000, maxBuffer: 1 << 20,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(run.error);
    assert.equal(run.signal, null);
    assert.equal(run.status, 0, run.stderr.toString());
    return run;
}

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const fixture of arrayLookupCases) {
        test(`array lookup under ASan/UBSan ${numericProfile}: ${fixture.id}`, async t => {
            const run = await sanitized(t, fixture.source, numericProfile);
            assert.deepEqual(run.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(run.stderr.length, 0, run.stderr.toString());
        });
    }
}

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

// Original independent allocation counterexamples, changing only repetitions.
// Each failed expression must release its staging strings/buffer and retained
// destination without committing the partially evaluated result.
const ownershipCases = [
    ['copy', 'LOCAL b()\nDIM b(3)\nb()=1', 'b()=a()'],
    ['staged-numeric', 'LOCAL b()\nDIM b(3)\nb()=1', 'b()=b()+a()'],
    ['staged-strings', 'LOCAL b$()\nDIM b$(3)\nb$()="x"', 'b$()=b$()+a$()'],
    ['owned-string', 'LOCAL b$()\nDIM b$(3)\nb$()="x"', 'b$()=b$()+(STRING$(32,"x"))+a$()'],
    ['dot-left', 'LOCAL b()\nDIM b(1,1)\nb()=1', 'b()=a().b()'],
    ['dot-right', 'LOCAL b()\nDIM b(1,1)\nb()=1', 'b()=b().a()']
];
for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const [id, setup, statement] of ownershipCases) {
        test(`caught array lookup frees staging ${numericProfile}: ${id}`, async t => {
            const counts = [];
            for (const repetitions of [1, 25]) {
                const source = `FOR i%=1 TO ${repetitions}:PROCp:NEXT\nPRINT "done"\nEND\nDEF PROCp\n` +
                    setup + '\nON ERROR LOCAL ENDPROC\n' + statement + '\nENDPROC\n';
                const run = await sanitized(t, source, numericProfile,
                    {preamble: allocationPreamble, harness: allocationHarness});
                assert.equal(run.stdout.toString('latin1'), 'done\r\n');
                assert.match(run.stderr.toString(), /^\d+\n$/);
                counts.push(Number(run.stderr.toString()));
            }
            assert.equal(counts[1], counts[0], 'caught lookup errors must not accumulate owned temporaries');
        });
    }
}

test('array lookup corrections retain all C99 and compact target boundaries', () => {
    for (const id of ['original-swap-element-first', 'original-dim-query', 'original-copy-rhs']) {
        const fixture = arrayLookupCases.find(fixture => fixture.id === id);
        for (const target of listCompilerTargets()) {
            if (target.numericProfile === 'portable-integer') {
                assert.throws(() => compileSource(fixture.source, {target: target.id}), error =>
                    error instanceof CompileError && error.code === 'target-profile' && error.line === 1 && error.column === 2);
            } else assert.equal(compileSource(fixture.source, {target: target.id}).metadata.target, target.id);
        }
    }
});

test('array lookup work preserves the continued SWAP refusal', () => {
    for (const statement of ['b=1:SWAP a(\\\n70 \\0),b', 'b=1:SWAP b,a(\\\n70 \\0)']) {
        const source = '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n20 ' + statement + '\n100 END\n';
        assert.throws(() => compileSource(source), error => error instanceof CompileError &&
            error.code === 'unsupported-continuation' && error.line === 2 && error.column === 6);
    }
});
