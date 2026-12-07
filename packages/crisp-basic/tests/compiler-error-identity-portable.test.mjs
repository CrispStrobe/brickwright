// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {verifyNativeCompiledExecutable} from '../src/compiler-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {errorIdentityCases} from './compiler-error-identity-cases.mjs';
import {dataErrorCases} from './compiler-data-error-cases.mjs';
import {arrayErrorCases} from './compiler-array-error-cases.mjs';
import {arrayLookupCases} from './compiler-array-lookup-cases.mjs';
import {dataSyntaxCases} from './compiler-data-syntax-cases.mjs';
import {structArgumentCases} from './compiler-struct-argument-cases.mjs';
import {scalarArgumentCases} from './compiler-scalar-argument-cases.mjs';
import {scalarReturnCases} from './compiler-scalar-return-cases.mjs';
import {expressionTemporaryCases} from './compiler-expression-temporary-cases.mjs';
import {consumingValueCases} from './compiler-consuming-value-cases.mjs';

// Every anchor is independently checked by the native/WASM parity suites.
// Execute real host artifacts here as well, including both Windows compiler
// jobs where sanitizer runtimes are not a prerequisite. The separate core
// suite retains its full address/undefined sanitizer and ownership checks.
// A freshly linked executable can take longer to launch on hosted Windows ARM64.
const executionTimeout = process.platform === 'win32' && process.arch === 'arm64' ? 15000 : 5000;
for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    const binary64Arithmetic = numericProfile === 'binary64' || ['arm', 'arm64'].includes(process.arch);
    for (const fixture of [...errorIdentityCases, ...dataErrorCases, ...arrayErrorCases,
        ...arrayLookupCases, ...dataSyntaxCases, ...structArgumentCases, ...scalarArgumentCases,
        ...scalarReturnCases, ...expressionTemporaryCases, ...consumingValueCases]) {
        test(`portable error identity ${process.platform}/${process.arch} ${numericProfile}: ${fixture.name}`, async t => {
            const directory = await workspace(t), cPath = join(directory, 'program.c');
            const binary = join(directory, process.platform === 'win32' ? 'program.exe' : 'program');
            await writeFile(cPath, compileSource(fixture.source, {
                filename: 'error-identity.bas', numericProfile
            }).c);
            const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', [
                '-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration',
                '-O1', cPath, '-lm', '-o', binary
            ]);
            const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 30000});
            assert.ifError(built.error);
            assert.equal(built.status, 0, built.stderr);
            const identity = verifyNativeCompiledExecutable(await readFile(binary));
            assert.equal(identity.architecture, process.arch);
            const run = spawnSync(binary, [], {encoding: 'buffer', timeout: executionTimeout, maxBuffer: 1 << 20});
            assert.ifError(run.error);
            assert.equal(run.signal, null);
            assert.equal(run.status, 0, run.stderr.toString());
            const expected = binary64Arithmetic && fixture.binary64Output !== undefined
                ? fixture.binary64Output : fixture.output;
            assert.deepEqual(run.stdout, Buffer.from(expected));
            assert.equal(run.stderr.length, 0, run.stderr.toString());
        });
    }
}
