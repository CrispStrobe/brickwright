// SPDX-License-Identifier: BSD-3-Clause
// Compiled routes for the IDE control and record forms. Expected bytes come
// from tests/compiler-control-forms-cases.mjs, observed in both references.
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets, verifyNativeCompiledExecutable} from '../src/compiler-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {controlFormCases, controlFormErrors, controlFormRefusals} from './compiler-control-forms-cases.mjs';

const richProfiles = process.platform === 'win32' ? ['binary64'] : ['native-bbcsdl', 'binary64'];
const routes = [...listCompilerTargets().map(target => ({target: target.id})), {numericProfile: 'binary64'}];

async function execute(t, code, numericProfile) {
    const directory = await workspace(t), file = join(directory, 'control.c');
    const binary = join(directory, process.platform === 'win32' ? 'control.exe' : 'control');
    await writeFile(file, compileSource(code, {numericProfile, filename: 'control.bas'}).c);
    const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', [
        numericProfile === 'portable-integer' ? '-std=c89' : '-std=c99',
        '-pedantic-errors', '-Werror=implicit-function-declaration', '-O2',
        ...(process.platform === 'win32' ? [] : ['-fsanitize=undefined', '-fno-sanitize-recover=all']),
        file, '-lm', '-o', binary
    ]);
    const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 60000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    assert.equal(verifyNativeCompiledExecutable(await readFile(binary)).architecture, process.arch);
    const result = spawnSync(binary, [], {timeout: 5000, maxBuffer: 1 << 20});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr.toString());
    return result;
}

for (const numericProfile of richProfiles) {
    for (const item of controlFormCases.filter(c => numericProfile === 'native-bbcsdl' || !c.nativeOnly)) {
        test(`${numericProfile}: control form: ${item.name}`, async t => {
            const result = await execute(t, item.source, numericProfile);
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(item.output, 'latin1'));
            assert.equal(result.stderr.length, 0);
        });
    }
    for (const item of controlFormErrors) {
        test(`${numericProfile}: control form error: ${item.name}`, async t => {
            const result = await execute(t, item.source, numericProfile);
            assert.equal(result.status, 1);
            assert.deepEqual(result.stdout, Buffer.from(item.output, 'latin1'));
            assert.equal(result.stderr.toString(), item.stderr);
        });
    }
}
for (const item of [...controlFormCases, ...controlFormErrors].filter(c => c.compact)) {
    test(`portable-integer: control form: ${item.name}`, async t => {
        const result = await execute(t, item.source, 'portable-integer');
        // The compact runtime reports a stopping error on stdout, CRLF-terminated.
        const report = item.stderr ? item.stderr.replace(/\n$/, '\r\n') : '';
        assert.equal(result.status, item.stderr ? 1 : 0, result.stderr.toString());
        assert.deepEqual(result.stdout, Buffer.from(item.output + report, 'latin1'));
        assert.equal(result.stderr.length, 0);
    });
}
test('binary64 refuses an FN-led initializer the WASM reference rejects', () => {
    const item = controlFormCases.find(c => c.id === 'fn-initializer');
    assert.throws(() => compileSource(item.source, {numericProfile: 'binary64', filename: 'control.bas'}),
        error => error instanceof CompileError && error.code === 'unsupported-array-initializer');
});
for (const item of controlFormRefusals) {
    test(`all routes refuse: ${item.name}`, () => {
        for (const options of routes) {
            assert.throws(() => compileSource(item.source, {...options, filename: 'control-refusal.bas'}),
                // Routes without user routines refuse the DEF itself first.
                error => error instanceof CompileError && (error.code === item.code &&
                    error.line === item.line && error.column === item.column ||
                    error.code === 'target-profile' && /PROC\/FN definitions/.test(error.message)),
                JSON.stringify(options));
        }
    });
}
