// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {buildCompiledC, verifyWindowsCompiledExecutable} from '../src/compiler-targets.mjs';
import {compilerPlatform} from '../src/compiler/platform.mjs';
import {compactPlatform} from '../src/compiler/compact-platforms.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {verifyPeNativeExecutable} from '../src/compiler-native-artifacts.mjs';
import {nativePeFixture as pe} from './fixtures/native-pe.mjs';

test('Windows native artifacts require the host PE machine, class and executable flag', () => {
    for (const [architecture, machine, format] of [
        ['x64', 0x8664, 'pe32+'], ['ia32', 0x014c, 'pe32'], ['arm64', 0xaa64, 'pe32+']
    ]) assert.deepEqual(verifyWindowsCompiledExecutable(pe({architecture}), architecture), {format, architecture, machine});
    for (const mutate of [
        bytes => bytes.subarray(0, 63),
        bytes => { bytes[0] = 0; return bytes; },
        bytes => { bytes.writeUInt32LE(0xfffffff0, 0x3c); return bytes; },
        bytes => { bytes.writeUInt32LE(0, 128); return bytes; },
        bytes => { bytes.writeUInt16LE(0xaa64, 132); return bytes; },
        bytes => { bytes.writeUInt16LE(0, 134); return bytes; },
        bytes => { bytes.writeUInt16LE(500, 148); return bytes; },
        bytes => { bytes.writeUInt16LE(0x2002, 150); return bytes; },
        bytes => { bytes.writeUInt16LE(0, 150); return bytes; },
        bytes => { bytes.writeUInt16LE(0x010b, 152); return bytes; }
    ]) assert.throws(() => verifyWindowsCompiledExecutable(mutate(pe()), 'x64'),
        error => error.code === 'invalid-artifact');
    assert.throws(() => verifyWindowsCompiledExecutable(pe(), 'unknown'), /Windows unknown PE/);
});

const rejectedPe = bytes => assert.throws(() => verifyWindowsCompiledExecutable(bytes, 'x64'),
    error => error.code === 'invalid-artifact');

test('Windows native image accepts raw padding, BSS, GUI, low alignment and byte-array subviews', () => {
    for (const architecture of ['ia32', 'x64', 'arm64']) {
        for (const sectionAlignment of [512, 4096]) {
            const bytes = pe({architecture, sectionAlignment, bss: true});
            const expected = verifyWindowsCompiledExecutable(bytes, architecture);
            bytes.writeUInt16LE(2, 152 + 68);
            assert.deepEqual(verifyWindowsCompiledExecutable(bytes, architecture), expected);
            const view = Buffer.concat([Buffer.alloc(7, 0xcc), bytes, Buffer.alloc(9, 0xcc)]).subarray(7, 7 + bytes.length);
            assert.deepEqual(verifyPeNativeExecutable(view, architecture), expected);
        }
    }
});

test('Windows PE refuses truncated headers, directory declarations and loader extents', () => {
    for (const mutate of [
        bytes => bytes.subarray(0, 151),
        bytes => bytes.subarray(0, 391),
        bytes => bytes.subarray(0, 470),
        bytes => { bytes.writeUInt16LE(97, 134); return bytes; },
        bytes => { bytes.writeUInt32LE(17, 152 + 108); return bytes; },
        bytes => { bytes.writeUInt32LE(0xffffffff, 152 + 108); return bytes; },
        bytes => { bytes.writeUInt32LE(0, 152 + 32); return bytes; },
        bytes => { bytes.writeUInt32LE(3000, 152 + 32); return bytes; },
        bytes => { bytes.writeUInt32LE(256, 152 + 36); return bytes; },
        bytes => { bytes.writeUInt32LE(8192, 152 + 36); return bytes; },
        bytes => { bytes.writeUInt32LE(0, 152 + 56); return bytes; },
        bytes => { bytes.writeUInt32LE(8193, 152 + 56); return bytes; },
        bytes => { bytes.writeUInt32LE(4096, 152 + 56); return bytes; },
        bytes => { bytes.writeUInt32LE(256, 152 + 60); return bytes; },
        bytes => { bytes.writeUInt32LE(513, 152 + 60); return bytes; },
        bytes => { bytes.writeUInt32LE(2048, 152 + 60); return bytes; },
        bytes => { bytes.writeUInt16LE(10, 152 + 68); return bytes; },
        bytes => { bytes.writeUInt16LE(0x1002, 150); return bytes; },
        bytes => { bytes.writeBigUInt64LE(0x140000001n, 152 + 24); return bytes; },
        bytes => { bytes.writeBigUInt64LE(0xffffffffffff0000n, 152 + 24);
            bytes.writeUInt32LE(0x20000, 152 + 56); return bytes; }
    ]) rejectedPe(mutate(pe()));
});

test('Windows PE entry must be backed by executable section data, excluding headers, padding and BSS', () => {
    for (const mutate of [
        bytes => { bytes.writeUInt32LE(0, 152 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(256, 152 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(0x3000, 152 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(0x1060, 152 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(0x2000, 152 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(0x40000020, 392 + 36); return bytes; },
        bytes => { bytes.writeUInt32LE(0, 392 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(0x600, 392 + 8); bytes.writeUInt32LE(0x1200, 152 + 16); return bytes; },
        bytes => bytes.subarray(0, 512),
        bytes => bytes.subarray(0, 1023),
        bytes => bytes.subarray(0, 1535)
    ]) rejectedPe(mutate(pe()));
    const headerOnly = pe();
    headerOnly.fill(0, 152 + 16, 152 + 24);
    headerOnly.fill(0, 392);
    rejectedPe(headerOnly.subarray(0, 512));
});

test('Windows PE rejects overlapping sections, wrapped ranges and non-code truncation', () => {
    for (const mutate of [
        bytes => { bytes.writeUInt32LE(0x1000, 432 + 12); return bytes; },
        bytes => { bytes.writeUInt32LE(0, 432 + 12); return bytes; },
        bytes => { bytes.writeUInt32LE(0x2001, 432 + 12); return bytes; },
        bytes => { bytes.writeUInt32LE(512, 432 + 20); return bytes; },
        bytes => { bytes.writeUInt32LE(0, 392 + 20); return bytes; },
        bytes => { bytes.writeUInt32LE(513, 392 + 20); return bytes; },
        bytes => { bytes.writeUInt32LE(513, 432 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(1024, 432 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(0xfffffe00, 432 + 20); return bytes; },
        bytes => { bytes.writeUInt32LE(0xfffffe00, 432 + 16); return bytes; },
        bytes => { bytes.writeUInt32LE(0xfffff000, 432 + 12); return bytes; },
        bytes => { bytes.writeUInt32LE(0xffffffff, 432 + 8); return bytes; }
    ]) rejectedPe(mutate(pe()));
    const lowAligned = pe({sectionAlignment: 512});
    lowAligned.writeUInt32LE(1024, 392 + 12);
    lowAligned.writeUInt32LE(1024, 152 + 16);
    rejectedPe(lowAligned);
});

test('generated MinGW C selects C99 stdio before any header and refuses a disabled formatter', () => {
    for (const numericProfile of ['native-bbcsdl', 'binary64', 'extended']) {
        const source = compileSource('PRINT ;1.25\nEND\n', {numericProfile}).c;
        // The first included header can itself include _mingw.h. Preprocess
        // the actual emitted prologue, requiring the contract before headers.
        const prologue = source.slice(0, source.indexOf('#include')) + (numericProfile === 'binary64' ? '' :
            '\n#if !defined(__USE_MINGW_ANSI_STDIO) || __USE_MINGW_ANSI_STDIO != 1\n#error formatter was not selected before headers\n#endif\n');
        for (const flags of [[], ['-D__USE_MINGW_ANSI_STDIO=1'], ['-D__USE_MINGW_ANSI_STDIO=0']]) {
            const result = spawnSync(process.env.CC || 'gcc', ['-E', '-P', '-x', 'c',
                '-U__arm__', '-U__aarch64__', '-U__EMSCRIPTEN__', '-D__MINGW32__=1', ...flags, '-'],
                {input: prologue, encoding: 'utf8', timeout: 10000});
            assert.ifError(result.error);
            if (numericProfile !== 'binary64' && flags[0]?.endsWith('=0')) {
                assert.notEqual(result.status, 0);
                assert.match(result.stderr, /CrispBASIC long double profiles require MinGW ANSI stdio/);
            } else assert.equal(result.status, 0, result.stderr);
        }
    }
    const source = compileSource('END\n').c;
    const nativeArmPrologue = source.slice(0, source.indexOf('#include'));
    const result = spawnSync(process.env.CC || 'gcc', ['-E', '-P', '-x', 'c',
        '-D__MINGW32__=1', '-D__aarch64__=1', '-D__USE_MINGW_ANSI_STDIO=0', '-'],
        {input: nativeArmPrologue, encoding: 'utf8', timeout: 10000});
    assert.ifError(result.error);
    assert.equal(result.status, 0, 'native ARM uses binary64 and retains its stdio contract: ' + result.stderr);
});

test('Windows default suffix and program.exe staging both preserve the original source', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-windows-source-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const source = join(directory, 'program.exe');
    await writeFile(source, 'original BASIC source\n');
    // Exercise the Windows path planner on every CI host. No Windows program
    // is executed here; the separate hosted job qualifies real PE execution.
    const module = new URL('../src/compiler-targets.mjs', import.meta.url).href;
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
        import assert from 'node:assert/strict';
        Object.defineProperty(process, 'platform', {value: 'win32'});
        const api = await import(${JSON.stringify(module)});
        assert.equal(api.resolveCompilerTarget('native').extension, '.exe');
        await assert.rejects(api.validateCompilerOutputPaths({sourcePath: ${JSON.stringify(source)},
            target: 'native', output: ${JSON.stringify(join(directory, 'out.exe'))},
            buildDirectory: ${JSON.stringify(directory)}}), /must not replace.*source file/);
    `], {encoding: 'utf8', timeout: 10000});
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr);
    assert.equal(await readFile(source, 'utf8'), 'original BASIC source\n');
});

const prelude = '#include <stdint.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n#include <limits.h>\n' +
    'static void cb_fail(const char *message) { fprintf(stderr,"%s\\n",message); exit(1); }\n';

test('native platform preserves every standard-input/output byte including Ctrl-Z and CR/LF', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-binary-streams-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const sourcePath = join(directory, 'program.c'), output = join(directory, 'roundtrip.exe');
    await writeFile(sourcePath, prelude + compilerPlatform('native') + `
int main(void) {
    unsigned int expected;
    cb_platform_init();
    for (expected = 0; expected < 256; expected++) {
        int byte = cb_platform_getchar();
        if (byte != (int)expected) return 2;
        cb_platform_putchar((unsigned char)byte);
    }
    if (cb_platform_getchar() != EOF) return 3;
    fputc(10, stderr);
    return 0;
}
`);
    const built = await buildCompiledC({sourcePath, output});
    const input = Buffer.from(Array.from({length: 256}, (_, index) => index));
    const result = spawnSync(output, [], {input, timeout: 5000});
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr?.toString());
    assert.deepEqual(result.stdout, input);
    assert.deepEqual(result.stderr, Buffer.from([10]));
    if (process.platform === 'win32') {
        assert.equal(built.artifacts[0].abi.architecture, process.arch);
        assert.ok(built.commands.some(command => command.args.at(-1) === 'program.exe'));
    }
});

test('compact C89 host preserves every standard-stream byte including Ctrl-Z and CR/LF', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-compact-binary-streams-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const adapter = compactPlatform('compact-host');
    assert.equal(adapter, await readFile(new URL('../compiler-platforms/retro/host.c', import.meta.url), 'utf8'));
    const sourcePath = join(directory, 'program.c'), output = join(directory, 'roundtrip.exe');
    await writeFile(sourcePath, '#include <stdio.h>\n#include <stdlib.h>\n' +
        'static void cb_fail(const char *message) { fputs(message, stderr); exit(1); }\n' + adapter + `
int main(void) {
    unsigned int expected;
    cb_init();
    for (expected = 0; expected < 256; expected++) {
        int byte = cb_getchar();
        if (byte != (int)expected) return 2;
        cb_putchar((unsigned char)byte);
    }
    if (cb_getchar() != EOF) return 3;
    fputc(10, stderr);
    cb_exit(0);
    return 4;
}
`);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc',
        ['-std=c89', '-pedantic-errors', '-O2', sourcePath, '-o', output],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const input = Buffer.from(Array.from({length: 256}, (_, index) => index));
    const result = spawnSync(output, [], {input, timeout: 5000});
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr?.toString());
    assert.deepEqual(result.stdout, input);
    assert.deepEqual(result.stderr, Buffer.from([10]));
    if (process.platform === 'win32')
        assert.equal(verifyWindowsCompiledExecutable(await readFile(output), process.arch).architecture, process.arch);
});

test('native TIME advances independently from the deterministic logical-pin clock', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-clock-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const sourcePath = join(directory, 'program.c'), output = join(directory, 'clock.exe');
    await writeFile(sourcePath, prelude + compilerPlatform('native') + `
int main(void) {
    uint32_t start, elapsed;
    cb_platform_init();
    cb_platform_delay(750);
    start = cb_platform_time_cs();
    do { elapsed = cb_platform_time_cs() - start; } while (elapsed < 5);
    if (elapsed > 1000 || cb_platform_millis() != 750) return 2;
    cb_platform_putchar('O'); cb_platform_putchar('K');
    return 0;
}
`);
    await buildCompiledC({sourcePath, output});
    const result = spawnSync(output, [], {timeout: 5000});
    assert.ifError(result.error); assert.equal(result.status, 0, result.stderr?.toString());
    assert.deepEqual(result.stdout, Buffer.from('OK'));
    assert.equal(result.stderr.length, 0);
});
