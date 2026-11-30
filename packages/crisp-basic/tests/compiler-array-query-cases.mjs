// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';
const slash = '\\';

// Original small fixtures, with explicit expected bytes as well as independent
// native/WASM interpreter comparisons. No external corpus source is used here.
export const arrayQueryCases = [
    {name: 'DIM reports rank and zero-based upper bounds for numeric and string arrays', source: source(
        'DIM a%(0),b(2,3,0),s$(1,2)',
        'PRINT ;DIM(a%());",";DIM(a%(),1)',
        'PRINT ;DIM(b());",";DIM(b(),1);",";DIM(b(),2);",";DIM(b(),3)',
        'PRINT ;DIM(s$());",";DIM(s$(),1);",";DIM(s$(),2)', 'END'),
        output: '1,0\r\n3,2,3,0\r\n2,1,2\r\n'},
    {name: 'query and reduction operands accept bare and nested-parenthesized forms', source: source(
        'DIM a%(2),s$(1)', 'a%()=1,2,3:s$()="ab","c"',
        'PRINT ;DIMa%();",";DIM((a%(),1));",";SUMa%();",";SUM((a%()))',
        'PRINT SUMs$();":";SUMLENs$();":";SUM LEN((s$()));":";LENSUMs$()', 'END'),
        output: '1,2,6,6\r\nabc:3:3:3\r\n'},
    {name: 'DIM axis expressions truncate and narrow exact integer values', source: source(
        'DIM a%(2,3)',
        'PRINT ;DIM(a%(),1.9);",";DIM(a%(),2.9);",";DIM(a%(),4294967297)',
        'PRINT ;DIM(a%(),-4294967295);",";DIM(a%(),4294967298)', 'END'),
        output: '2,3,2\r\n2,3\r\n'},
    {name: 'DIM axis functions execute exactly once', source: source(
        'DIM a%(4,6)', 'c%=0', 'PRINT ;DIM(a%(),FNaxis);":";c%', 'END',
        'DEF FNaxis', 'c%+=1', '=2'), output: '6:1\r\n'},
    {name: 'DIM retains its original descriptor and rank across an axis SWAP', source: source(
        'DIM a%(2,3),b%(0)', 'PRINT ;DIM(a%(),FNswap)',
        'PRINT ;DIM(a%());",";DIM(b%())', 'END', 'DEF FNswap',
        'SWAP a%(),b%()', '=2'), output: '3\r\n1,2\r\n'},
    {name: 'DIM retains the caller array across an axis function LOCAL binding', source: source(
        'DIM a%(2)', 'a%()=7', 'PRINT ;DIM(a%(),FNlocal)',
        'PRINT ;DIM(a%());",";SUM(a%())', 'END', 'DEF FNlocal',
        'LOCAL a%()', 'DIM a%(0,1)', 'a%()=3,4',
        'PRINT ;DIM(a%());",";SUM(a%())', '=1'), output: '2,7\r\n2\r\n1,21\r\n'},
    {name: 'DIM and reductions track separately dimensioned recursive LOCAL arrays', source: source(
        'PROClocal(2)', 'END', 'DEF PROClocal(n%)', 'LOCAL a%(),s$()',
        'DIM a%(n%),s$(n%)', 'a%()=n%:s$()="x"',
        'IF n%>0 THEN PROClocal(n%-1)',
        'PRINT ;DIM(a%(),1);":";SUM(a%());":";SUMLEN(s$());":";SUM(s$())',
        'ENDPROC'), output: '0:0:1:x\r\n1:2:2:xx\r\n2:6:3:xxx\r\n'},
    {name: 'SUM includes every numeric element and respects stored byte conversions', source: source(
        'DIM a%(1,2),b&(2),z%(0)', 'a%()=1,2,3,4,5,6', 'b&()=255,1,256',
        'PRINT ;SUM(a%());",";SUM(b&());",";SUM(z%())', 'END'), output: '21,256,0\r\n'},
    {name: 'SUM promotes the result beyond an integer array element range', source: source(
        'DIM a%(1)', 'a%()=2147483647',
        'PRINT ;SUM(a%())=4294967294', 'PRINT ;SUM(a%())-4294967294', 'END'),
        output: '-1\r\n0\r\n'},
    {name: 'SUM preserves int64 cancellation before any floating promotion', source: source(
        'DIM a%%(2)', 'a%%()=9223372036854775807,-9223372036854775807,1',
        'PRINT ;SUM(a%%())', 'END'), output: '1\r\n', nativeOnly: true},
    {name: 'int64 SUM overflow promotes once and continues in storage order', source: source(
        'DIM a%%(2)', 'a%%()=9223372036854775807,1,-9223372036854775807',
        'PRINT ;SUM(a%%())', 'END'), output: '1\r\n', binary64Output: '0\r\n', nativeOnly: true},
    {name: 'floating SUM uses the profile precision and last-subscript-fastest order', source: source(
        'DIM a(0,2)', 'a()=1E16,1,-1E16', 'PRINT ;SUM(a())',
        'a()=1E16,-1E16,1', 'PRINT ;SUM(a())', 'END'),
        output: '1\r\n1\r\n', binary64Output: '0\r\n1\r\n'},
    {name: 'positive SUM underflow follows the accumulation profile', source: source(
        'DIM a(1)', 'a()=1E-4930,-9.9E-4931', 'PRINT ;SUM(a())=0', 'PRINT ;SUM(a())', 'END'),
        binary64Source: source('DIM a(1)', 'a()=1E-306,-9.9E-307', 'PRINT ;SUM(a())=0', 'PRINT ;SUM(a())', 'END'),
        output: '-1\r\n0\r\n', binary64Output: '0\r\n1E-308\r\n'},
    {name: 'negative SUM underflow follows the accumulation profile', source: source(
        'DIM a(1)', 'a()=-1E-4930,9.9E-4931', 'PRINT ;SUM(a())=0', 'PRINT ;SUM(a())', 'END'),
        binary64Source: source('DIM a(1)', 'a()=-1E-306,9.9E-307', 'PRINT ;SUM(a())=0', 'PRINT ;SUM(a())', 'END'),
        output: '-1\r\n0\r\n', binary64Output: '0\r\n-1E-308\r\n'},
    {name: 'SUM preserves normal values immediately above the native underflow boundary', source: source(
        'DIM a(1)', 'a()=1E-4930,-9.7E-4931', 'PRINT ;SUM(a())',
        'a()=1E-4930,-9.6E-4931', 'PRINT ;SUM(a())', 'END'),
        binary64Source: source('DIM a(1)', 'a()=1E-306,-9.8E-307', 'PRINT ;SUM(a())',
            'a()=1E-306,-9.7E-307', 'PRINT ;SUM(a())', 'END'),
        output: '0\r\n4E-4932\r\n', binary64Output: '2E-308\r\n3E-308\r\n'},
    {name: 'SUM normalizes underflow after each addition before reading the next element', source: source(
        'DIM a(2)', 'a()=1E-4930,-9.9E-4931,1E-4930', 'PRINT ;SUM(a())=a(0)', 'PRINT ;SUM(a())', 'END'),
        binary64Source: source('DIM a(2)', 'a()=1E-306,-9.9E-307,1E-306',
            'PRINT ;SUM(a())=a(0)', 'PRINT ;SUM(a())', 'END'),
        output: '-1\r\n1E-4930\r\n', binary64Output: '0\r\n1.01E-306\r\n'},
    {name: 'explicit-double arrays and negative numeric values reduce as scalars', source: source(
        'DIM a#(2),b(1)', 'a#()=1.25,-2.5,4:b()=-3.5,2',
        'PRINT ;SUM(a#());",";SUM(b());",";SUM(a#())*2+SUM(b())', 'END'),
        output: '2.75,-1.5,4\r\n'},
    {name: 'string SUM concatenates multidimensional elements including empty strings', source: source(
        'DIM a$(1,2)', 'a$()="a","","b","c","","d"',
        'PRINT "[";SUM(a$());"]:";SUMLEN(a$());":";LENSUM(a$())',
        'a$()=""', 'PRINT "[";SUM(a$());"]:";SUMLEN(a$())', 'END'),
        output: '[abcd]:4:4\r\n[]:0\r\n'},
    {name: 'string SUM and SUMLEN preserve embedded NUL and high-byte data', source: source(
        'DIM a$(2)', 'a$()="a",CHR$(0),CHR$(255)+"b"', 's$=SUM(a$())',
        'PRINT ;LEN(s$);",";SUMLEN(a$());",";ASC(MID$(s$,2,1));",";ASC(MID$(s$,3,1))',
        'a$(0)="changed"', 'PRINT ;LEN(s$);",";SUMLEN(a$());":";LEFT$(s$,1);RIGHT$(s$,1)', 'END'),
        output: '4,4,0,255\r\n4,10:ab\r\n'},
    {name: 'string reductions exceed the legacy 255-byte concatenation length', source: source(
        'DIM a$(1)', 'a$()=STRING$(200,"x")',
        'PRINT ;LENSUM(a$());",";SUMLEN(a$());",";ASC(RIGHT$(SUM(a$()),1))', 'END'),
        output: '400,400,120\r\n'},
    {name: 'SUM string results retain ownership across later array mutation', source: source(
        'DIM a$(2)', 'a$()="a","b","c"',
        'PRINT SUM(a$())+FNmutate$', 'PRINT SUM(a$())', 'END',
        'DEF FNmutate$', 'a$()="x"', '="!"'), output: 'abc!\r\nxxx\r\n'},
    {name: 'a string reduction can replace its own array source safely', source: source(
        'DIM a$(1)', 'a$()="ab","cd"', 'a$()=SUM(a$())',
        'PRINT a$(0);":";a$(1);":";SUMLEN(a$())', 'END'), output: 'abcd:abcd:8\r\n'},
    {name: 'string reduction results survive function exit and subsequent LOCAL allocation', source: source(
        'a$=FNjoin$("ab"):b$=FNjoin$("xy")', 'PRINT a$;":";b$', 'END',
        'DEF FNjoin$(s$)', 'LOCAL a$()', 'DIM a$(1)', 'a$()=s$,"!"', '=SUM(a$())'),
        output: 'ab!:xy!\r\n'},
    {name: 'query wrappers and axis expressions preserve paired continuations', source: source(
        'DIM a%(2,4),s$(1)', 's$()="a","bc"',
        'PRINT ;DIM(' + slash, slash + 'a%(),1+' + slash, slash + '1);":";SUM(' + slash,
        slash + '(s$()));":";SUM' + slash, slash + 'LEN(s$())', 'END'),
        output: '4:abc:3\r\n'},
    {name: 'a separated comma after a bare DIM query remains a PRINT separator', source: source(
        'DIM a%(2)', 'PRINT ;DIM a%(),1', 'PRINT ;DIM a%() ,1', 'END'),
        output: '2\r\n1                  1\r\n'},
    {name: 'whole-array empty parentheses may cross a paired continuation', source: source(
        'DIM a%(2),s$(1)', 'a%()=1,2,3:s$()="a","b"',
        'PRINT ;DIM(a%(' + slash, slash + '),1);":";SUM(a%(' + slash,
        slash + '));":";SUMLEN(s$(' + slash, slash + '))', 'END'),
        output: '2:6:2\r\n'},
];

export const arrayQueryErrors = [
    ...['0', '-1', '3', '0.9', '4294967296'].map(axis => ({
        name: `DIM rejects axis ${axis} after conversion`, source: source(
            'DIM a%(2,3)', 'PRINT "before"', `PRINT ;DIM(a%(),${axis})`, 'END'), line: 3})),
    {name: 'DIM rejects a string axis', source: source(
        'DIM a%(2)', 'PRINT "before"', 'PRINT ;DIM(a%(),"bad")', 'END'), line: 3},
    {name: 'DIM rejects an axis outside int64 before narrowing it', source: source(
        'DIM a%(2)', 'PRINT "before"', 'PRINT ;DIM(a%(),1E300)', 'END'), line: 3},
    {name: 'DIM checks an undimensioned array before axis function side effects', source: source(
        'PRINT "before"', 'PRINT ;DIM(a%(),FNside)', 'END', 'DEF FNside',
        'PRINT "unreachable"', '=1'), line: 2},
    {name: 'SUM checks an undimensioned array', source: source(
        'PRINT "before"', 'PRINT ;SUM(a%())', 'END'), line: 2},
    {name: 'SUMLEN checks an undimensioned string array', source: source(
        'PRINT "before"', 'PRINT ;SUMLEN(a$())', 'END'), line: 2},
    {name: 'SUMLEN rejects numeric arrays', source: source(
        'DIM a%(2)', 'PRINT "before"', 'PRINT ;SUMLEN(a%())', 'END'), line: 3},
    {name: 'DIM retains its captured rank when an axis SWAP changes the current array', source: source(
        'DIM a%(0),b%(1,2)', 'PRINT "before"', 'PRINT ;DIM(a%(),FNswap)', 'END',
        'DEF FNswap', 'SWAP a%(),b%()', '=2'), line: 3},
    {name: 'continued invalid DIM axes report their later physical line', source: source(
        'DIM a%(1)', 'PRINT "before"', 'PRINT ;DIM(a%(),' + slash, slash + '0)', 'END'), line: 4},
    {name: 'continued axis arithmetic faults report the expression line', source: source(
        'DIM a%(1)', 'PRINT "before"', 'PRINT ;DIM(a%(),' + slash, slash + '1 DIV 0)', 'END'), line: 4},
    {name: 'a missing DIM operand fails before scanning its continued empty parentheses', source: source(
        'PRINT "before"', 'PRINT ;DIM(a%(' + slash, slash + '),FNside)', 'END',
        'DEF FNside', 'PRINT "unreachable"', '=1'), line: 2},
    {name: 'a missing SUM operand fails before scanning its continued wrapper', source: source(
        'PRINT "before"', 'PRINT ;SUM(a%()' + slash, slash + ')', 'END'), line: 2},
    {name: 'a missing SUM operand fails before scanning its continued empty parentheses', source: source(
        'PRINT "before"', 'PRINT ;SUM(a%(' + slash, slash + '))', 'END'), line: 2},
    {name: 'an undimensioned LOCAL DIM operand is checked before axis effects', source: source(
        'PROCbad', 'END', 'DEF PROCbad', 'LOCAL a%()', 'PRINT "before"',
        'PRINT ;DIM(a%(),FNside)', 'ENDPROC', 'DEF FNside', 'PRINT "unreachable"', '=1'), line: 6},
    {name: 'an undimensioned LOCAL DIM operand scans its continued empty parentheses', source: source(
        'PROCbad', 'END', 'DEF PROCbad', 'LOCAL a%()', 'PRINT "before"',
        'PRINT ;DIM(a%(' + slash, slash + '),FNside)', 'ENDPROC',
        'DEF FNside', 'PRINT "unreachable"', '=1'), line: 7},
    {name: 'an undimensioned LOCAL SUM operand scans its continued wrapper', source: source(
        'PROCbad', 'END', 'DEF PROCbad', 'LOCAL a%()', 'PRINT "before"',
        'PRINT ;SUM(a%()' + slash, slash + ')', 'ENDPROC'), line: 7},
    {name: 'an undimensioned LOCAL SUM operand scans its continued empty parentheses', source: source(
        'PROCbad', 'END', 'DEF PROCbad', 'LOCAL a%()', 'PRINT "before"',
        'PRINT ;SUM(a%(' + slash, slash + '))', 'ENDPROC'), line: 7},
    {name: 'SUMLEN numeric type errors follow a continued closing wrapper', source: source(
        'DIM a%(1)', 'PRINT "before"', 'PRINT ;SUMLEN(a%()' + slash, slash + ')', 'END'), line: 4},
];

export function registerCompilerArrayQueries({name, createSession, numericProfile, binary64Accumulation = numericProfile === 'binary64'}) {
    // The explicitly named binary64 compiler profile still excludes %% storage.
    // Native-profile int64 fixtures also run on native ARM through its target
    // harness, where the accumulator uses binary64 precision.
    for (const fixture of [...arrayQueryCases, ...arrayQueryErrors]
        .filter(fixture => numericProfile !== 'binary64' || !fixture.nativeOnly)) {
        test(`compiler array query / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const program = (binary64Accumulation ? fixture.binary64Source : undefined) ?? fixture.source;
            const reference = await session.run(program, {filename: 'array-query.bas'});
            assert.equal(reference.status, fixture.line ? 'error' : 'completed', JSON.stringify(reference));
            const expected = Buffer.from((binary64Accumulation ? fixture.binary64Output : undefined) ??
                fixture.output ?? 'before\r\n', 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected);
            if (fixture.line) assert.equal(reference.error.line, fixture.line);
            const result = await execute(await build(await workspace(t), program, [], numericProfile));
            assert.equal(result.status, fixture.line ? 1 : 0, result.stderr.toString());
            assert.deepEqual(result.stdout, expected);
            if (fixture.line) assert.match(result.stderr.toString(), new RegExp(`BASIC line ${fixture.line}:`));
            else assert.equal(result.stderr.length, 0);
        });
    }
}
