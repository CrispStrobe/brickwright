// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {structArrayQueryCases, structArrayQueryRefusals, structArrayArgumentCases} from './compiler-struct-cases.mjs';
import {structDimAllocationCases, structLayoutCallRefusals} from './compiler-struct-dim-cases.mjs';
import {structArgumentCases} from './compiler-struct-argument-cases.mjs';

const smoke = 'DIM p{x%, s$}\np.x% = 7 : p.s$ = "ok"\nPRINT ;p.x%;p.s$\n';

test('structures emit on all 21 C99 targets and explicitly refuse all 16 compact targets', () => {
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

test('FN calls in structure member declarations fail with exact source locations on every target', () => {
    for (const fixture of structLayoutCallRefusals) for (const target of listCompilerTargets()) {
        assert.throws(() => compileSource(fixture.source, {target: target.id, filename: 'struct-layout-call.bas'}),
            error => error instanceof CompileError && error.code === 'unsupported-structure-layout-call' &&
                error.line === fixture.line && error.basicLine === (fixture.basicLine ?? fixture.line) &&
                error.column === fixture.column && error.filename === 'struct-layout-call.bas',
            `${target.id}: ${fixture.name}`);
    }
});

test('whole structure-array references fail with mapped diagnostics outside their supported contexts', () => {
    const fixtures = [
        ['INPUT a{()}', 'syntax', 8],
        ['INPUT LINE a{()}', 'syntax', 13],
        ['READ a{()}', 'syntax', 7],
        ['FOR a{()}=1 TO 3:NEXT', 'syntax', 6],
        ['a{()}=1', 'syntax', 2],
        ['a{()}+=1', 'syntax', 2],
        ['SWAP a{()},b{()}', 'syntax', 7],
        ['SWAP b{},a{()}', 'syntax', 11],
        ['LEFT$(a{()},1)="x"', 'syntax', 8],
        ['PRINT a{()}', 'forbidden-feature', 8],
        ['x=LEN(a{()})', 'forbidden-feature', 8]
    ];
    for (const [statement, code, column] of fixtures) for (const target of listCompilerTargets()) {
        assert.throws(() => compileSource(`10 DIM a{(1) x%}\n90 ${statement}\n`,
            {target: target.id, filename: 'struct-context.bas'}), error =>
            error instanceof CompileError && error.code === code && error.line === 2 &&
            error.basicLine === 90 && error.column === column && error.filename === 'struct-context.bas',
        `${target.id}: ${statement}`);
    }
});

test('ASan/UBSan checks memory access across LOCAL, PRIVATE, copy, SWAP, and structure arrays with strings', async t => {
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


test('structure-array query syntax preserves source-mapped refusal on every target', () => {
    for (const fixture of structArrayQueryRefusals) for (const target of listCompilerTargets()) {
        assert.throws(() => compileSource(fixture.source, {target: target.id, filename: 'struct-query.bas'}),
            error => error instanceof CompileError && error.code === 'syntax' && error.line === fixture.line &&
                error.basicLine === fixture.basicLine && error.filename === 'struct-query.bas');
    }
});

test('structure queries and staged arguments preserve allocations under ASan/UBSan', async t => {
    const fixtures = [structArrayQueryCases.find(fixture => fixture.name.includes('releases local arrays')),
        ...structArrayArgumentCases.filter(fixture => fixture.allocationProbe), ...structDimAllocationCases,
        ...structArgumentCases.filter(fixture => fixture.allocationProbe)];
    // Count actual generated-runtime ownership independently of LSan, whose
    // ptrace support is unavailable in some executor environments. First and
    // repeated failures may retain the final REPORT$ but no per-query array.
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
    for (const {name, source, output = 'clean\r\n', allocationIterations = 10} of fixtures)
        for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const counts = [];
        for (const iterations of [1, 25]) {
            const dir = await workspace(t), file = join(dir, 'query.c'), bin = join(dir, 'query');
            await writeFile(file, preamble + compileSource(source.replace(`TO ${allocationIterations}`, `TO ${iterations}`), {numericProfile}).c + harness);
            const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined', '-fno-sanitize-recover=all',
                    file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 30000});
            assert.ifError(built.error);
            assert.equal(built.status, 0, built.stderr);
            const run = spawnSync(bin, [], {timeout: 5000,
                env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
            assert.ifError(run.error);
            assert.equal(run.status, 0, run.stderr.toString());
            assert.equal(run.stdout.toString('latin1'), output);
            assert.match(run.stderr.toString(), /^\d+\n$/);
            counts.push(Number(run.stderr.toString()));
        }
        assert.equal(counts[1], counts[0], `${numericProfile} retains resources: ${name}`);
    }
});

test('scalar structure argument cleanup retains every target boundary', () => {
    for (const fixture of [structArgumentCases[0], structArgumentCases.at(-1)]) {
        for (const target of listCompilerTargets()) {
            if (target.numericProfile === 'portable-integer') {
                assert.throws(() => compileSource(fixture.source, {target: target.id, filename: 'struct-arguments.bas'}),
                    error => error instanceof CompileError && error.code === 'target-profile' && error.line === 1);
            } else {
                const result = compileSource(fixture.source, {target: target.id});
                assert.equal(result.metadata.target, target.id);
            }
        }
    }
});
