// SPDX-License-Identifier: BSD-3-Clause
// Shared build helper for the indirect-call tests: compiles generated C with
// UBSan (and ASan when CRISP_BASIC_TEST_ASAN=1) and runs it.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

export async function compiledRun(t, source, options = {}) {
    const directory = await workspace(t), file = join(directory, 'indirect.c'), binary = join(directory, 'indirect');
    await writeFile(file, compileSource(source, {filename: 'indirect.bas', numericProfile: 'native-bbcsdl', ...options}).c);
    const sanitizers = process.platform === 'win32' ? [] :
        [`-fsanitize=${process.env.CRISP_BASIC_TEST_ASAN === '1' ? 'address,' : ''}undefined`, '-fno-sanitize-recover=all'];
    const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', [
        '-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration', '-O2', ...sanitizers, file, '-lm', '-o', binary]);
    const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 120000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {encoding: 'buffer', timeout: 20000});
    assert.ifError(result.error);
    return result;
}
