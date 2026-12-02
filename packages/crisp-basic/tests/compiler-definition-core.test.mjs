// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {definitionCases} from './compiler-definition-cases.mjs';

for (const source of [
    'PRINT "start"\nDEF PROCfoo\nENDPROC\n',
    'IF FALSE THEN END\nDEF PROCfoo\nENDPROC\n',
    'IF FALSE THEN ERROR 200,"no"\nDEF PROCfoo\nENDPROC\n',
    'IF FALSE THEN\nERROR 200,"no"\nENDIF\nDEF PROCfoo\nENDPROC\n',
    'DEF FNfoo\n=4\nPRINT FNfoo\nEND\n',
    'DEF FNfoo=4:PRINT "skipped"\nPRINT FNfoo\nEND\n'
]) {
    test(`unsafe definition fallthrough remains refused: ${JSON.stringify(source)}`, () => {
        assert.throws(() => compileSource(source, {filename: 'placement.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.filename, 'placement.bas');
            assert.equal(error.code, 'definition-fallthrough');
            assert.equal(error.column, 1);
            return true;
        });
    });
}

test('definitions embedded after another statement remain undiscoverable and refused', () => {
    for (const source of ['10 PRINT "first":DEF FNfoo=3\n20 PRINT FNfoo\n',
        '10 END:DEF FNfoo=3\n']) {
        assert.throws(() => compileSource(source, {filename: 'embedded.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.code, 'definition-placement');
            assert.equal(error.line, 1);
            assert.equal(error.basicLine, 10);
            assert.ok(error.column > 1);
            return true;
        });
    }
});

test('single-line FN placement uses the shared C99 path and keeps the compact definition boundary', () => {
    for (const target of listCompilerTargets()) {
        const source = definitionCases[0].source;
        if (target.numericProfile === 'portable-integer')
            assert.throws(() => compileSource(source, {target: target.id}), /PROC\/FN definitions require the full C99 profile/);
        else assert.equal(compileSource(source, {target: target.id}).metadata.target, target.id);
    }
});

test('new placement does not permit forbidden expressions or redefine STOP', () => {
    assert.throws(() => compileSource('DEF FNbad=EVAL("3")\nPRINT FNbad\n'), CompileError);
    assert.throws(() => compileSource('STOP\nDEF PROCfoo\nENDPROC\n'), /STOP has interpreter-specific/);
});
