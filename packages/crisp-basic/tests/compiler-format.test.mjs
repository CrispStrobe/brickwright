// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createNativeSession} from '../index.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerParity} from './compiler-parity-runner.mjs';
import {compilerFormatFixtures} from './compiler-format-fixtures.mjs';

registerCompilerParity({name: 'native numeric format', createSession: () => createNativeSession(nativeOptions()),
    fixtures: compilerFormatFixtures});

test('formatting control cannot silently become an array', () => {
    assert.throws(() => compileSource('REM before\nDIM @%(2)\nEND\n', {filename: 'format-array.bas'}),
        error => error.line === 2 && /scalar numeric formatting control/.test(error.message));
});
