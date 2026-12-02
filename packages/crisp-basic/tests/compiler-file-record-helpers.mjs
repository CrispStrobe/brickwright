// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';

export async function prepareRecordCase(directory, fixture) {
    const path = join(directory, 'records.bin');
    await rm(path, {force: true});
    if (fixture.seed !== undefined) await writeFile(path, fixture.seed);
    return {path, source: fixture.source.replaceAll('@FILE@', path)};
}

export async function recordBytes(path) {
    try { return await readFile(path); }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

export async function executeRecordCase(directory, source, numericProfile, {sanitize = false} = {}) {
    const cFile = join(directory, numericProfile + '.c');
    const binary = join(directory, numericProfile + (process.platform === 'win32' ? '.exe' : ''));
    await writeFile(cFile, compileSource(source, {filename: 'file-records.bas', allowFileIO: true, numericProfile}).c);
    const flags = sanitize ? ['-g', '-fsanitize=address,undefined', '-fno-sanitize-recover=all'] : [];
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration', '-O1',
            ...flags, cFile, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000,
        env: sanitize ? {...process.env, ASAN_OPTIONS: 'detect_leaks=0'} : process.env});
    assert.ifError(result.error);
    return result;
}

export function assertRecordExecution(result, fixture, context) {
    assert.equal(result.status, fixture.exitCode || 0, context + ': ' + result.stderr.toString());
    assert.deepEqual(result.stdout, Buffer.from(fixture.output), context + ' output');
    if (fixture.error) {
        assert.match(result.stderr.toString(), new RegExp(`^BASIC line ${fixture.errorLine}: error ${fixture.error}: Number too big\\r?\\n$`));
    } else assert.equal(result.stderr.length, 0, result.stderr.toString());
}

export async function assertRecordBytes(path, fixture, context) {
    const expected = fixture.bytes ?? fixture.seed ?? null;
    assert.deepEqual(await recordBytes(path), expected, context + ' file bytes');
}
