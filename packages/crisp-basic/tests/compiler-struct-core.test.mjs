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
import {numericStructCases, numericStructNativeCases, numericStructLexicalCases,
    numericStructLexicalNativeCases, numericDataStructRefusals} from './compiler-struct-numeric-cases.mjs';

const smoke = 'DIM p{x%, s$}\np.x% = 7 : p.s$ = "ok"\nPRINT ;p.x%;p.s$\n';

test('structures emit on all 21 C99 targets and explicitly refuse all 17 compact targets', () => {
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

test('raw memory layout and pointer indirection on structures need hosted memory profile 1', () => {
    // Profile 1 (native, native-bbcsdl) compiles them as struct views (W1b,
    // tests/compiler-vdu-core.test.mjs); every other profile refuses them.
    for (const source of [
        'DIM s{x%}\nPRINT DIM(s{})\n',
        'DIM s{x%}\nPRINT s{}\n',
        'DIM s{x%}\nPRINT ?s{}\n',
        'DIM s{x%}\nPRINT !s{}\n'
    ]) {
        compileSource(source, {filename: 'struct-raw.bas'});
        assert.throws(() => compileSource(source, {filename: 'struct-raw.bas', numericProfile: 'binary64'}), error =>
            error instanceof CompileError && error.code === 'unsupported-memory-profile' && error.line === 2);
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


test('numeric structure members preserve every C99 and compact target boundary', () => {
    for (const fixture of numericStructCases) for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(fixture.source, {target: target.id, filename: 'numeric-struct.bas'}),
                error => error instanceof CompileError && error.code === 'target-profile', target.id + ': ' + fixture.name);
        } else {
            const result = compileSource(fixture.source, {target: target.id, filename: 'numeric-struct.bas'});
            assert.equal(result.metadata.target, target.id);
            assert.equal(result.metadata.independentImplementation, true);
            assert.equal(result.metadata.interpreterEmbedded, false);
        }
    }
});

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    const fixtures = [...numericStructCases, ...numericStructLexicalCases,
        ...(numericProfile === 'native-bbcsdl' ? [...numericStructNativeCases, ...numericStructLexicalNativeCases] : [])];
    for (const fixture of fixtures) test(numericProfile + ': fixed numeric structure anchor: ' + fixture.name, async t => {
        const dir = await workspace(t), file = join(dir, 'numeric-struct.c'), bin = join(dir, 'numeric-struct');
        await writeFile(file, compileSource(fixture.source, {numericProfile, filename: 'numeric-struct.bas'}).c);
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
            ['-std=c99', '-pedantic-errors', '-O2', file, '-lm', '-o', bin],
            {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const run = spawnSync(bin, [], {timeout: 5000});
        assert.ifError(run.error);
        assert.equal(run.status, 0, run.stderr.toString());
        assert.deepEqual(run.stdout, Buffer.from(fixture.output, 'latin1'));
        assert.equal(run.stderr.length, 0);
    });
}

test('numeric member spelling does not admit reserved keywords or malformed member declarations', () => {
    for (const name of ['1PRINT%', '2IF%', '3PROCfoo%', '4FNbar%', '0ABSx', '0EOF', '0PI',
        '0INSTR(1)', '0POINT(1)', '0TAB(1)', '1.5', '1E+2%', '-1%', '&10%', '0 %', '0 abc%', '0%{1%}']) {
        assert.throws(() => compileSource('10 DIM a{' + name + '}\n', {filename: 'numeric-name.bas'}),
            error => error instanceof CompileError && error.filename === 'numeric-name.bas' &&
                error.line === 1 && error.basicLine === 10, name);
    }
    for (const name of ['0abcPRINT%', '0AIF', '0PIx', '0EOFx', '1CLSx',
        '0INSTR', '0POINT', '0TAB', '0_x%', '1E99999999999']) {
        assert.equal(compileSource('DIM a{' + name + '}\nPRINT a.' + name + '\n').metadata.interpreterEmbedded, false);
    }
});

test('numeric names keep unsupported separators and continuation boundaries explicit', () => {
    for (const source of [
        'DIM a{0\\\n\\%(1)}\n',
        'DIM a{0%}\na.\\\n\\0%=7\n',
        'DIM a{0%}\na . 0%=7\n',
        'DIM a{0%}\na.0 %=7\n',
        'DIM a{0@x%}\n',
        'LET 0%=1\n',
        'PRINT 1E2%\n'
    ]) assert.throws(() => compileSource(source, {filename: 'numeric-boundary.bas'}), CompileError);
    assert.throws(() => compileSource('10 DIM a{0%}\n90 PRINT DIM(a{})\n', {filename: 'numeric-layout.bas', numericProfile: 'binary64'}),
        error => error instanceof CompileError && error.code === 'unsupported-memory-profile' &&
            error.line === 2 && error.basicLine === 90 && error.column === 8);
    assert.throws(() => compileSource('10 DIM a{0%}\n90 PRINT a{}\n', {filename: 'numeric-address.bas', numericProfile: 'binary64'}),
        error => error instanceof CompileError && error.code === 'unsupported-memory-profile' &&
            error.line === 2 && error.basicLine === 90 && error.column === 8);
});

test('numeric int64 member forms compile on binary64 routes and stay refused on boards', () => {
    for (const source of ['10 DIM a{0%%}\n', '10 DIM a{0%%(1)}\n', '10 PRINT a.0%%\n']) {
        for (const target of ['native', 'wasm32-wasi', 'wasm32-brickwright'])
            compileSource(source, {target, numericProfile: 'binary64', filename: 'numeric-wide.bas'});
        assert.throws(() => compileSource(source, {target: 'pico', filename: 'numeric-wide.bas'}),
            error => error instanceof CompileError && error.code === 'target-precision' &&
                error.line === 1 && error.basicLine === 10 && error.filename === 'numeric-wide.bas');
    }
});

test('numeric structure paths and declaration prefixes refuse observed invalid spacing', () => {
    const declarations = ['DIM a {0%}', 'DIM a{ (1) 0%}', 'DIM a{0 (1)}',
        'DIM a{0% (1)}', 'DIM a{0$ (1)}', 'DIM a{0 {1%}}', 'DIM p{x%},a{0 {}=p{}}',
        ...['%', '%%', '#', '&', '$'].map(suffix => `DIM a${suffix}{0%}`)];
    const paths = ['a .x.0%', 'a. x.0%', 'a.x{ }.0%', 'a.0{} .x%',
        'a.0{ }.x%', 'a.0{}. x%', 'a{ (1)}.0%', 'a{(1) }.0%', 'a {(1)}.0%', 'a.0% (1)'];
    for (const target of listCompilerTargets()) {
        for (const declaration of declarations)
            assert.throws(() => compileSource(`10 ${declaration}\n`, {target: target.id, filename: 'struct-spacing.bas'}),
                error => error instanceof CompileError && error.line === 1 && error.basicLine === 10 &&
                    error.filename === 'struct-spacing.bas', `${target.id}: ${declaration}`);
        for (const path of paths)
            assert.throws(() => compileSource(`10 DIM a{0%,x{0%}}\n90 PRINT ${path}\n`,
                {target: target.id, filename: 'struct-spacing.bas'}), error =>
                error instanceof CompileError && error.line === 2 && error.basicLine === 90 &&
                    error.filename === 'struct-spacing.bas', `${target.id}: ${path}`);
    }
});

test('typed scalar members cannot be traversed as nested structures', () => {
    for (const member of ['x%', '0%', 'x$', '0$', 'x#', '0#', 'x&', '0&'])
        for (const target of listCompilerTargets()) {
            assert.throws(() => compileSource(`10 DIM a{${member}}\n90 PRINT a.${member}.x%\n`,
                {target: target.id, filename: 'typed-struct.bas'}), error =>
                error instanceof CompileError && error.code === 'syntax' && error.line === 2 &&
                    error.basicLine === 90 && error.column === 10 && error.filename === 'typed-struct.bas');
        }
});

test('numeric DATA structure expressions retain an explicit source-mapped refusal', () => {
    for (const fixture of numericDataStructRefusals) for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const line = fixture.source.trimEnd().split('\n').length;
        assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'numeric-struct-data.bas'}),
            error => error instanceof CompileError && error.code === 'forbidden-feature' && error.line === line &&
                error.basicLine === line && error.column === 6 && error.filename === 'numeric-struct-data.bas');
    }
});
