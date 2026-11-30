// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {CompileError, compileSource, parseCompilerSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';

const sources = [
    '10 DIM actual%(1)\n20 PROCset(actual%())\n30 END\n' +
        '100 DEF PROCset(formal%())\n110 formal%(0)=7\n120 ENDPROC\n',
    '10 DIM actual%(1)\n20 PRINT ;FNtotal(actual%())\n30 END\n' +
        '100 DEF FNtotal(formal%())\n110 =SUM(formal%())\n'
];

for (const [index, source] of sources.entries()) {
    test(`compact ${index ? 'FN' : 'PROC'} array parameters retain the full-C99 boundary at the definition`, () => {
        const parsed = parseCompilerSource(source, {filename: 'compact-array-parameter.bas'});
        assert.equal(parsed.parser.definitions.length, 1);
        const parameter = parsed.parser.definitions[0].params[0];
        assert.equal(parameter.array, true);
        assert.deepEqual(parameter.indices, []);
        const targets = listCompilerTargets().filter(target => target.numericProfile === 'portable-integer');
        assert.ok(targets.length > 0);
        for (const options of [{numericProfile: 'portable-integer'}, ...targets.map(target => ({target: target.id}))]) {
            assert.throws(() => compileSource(source, {filename: 'compact-array-parameter.bas', ...options}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.code, 'target-profile');
                assert.equal(error.filename, 'compact-array-parameter.bas');
                assert.equal(error.line, 4);
                assert.equal(error.basicLine, 100);
                assert.match(error.message, /user PROC\/FN definitions require the full C99 profile/);
                return true;
            }, JSON.stringify(options));
        }
    });
}
