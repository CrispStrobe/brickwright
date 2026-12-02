// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {completedFileIOFixture} from './fixtures/compiler-file-io.mjs';
import {fileRecordCases} from './compiler-file-record-corpus.mjs';
import {prepareRecordCase, executeRecordCase, assertRecordExecution, assertRecordBytes} from './compiler-file-record-helpers.mjs';

// Host compiler checks run this under ASan/UBSan on native Linux x64/ARM64
// and macOS. CPU parity uses the same source and byte anchors without asking
// QEMU user-mode or Windows cross-compilers to host a sanitizer runtime.
test('host ASan/UBSan checks completed byte-stream file I/O in both numeric profiles', async t => {
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const directory = await workspace(t), fixture = completedFileIOFixture(directory);
        const cFile = join(directory, 'file-io.c'), binary = join(directory, 'file-io');
        await writeFile(cFile, compileSource(fixture.source, {allowFileIO: true, numericProfile}).c);
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
            ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
                '-fno-sanitize-recover=all', cFile, '-lm', '-o', binary],
            {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const run = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000,
            env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
        assert.ifError(run.error);
        assert.equal(run.status, 0, run.stderr.toString());
        assert.deepEqual(run.stdout, Buffer.from(fixture.output), numericProfile + ' console output');
        assert.equal(run.stderr.length, 0, run.stderr.toString());
        assert.deepEqual(await readFile(fixture.path), fixture.bytes, numericProfile + ' file bytes');
    }
});

test('host ASan/UBSan checks file-record ownership, nested reads and partial-error windows', async t => {
    const names = [
        'mixed records have fixed default file bytes and cross-read values',
        'legacy signed integer and truncated records zero-fill without moving beyond EOF',
        'nested INPUT in an index reads before the outer destination',
        'string record supports 65537 bytes across the old 16-bit boundary',
        'unhandled record overflow preserves only completed windows after 513 string bytes',
        'caught record overflow flushes the earlier item on END: 2^128'
    ];
    for (const name of names) {
        const fixture = fileRecordCases.find(item => item.name === name);
        assert.ok(fixture, name);
        const directory = await workspace(t);
        for (const numericProfile of ['native-bbcsdl', 'binary64']) {
            const {path, source} = await prepareRecordCase(directory, fixture);
            const result = await executeRecordCase(directory, source, numericProfile, {sanitize: true});
            assertRecordExecution(result, fixture, name + ': ' + numericProfile);
            await assertRecordBytes(path, fixture, name + ': ' + numericProfile);
        }
    }
});
