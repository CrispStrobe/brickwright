// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {onErrorCases, onErrorRestoreCases, onErrorScopeCases} from './compiler-on-error-cases.mjs';
import {errorLineCases} from './compiler-error-line-cases.mjs';

const smoke = '10 ON ERROR PRINT ERR;" ";REPORT$ : END\n20 ERROR 100, "ok"\n';

test('continued caught errors preserve all C99 target and compact refusal boundaries', () => {
    const source = onErrorCases[0].source;
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(source, {target: target.id, filename: 'continued-error.bas'}), error =>
                error instanceof CompileError && error.code === 'target-profile' && error.line === 1);
        } else {
            const result = compileSource(source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.deepEqual(result.sourceMap, {10: 1, 20: 2, 70: 4, 80: 5, 90: 6});
        }
    }
});

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    test(`caught continuation and DATA source locations execute under UBSan: ${numericProfile}`, async t => {
        const names = new Set(['div-lookahead-record', 'exponent-before-lookahead',
            'callee-error-record', 'mid-type-before-later-side-effect',
            'read-numeric-data-type', 'read-exhaustion-restores', 'read-success-second-target',
            'array-initializer-comma-before-continuation', 'array-initializer-comma-after-continuation']);
        const fixtures = [onErrorCases[0], ...errorLineCases.filter(fixture =>
            names.has(fixture.name.split(': ')[1]))];
        assert.equal(fixtures.length, names.size + 1);
        for (const fixture of fixtures) {
            const dir = await workspace(t), file = join(dir, 'locations.c'), bin = join(dir, 'locations');
            await writeFile(file, compileSource(fixture.source, {numericProfile}).c);
            const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-O1', '-fsanitize=undefined', '-fno-sanitize-recover=all',
                    file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 30000});
            assert.ifError(built.error);
            assert.equal(built.status, 0, built.stderr);
            const run = spawnSync(bin, [], {timeout: 5000});
            assert.ifError(run.error);
            assert.equal(run.status, 0, fixture.name + ': ' + run.stderr.toString());
            assert.equal(run.stdout.toString('latin1'), fixture.output, fixture.name);
            assert.equal(run.stderr.length, 0, run.stderr.toString());
        }
    });
}

test('ON ERROR emits on all 21 C99 targets and explicitly refuses all 17 compact targets', () => {
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(smoke, {target: target.id, filename: 'on-error.bas'}), error =>
                error instanceof CompileError && error.code === 'target-profile' && error.line === 1);
        } else {
            const result = compileSource(smoke, {target: target.id});
            assert.equal(result.metadata.target, target.id);
        }
    }
});

// ON ERROR LOCAL at top level is compiled (no isloc check in the reference;
// see top-level-local-handlers in compiler-control-forms-cases.mjs).
test('LOCAL ERROR outside PROC/FN fails closed', () => {
    for (const source of ['LOCAL ERROR\n']) {
        assert.throws(() => compileSource(source, {filename: 'err-scope.bas'}), error =>
            error instanceof CompileError && error.code === 'syntax' && error.line === 1);
    }
});

test('ASan/UBSan verifies nested LOCAL string and array unwinding across ON ERROR LOCAL', async t => {
    const source = [
        '10 FOR i% = 1 TO 20',
        '20 PROCouter(i%)',
        '30 NEXT',
        '40 PRINT "clean"',
        '50 END',
        '60 DEF PROCouter(n%)',
        '70 ON ERROR LOCAL ENDPROC',
        '80 PROCinner(n%)',
        '90 ENDPROC',
        '100 DEF PROCinner(n%)',
        '110 LOCAL s$, a$()',
        '120 DIM a$(4)',
        '130 s$ = "hello" + STR$(n%)',
        '140 a$(2) = s$ + "!"',
        '150 ERROR 99, "unwind" + STR$(n%)',
        '160 ENDPROC'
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

// Visible globals can still own allocations when BASIC exits. Comparing the
// live count after one and many iterations isolates allocations lost on errors.
async function countLiveAllocations(t, source, output, numericProfile) {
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
    const dir = await workspace(t), file = join(dir, 'scope.c'), bin = join(dir, 'scope');
    await writeFile(file, preamble + compileSource(source, {numericProfile}).c + harness);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
            '-fno-sanitize-recover=all', file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(bin, [], {timeout: 5000,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr.toString());
    assert.equal(run.stdout.toString('latin1'), output, numericProfile);
    assert.match(run.stderr.toString(), /^\d+\n$/);
    return Number(run.stderr.toString());
}

test('error-scope discard retains current bindings without accumulating abandoned snapshots', async t => {
    for (const id of ['original-exact', 'private-after-local-handler',
        'private-array-after-local-handler', 'private-struct-after-local-handler']) {
        const fixture = onErrorScopeCases.find(item => item.id === id);
        assert.ok(fixture, id);
        for (const numericProfile of ['native-bbcsdl', 'binary64']) {
            const counts = [];
            for (const iterations of [1, 25]) {
                const source = id === 'original-exact'
                    ? fixture.source.replace('TO 16', `TO ${iterations}`)
                    : fixture.source.replace('PROCp:PROCp', `FOR i%=1 TO ${iterations}:PROCp:NEXT`);
                const output = id === 'original-exact'
                    ? 'x'.repeat(128) + ':' + iterations + '\r\n'
                    : Array.from({length: iterations}, (_, i) => 'handler:' + 'x'.repeat(i + 1) + '\r\n').join('') +
                        'after:' + 'x'.repeat(iterations) + '\r\n';
                counts.push(await countLiveAllocations(t, source, output, numericProfile));
            }
            assert.equal(counts[1], counts[0], numericProfile + ' retains abandoned snapshots: ' + id);
        }
    }
});

for (const routine of ['FN', 'PROC']) {
    test(`a wrong ${routine} return releases both CASE selectors and inner LOCAL bindings`, async t => {
        const fn = routine === 'FN';
        for (const numericProfile of ['native-bbcsdl', 'binary64']) {
            const counts = [];
            for (const iterations of [1, 25]) {
                const source = [
                    '10 caught%=0:s$="global":DIM a$(1):a$(0)="saved"',
                    `20 FOR i%=1 TO ${iterations}`, fn ? '30 v$=FNprobe$' : '30 PROCprobe', '40 NEXT',
                    '50 PRINT ;caught%;":";s$;":";a$(0)' + (fn ? ';":";v$' : '') + ':END',
                    fn ? '100 DEF FNprobe$' : '100 DEF PROCprobe',
                    '110 LOCAL s$,a$():s$="proc":DIM a$(1):a$(0)="outer"',
                    '120 ON ERROR LOCAL caught%+=1:' + (fn ? '="recover"+s$+a$(0)' : 'ENDPROC'),
                    '130 GOSUB 200', fn ? '140 ="fallthrough"' : '140 GOTO 380',
                    '200 ON ERROR LOCAL PRINT "wrong handler":END',
                    '210 LOCAL s$,a$():s$="sub":DIM a$(1):a$(0)="nested"',
                    '220 CASE STRING$(8,"x")+s$ OF', '230 WHEN "xxxxxxxxsub"',
                    '235 CASE s$+a$(0) OF', '237 WHEN "subnested"',
                    fn ? '240 =STRING$(30,"t")+s$+a$(0)' : '240 IF 1 ENDPROC',
                    '245 ENDCASE', '250 ENDCASE', '270 RETURN', fn ? '380 ="end"' : '380 ENDPROC'
                ].join('\n') + '\n';
                const output = iterations + ':global:saved' + (fn ? ':recoverprocouter' : '') + '\r\n';
                counts.push(await countLiveAllocations(t, source, output, numericProfile));
            }
            assert.equal(counts[1], counts[0], numericProfile + ' retains a CASE selector or binding');
        }
    });
}

test('ASan/UBSan rejects invalid RESTORE ERROR before revisiting discarded LOCAL checkpoints', async t => {
    const fixture = onErrorRestoreCases.find(item => item.id === 'mixed-local-global-rethrow');
    assert.ok(fixture);
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const dir = await workspace(t), file = join(dir, 'restore.c'), bin = join(dir, 'restore');
        await writeFile(file, compileSource(fixture.source, {numericProfile}).c);
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
            ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
                '-fno-sanitize-recover=all', file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const run = spawnSync(bin, [], {timeout: 1000,
            env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
        assert.equal(run.stdout.length, 0);
        if (numericProfile === 'binary64') {
            assert.equal(run.error?.code, 'ETIMEDOUT');
            assert.equal(run.status, null);
            assert.equal(run.stderr.length, 0, run.stderr.toString());
        } else {
            assert.ifError(run.error);
            assert.equal(run.signal, null);
            assert.equal(run.status, 1);
            assert.equal(run.stderr.toString('latin1'), 'BASIC line 9: error 512: ON ERROR not LOCAL\n');
        }
    }
});

for (const id of ['mixed-local-global-rethrow', 'global-handler', 'local-handler-restore']) {
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        test(`RESTORE ERROR ${id} preserves ${numericProfile} semantics with binary64 storage under ASan/UBSan`, async t => {
            const fixture = onErrorRestoreCases.find(item => item.id === id);
            assert.ok(fixture, id);
            const expected = numericProfile === 'binary64' ? fixture.wasm : fixture.native;
            const dir = await workspace(t), file = join(dir, 'restore.c'), bin = join(dir, 'restore');
            // Native ARM selects binary64 storage without adopting the WASM
            // reference's catchable error-255 semantics. Exercise that storage
            // choice on every C99 host using the unchanged oracle fixtures.
            await writeFile(file, compileSource(fixture.source, {numericProfile}).c +
                '\ntypedef char require_binary64_storage[(sizeof(cb_real) == 8) ? 1 : -1];\n');
            const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-DCB_REAL_BINARY64=1', '-O1', '-g',
                    '-fsanitize=address,undefined', '-fno-sanitize-recover=all',
                    file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 30000});
            assert.ifError(built.error);
            assert.equal(built.status, 0, built.stderr);
            const run = spawnSync(bin, [], {timeout: 1000,
                env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
            assert.equal(run.stdout.toString('latin1'), expected.output);
            if (expected.status === 'timeout') {
                assert.equal(run.error?.code, 'ETIMEDOUT');
                assert.equal(run.status, null);
                assert.equal(run.stderr.length, 0, run.stderr.toString());
            } else {
                assert.ifError(run.error);
                assert.equal(run.signal, null);
                assert.equal(run.status, expected.status === 'error' ? 1 : 0);
                assert.equal(run.stderr.toString('latin1'), expected.status === 'error'
                    ? `BASIC line ${expected.line}: error ${expected.code}: ${expected.message}\n` : '');
            }
        });
    }
}
