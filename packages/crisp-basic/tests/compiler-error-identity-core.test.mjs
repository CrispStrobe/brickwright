// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {errorIdentityCases} from './compiler-error-identity-cases.mjs';

async function sanitized(t, source, numericProfile, {preamble = '', harness = ''} = {}) {
    const dir = await workspace(t), file = join(dir, 'identity.c'), bin = join(dir, 'identity');
    await writeFile(file, preamble + compileSource(source, {numericProfile}).c + harness);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
            '-fno-sanitize-recover=all', file, '-lm', '-o', bin],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(bin, [], {timeout: 5000,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr.toString());
    return run;
}

// Every full original reproducer runs under both address and undefined-behavior
// sanitizers, alongside side-effect/order and type-precedence companions.
for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const fixture of errorIdentityCases) {
        test(`runtime error identity under ASan/UBSan ${numericProfile}: ${fixture.id}`, async t => {
            const run = await sanitized(t, fixture.source, numericProfile);
            const binary64 = numericProfile === 'binary64' || ['arm', 'arm64'].includes(process.arch);
            const expected = binary64 && fixture.binary64Output !== undefined
                ? fixture.binary64Output : fixture.output;
            assert.equal(run.stdout.toString('latin1'), expected);
            assert.equal(run.stderr.length, 0, run.stderr.toString());
        });
    }
}

test('runtime error identity corrections retain C99 and compact target boundaries', () => {
    for (const fixture of errorIdentityCases.slice(0, 8)) {
        for (const target of listCompilerTargets()) {
            if (target.numericProfile === 'portable-integer') {
                const line = fixture.id === 'continued-dim-negative-bound' ? 3 : 1;
                const code = line === 3 ? 'target-capacity' : 'target-profile';
                assert.throws(() => compileSource(fixture.source, {target: target.id}), error =>
                    error instanceof CompileError && error.code === code && error.line === line);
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

test('caught square-root errors release owned arguments without accumulating allocations', async t => {
    for (const statement of ['x=SQR(-1)', 'x=SQR(STRING$(8,"x"))']) {
        for (const numericProfile of ['native-bbcsdl', 'binary64']) {
            const counts = [];
            for (const iterations of [1, 25]) {
                const source = `FOR i%=1 TO ${iterations}:PROCp:NEXT\nPRINT "done"\nEND\n` +
                    'DEF PROCp\nON ERROR LOCAL ENDPROC\n' + statement + '\nENDPROC\n';
                const run = await sanitized(t, source, numericProfile,
                    {preamble: allocationPreamble, harness: allocationHarness});
                assert.equal(run.stdout.toString('latin1'), 'done\r\n');
                assert.match(run.stderr.toString(), /^\d+\n$/);
                counts.push(Number(run.stderr.toString()));
            }
            // The currently visible REPORT$ is retained; repeating the caught
            // error may replace it but must not retain old argument storage.
            assert.equal(counts[1], counts[0], numericProfile + ': ' + statement);
        }
    }
});

test('caught initializer capacity errors release retained expression destinations', async t => {
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const counts = [];
        for (const iterations of [1, 25]) {
            // Preserve the original allocation counterexample, changing only
            // the repetition count. The other full identity fixtures check
            // ERR/ERL/REPORT$ and committed in-capacity values independently.
            const source = `FOR i%=1 TO ${iterations}:PROCp:NEXT\nPRINT "done"\nEND\n` +
                'DEF PROCp\nLOCAL a%()\nDIM a%(0)\nON ERROR LOCAL ENDPROC\n' +
                'a%()=a%()+1,9\nENDPROC\n';
            const run = await sanitized(t, source, numericProfile,
                {preamble: allocationPreamble, harness: allocationHarness});
            assert.equal(run.stdout.toString('latin1'), 'done\r\n');
            assert.match(run.stderr.toString(), /^\d+\n$/);
            counts.push(Number(run.stderr.toString()));
        }
        assert.equal(counts[1], counts[0], numericProfile + ' retains an abandoned initializer destination');
    }
});
