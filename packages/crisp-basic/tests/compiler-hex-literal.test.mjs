// SPDX-License-Identifier: BSD-3-Clause
// Hex and binary literals: bbeval.c accumulates the digits in 64 bits, higher
// digits shifting out, and under the default *HEX 32 keeps the low 32 bits
// sign-extended. Expected lines were recorded from the pinned native console
// interpreter (macOS arm64); when it is built, the test also compares live.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {createNativeSession} from '../index.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {executable as referenceExecutable} from './native-test-executable.mjs';

const LITERALS = ['&0', '&7FFFFFFF', '&80000000', '&FFFFFFFF', '&100000000', '&123456789', '&FFFFFFFFFFFFFFFF',
    '&1FFFFFFFFFFFFFFFF', '&123456789ABCDEF0123', '&ffffffff80000000', '%1', '%' + '1'.repeat(31), '%' + '1'.repeat(32),
    '%' + '1'.repeat(33), '%1' + '0'.repeat(32), '%1' + '0'.repeat(31), '%' + '1'.repeat(65)];
const REFERENCE = ['0 0', '2.14748365E9 7FFFFFFF', '-2.14748365E9 80000000', '-1 FFFFFFFF', '0 0', '591751049 23456789',
    '-1 FFFFFFFF', '-1 FFFFFFFF', '-839974621 CDEF0123', '-2.14748365E9 80000000', '1 1', '2.14748365E9 7FFFFFFF',
    '-1 FFFFFFFF', '-1 FFFFFFFF', '0 0', '-2.14748365E9 80000000', '-1 FFFFFFFF'];
const program = LITERALS.map(literal => `x%%=${literal}:PRINT ;x%%;" ";~x%%`).join('\n') + '\n';
const cc = process.env.CC || (process.platform === 'darwin' ? 'cc' : 'gcc');
const compilerAvailable = spawnSync(cc, ['--version']).status === 0;

test('compiled hex and binary literals print as the pinned interpreter does', {skip: !compilerAvailable && 'no C compiler'}, async t => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-hex-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const cPath = path.join(directory, 'hex.c'), exe = path.join(directory, 'hex');
    await writeFile(cPath, compileSource(program, {target: 'native', filename: 'hex.bas'}).c);
    const build = spawnSync(cc, ['-std=c99', '-O1', cPath, '-lm', '-o', exe], {encoding: 'utf8'});
    assert.equal(build.status, 0, build.stderr);
    const run = spawnSync(exe, {encoding: 'latin1'});
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(run.stdout.split(/\r?\n/).slice(0, -1), REFERENCE);
});

test('the recorded lines match the live reference interpreter', {skip: !existsSync(referenceExecutable) &&
    'native console interpreter not built (npm run build:native)'}, async () => {
    const session = createNativeSession({executable: referenceExecutable, timeoutMs: 10000});
    try {
        const result = await session.run(program);
        assert.equal(result.status, 'completed');
        assert.deepEqual(Buffer.from(result.output).toString('latin1').split('\r\n').slice(0, -1), REFERENCE);
    } finally { await session.dispose(); }
});
