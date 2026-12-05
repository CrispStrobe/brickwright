// SPDX-License-Identifier: BSD-3-Clause
// Reference-free checks for %% on binary64 routes and for names restored at
// ENDPROC: route scope, and sanitizer builds against the fixed byte anchors.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {arch} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {restoredBindingCases, wideIntegerBinary64Cases, wideIntegerCases} from './compiler-wide-integer-cases.mjs';

const wide = 'a%%=9223372036854775807\nDIM b%%(1),s{c%%,0%%}\nb%%(1)=a%%:s.c%%=a%%:s.0%%=a%%\nPRINT a%%\nEND\n';

test('binary64 %% storage compiles on the native and both WASM routes', () => {
    for (const target of ['native', 'wasm32-wasi', 'wasm32-brickwright']) {
        const {c, metadata} = compileSource(wide, {target, numericProfile: 'binary64'});
        assert.equal(metadata.numericProfile, 'binary64');
        assert.match(c, /#define CB_REAL_BINARY64 1/);
        assert.doesNotMatch(c, /#define CB_NATIVE_AARCH64/, 'binary64 keeps the checked WASM conversion');
    }
});

test('unqualified binary64 board routes keep an explicit %% refusal', () => {
    for (const target of ['pico', 'arduino-uno']) {
        for (const [program, line] of [['a%%=1\nEND\n', 1], ['DIM b%%(1)\nEND\n', 1], [wide, 2]]) {
            assert.throws(() => compileSource(program, {target}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.code, 'target-precision');
                assert.equal(error.line, line);
                assert.match(error.message, new RegExp(`not yet qualified on the ${target} binary64 route`));
                return true;
            });
        }
    }
});

async function sanitized(t, source, numericProfile) {
    const directory = await workspace(t), input = join(directory, 'program.c'), binary = join(directory, 'program');
    await writeFile(input, compileSource(source, {numericProfile}).c);
    const compiled = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
            '-fno-sanitize-recover=all', input, '-lm', '-o', binary], {encoding: 'utf8', timeout: 60000});
    assert.ifError(compiled.error);
    assert.equal(compiled.status, 0, compiled.stderr);
    const result = spawnSync(binary, [], {encoding: 'buffer', timeout: 10000,
        env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr.toString());
    assert.equal(result.status, 0, result.stderr.toString());
    assert.equal(result.stderr.length, 0, result.stderr.toString());
    return result.stdout;
}

// Native-profile anchors hold on binary64 hosts; x87 hosts keep extra digits.
const nativeAnchored = arch() !== 'x64';
for (const [numericProfile, fixtures] of [
    ['binary64', [...wideIntegerCases, ...wideIntegerBinary64Cases, ...restoredBindingCases]],
    ['native-bbcsdl', nativeAnchored ? [...wideIntegerCases, ...restoredBindingCases] : restoredBindingCases]
]) {
    for (const fixture of fixtures) {
        test(`${numericProfile}: ${fixture.id} matches its anchor under address and undefined-behavior checks`, async t => {
            assert.deepEqual(await sanitized(t, fixture.source, numericProfile), Buffer.from(fixture.output, 'latin1'));
        });
    }
}
