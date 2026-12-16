// SPDX-License-Identifier: BSD-3-Clause
// PAGE and HIMEM through hosted memory profile 1. Expected values are the
// pinned interpreters' results recorded in validation/ide-himem-20261204
// (CrispBASIC's native host and the unmodified console, Linux x64), not
// values derived from this implementation.
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-target-catalog.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const refuses = (source, options, code, line, column, pattern) => assert.throws(
    () => compileSource(source, {filename: 'memory.bas', ...options}), error => {
        assert.ok(error instanceof CompileError, String(error));
        assert.equal(error.code, code, error.message);
        assert.equal(error.line, line, error.message);
        assert.equal(error.column, column, error.message);
        if (pattern) assert.match(error.message, pattern);
        return true;
    });

test('the native and WASM targets use distinct PAGE and HIMEM profiles', () => {
    const source = 'PRINT 1\nHIMEM = PAGE + &1000000\n';
    for (const target of listCompilerTargets()) {
        if (target.id === 'native') continue;
        if (['wasm32-wasi', 'wasm32-brickwright'].includes(target.id)) {
            const result = compileSource(source, {target: target.id});
            assert.equal(result.metadata.memoryProfile, 2);
            assert.equal(result.metadata.graphicsHostABI, undefined);
            assert.match(result.c, /cb_memory_set_himem\(cb_wasm_address\(/);
            assert.doesNotMatch(result.c, /mmap|VirtualAlloc|#define CB_HAS_RAW_MEMORY/);
            assert.match(compileSource('x = HIMEM\n', {target: target.id}).c, /cb_memory_himem_value\(\)/);
            refuses('PRINT PAGE\n', {target: target.id, assembler: 'nmos6502'}, 'unsupported-memory-profile', 1, 7);
            continue;
        }
        const reason = target.numericProfile === 'portable-integer' ? /compact targets have no interpreter memory image/
            : new RegExp(`${target.id} has no reserved native address range`);
        refuses(source, {target: target.id}, 'unsupported-memory-profile', 2, 1, reason);
        refuses('x = HIMEM\n', {target: target.id}, 'unsupported-memory-profile', 1, 5, reason);
    }
    refuses(source, {target: 'native', numericProfile: 'binary64'}, 'unsupported-memory-profile', 2, 1,
        /binary64 numbers are not an exact address contract/);
    refuses('PRINT PAGE\n', {target: 'native', numericProfile: 'binary64', allowFileIO: true, allowNativeGraphics: true},
        'unsupported-memory-profile', 1, 7);
    const result = compileSource(source, {target: 'native'});
    assert.equal(result.metadata.memoryProfile, 1);
    assert.match(result.c, /#define CB_HAS_MEMORY_PROFILE 1/);
    assert.match(result.c, /cb_memory_set_himem\(cb_as_int64\(/);
    // The feature macro precedes every header.
    assert.ok(result.c.indexOf('#define _DEFAULT_SOURCE 1') < result.c.indexOf('#include <stdint.h>'));
});

test('programs without PAGE or HIMEM carry no memory profile', () => {
    const result = compileSource('himem = 5\npage = 7\nPRINT himem, page\n', {target: 'native'});
    assert.equal(result.metadata.memoryProfile, undefined);
    assert.doesNotMatch(result.c, /cb_memory_|mmap|_DEFAULT_SOURCE/);
});

test('PAGE, LOMEM and TOP keep their refusals; HIMEM needs =', () => {
    refuses('PAGE = PAGE + &200\n', {target: 'native'}, 'unsupported-memory-profile', 1, 1, /PAGE assignment relocates/);
    refuses('PAGE = PAGE + &200\n', {target: 'wasm32-wasi'}, 'unsupported-memory-profile', 1, 1, /WASM memory profile keeps PAGE fixed/);
    refuses('LOMEM = HIMEM\n', {target: 'native'}, 'forbidden-feature', 1, 1);
    refuses('x = LOMEM\n', {target: 'native'}, 'forbidden-feature', 1, 5);
    refuses('HIMEM += 4\n', {target: 'native'}, 'syntax', 1, 7);
    refuses('HIMEM\n', {target: 'native'}, 'syntax', 1, 6);
});

function run(t, source, defines = []) {
    return (async () => {
        const dir = await workspace(t), file = join(dir, 'memory.c'), bin = join(dir, 'memory');
        await writeFile(file, compileSource(source, {target: 'native', filename: 'memory.bas'}).c);
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-pedantic-errors', '-O1',
            '-fsanitize=undefined', '-fno-sanitize-recover=all', ...defines, file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 60000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const result = spawnSync(bin, [], {timeout: 10000});
        assert.ifError(result.error);
        return {status: result.status, stdout: result.stdout.toString('latin1').replace(/\r\n/g, '\n'), stderr: result.stderr.toString('latin1')};
    })();
}
const ok = async (t, source, stdout, defines) => {
    const r = await run(t, source, defines);
    assert.equal(r.stderr, '');
    assert.equal(r.status, 0);
    assert.equal(r.stdout, stdout);
};
const noRoom = async (t, source, stdout, line, defines) => {
    const r = await run(t, source, defines);
    assert.equal(r.stdout, stdout);
    assert.equal(r.stderr, `BASIC line ${line}: error 512: No room\n`);
    assert.equal(r.status, 1);
};

test('PAGE and HIMEM start like the interpreter and SDLIDE line 17 lowers HIMEM', async t => {
    await ok(t, 'PRINT HIMEM-PAGE\nHIMEM = PAGE + &1000000\nPRINT HIMEM-PAGE\n', '  33554432\n  16777216\n');
    await ok(t, 'HIMEM=PAGE+&1000000:PRINT HIMEM-PAGE\n', '  16777216\n');
    await ok(t, 'p%% = PAGE\nHIMEM = PAGE + &1000000\nPRINT PAGE - p%%\nA% = HIMEM - PAGE\nPRINT A%\nPRINT ~(HIMEM-PAGE)\n',
        '         0\n  16777216\n   1000000\n');
    await ok(t, 'x%% = HIMEM\nPRINT x%% > PAGE, HIMEM > PAGE, PAGE < HIMEM, x%% = HIMEM, PAGE = PAGE\n',
        '        -1        -1        -1        -1        -1\n');
});

test('HIMEM requests align down to four bytes, including real values', async t => {
    const cases = [[-5, 16777208], [-4, 16777212], [-1, 16777212], [0, 16777216], [3, 16777216], [4, 16777220], [7, 16777220]];
    await ok(t, cases.map(([k]) => `HIMEM = PAGE + &1000000 + (${k}):PRINT HIMEM-PAGE`).join('\n') + '\n',
        cases.map(([, v]) => `  ${v}\n`).join(''));
    await ok(t, 'HIMEM = PAGE + 16777216.75\nPRINT HIMEM-PAGE\nHIMEM = PAGE + 16777219.5\nPRINT HIMEM-PAGE\n' +
        'HIMEM = HIMEM - 0.5\nPRINT HIMEM-PAGE\n', '  16777216\n  16777216\n  16777212\n');
    await ok(t, 'HIMEM = HIMEM\nPRINT HIMEM-PAGE\nHIMEM = HIMEM - 4\nPRINT HIMEM-PAGE\nHIMEM = HIMEM + 6\nPRINT HIMEM-PAGE\n',
        '  33554432\n  33554428\n  33554432\n');
});

test('No room is fatal error 0, untrappable, and leaves HIMEM unchanged', async t => {
    for (const value of ['0', '-1', '-4', 'TRUE', 'FALSE', 'PAGE', 'PAGE + 508', 'PAGE + 511', 'PAGE - &31C00', '2^62', '-2^62', '&FFFFFFFC'])
        await noRoom(t, `PRINT "a"\nHIMEM = ${value}\nPRINT "b"\n`, 'a\n', 2);
    await noRoom(t, 'ON ERROR PRINT "trapped":END\nHIMEM = 0\n', '', 2);
    await noRoom(t, 'PROCh(&100000)\nPRINT HIMEM-PAGE\nPROCh(0)\nEND\nDEF PROCh(n)\nLOCAL x\nHIMEM = PAGE + n\nENDPROC\n', '   1048576\n', 7);
    await noRoom(t, 'HIMEM = FNs\nEND\nDEF FNs\nPRINT "s"\n=0\n', 's\n', 1);
});

test('type and range errors keep their trappable identities', async t => {
    // x86-64 checks the real-to-integer conversion; the AArch64 interpreter
    // saturates it (see cb_int64), so the request becomes an address too high.
    if (process.arch === 'arm64') await noRoom(t, 'ON ERROR PRINT ERR;" ";REPORT$;" ";ERL:END\nHIMEM = 1E30\n', '', 2);
    else await ok(t, 'ON ERROR PRINT ERR;" ";REPORT$;" ";ERL:END\nHIMEM = 1E30\n', '        20 Number too big 2\n');
    await ok(t, 'ON ERROR PRINT ERR;" ";REPORT$;" ";ERL:END\nHIMEM = "x"\n', '         6 Type mismatch 2\n');
});

test('the upper bound is base + MAXIMUM_RAM and HIMEM is a 32-bit offset', async t => {
    // SDL profile on a 64-bit host: MAXIMUM_RAM = 2^32, PAGE_OFFSET = &31C00.
    const base = 'B = PAGE - &31C00\n';
    await ok(t, base + 'HIMEM = B + 4294967292\nPRINT HIMEM - B\nHIMEM = PAGE + &3000000\nPRINT HIMEM - PAGE\n',
        '4.29496729E9\n  50331648\n');
    await noRoom(t, base + 'PRINT "a"\nHIMEM = B + 4294967300\nPRINT "b"\n', 'a\n', 3);
    // At exactly B + 2^32 the 32-bit offset wraps to zero, so HIMEM reads as
    // B; but if the address's low 32 bits are zero, oshwm's heapptr result is
    // zero and the request fails. Which one applies depends on the base.
    const exact = base + 'PRINT (B + 4294967296) MOD 4294967296 = 0\nHIMEM = B + 4294967299\nPRINT HIMEM - B\n';
    const probe = await run(t, exact);
    if (probe.stdout.startsWith('        -1\n')) {
        assert.equal(probe.stdout, '        -1\n');
        assert.equal(probe.stderr, 'BASIC line 3: error 512: No room\n');
    } else assert.equal(probe.stdout, '         0\n         0\n');
    // CrispBASIC's native host reserves only DEFAULT_RAM above &11300.
    const crisp = ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)', '-DCB_MEMORY_MAXIMUM_RAM=UINT64_C(0x2011300)'];
    await ok(t, 'B = PAGE - &11300\nHIMEM = B + &2011300 + 3\nPRINT HIMEM - B\n', '  33624832\n', crisp);
    await noRoom(t, 'PRINT "a"\nHIMEM = PAGE + &3000000\n', 'a\n', 2, crisp);
});

test('SDLIDE line 4702 classifies addresses against PAGE and HIMEM', async t => {
    await ok(t, ['HIMEM = PAGE + &1000000', 'link%% = PAGE + 16',
        'IF link%% < PAGE OR link%% > HIMEM PRINT "free" ELSE PRINT "keep"', 'link%% = HIMEM + 4',
        'IF link%% < PAGE OR link%% > HIMEM PRINT "free" ELSE PRINT "keep"', 'link%% = PAGE - 4',
        'IF link%% < PAGE OR link%% > HIMEM PRINT "free" ELSE PRINT "keep"'].join('\n') + '\n', 'keep\nfree\nfree\n');
});
