// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';
const slash = '\\';

// Original fixtures, with exact byte anchors independently checked against the
// pinned native and WASM interpreters. No external corpus sources are included.
export const arrayParameterCases = [
    {name: 'PROC array elements alias the caller storage', source: source(
        'DIM a%(1)', 'a%()=1,2', 'PROCchange(a%())', 'PRINT ;SUM(a%())', 'END',
        'DEF PROCchange(x%())', 'x%(0)=10:x%(1)+=3', 'ENDPROC'), output: '15\r\n'},
    {name: 'FN array parameters preserve multidimensional bounds and mutations', source: source(
        'DIM a%(1,2)', 'a%()=1,2,3,4,5,6', 'PRINT ;FNchange(a%())',
        'PRINT ;a%(1,2);":";SUM(a%())', 'END', 'DEF FNchange(x%())',
        'PRINT ;DIM(x%());":";DIM(x%(),1);":";DIM(x%(),2)', 'x%(1,2)+=10',
        '=SUM(x%())'), output: '2:1:2\r\n31\r\n16:31\r\n'},
    {name: 'default double integer byte and string arrays retain their storage types', source: source(
        'DIM a(0),b#(0),c%(0),d&(0),s$(0)', 'a()=1.5:b#()=2.5:c%()=3:d&()=255:s$()="a"',
        'PROCchange(a(),b#(),c%(),d&(),s$())',
        'PRINT ;a(0);":";b#(0);":";c%(0);":";d&(0);":";s$(0)', 'END',
        'DEF PROCchange(w(),x#(),y%(),z&(),t$())',
        'w(0)+=1:x#(0)+=2:y%(0)+=3:z&(0)+=2:t$(0)+="b"', 'ENDPROC'),
        output: '2.5:4.5:6:1:ab\r\n'},
    {name: 'native int64 array references preserve exact element values', source: source(
        'DIM a%%(0)', 'a%%()=9223372036854775806', 'PROCchange(a%%())',
        'PRINT ;a%%(0)=9223372036854775807', 'END', 'DEF PROCchange(x%%())',
        'x%%(0)+=1', 'ENDPROC'), output: '-1\r\n', nativeOnly: true},
    {name: 'two formals passed the same array observe each other immediately', source: source(
        'DIM a%(1)', 'a%()=2,3', 'PROCalias(a%(),a%())', 'PRINT ;SUM(a%())', 'END',
        'DEF PROCalias(x%(),y%())', 'x%(0)=7', 'y%(1)=x%(0)+1',
        'PRINT ;y%(0);":";x%(1)', 'ENDPROC'), output: '7:8\r\n15\r\n'},
    {name: 'crossed actual and formal names preserve both original bindings', source: source(
        'DIM a%(0),b%(0)', 'a%()=1:b%()=2', 'PROCcross(b%(),a%())',
        'PRINT ;a%(0);":";b%(0)', 'END', 'DEF PROCcross(a%(),b%())',
        'a%(0)+=10:b%(0)+=20', 'PRINT ;a%(0);":";b%(0)', 'ENDPROC'),
        output: '12:21\r\n21:12\r\n'},
    {name: 'array and scalar parameters with the same spelling use distinct bindings', source: source(
        'DIM a%(0)', 'a%()=5', 'PROCshow(3,a%())', 'PRINT ;a%(0)', 'END',
        'DEF PROCshow(x%,x%())', 'PRINT ;x%;":";x%(0)', 'x%(0)+=x%', 'ENDPROC'),
        output: '3:5\r\n8\r\n'},
    {name: 'nested procedures observe array parameters through dynamic scope', source: source(
        'DIM a%(0),x%(0)', 'a%()=1:x%()=9', 'PROCinner(a%())',
        'PRINT ;a%(0);":";x%(0)', 'END', 'DEF PROCinner(x%())', 'PROCtouch', 'ENDPROC',
        'DEF PROCtouch', 'x%(0)+=4', 'ENDPROC'), output: '5:9\r\n'},
    {name: 'nested calls forward an array reference without copying its elements', source: source(
        'DIM a%(0)', 'a%()=2', 'PROCouter(a%())', 'PRINT ;a%(0)', 'END',
        'DEF PROCouter(x%())', 'PROCinner(x%())', 'PRINT ;x%(0)', 'ENDPROC',
        'DEF PROCinner(y%())', 'y%(0)*=3', 'ENDPROC'), output: '6\r\n6\r\n'},
    {name: 'recursive calls restore the same aliased formal binding', source: source(
        'DIM a%(0)', 'a%()=1', 'PROCwalk(a%(),3)', 'PRINT ;a%(0)', 'END',
        'DEF PROCwalk(x%(),n%)', 'x%(0)+=n%', 'IF n%>0 THEN PROCwalk(x%(),n%-1)',
        'PRINT ;n%;":";x%(0)', 'ENDPROC'), output: '0:7\r\n1:7\r\n2:7\r\n3:7\r\n7\r\n'},
    {name: 'recursive LOCAL arrays remain alive while borrowed by nested calls', source: source(
        'PROCouter(2)', 'END', 'DEF PROCouter(n%)', 'LOCAL a%()', 'DIM a%(n%)',
        'a%()=n%', 'PROCinner(a%(),n%)', 'ENDPROC', 'DEF PROCinner(x%(),m%)',
        'x%(0)+=10', 'IF m%>0 THEN PROCouter(m%-1)',
        'PRINT ;DIM(x%(),1);":";SUM(x%())', 'ENDPROC'), output: '0:10\r\n1:12\r\n2:16\r\n'},
    {name: 'LOCAL can shadow an array formal without clearing the caller', source: source(
        'DIM a%(1)', 'a%()=7', 'PROCinner(a%())', 'PRINT ;SUM(a%())', 'END',
        'DEF PROCinner(x%())', 'PRINT ;SUM(x%())', 'LOCAL x%()', 'DIM x%(0)',
        'x%()=9', 'PRINT ;SUM(x%())', 'ENDPROC'), output: '14\r\n9\r\n14\r\n'},
    {name: 'LOCAL string arrays passed through FN retain returned string ownership', source: source(
        'a$=FNouter$("a"):b$=FNouter$("b")', 'PRINT a$;":";b$', 'END',
        'DEF FNouter$(s$)', 'LOCAL a$()', 'DIM a$(1)', 'a$()=s$,"!"',
        '=FNjoin$(a$())', 'DEF FNjoin$(x$())', 'x$(0)+="?"', '=SUM(x$())'),
        output: 'a?!:b?!\r\n'},
    {name: 'string aliases retain embedded NUL and Latin1 bytes', source: source(
        'DIM a$(1)', 'a$()="a",CHR$(0)', 'PROCchange(a$(),a$())',
        'PRINT ;SUMLEN(a$());":";ASC(MID$(a$(0),2,1));":";ASC(a$(1))', 'END',
        'DEF PROCchange(x$(),y$())', 'x$(0)+=CHR$(255)', 'y$(1)+="b"', 'ENDPROC'),
        output: '4:255:0\r\n'},
    {name: 'whole-array fills and initializer lists write through aliased parameters', source: source(
        'DIM a%(2)', 'a%()=1,2,3', 'PROCfill(a%(),a%())',
        'PRINT ;a%(0);":";a%(1);":";a%(2)', 'END',
        'DEF PROCfill(x%(),y%())', 'x%()=9', 'y%()=(x%(1)+1),x%(0)+2', 'ENDPROC'),
        output: '10:11:9\r\n'},
    {name: 'same-shape DIM on an array formal preserves the existing elements', source: source(
        'DIM a%(1)', 'a%()=4,5', 'PROCdimension(a%())', 'PRINT ;SUM(a%())', 'END',
        'DEF PROCdimension(x%())', 'DIM x%(1)', 'PRINT ;SUM(x%())', 'ENDPROC'),
        output: '9\r\n9\r\n'},
    {name: 'scalar and element SWAP remain valid through array parameters', source: source(
        'DIM a%(1)', 'a%()=3,8', 'PROCswap(a%())', 'PRINT ;a%(0);":";a%(1)', 'END',
        'DEF PROCswap(x%())', 'LOCAL n%', 'n%=5', 'SWAP x%(0),x%(1)',
        'SWAP n%,x%(0)', 'PRINT ;n%', 'ENDPROC'), output: '8\r\n5:3\r\n'},
    {name: 'formal arrays bind only after all actual expressions have run', source: source(
        'DIM a%(0),x%(0)', 'a%()=1:x%()=9', 'PROCinner(a%(),x%(0))',
        'PRINT ;a%(0);":";x%(0)', 'END', 'DEF PROCinner(x%(),n%)',
        'PRINT ;x%(0);":";n%', 'x%(0)=2', 'ENDPROC'), output: '1:9\r\n2:9\r\n'},
    {name: 'an earlier argument keeps its array identity across a later caller SWAP', source: source(
        'DIM a%(0),b%(0)', 'a%()=1:b%()=2', 'PROCinner(a%(),FNside,b%())',
        'PRINT ;a%(0);":";b%(0)', 'END', 'DEF PROCinner(x%(),n%,y%())',
        'PRINT ;x%(0);":";n%;":";y%(0)', 'x%(0)=8', 'PRINT ;y%(0)', 'ENDPROC',
        'DEF FNside', 'SWAP a%(),b%()', '=4'), output: '1:4:1\r\n8\r\n2:8\r\n'},
    {name: 'a LOCAL array reference may be passed without first dimensioning it', source: source(
        'PROCouter', 'END', 'DEF PROCouter', 'LOCAL a%()', 'PROCinner(a%())',
        'PRINT "after"', 'ENDPROC', 'DEF PROCinner(x%())', 'PRINT "inner"', 'ENDPROC'),
        output: 'inner\r\nafter\r\n'},
    {name: 'capturing a same-name formal creates an undimensioned actual binding', source: source(
        'PROCinner(a%())', 'PRINT "after"', 'END', 'DEF PROCinner(a%())',
        'PRINT "inner"', 'ENDPROC'), output: 'inner\r\nafter\r\n'},
    {name: 'all formal bindings exist before evaluating the first actual', source: source(
        'DIM a%(0)', 'a%()=6', 'PROCinner(y%(),a%())', 'END',
        'DEF PROCinner(x%(),y%())', 'PRINT ;SUM(y%())', 'ENDPROC'), output: '6\r\n'},
    {name: 'a later argument retains an allocation replaced while binding an earlier formal', source: source(
        'DIM a%(0)', 'PROCouter(a%(),FNmake,p%())', 'END', 'DEF FNmake',
        'DIM p%(0)', 'p%(0)=9', '=0', 'DEF PROCouter(p%(),x%,q%())',
        'PRINT ;q%(0)', 'ENDPROC'), output: '9\r\n'},
    {name: 'an unused formal can dimension its own undimensioned local argument binding', source: source(
        'PROCouter', 'END', 'DEF PROCouter', 'LOCAL a%()', 'PROCinner(a%())',
        'PRINT "after"', 'ENDPROC', 'DEF PROCinner(x%())', 'DIM x%(1)',
        'x%()=3', 'PRINT ;SUM(x%())', 'ENDPROC'), output: '6\r\nafter\r\n'},
    {name: 'repeated LOCAL shadows restore an array formal in reverse order', source: source(
        'DIM a$(0)', 'a$()="a"', 'PROCinner(a$())', 'PRINT SUM(a$())', 'END',
        'DEF PROCinner(x$())', 'LOCAL x$()', 'DIM x$(0)', 'x$()="b"',
        'LOCAL x$()', 'DIM x$(1)', 'x$()="c"', 'PRINT SUM(x$())', 'ENDPROC'),
        output: 'cc\r\na\r\n'},
    {name: 'array actual empty parentheses may span a paired continuation', source: source(
        'DIM a%(0)', 'a%()=5', 'PROCinner(a%(' + slash, slash + '))', 'END',
        'DEF PROCinner(x%())', 'PRINT ;SUM(x%())', 'ENDPROC'), output: '5\r\n'},
    {name: 'FN calls with array references retain a continued closing parenthesis', source: source(
        'DIM a%(0)', 'a%()=5', 'PRINT ;FNvalue(a%()' + slash, slash + ')', 'END',
        'DEF FNvalue(x%())', '=SUM(x%())'), output: '5\r\n'},
    {name: 'an outer LOCAL marker can be dimensioned again after a nested allocation expires', source: source(
        'PROCouter', 'END', 'DEF PROCouter', 'LOCAL a$()', 'PROCmake("inner")',
        'DIM a$(0)', 'a$()="outer"', 'PRINT SUM(a$())', 'ENDPROC',
        'DEF PROCmake(s$)', 'DIM a$(1)', 'a$()=s$', 'PRINT SUM(a$())', 'ENDPROC'),
        output: 'innerinner\r\nouter\r\n'},
    {name: 'a borrowed array survives nested LOCAL allocation under its original name', source: source(
        'DIM a$(0)', 'a$()="original"', 'PROCborrow(a$())', 'PRINT SUM(a$())', 'END',
        'DEF PROCborrow(x$())', 'LOCAL a$()', 'PROCmake', 'PRINT SUM(x$())', 'ENDPROC',
        'DEF PROCmake', 'DIM a$(0)', 'a$()="temp"', 'PRINT SUM(a$())', 'ENDPROC'),
        output: 'temp\r\noriginal\r\noriginal\r\n'},
];

export const arrayParameterErrors = [
    {name: 'an absent actual array fails before later actual side effects', source: source(
        'PRINT "before"', 'PROCinner(a%(),FNside)', 'END', 'DEF PROCinner(x%(),n%)',
        'PRINT "unreachable"', 'ENDPROC', 'DEF FNside', 'PRINT "unreachable"', '=1'), line: 2},
    {name: 'an actual created only by an unexecuted DIM remains absent', source: source(
        'IF 0 THEN DIM a%(1)', 'PRINT "before"', 'PROCinner(a%())', 'END',
        'DEF PROCinner(x%())', 'PRINT "unreachable"', 'ENDPROC'), line: 3},
    {name: 'a mismatched numeric array fails before later scalar arguments', source: source(
        'DIM a(0)', 'PRINT "before"', 'PROCinner(a(),FNside)', 'END',
        'DEF PROCinner(x%(),n%)', 'PRINT "unreachable"', 'ENDPROC',
        'DEF FNside', 'PRINT "unreachable"', '=1'), line: 3},
    {name: 'a mismatched numeric array preserves earlier scalar argument effects', source: source(
        'DIM a(0)', 'PRINT "before"', 'PROCinner(FNside,a())', 'END',
        'DEF PROCinner(n%,x%())', 'PRINT "unreachable"', 'ENDPROC',
        'DEF FNside', 'PRINT "side"', '=1'), line: 3, output: 'before\r\nside\r\n'},
    ...[['a#', 'x'], ['a', 'x#'], ['a&', 'x%'], ['a%', 'x&'], ['a$', 'x%'], ['a%', 'x$']]
        .map(([actual, formal]) => ({name: `array parameter types require exact ${actual} to ${formal} agreement`,
            source: source(`DIM ${actual}(0)`, 'PRINT "before"', `PROCinner(${actual}())`, 'END',
                `DEF PROCinner(${formal}())`, 'PRINT "unreachable"', 'ENDPROC'), line: 3})),
    {name: 'DIM on a previously undimensioned formal does not dimension its caller', source: source(
        'PROCouter', 'END', 'DEF PROCouter', 'LOCAL a%()', 'PROCinner(a%())',
        'PRINT "after"', 'PRINT ;DIM(a%())', 'ENDPROC', 'DEF PROCinner(x%())',
        'DIM x%(1)', 'x%()=3', 'PRINT ;SUM(x%())', 'ENDPROC'),
        line: 7, output: '6\r\nafter\r\n'},
    {name: 'a same-name newly created formal is restored undimensioned', source: source(
        'PROCinner(a%())', 'PRINT "after"', 'PRINT ;DIM(a%())', 'END',
        'DEF PROCinner(a%())', 'DIM a%(1)', 'a%()=3', 'PRINT ;SUM(a%())', 'ENDPROC'),
        line: 3, output: '6\r\nafter\r\n'},
    {name: 'an undimensioned actual errors only when the callee uses its elements', source: source(
        'PROCouter', 'END', 'DEF PROCouter', 'LOCAL a%()', 'PRINT "before"',
        'PROCinner(a%())', 'ENDPROC', 'DEF PROCinner(x%())', 'PRINT "inner"',
        'PRINT ;SUM(x%())', 'ENDPROC'), line: 10, output: 'before\r\ninner\r\n'},
    {name: 'array formal bounds errors retain the callee physical line', source: source(
        'DIM a%(0)', 'PRINT "before"', 'PROCinner(a%())', 'END',
        'DEF PROCinner(x%())', 'x%(1)=7', 'ENDPROC'), line: 6},
    {name: 'a different-shape DIM on an aliased formal fails without replacing it', source: source(
        'DIM a%(1)', 'PRINT "before"', 'PROCinner(a%())', 'END',
        'DEF PROCinner(x%())', 'DIM x%(2)', 'ENDPROC'), line: 6},
    {name: 'the formal binding is captured before argument functions dimension its name', source: source(
        'DIM a%(0)', 'a%()=2', 'PROCinner(a%(),FNside)', 'PRINT ;SUM(a%())',
        'PRINT ;DIM(x%())', 'END', 'DEF PROCinner(x%(),n%)', 'x%(0)+=n%', 'ENDPROC',
        'DEF FNside', 'DIM x%(1)', 'x%()=9', 'PRINT ;SUM(x%())', '=3'),
        line: 5, output: '18\r\n5\r\n'},
    {name: 'continued array type errors report the argument closing physical line', source: source(
        'DIM a(0)', 'PRINT "before"', 'PROCinner(a(' + slash, slash + '),FNside)', 'END',
        'DEF PROCinner(x%(),n%)', 'PRINT "unreachable"', 'ENDPROC',
        'DEF FNside', 'PRINT "unreachable"', '=1'), line: 4},
    {name: 'delayed PROC scalar storage conversion reports the continued call closing line', source: source(
        'DIM a%(0)', 'PRINT "before"', 'PROCuse(2147483648,a%()' + slash, slash + ')', 'END',
        'DEF PROCuse(n%,x%())', 'ENDPROC'), line: 4},
    {name: 'delayed FN scalar storage conversion reports the continued call closing line', source: source(
        'DIM a%(0)', 'PRINT "before"', 'PRINT ;FNuse(2147483648,a%()' + slash, slash + ')', 'END',
        'DEF FNuse(n%,x%())', '=0'), line: 4},
    {name: 'an inherited LOCAL array allocated by an actual FN expires before later actuals', source: source(
        'PROCrun', 'END', 'DEF PROCrun', 'LOCAL a%(),p%()', 'DIM a%(0)',
        'PRINT "before"', 'PROCouter(a%(),FNmake,p%())', 'ENDPROC',
        'DEF FNmake', 'DIM p%(0)', 'p%(0)=9', 'PRINT ;p%(0)', '=0',
        'DEF PROCouter(p%(),x%,q%())', 'PRINT "entered"', 'PRINT ;q%(0)', 'ENDPROC'),
        line: 16, output: 'before\r\n9\r\nentered\r\n'},
    {name: 'nested DIM lifetime follows its allocating PROC without array parameters', source: source(
        'PROCouter', 'END', 'DEF PROCouter', 'LOCAL a%()', 'PROCmake',
        'PRINT "after"', 'PRINT ;DIM(a%())', 'ENDPROC', 'DEF PROCmake',
        'DIM a%(0)', 'a%(0)=9', 'PRINT ;a%(0)', 'ENDPROC'),
        line: 7, output: '9\r\nafter\r\n'},
    {name: 'nested string DIM lifetime restores the inherited LOCAL marker', source: source(
        'PROCouter', 'END', 'DEF PROCouter', 'LOCAL a$()', 'PROCmake',
        'PRINT "after"', 'PRINT SUM(a$())', 'ENDPROC', 'DEF PROCmake',
        'DIM a$(1)', 'a$()="a","b"', 'PRINT SUM(a$())', 'ENDPROC'),
        line: 7, output: 'ab\r\nafter\r\n'},
];

export function registerCompilerArrayParameters({name, createSession, numericProfile}) {
    for (const fixture of [...arrayParameterCases, ...arrayParameterErrors]
        .filter(fixture => numericProfile !== 'binary64' || !fixture.nativeOnly)) {
        test(`compiler array parameter / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'array-parameter.bas'});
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
}
