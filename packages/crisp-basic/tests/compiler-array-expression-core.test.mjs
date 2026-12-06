// SPDX-License-Identifier: BSD-3-Clause
import {CANONICAL_COMPACT_TARGETS} from './fixtures/compiler-target-cases.mjs';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';
import {matrixDestinationCases} from './compiler-array-expression-cases.mjs';

const source = 'DIM a%(2),b%(2)\nb%()=1,2,3\na%()=b%()+2\nPRINT ;SUM a%()\nEND\n';

test('whole-array expressions emit on each C99 route and explicitly refuse compact C89', () => {
    let c99 = 0, compact = 0;
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(source, {filename: 'array-target.bas', target: target.id}), error => {
                assert.ok(error instanceof CompileError); assert.equal(error.code, 'unsupported-array-expression');
                assert.equal(error.filename, 'array-target.bas'); assert.equal(error.line, 3); return true;
            }); compact++;
        } else {
            const result = compileSource(source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.match(result.c, /#define CB_ARRAY_REFERENCES 1/);
            assert.equal(result.metadata.independentImplementation, true); c99++;
        }
    }
    assert.equal(c99, 21);
    assert.equal(compact, CANONICAL_COMPACT_TARGETS.length);
});

test('invalid dot operands, scalar-context arrays and unqualified FN lookup stay source mapped', () => {
    for (const statement of ['a%()=b%().1', 'a%()=(b%())', 'a%()=+b%()', 'a%()=b%()+2*b%()',
        'a%()=FNvalue', 'a%()=b%()+FNvalue', 'a%()=1<2', 'a%()=b%()<<1']) {
        assert.throws(() => compileSource('DIM a%(2),b%(2)\n' + statement + '\nEND\nDEF FNvalue=1\n',
            {filename: 'array-boundary.bas'}), error => {
            assert.ok(error instanceof CompileError); assert.equal(error.line, 2);
            assert.equal(error.filename, 'array-boundary.bas'); assert.ok(error.column >= 1); return true;
        });
    }
});

test('matrix destination ranks keep the C99 routes and compact refusal boundary', () => {
    const source = matrixDestinationCases[0].source;
    let c99 = 0, compact = 0;
    for (const target of listCompilerTargets()) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(source, {filename: 'matrix-destination.bas', target: target.id}), error => {
                assert.ok(error instanceof CompileError); assert.equal(error.code, 'unsupported-array-expression');
                assert.equal(error.filename, 'matrix-destination.bas'); assert.equal(error.line, 3); return true;
            }); compact++;
        } else {
            const result = compileSource(source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.match(result.c, /cb_array_expression_dot\(/); c99++;
        }
    }
    assert.equal(c99, 21);
    assert.equal(compact, CANONICAL_COMPACT_TARGETS.length);
});

test('MOD array norm retains the explicit compact real-number boundary', () => {
    assert.throws(() => compileSource('DIM a%(1)\nPRINT MOD(a%())\nEND\n', {numericProfile: 'portable-integer'}),
        error => error instanceof CompileError && error.code === 'target-precision' && error.line === 2);
});

test('array-expression string writes participate in the reentrant slice lifetime guard', () => {
    const program = 'DIM a$(1),b$(1)\na$()="a":b$()="b"\nLEFT$(a$(0),1)=FNreplace$\nEND\n' +
        'DEF FNreplace$\na$()=a$()+b$()\n="x"\n';
    assert.throws(() => compileSource(program), error => error instanceof CompileError && error.code === 'reentrant-slice' && error.line === 3);
});

const churn = 'FOR pass%=1 TO 100\nPROCwork\nNEXT\nPRINT "ok"\nEND\n' +
    'DEF PROCwork\nLOCAL a%(),b%(),s$(),t$()\nDIM a%(2),b%(2),s$(2),t$(2)\n' +
    'a%()=1,2,3:b%()=4,5,6:s$()="a","b","c":t$()="x","y","z"\n' +
    'a%()=a%()+b%()*2\na%()+=b%()\ns$()=s$()+t$()+s$()\nt$()=s$()\ns$()+=t$()\n' +
    'IF SUM a%()<>57 THEN ERROR 100,"numeric staging"\n' +
    'IF SUM s$()<>"axaaxabybbybczcczc" THEN ERROR 100,"string staging"\nENDPROC\n';

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    test(`${numericProfile}: matrix product writes respect reshaped destination storage`, async t => {
        const flags = ['-fsanitize=undefined', '-fno-sanitize-recover=all'];
        if (process.env.CRISP_BASIC_TEST_ASAN === '1') {
            flags.push('-fsanitize=address');
            if (process.platform === 'linux') flags.push('-fno-pie', '-no-pie');
        }
        const directory = await workspace(t);
        for (const fixture of matrixDestinationCases) {
            const result = await execute(await build(directory, fixture.source, flags, numericProfile));
            assert.equal(result.status, 0, `${fixture.name}: ${result.stderr}`);
            assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'), fixture.name);
            assert.equal(result.stderr.length, 0, fixture.name);
        }
    });
    test(`${numericProfile}: repeated LOCAL array staging has defined arithmetic and ownership`, async t => {
        const flags = ['-fsanitize=undefined', '-fno-sanitize-recover=all'];
        if (process.env.CRISP_BASIC_TEST_ASAN === '1') {
            flags.push('-fsanitize=address');
            if (process.platform === 'linux') flags.push('-fno-pie', '-no-pie');
        }
        const result = await execute(await build(await workspace(t), churn, flags, numericProfile));
        assert.equal(result.status, 0, result.stderr.toString());
        assert.equal(result.stdout.toString('latin1'), 'ok\r\n'); assert.equal(result.stderr.length, 0);
    });
    test(`${numericProfile}: repeated array expressions release all per-call allocations`, async t => {
        const directory = await workspace(t), allocator = join(directory, 'allocations.h');
        // Instrument the generated translation unit without linker-specific
        // symbol wrapping. The wrappers above the macros call libc directly.
        await writeFile(allocator, `#include <stdio.h>
#include <stdlib.h>
static long live;
static void *tracked_malloc(size_t n){void *p=malloc(n);if(p)live++;return p;}
static void *tracked_calloc(size_t n,size_t s){void *p=calloc(n,s);if(p)live++;return p;}
static void tracked_free(void *p){if(p)live--;free(p);}
static void *tracked_realloc(void *p,size_t n){
  int had_allocation=p!=NULL;
  void *q=realloc(p,n);
  if(!had_allocation&&q)live++;
  else if(had_allocation&&!n&&!q)live--;
  return q;
}
static void report(void){fprintf(stderr,"LIVE_ALLOCATIONS=%ld\\n",live);}
__attribute__((constructor)) static void initialize(void){atexit(report);}
#define malloc tracked_malloc
#define calloc tracked_calloc
#define free tracked_free
#define realloc tracked_realloc
`);
        const counts = [];
        for (const iterations of [1, 200]) {
            const result = await execute(await build(directory, churn.replace('TO 100', `TO ${iterations}`),
                ['-include', allocator], numericProfile));
            assert.equal(result.status, 0, result.stderr.toString());
            assert.equal(result.stdout.toString('latin1'), 'ok\r\n');
            const match = /^LIVE_ALLOCATIONS=(\d+)\n$/.exec(result.stderr.toString());
            assert.ok(match, result.stderr.toString()); counts.push(Number(match[1]));
        }
        assert.equal(counts[1], counts[0], 'completed calls must release array staging and LOCAL strings');
    });
}
