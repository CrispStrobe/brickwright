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
import {fileRecordCases} from './compiler-file-record-corpus.mjs';
import {onErrorScopeCases} from './compiler-on-error-cases.mjs';
import {assertRecordBytes, prepareRecordCase} from './compiler-file-record-helpers.mjs';

const cases = [
    {
        name: 'global error restores its handler and preserves the source line',
        source: '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n20 ERROR 100,"global"\n',
        output: '100:20:global\r\n'
    },
    // Preserve the original source; native and WASM observe its final LOCAL
    // scalar value after the error discards the inner frame's saved binding.
    onErrorScopeCases.find(fixture => fixture.id === 'original-exact'),
    {
        name: 'RESTORE ERROR rethrows from a local handler to its caller',
        source: [
            'ON ERROR PRINT ;ERR;":";REPORT$:END',
            'PROCp', 'END', 'DEF PROCp', 'LOCAL ERROR',
            'ON ERROR LOCAL RESTORE ERROR:ERROR 77,"rethrow"',
            'ERROR 44,"first"', 'ENDPROC'
        ].join('\n') + '\n',
        output: '77:rethrow\r\n'
    }
];

// Reuse the unchanged independently observed BBCSDL record anchors which
// failed with access-violation exits on the Windows x64 compiler runner.
for (const name of [
    'empty PRINT string still writes its CR and validates the channel',
    'caught record overflow flushes the earlier item on END: 2^128'
]) {
    const fixture = fileRecordCases.find(item => item.name === name);
    assert.ok(fixture, 'required existing record fixture: ' + name);
    cases.push({...fixture, record: true});
}

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    for (const optimization of ['-O0', '-O1', '-O2']) {
        for (const fixture of cases) {
            test(`native error unwind ${numericProfile} ${optimization}: ${fixture.name}`, async t => {
                const directory = await workspace(t);
                const {path, source} = fixture.record
                    ? await prepareRecordCase(directory, fixture)
                    : {source: fixture.source};
                const cPath = join(directory, 'program.c');
                const binary = join(directory, process.platform === 'win32' ? 'program.exe' : 'program');
                await writeFile(cPath, compileSource(source, {
                    filename: 'error-unwind.bas', numericProfile, allowFileIO: fixture.record === true
                }).c);
                // O0/O1 exercise ordinary compiler frame choices. O2 forces
                // a frame pointer as well as optimizing the generated code.
                const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', [
                    '-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration', optimization,
                    ...(optimization === '-O2' ? ['-fno-omit-frame-pointer'] : []),
                    cPath, '-lm', '-o', binary
                ]);
                const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 30000});
                assert.ifError(built.error);
                assert.equal(built.status, 0, built.stderr);
                const identity = verifyNativeCompiledExecutable(await readFile(binary));
                assert.equal(identity.architecture, process.arch);
                const result = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000});
                assert.ifError(result.error);
                assert.equal(result.signal, null);
                assert.equal(result.status, 0, result.stderr.toString());
                assert.deepEqual(result.stdout, Buffer.from(fixture.output));
                assert.equal(result.stderr.length, 0, result.stderr.toString());
                if (fixture.record) await assertRecordBytes(path, fixture, numericProfile + ' ' + optimization);
            });
        }
    }
}

test('ordinary programs do not request the MinGW error-unwind policy', () => {
    for (const numericProfile of ['native-bbcsdl', 'binary64', 'extended']) {
        for (const source of ['PRINT "plain":END\n', 'x%=42:PRINT x%\n', 'ERROR 100,"unhandled"\n']) {
            const result = compileSource(source, {numericProfile});
            assert.doesNotMatch(result.c, /__USE_MINGW_SETJMP_NON_SEH|#include <setjmp\.h>/);
        }
    }
});
