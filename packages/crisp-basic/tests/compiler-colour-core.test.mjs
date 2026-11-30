// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';

const source = 'COLOUR 1\nCOLOR 2,3\nCOLOUR 4,5,6,7\nEND\n';

test('every C99 target accepts the same three colour protocol forms', () => {
    for (const target of listCompilerTargets().filter(item => item.numericProfile !== 'portable-integer')) {
        const result = compileSource(source, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

test('compact targets retain their explicit graphics statement boundary', () => {
    for (const target of listCompilerTargets().filter(item => item.numericProfile === 'portable-integer')) {
        assert.throws(() => compileSource(source, {target: target.id}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.code, 'target-profile');
            assert.equal(error.line, 1);
            assert.match(error.message, /outside the compact integer subset/);
            return true;
        }, target.id);
    }
});

test('invalid colour arities have physical and BASIC source locations', () => {
    for (const statement of ['COLOUR 1,2,3', 'COLOR 1,2,3,4,5']) {
        for (const numericProfile of ['native-bbcsdl', 'binary64', 'portable-integer']) {
            assert.throws(() => compileSource(`10 REM header\n120 ${statement}\n130 END\n`,
                {filename: 'colour-arity.bas', numericProfile}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.code, 'arity');
                assert.equal(error.filename, 'colour-arity.bas');
                assert.equal(error.line, 2);
                assert.equal(error.basicLine, 120);
                return true;
            });
        }
    }
});
