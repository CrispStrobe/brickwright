// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';
const trap = '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END';
const slash = '\\';

// The first two sources are the exact residual counterexamples preserved by
// #66's runtime review. Every expected byte is checked independently against
// the pinned native and WASM interpreters as well as generated C.
export const arrayErrorCases = [
    {id: 'dim-string', name: 'original string DIM bound reports Type mismatch',
        source: '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n20 DIM a%("bad")\n100 END\n',
        output: '6:20:Type mismatch\r\n'},
    {id: 'query-string', name: 'original string DIM query axis reports Type mismatch',
        source: '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n15 DIM a%(1)\n20 x=DIM(a%(),"bad")\n100 END\n',
        output: '6:20:Type mismatch\r\n'},
    {id: 'index-read-string', name: 'string numeric-array read subscript reports Type mismatch',
        source: source(trap, '15 DIM a(1)', '20 x=a("bad")', '100 END'),
        output: '6:20:Type mismatch\r\n'},
    {id: 'index-write-string', name: 'string array write subscript preserves the old value',
        source: source('10 DIM a%(1):a%(0)=17',
            '15 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";a%(0):END',
            '20 a%("bad")=99', '100 END'), output: '6:20:Type mismatch:17\r\n'},
    {id: 'string-array-index', name: 'string-element arrays reject string subscripts',
        source: source(trap, '15 DIM a$(1)', '20 s$=a$(STRING$(8,"x"))', '100 END'),
        output: '6:20:Type mismatch\r\n'},
    {id: 'member-array-index', name: 'structure member arrays reject string subscripts',
        source: source(trap, '15 DIM a{items%(1)}', '20 x=a.items%("bad")', '100 END'),
        output: '6:20:Type mismatch\r\n'},
    {id: 'dim-first-string-bound', name: 'first string DIM bound suppresses later bound effects',
        source: source(trap, '20 DIM a%(STRING$(8,"x"),FNside)', '100 END',
            '200 DEF FNside', '210 PRINT "unexpected"', '220 =1'),
        output: '6:20:Type mismatch\r\n'},
    {id: 'dim-second-string-bound', name: 'earlier DIM bound effects precede a later type error',
        source: source(trap, '20 DIM a%(FNside,STRING$(8,"x"))', '100 END',
            '200 DEF FNside', '210 PRINT "first"', '220 =1'),
        output: 'first\r\n6:20:Type mismatch\r\n'},
    {id: 'dim-string-function', name: 'DIM bound function returns its owned string before the error',
        source: source(trap, '20 DIM a%(FNside$)', '100 END',
            '200 DEF FNside$', '210 PRINT "bound"', '220 =STRING$(8,"x")'),
        output: 'bound\r\n6:20:Type mismatch\r\n'},
    {id: 'query-string-function', name: 'DIM axis function effects precede its type error',
        source: source(trap, '15 DIM a%(1)', '20 x=DIM(a%(),FNside$)', '100 END',
            '200 DEF FNside$', '210 PRINT "axis"', '220 =STRING$(8,"x")'),
        output: 'axis\r\n6:20:Type mismatch\r\n'},
    {id: 'index-string-function', name: 'index function effects precede its type error',
        source: source(trap, '15 DIM a%(1)', '20 x=a%(FNside$)', '100 END',
            '200 DEF FNside$', '210 PRINT "index"', '220 =STRING$(8,"x")'),
        output: 'index\r\n6:20:Type mismatch\r\n'},
    {id: 'index-first-string', name: 'first string subscript suppresses later index effects',
        source: source(trap, '15 DIM a%(1,1)', '20 x=a%(STRING$(8,"x"),FNside)', '100 END',
            '200 DEF FNside', '210 PRINT "unexpected"', '220 =1'),
        output: '6:20:Type mismatch\r\n'},
    {id: 'index-second-string', name: 'earlier index effects precede a later type error',
        source: source(trap, '15 DIM a%(1,1)', '20 x=a%(FNside,STRING$(8,"x"))', '100 END',
            '200 DEF FNside', '210 PRINT "first"', '220 =1'),
        output: 'first\r\n6:20:Type mismatch\r\n'},
    {id: 'extra-index-before-type', name: 'extra dimension is rejected before its string expression',
        source: source(trap, '15 DIM a%(1)', '20 x=a%(0,FNside$)', '100 END',
            '200 DEF FNside$', '210 PRINT "unexpected"', '220 ="bad"'),
        output: '27:20:Missing )\r\n'},
    {id: 'extra-index-write', name: 'extra write dimension is rejected before its numeric expression',
        source: source(trap, '15 DIM a%(1)', '20 a%(0,1/0)=1', '100 END'),
        output: '27:20:Missing )\r\n'},
    {id: 'missing-index-read', name: 'missing read dimension reports Missing comma after supplied index effects',
        source: source(trap, '15 DIM a%(1,1)', '20 x=a%(FNside)', '100 END',
            '200 DEF FNside', '210 PRINT "index"', '220 =1'),
        output: 'index\r\n5:20:Missing ,\r\n'},
    {id: 'missing-index-write', name: 'missing write dimension does not evaluate the assignment value',
        source: source(trap, '15 DIM a%(1,1)', '20 a%(0)=FNside', '100 END',
            '200 DEF FNside', '210 PRINT "unexpected"', '220 =1'),
        output: '5:20:Missing ,\r\n'},
    {id: 'missing-index-type-before-rank', name: 'supplied subscript type errors precede missing dimensions',
        source: source(trap, '15 DIM a%(1,1)', '20 x=a%("bad")', '100 END'),
        output: '6:20:Type mismatch\r\n'},
    {id: 'member-extra-index', name: 'member-array excess dimensions reject the extra expression',
        source: source(trap, '15 DIM s{a%(1)}', '20 x=s.a%(0,1/0)', '100 END'),
        output: '27:20:Missing )\r\n'},
    {id: 'member-missing-index', name: 'member-array missing dimensions preserve array access errors',
        source: source(trap, '15 DIM s{a%(1,1)}', '20 s.a%(0)=1', '100 END'),
        output: '5:20:Missing ,\r\n'},
    {id: 'earlier-index-before-type', name: 'bad earlier subscript precedes a later string expression',
        source: source(trap, '15 DIM a%(1,1)', '20 x=a%(2,FNside$)', '100 END',
            '200 DEF FNside$', '210 PRINT "unexpected"', '220 ="bad"'),
        output: '15:20:Bad subscript\r\n'},
    {id: 'redim-upper-bound', name: 'changed DIM upper bound reports Bad DIM and retains values',
        source: source('10 DIM a%(1):a%(0)=17',
            '15 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";DIM(a%(),1);":";a%(0):END',
            '20 DIM a%(2)', '100 END'), output: '10:20:Bad DIM statement:1:17\r\n'},
    {id: 'redim-rank', name: 'changed DIM rank reports Bad DIM and retains values',
        source: source('10 DIM a%(1):a%(0)=17',
            '15 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";DIM(a%());":";a%(0):END',
            '20 DIM a%(1,1)', '100 END'), output: '10:20:Bad DIM statement:1:17\r\n'},
    {id: 'redim-shape-equal-count', name: 'equal element count does not permit a different DIM shape',
        source: source('10 DIM a%(1,2):a%(0,0)=17',
            '15 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";DIM(a%(),1);":";DIM(a%(),2);":";a%(0,0):END',
            '20 DIM a%(2,1)', '100 END'), output: '10:20:Bad DIM statement:1:2:17\r\n'},
    {id: 'redim-string-array', name: 'changed string-array DIM preserves owned element strings',
        source: source('10 DIM a$(0):a$(0)="old"',
            '15 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";a$(0):END',
            '20 DIM a$(1)', '100 END'), output: '10:20:Bad DIM statement:old\r\n'},
    {id: 'redim-bound-effects', name: 'all valid re-DIM bound expressions run before shape comparison',
        source: source(trap, '15 DIM a%(1,1)', '20 DIM a%(FNfirst,FNsecond)', '100 END',
            '200 DEF FNfirst', '210 PRINT "first"', '220 =2',
            '300 DEF FNsecond', '310 PRINT "second"', '320 =2'),
        output: 'first\r\nsecond\r\n10:20:Bad DIM statement\r\n'},
    {id: 'redim-type-before-shape', name: 'invalid later bound type precedes the changed shape error',
        source: source(trap, '15 DIM a%(1,1)', '20 DIM a%(2,STRING$(8,"x"))', '100 END'),
        output: '6:20:Type mismatch\r\n'},
    {id: 'redim-negative-before-shape', name: 'negative bound retains its Bad DIM error',
        source: source(trap, '15 DIM a%(1,1)', '20 DIM a%(2,-1)', '100 END'),
        output: '10:20:Bad DIM statement\r\n'},
    {id: 'continued-dim-type', name: 'continued string DIM bound retains the failing BASIC record',
        source: source(trap, '20 DIM a%(' + slash, '70 ' + slash + 'STRING$(8,"x"))', '100 END'),
        output: '6:70:Type mismatch\r\n'},
    {id: 'continued-query-type', name: 'continued string DIM axis retains the failing BASIC record',
        source: source(trap, '15 DIM a%(1)', '20 x=DIM(a%(),' + slash,
            '70 ' + slash + 'STRING$(8,"x"))', '100 END'),
        output: '6:70:Type mismatch\r\n'},
    {id: 'continued-index-type', name: 'continued string subscript retains the failing BASIC record',
        source: source(trap, '15 DIM a%(1)', '20 x=a%(' + slash,
            '70 ' + slash + 'STRING$(8,"x"))', '100 END'),
        output: '6:70:Type mismatch\r\n'},
    {id: 'continued-redim', name: 'continued changed DIM shape retains the closing BASIC record',
        source: source(trap, '15 DIM a%(1)', '20 DIM a%(' + slash,
            '70 ' + slash + '2)', '100 END'), output: '10:70:Bad DIM statement\r\n'},
    {id: 'unchanged-numeric-conversions', name: 'valid integer conversions and repeated equal DIM remain unchanged',
        source: source('DIM a%(1.9):a%(0)=17:a%(1)=23', 'DIM a%(4294967297)',
            'PRINT ;DIM(a%(),4294967297);":";a%(-0.5);":";a%(4294967297)', 'END'),
        output: '1:17:23\r\n'}
];

export function registerCompilerArrayErrors({name, createSession, numericProfile}) {
    for (const fixture of arrayErrorCases) {
        test(`compiler array errors / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'array-errors.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output, 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected);
            const run = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(run.status, 0, run.stderr.toString());
            assert.deepEqual(run.stdout, expected);
            assert.equal(run.stderr.length, 0);
        });
    }
}
