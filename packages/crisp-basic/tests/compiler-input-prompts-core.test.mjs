// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';

test('SPC and TAB inside INPUT continue to fail closed with unsupported-print-format', () => {
    for (const bad of ['INPUT SPC(2); A\n', 'INPUT TAB(5); A\n']) {
        assert.throws(
            () => compileSource(bad, {target: 'native'}),
            err => err instanceof CompileError && err.code === 'unsupported-print-format'
        );
    }
});
