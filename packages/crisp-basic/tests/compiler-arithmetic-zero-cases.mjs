// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';

// Original synthetic arithmetic fixtures, anchored independently on the pinned
// native and WASM interpreters. Native x87 math() normalizes an exponent-zero
// floating result after +, -, non-short-circuit *, / and ^. The earlier SUM
// correction covered that rule only in reductions; these cases establish the
// same scalar rule without changing unary, storage or zero-operand shortcuts.
export const arithmeticZeroCases = [
    {
        name: 'zero division retains its arithmetic profile through scalar and array-reference assignment',
        source: source('PRINT ;0/-7', 'q=0:q/=-7', 'PRINT ;q', 'd#=0/-7', 'PRINT ;d#',
            'DIM a(0)', 'a()=0', 'PROCdivide(a())', 'PRINT ;a(0)', 'END',
            'DEF PROCdivide(p())', 'p(0)/=-7', 'ENDPROC'),
        nativeOutput: '0\r\n0\r\n0\r\n0\r\n',
        binary64Output: '-0\r\n-0\r\n-0\r\n-0\r\n'
    },
    {
        name: 'real arithmetic normalizes native underflow while retaining binary64 subnormals',
        source: source('a=1E-4930:b=9.9E-4931', 'PRINT ;a-b', 'PRINT ;(-a)+b',
            'PRINT ;a*0.01', 'PRINT ;a/-100', 'PRINT ;a/25', 'END'),
        binary64Source: source('a=1E-306:b=9.9E-307', 'PRINT ;a-b', 'PRINT ;(-a)+b',
            'PRINT ;a*0.01', 'PRINT ;a/-100', 'PRINT ;a/25', 'END'),
        nativeOutput: '0\r\n0\r\n0\r\n0\r\n4E-4932\r\n',
        binary64Output: '1E-308\r\n-1E-308\r\n1E-308\r\n-1E-308\r\n4E-308\r\n'
    },
    {
        name: 'integer powers normalize real multiply and reciprocal intermediate results',
        source: source('a=1E-2466', 'b=1E4932', 'PRINT ;a^2', 'PRINT ;b^-1',
            'PRINT ;(-b)^-1', 'PRINT ;a^0', 'END'),
        binary64Source: source('a=1E-154', 'b=1E308', 'PRINT ;a^2', 'PRINT ;b^-1',
            'PRINT ;(-b)^-1', 'PRINT ;a^0', 'END'),
        nativeOutput: '0\r\n0\r\n0\r\n1\r\n',
        binary64Output: '1E-308\r\n1E-308\r\n-1E-308\r\n1\r\n'
    },
    {
        name: 'stored negative zero preserves unary comparison and zero-multiplication rules',
        source: source('d#=-1E-400', 'PRINT ;d#', 'PRINT ;d#*5;":";5*d#',
            'PRINT ;d#/5;":";d#+0.0;":";d#-0.0',
            'PRINT ;-d#;":";d#^2;":";d#^3', 'PRINT ;d#=0;":";d#<0;":";d#>0', 'END'),
        nativeOutput: '-0\r\n-0:-0\r\n0:0:0\r\n0:-0:-0\r\n-1:0:0\r\n',
        binary64Output: '-0\r\n-0:-0\r\n-0:0:-0\r\n0:0:0\r\n-1:0:0\r\n'
    },
    {
        name: 'double array stores and integer versus real powers retain their distinct zero rules',
        source: source('DIM a#(2)', 'a#()=-1E-400,-1E-320,1E-320',
            'PRINT ;a#(0);":";a#(1);":";a#(2)',
            'PRINT ;a#(0)*-7;":";-7*a#(0);":";a#(0)^2;":";a#(0)^1E0',
            'PRINT ;a#(1)*1;":";a#(1)+0;":";a#(1)/1', 'END'),
        nativeOutput: '-0:-9.99988867E-321:0\r\n-0:-0:-0:0\r\n' +
            '-9.99988867E-321:-9.99988867E-321:-9.99988867E-321\r\n',
        binary64Output: '-0:-9.99988867E-321:0\r\n0:0:0:-0\r\n' +
            '-9.99988867E-321:-9.99988867E-321:-9.99988867E-321\r\n'
    }
];

export function registerCompilerArithmeticZero({name, createSession, numericProfile, binary64Arithmetic = false}) {
    const binary64 = numericProfile === 'binary64' || binary64Arithmetic;
    for (const fixture of arithmeticZeroCases) {
        test(`compiler arithmetic zero / ${name}: ${fixture.name}`, async t => {
            const input = binary64 && fixture.binary64Source ? fixture.binary64Source : fixture.source;
            const expected = Buffer.from(binary64 ? fixture.binary64Output : fixture.nativeOutput);
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(input, {filename: 'arithmetic-zero.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), expected);
            const compiled = await execute(await build(await workspace(t), input, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, expected);
            assert.equal(compiled.stderr.length, 0);
        });
    }
}
