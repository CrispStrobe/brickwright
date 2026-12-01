// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';
const slash = '\\';

// Independent expected bytes accompany the interpreter comparison. No corpus
// source is used here: these small cases expose assignment ordering and aliasing.
export const arrayInitializerCases = [
    {name: 'scalar fills and partial lists preserve the untouched tail', source: source(
        'DIM a%(3)', 'a%()=9', 'a%()=1,2',
        'PRINT ;a%(0);",";a%(1);",";a%(2);",";a%(3)', 'END'), output: '1,2,9,9\r\n'},
    {name: 'integer and byte elements use ordinary checked assignment conversion', source: source(
        'DIM a%(2),b&(2)', 'a%()=1.9,-2.9,3.5', 'b&()=256,-1,257.9',
        'PRINT ;a%(0);",";a%(1);",";a%(2)', 'PRINT ;b&(0);",";b&(1);",";b&(2)', 'END'),
        output: '1,-2,3\r\n0,255,1\r\n'},
    {name: 'unsuffixed and explicit double arrays retain real values', source: source(
        'DIM a(1),b#(1)', 'a()=1.25,2.5', 'b#()=3.75',
        'PRINT ;a(0);",";a(1);",";b#(0);",";b#(1)', 'END'), output: '1.25,2.5,3.75,3.75\r\n'},
    {name: 'multidimensional lists use last-subscript-fastest order', source: source(
        'DIM a%(1,2)', 'a%()=0,1,2,3,4,5', 'FOR i%=0 TO 1', 'FOR j%=0 TO 2',
        'PRINT ;a%(i%,j%);",";', 'NEXT', 'NEXT', 'PRINT', 'END'), output: '0,1,2,3,4,5,\r\n'},
    {name: 'parenthesized scalar expressions fill every element', source: source(
        'DIM a%(2)', 'a%()=(1+2*3)', 'PRINT ;a%(0);",";a%(1);",";a%(2)',
        'a%()=(1<2)', 'PRINT ;a%(0);",";a%(1);",";a%(2)', 'END'), output: '7,7,7\r\n-1,-1,-1\r\n'},
    {name: 'scalar functions run once for a fill', source: source(
        'DIM a%(2)', 'c%=0', 'a%()=(FNnext)',
        'PRINT ;c%;":";a%(0);",";a%(1);",";a%(2)', 'END',
        'DEF FNnext', 'c%+=1', '=c%'), output: '1:1,1,1\r\n'},
    {name: 'later list items accept ordinary scalar functions and comparisons', source: source(
        'DIM a%(3)', 'c%=0', 'a%()=1,FNnext,1<2,2+3*4',
        'PRINT ;c%;":";a%(0);",";a%(1);",";a%(2);",";a%(3)', 'END',
        'DEF FNnext', 'c%+=1', '=c%'), output: '1:1,1,-1,14\r\n'},
    {name: 'list expressions observe all original elements before commit', source: source(
        'DIM a%(2)', 'a%()=9', 'a%()=1,a%(0)+1,a%(1)+1',
        'PRINT ;a%(0);",";a%(1);",";a%(2)', 'END'), output: '1,10,10\r\n'},
    {name: 'a later function sees the original array before list commit', source: source(
        'DIM a%(2)', 'a%()=9', 'a%()=1,FNobserve,3',
        'PRINT ;a%(0);",";a%(1);",";a%(2)', 'END', 'DEF FNobserve',
        'PRINT ;a%(0);",";a%(1);",";a%(2)', '=2'), output: '9,9,9\r\n1,2,3\r\n'},
    {name: 'string fills retain an aliased source before replacing elements', source: source(
        'DIM a$(2)', 'a$()="one","two","three"', 'a$()=a$(0)',
        'PRINT a$(0);",";a$(1);",";a$(2)', 'a$()=""',
        'PRINT "[";a$(0);"][";a$(1);"][";a$(2);"]"', 'END'), output: 'one,one,one\r\n[][][]\r\n'},
    {name: 'string lists capture values before replacing their aliased sources', source: source(
        'DIM a$(2)', 'a$()="one","two","three"', 'a$()=a$(1),a$(0)',
        'PRINT a$(0);",";a$(1);",";a$(2)', 'END'), output: 'two,one,three\r\n'},
    {name: 'string values survive a later function that replaces their storage', source: source(
        'DIM a$(2)', 'a$()="a","b","c"', 'a$()=a$(0),FNmutate$,a$(1)',
        'PRINT a$(0);",";a$(1);",";a$(2)', 'END', 'DEF FNmutate$',
        'a$(0)="X":a$(1)="Y"', '="Z"'), output: 'a,Z,Y\r\n'},
    {name: 'scalar fills retain the original descriptor across SWAP', source: source(
        'DIM a%(2),b%(1)', 'a%()=7:b%()=9', 'a%()=(FNswap)',
        'PRINT ;a%(0);",";a%(1)', 'PRINT ;b%(0);",";b%(1);",";b%(2)',
        'END', 'DEF FNswap', 'SWAP a%(),b%()', '=3'), output: '9,9\r\n3,3,3\r\n'},
    {name: 'list assignments retain the original descriptor across a later SWAP', source: source(
        'DIM a%(2),b%(1)', 'a%()=7:b%()=9', 'a%()=1,FNswap,3',
        'PRINT ;a%(0);",";a%(1)', 'PRINT ;b%(0);",";b%(1);",";b%(2)',
        'END', 'DEF FNswap', 'SWAP a%(),b%()', '=2'), output: '9,9\r\n1,2,3\r\n'},
    {name: 'a LOCAL array in a function preserves its callers captured target', source: source(
        'DIM a%(2)', 'a%()=7', 'a%()=(FNlocal),2,3',
        'PRINT ;a%(0);",";a%(1);",";a%(2)', 'END', 'DEF FNlocal',
        'LOCAL a%()', 'DIM a%(0)', 'a%(0)=10', '=a%(0)'), output: '10,2,3\r\n'},
    {name: 'LOCAL numeric and string arrays can be filled repeatedly', source: source(
        'PROCshow(3)', 'PROCshow(5)', 'END', 'DEF PROCshow(n%)',
        'LOCAL a%(),s$()', 'DIM a%(1),s$(1)', 'a%()=n%', 's$()="x","y"',
        'PRINT ;a%(0);",";a%(1);":";s$(0);s$(1)', 'ENDPROC'), output: '3,3:xy\r\n5,5:xy\r\n'},
    {name: 'paired continuations retain expression and list boundaries', source: source(
        'DIM a%(2)', 'a%()=(1+' + slash, slash + '2),' + slash, slash + '3*4,5',
        'PRINT ;a%(0);",";a%(1);",";a%(2)', 'END'), output: '3,12,5\r\n'},
    {name: 'one-element arrays distinguish fills from larger lists', source: source(
        'DIM a%(0),s$(0)', 'a%()=-7', 's$()="single"',
        'PRINT ;a%(0);":";s$(0)', 'END'), output: '-7:single\r\n'},
];

export const arrayInitializerErrors = [
    {name: 'undimensioned target is checked before the RHS', source: source(
        'PRINT "before"', 'a%()=(FNside)', 'END', 'DEF FNside', 'PRINT "unreachable"', '=1'), line: 2},
    {name: 'first integer overflow stops before later RHS functions', source: source(
        'DIM a%(2)', 'PRINT "before"', 'a%()=2147483648,FNside,3', 'END',
        'DEF FNside', 'PRINT "unreachable"', '=2'), line: 3},
    {name: 'later integer overflow stops before still later RHS functions', source: source(
        'DIM a%(2)', 'PRINT "before"', 'a%()=1,2147483648,FNside', 'END',
        'DEF FNside', 'PRINT "unreachable"', '=3'), line: 3},
    {name: 'byte fill rejects values outside the signed32 assignment range', source: source(
        'DIM a&(1)', 'PRINT "before"', 'a&()=2147483648', 'END'), line: 3},
    {name: 'list type conversion stops before later RHS functions', source: source(
        'DIM a%(2)', 'PRINT "before"', 'a%()=1,"bad",FNside', 'END',
        'DEF FNside', 'PRINT "unreachable"', '=3'), line: 3},
    {name: 'excess list items are not evaluated', source: source(
        'DIM a%(1)', 'PRINT "before"', 'a%()=1,2,FNside', 'END',
        'DEF FNside', 'PRINT "unreachable"', '=3'), line: 3},
    {name: 'excess list comma before a join keeps its earlier line', source: source(
        'DIM a%(0)', 'PRINT "before"', 'a%()=1,' + slash, slash + 'FNside', 'END',
        'DEF FNside', 'PRINT "unreachable"', '=2'), line: 3},
    {name: 'excess list comma after a join uses its later line', source: source(
        'DIM a%(0)', 'PRINT "before"', 'a%()=1' + slash, slash + ',FNside', 'END',
        'DEF FNside', 'PRINT "unreachable"', '=2'), line: 4},
    {name: 'first conversion follows continuation lookahead', source: source(
        'DIM a%(1)', 'PRINT "before"', 'a%()=2147483648' + slash, slash + ',2', 'END'), line: 4},
    {name: 'first variable lookup fails before continuation lookahead', source: source(
        'DIM a%(1)', 'PRINT "before"', 'a%()=missing' + slash, slash + ',2', 'END'), line: 3},
    {name: 'later expression errors retain the continued physical line', source: source(
        'DIM a%(1)', 'PRINT "before"', 'a%()=1,' + slash, slash + '1 DIV 0', 'END'), line: 4},
];

export function registerCompilerArrayInitializers({name, createSession, numericProfile}) {
    for (const fixture of [...arrayInitializerCases, ...arrayInitializerErrors]) {
        test(`compiler array initializer / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'array-initializer.bas'});
            assert.equal(reference.status, fixture.line ? 'error' : 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output ?? 'before\r\n', 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected);
            if (fixture.line) assert.equal(reference.error.line, fixture.line);
            const result = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(result.status, fixture.line ? 1 : 0, result.stderr.toString());
            assert.deepEqual(result.stdout, expected);
            if (fixture.line) assert.match(result.stderr.toString(), new RegExp(`BASIC line ${fixture.line}:`));
            else assert.equal(result.stderr.length, 0);
        });
    }
    test(`compiler array initializer / ${name}: unsupported whole-array forms stay explicit`, () => {
        for (const statement of ['a%()=+b%()', 'a%()=(b%())', 'a%()=FNvalue', 'a%()=1<2', 'a%()=1<<2']) {
            assert.throws(() => compileSource(source('DIM a%(1),b%(1)', statement, 'END', 'DEF FNvalue=1'),
                {filename: 'array-boundary.bas', numericProfile}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.filename, 'array-boundary.bas');
                assert.equal(error.line, 2);
                return true;
            });
        }
    });
}
