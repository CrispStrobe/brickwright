// SPDX-License-Identifier: BSD-3-Clause
// The inventory recovery mode is tooling only: it must collect every refusal
// without changing what ordinary compilation reports or emits.
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileSource, collectCompilerDiagnostics, CompileError} from '../src/compiler/index.mjs';

const program = [
    'A% = 1',
    'SYS "SDL_Delay", 10',
    'IF @hwnd% AND 7 THEN',
    'PRINT A%',
    'ENDIF',
    'B% = USR(1) + 1 : PRINT B%',
    '*RUN prog',
    'PROCmissing',
    'END'
].join('\n');

test('ordinary compilation still stops at the first refusal', () => {
    assert.throws(() => compileSource(program), error => error instanceof CompileError && error.line === 2 && error.column === 1);
    assert.match(compileSource('PRINT 1').c, /cb_program/);
});

test('recovery mode records every refusal in source order and resets', () => {
    const {diagnostics, fatal} = collectCompilerDiagnostics(program);
    assert.equal(fatal, null);
    assert.deepEqual(diagnostics.map(d => [d.line, d.column, d.code]), [
        [2, 1, 'unsupported-sys-call'],
        [3, 4, 'unsupported-system-variable'],
        [6, 6, 'forbidden-feature'],
        [7, 1, 'unsupported-os-command'],
        [8, 1, 'undefined-procedure']
    ]);
    assert.equal(diagnostics[4].stage, 'generate');
    assert.throws(() => compileSource(program), CompileError);
});

test('whole-file refusals are reported as fatal', () => {
    const {fatal} = collectCompilerDiagnostics('PRINT 1 \\\nPRINT 2');
    assert.equal(fatal?.stage, 'fatal');
});
