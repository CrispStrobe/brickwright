// SPDX-License-Identifier: BSD-3-Clause
// Array aliasing on hosted memory profile 1: PTR(a()) =, PTR(a()), ^a() and
// whole arrays given to RETURN scalar parameters. Expected outputs are the
// pinned reference's results recorded by
// validation/ide-arrays-20261204/oracles/array-probe.mjs (CrispBASIC's native
// console host, BBCSDL 6c302988), not values derived from this implementation.
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const crispHost = ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)', '-DCB_MEMORY_MAXIMUM_RAM=UINT64_C(0x2011300)'];
const refuses = (source, options, code, line, pattern) => assert.throws(
    () => compileSource(source, {filename: 'arrays.bas', ...options}), error => {
        assert.ok(error instanceof CompileError, String(error));
        assert.equal(error.code, code, error.message);
        assert.equal(error.line, line, error.message);
        if (pattern) assert.match(error.message, pattern);
        return true;
    });

test('PTR(a()) = and ^a() compile under profile 1 with shared array storage', () => {
    const c = compileSource('DIM a%(3)\nPTR(a%()) = 0\nPRINT !^a%()\n', {target: 'native'}).c;
    assert.match(c, /#define CB_ARRAY_REFERENCES 1/);
    assert.match(c, /cb_raw_array_named\(&/);
    assert.match(c, /cb_raw_array_repoint\(&[^,]+, 1, /);
    assert.match(c, /cb_raw_address_of_array\(&[^,]+, 1\)/);
});

test('a whole array given to a RETURN scalar carries and copies back its pointer', () => {
    const c = compileSource('DIM a$(2)\nPROCp(a$())\nEND\nDEF PROCp(RETURN p%%) : ENDPROC\n', {target: 'native'}).c;
    assert.match(c, /cb_raw_array_argument_pointer\(&/);
    assert.match(c, /cb_raw_array_repoint\(&[^,]+, 2, cb_get\(&/);
});

test('programs without aliasing keep the plain array path', () => {
    const c = compileSource('DIM a%(3)\na%(1) = 2\nPRINT a%(1)\n', {target: 'native'}).c;
    assert.doesNotMatch(c, /#define CB_ARRAY_REFERENCES|#define CB_HAS_RAW_MEMORY|cb_raw_array_repoint\(&/);
});

test('array aliasing rejects unavailable native memory and unsupported binding forms', () => {
    refuses('DIM a%(3)\nPTR(a%()) = 0\n', {target: 'native', numericProfile: 'binary64'}, 'unsupported-memory-profile', 2);
    refuses('a$ = "x"\nPTR(a$) = 0\n', {target: 'native'}, 'unsupported-raw-memory', 2);
    refuses('DIM a%(3)\nPTR(a%(1)) = 0\n', {target: 'native'}, 'unsupported-raw-memory', 2, /whole array/);
    // Both WASM targets now support whole-array PTR rebinding and RETURN
    // scalars through logical handles (executed in the wide-integer WASM
    // target suite). Raw descriptor addresses, indexed PTR targets and
    // whole arrays given to ordinary scalar parameters remain refused.
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        refuses('DIM a%(3)\nPRINT ^a%()\n', {target}, 'unsupported-memory-profile', 2, /address-of \^/);
        refuses('DIM a%(3)\nPTR(a%(1)) = 0\n', {target}, 'unsupported-raw-memory', 2, /whole array/);
        refuses('DIM a%(3)\nPROCp(a%())\nEND\nDEF PROCp(p%%) : ENDPROC\n',
            {target}, 'unsupported-array-argument', 2, /whole arrays require an array parameter/);
    }
});

async function run(t, source, sanitize) {
    const dir = await workspace(t), file = join(dir, 'ar.c'), bin = join(dir, 'ar');
    await writeFile(file, compileSource(source, {target: 'native', filename: 'ar.bas'}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-pedantic-errors', '-O1',
        `-fsanitize=${sanitize}`, '-fno-sanitize-recover=all', ...crispHost, file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 90000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(bin, [], {timeout: 20000, env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(result.error);
    return {status: result.status, stdout: result.stdout.toString('latin1').replace(/\r\n/g, '\n'), stderr: result.stderr.toString('latin1')};
}

const record = new URL('../validation/ide-arrays-20261204/oracles/array-reference-crisp-darwin-arm64.json', import.meta.url);
const reference = existsSync(record) ? JSON.parse(readFileSync(record, 'utf8')).results : [];
const declared = new Map([
    ['reinterpret-type', /different element type/],
    ['scalar-image', /overlap a compiled variable's image/]
]);
// Both sanitizers for the cases that free, share and re-adopt storage; the
// rest under UBSan only, to keep the suite's run time down.
const asan = new Set(['alias-strings', 'outlives-local-strings', 'dlglib-setlistboxarray', 'param-repoint', 'slot-write',
    'stringlib-split-idiom', 'self-and-swap']);
for (const r of reference) {
    test(`array aliasing matches the reference: ${r.id}`, async t => {
        if (r.id === 'return-scalar-int32') {
            // The Darwin reference had a high descriptor address. Linux may
            // place the same array within the signed RETURN formal's range.
            // Observe the address in the same process, before the original call.
            const call = 'PROCp(a%())';
            const source = r.source.replace(call,
                'PRINT ;(PTR(a%())>=-2147483648 AND PTR(a%())<=2147483647) : ' + call);
            const c = await run(t, source, 'undefined');
            assert.equal(c.stderr, '');
            assert.equal(c.status, 0);
            const [fits, ...output] = c.stdout.split('\n');
            assert.match(fits, /^(?:-1|0)$/);
            assert.equal(output.join('\n'), fits === '-1' ? 'in\n' : r.output);
            return;
        }
        for (const sanitize of asan.has(r.id) ? ['undefined', 'address,undefined'] : ['undefined']) {
            const c = await run(t, r.source, sanitize);
            if (declared.has(r.id)) {
                assert.equal(c.status, 1);
                assert.match(c.stderr, /unsupported-memory-access/);
                assert.match(c.stderr, declared.get(r.id));
                continue;
            }
            assert.equal(c.stdout, r.output, `${sanitize}: ${c.stderr}`);
            assert.equal(c.stderr, '');
            assert.equal(c.status, 0);
        }
    });
}
