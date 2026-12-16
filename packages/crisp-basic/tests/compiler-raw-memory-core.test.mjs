// SPDX-License-Identifier: BSD-3-Clause
// Indirection, address-of, PTR() and DIM blocks under hosted memory profile 1
// (W3). Expected outputs are the pinned reference's results recorded by
// validation/ide-memory-20261204/oracles/memory-probe.mjs (CrispBASIC's
// native console host, BBCSDL 6c302988), not values derived from this
// implementation. Cases whose bytes depend on the host's float format or
// conversion instructions are replayed only on the host that recorded them.
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import {arch, platform} from 'node:os';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-target-catalog.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const oracles = new URL('../validation/ide-memory-20261204/oracles/', import.meta.url);
const crispHost = ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)', '-DCB_MEMORY_MAXIMUM_RAM=UINT64_C(0x2011300)'];

const refuses = (source, options, code, line, column, pattern) => assert.throws(
    () => compileSource(source, {filename: 'raw.bas', ...options}), error => {
        assert.ok(error instanceof CompileError, String(error));
        assert.equal(error.code, code, error.message);
        assert.equal(error.line, line, error.message);
        if (column !== undefined) assert.equal(error.column, column, error.message);
        if (pattern) assert.match(error.message, pattern);
        return true;
    });

async function run(t, source, {sanitize = 'undefined'} = {}) {
    const dir = await workspace(t), file = join(dir, 'raw.c'), bin = join(dir, 'raw');
    await writeFile(file, compileSource(source, {target: 'native', filename: 'raw.bas'}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-pedantic-errors', '-O1',
        `-fsanitize=${sanitize}`, '-fno-sanitize-recover=all', ...crispHost, file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 90000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(bin, [], {timeout: 20000, env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(result.error);
    return {status: result.status, stdout: result.stdout.toString('latin1').replace(/\r\n/g, '\n'), stderr: result.stderr.toString('latin1')};
}

test('the WASM static words use bounded indirection and native raw memory requires profile 1', () => {
    for (const target of listCompilerTargets()) {
        if (target.id === 'native') continue;
        const reason = target.numericProfile === 'portable-integer' ? /compact targets have no interpreter memory image/
            : new RegExp(`${target.id} has no reserved native address range`);
        if (['wasm32-wasi', 'wasm32-brickwright'].includes(target.id)) {
            const compiled = compileSource('x%=^A% : !x%=1 : PRINT !x%\n', {target: target.id});
            assert.equal(compiled.metadata.memoryProfile, 2);
            assert.equal(compiled.metadata.rawMemory, undefined);
            assert.match(compiled.c, /cb_wasm_word_poke/);
            assert.match(compiled.c, /case 26: return &cb_v_/);
        } else refuses('x% = 1\nPRINT !x%\n', {target: target.id}, 'unsupported-memory-profile', 2, 7, /^.*indirection needs hosted memory profile 1/);
        refuses('PRINT ^x%\n', {target: target.id}, 'unsupported-memory-profile', 1, 7, reason);
        refuses('DIM b% 10\n', {target: target.id}, 'unsupported-memory-profile', 1);
    }
    refuses('PRINT PTR(a$)\n', {target: 'native', numericProfile: 'binary64'}, 'unsupported-memory-profile', 1, 7,
        /binary64 numbers are not an exact address contract/);
    const result = compileSource('DIM b%% 8 : !b%% = 1 : PRINT !b%%\n', {target: 'native'});
    assert.equal(result.metadata.rawMemory, true);
    assert.equal(result.metadata.memoryProfile, 1);
    assert.match(result.c, /#define CB_HAS_RAW_MEMORY 1/);
    const plain = compileSource('HIMEM = HIMEM\nPRINT 1\n', {target: 'native'});
    assert.equal(plain.metadata.rawMemory, undefined);
    assert.doesNotMatch(plain.c, /#define CB_HAS_RAW_MEMORY|cb_raw_peek|cb_raw_init/);
});

test('forms the compiled contract cannot model are refused at their source line', () => {
    // ^PROCa is compiled since P20-C3 (tests/compiler-indirect-call-core.test.mjs).
    refuses('DIM s{a%}\nPRINT ^s{}\n', {target: 'native'}, 'unsupported-raw-memory', 2);
    refuses('a$ = "x"\nPTR(a$) = 0\n', {target: 'native'}, 'unsupported-raw-memory', 2);
    refuses('DIM p%% LOCAL 10\n', {target: 'native'}, 'unsupported-raw-memory', 1);
});

// Probe cases replayed against the recorded reference. Host-independent ones
// run everywhere; the rest only where the reference record matches the host.
const hostDependent = new Set(['variant-images', 'double-images', 'array-write-through', 'write-through', 'qword-store']);
const replayed = ['integer-images', 'double-images', 'string-descriptor', 'write-through', 'static-variables', 'static-fields',
    'dlglib-page-idiom', 'low-address-errors', 'block-strings', 'float40', 'word-store-range', 'byte-store-range', 'type-mismatch',
    'ptr-missing', 'dim-errors', 'dim-space', 'compound', 'ptr-lower-upper', 'ptr-copy-semantics', 'ptr-utf8', 'ptr-element',
    'descriptor-shift-down', 'descriptor-shift-up', 'descriptor-shift-n', 'descriptor-swap', 'array-layout', 'array-write-through',
    'byte-array-string', 'local-indirection', 'local-string-indirection', 'dim-local', 'dim-local-errors', 'dim-local-in-loop',
    'himem-after-dim', 'variant-images', 'qword-store'];
const recorded = file => existsSync(new URL(file, oracles)) ? JSON.parse(readFileSync(new URL(file, oracles), 'utf8')) : null;
const host = `${platform()}-${arch()}`;
const native = recorded(`reference-crisp-${host}.json`);
const numeric = recorded(`reference-numeric-crisp-${host}.json`);
const nativeCases = new Map([...(native?.results ?? []), ...(numeric?.results ?? [])].map(r => [r.id, r]));
const fallback = new Map(recorded('reference-crisp-darwin-arm64.json').results.map(r => [r.id, r]));
const sanitizers = ['undefined', 'address,undefined'];
const unnormalLines = new Map();
if (host === 'linux-x64') {
    replayed.push('x87-bytewise-repair', 'x87-array-unnormal');
    unnormalLines.set('write-through', 4);
    unnormalLines.set('x87-array-unnormal', 3);
}

for (const id of replayed) {
    const r = nativeCases.get(id) ?? (hostDependent.has(id) ? null : fallback.get(id));
    const skip = !r && host !== 'linux-x64' && host !== 'darwin-arm64' && 'reference record missing for this host';
    if (unnormalLines.has(id)) {
        test(`raw memory refuses numeric use of the pinned x87 unnormal: ${id}`, async t => {
            assert.ok(r, `missing oracle for ${id} on ${host}`);
            assert.equal(r.status, 'completed');
            assert.equal(r.exitCode, 0);
            assert.equal(r.compare, false);
            const nan = r.output.indexOf('       NAN\n');
            assert.notEqual(nan, -1);
            const c = await run(t, r.source);
            assert.equal(c.stdout, r.output.slice(0, nan));
            assert.equal(c.status, 1);
            const reason = 'numeric use of an x87 variant with a nonzero exponent and a clear integer bit';
            assert.match(c.stderr, new RegExp(`^BASIC line ${unnormalLines.get(id)}: unsupported-memory-access: ${reason} \\(address &[1-9A-F][0-9A-F]*\\)\n$`));
        });
        continue;
    }
    test(`raw memory matches the reference: ${id}`, {skip}, async t => {
        assert.ok(r, `missing oracle for ${id} on ${host}`);
        assert.equal(r.compare, true);
        const checkAddress = id.startsWith('descriptor') || id.startsWith('ptr') || id === 'block-strings' || id === 'x87-bytewise-repair';
        for (const sanitize of checkAddress ? sanitizers : ['undefined']) {
            const c = await run(t, r.source, {sanitize});
            assert.equal(c.stdout, r.output, `${sanitize}: ${c.stderr}`);
            if (r.basicError) {
                assert.equal(c.status, 1);
                assert.equal(c.stderr, `BASIC line ${r.basicError.line}: error ${r.basicError.code}: ${r.basicError.message}\n`);
            } else {
                assert.equal(c.stderr, '');
                assert.equal(c.status, 0);
            }
        }
    });
}

// Byte-image fixtures: the reference's bytes (memory-probe float40 and
// variant-images records) for a 40-bit float and the 10-byte variant.
test('byte images follow the reference per target', async t => {
    const c = await run(t, ['DIM b%% 8', '|b%% = 1.5 : PRINT ~!b%%, ~?(b%%+4)', '|b%% = -1/3 : PRINT ~!b%%, ~?(b%%+4)',
        'x% = &12345678 : PRINT ~?^x%, ~?(^x%+3)', 'd# = 2.5 : PRINT ~!(^d#+4)', 'a$ = "hi" : PRINT !(^a$+4)'].join('\n') + '\n');
    assert.equal(c.stderr, '');
    assert.equal(c.stdout, '  40000000        80\n  AAAAAAAB        7E\n        78        12\n  40040000\n         2\n');
    const v = await run(t, 'a = 1/3 : PRINT ~!^a, ~!(^a+4), ~?(^a+8)\na = 2^40 : PRINT ~!^a, ~!(^a+4), ~?(^a+8)\n');
    if (arch() === 'arm64') assert.equal(v.stdout, '  55555555  3FD55555         1\n         0       100         0\n');
    else assert.equal(v.stdout.split('\n')[1], '         0       100         0');
});

test('memory the compiled program does not model is refused at run time', async t => {
    for (const [source, reason] of [
        ['PRINT ?PAGE\n', /BASIC line 1: unsupported-memory-access: .*program/],
        ['PRINT $(]332)\n', /BASIC line 1: unsupported-memory-access: .*accumulator/],
        ['PRINT !436\n', /BASIC line 1: unsupported-memory-access: .*static block offset 436/]
    ]) {
        const c = await run(t, source);
        assert.equal(c.status, 1, source);
        assert.match(c.stderr, reason);
    }
});

test('the SYS boundary exposes host pointers for BASIC addresses', () => {
    const {c} = compileSource('DIM b%% 8 : !b%% = 1\n', {target: 'native'});
    for (const name of ['cb_raw_native_begin', 'cb_raw_native_end', 'cb_raw_foreign_register', 'cb_raw_foreign_release',
        'cb_raw_sync_out', 'cb_raw_sync_in'])
        assert.match(c, new RegExp(`\\b${name}\\(`), name);
});

test('a string slice is refused when its right-hand side can write raw memory', () => {
    // The reference loads the target's storage before the RHS; any raw write
    // during the RHS (store, LOCAL of an indirection, DIM block) can decode
    // into the target through its image, so the slice is never admitted.
    const bodies = ['?PTR(s$)=65', '$PTR(s$)="X"', '$$PTR(s$)="X"', 'n% = 0 : !^n% = 1', 'p%% = 0 : p%%!0 = 0',
        'p%% = PTR(s$) : p%%?1 += 1', 'LOCAL ?PTR(s$)', 'DIM b%% 8', 'DIM b%% LOCAL 8'];
    for (const target of ['LEFT$(s$)', 'MID$(s$,2,1)', 'LEFT$(a$(0))'])
        for (const body of bodies)
            refuses(`s$="abcdef" : DIM a$(1) : a$(0)="abc"\n${target}=FNchange$\nEND\nDEF FNchange$\n${body}\n="X"\n`,
                {target: 'native'}, 'reentrant-slice', 2);
    // Reading raw memory writes nothing and stays admitted.
    compileSource('s$="abcdef"\nLEFT$(s$)=FNpeek$\nEND\nDEF FNpeek$\n=CHR$(?PTR(s$))\n', {target: 'native'});
});

// SDLIDE 1671: INPUT #F%, cx%, cy%, $^b&(0). The outputs are the native
// console reference's (validation/ide-ttf-20261204/oracles/input-indirection.mjs).
test('INPUT# into indirection targets stores at the address taken before the read', async t => {
    const dir = await workspace(t), file = join(dir, 'data.bin');
    const source = ['DIM b&(255), m%% 40', `F% = OPENOUT(${JSON.stringify(file)})`, 'PRINT #F%, 12, -3, "find text", 2.5, 7, "ab"', 'CLOSE #F%',
        `F% = OPENIN(${JSON.stringify(file)})`, 'INPUT #F%, cx%, cy%, $^b&(0) : b&(LEN$^b&(0)) = 0',
        'INPUT #F%, !m%%, m%%?20, $(m%%+28)', 'CLOSE #F%',
        'PRINT cx%, cy%, LEN$$^b&(0), $$^b&(0)', 'PRINT !m%%, m%%?20, $(m%%+28)'].join('\n') + '\n';
    const c = compileSource(source, {allowFileIO: true}).c;
    assert.match(c, /cb_raw_poke\([^;]*cb_file_input_item|cb_file_input_item[^;]*;\s*\n\s*cb_raw_poke/);
    const cFile = join(dir, 'p.c'), exe = join(dir, 'p');
    await writeFile(cFile, c);
    const build = spawnSync(process.env.CC || (platform() === 'darwin' ? 'cc' : 'gcc'), ['-std=c99', '-pedantic-errors', '-O1', cFile, '-lm', '-o', exe], {encoding: 'utf8'});
    assert.equal(build.status, 0, build.stderr);
    const run = spawnSync(exe, [], {encoding: 'latin1'});
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, '        12        -3         9find text\r\n         2         7ab\r\n');
    assert.throws(() => compileSource('F% = 0\nINPUT #F%, $^b&(0)\n', {allowFileIO: true, numericProfile: 'binary64'}),
        error => error instanceof CompileError && error.code === 'unsupported-memory-profile');
});
