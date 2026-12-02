// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';
const show = name => `PRINT ;${name}(0);",";${name}(1);",";${name}(2)`;

// Original fixtures with separately observed native/WASM output anchors.
export const arrayExpressionCases = [
    {name: 'copies convert numeric element types while matching total length', source: source(
        'DIM a%(2),b(0,2)', 'b()=1.5,-2.5,3.5', 'a%()=b()', show('a%'), 'END'), output: '1,-2,3\r\n'},
    {name: 'mixed arrays apply operations left to right with per-step destination stores', source: source(
        'DIM a%(2),b(2),c%(2)', 'b()=1.5,2.5,3.5:c%()=2,3,4',
        'a%()=b()+c%()*2', show('a%'), 'a%()=b()*2+c%()', show('a%'), 'END'), output: '6,10,14\r\n4,7,10\r\n'},
    {name: 'scalar operands retain precedence above their preceding array operator', source: source(
        'DIM a%(2),b%(2)', 'b%()=1,2,3', 'a%()=b%()+2*3', show('a%'),
        'a%()=2+b%()*3', show('a%'), 'a%()=b%() OR 2 AND 3', show('a%'), 'END'), output: '7,8,9\r\n9,12,15\r\n3,2,3\r\n'},
    {name: 'unparenthesized scalar arithmetic stages destination conversions', source: source(
        'DIM a%(2)', 'a%()=2.5*2.5', show('a%'), 'a%()=(2.5*2.5)', show('a%'),
        'a%()=2.5+2.5', show('a%'), 'a%()=2+3*4', show('a%'), 'END'), output: '5,5,5\r\n6,6,6\r\n4,4,4\r\n14,14,14\r\n'},
    {name: 'power belongs to scalar primaries and supports subsequent array operations', source: source(
        'DIM a%(2),b%(2)', 'b%()=1,2,3', 'a%()=2^3^2', show('a%'),
        'a%()=b%()^2', show('a%'), 'END'), output: '64,64,64\r\n1,4,9\r\n'},
    {name: 'negated source arrays and self-aliasing are staged', source: source(
        'DIM a%(2)', 'a%()=2,-3,4', 'a%()=-a%()+a%()*2', show('a%'),
        'a%()=a%()+a%()', show('a%'), 'END'), output: '0,0,0\r\n0,0,0\r\n'},
    {name: 'compound assignments stage converted RHS before modifying the original values', source: source(
        'DIM a%(2)', 'a%()=9', 'a%()+=2.5', show('a%'), 'a%()*=2.5', show('a%'),
        'a%()DIV=3', show('a%'), 'a%()MOD=4', show('a%'), 'END'), output: '11,11,11\r\n22,22,22\r\n7,7,7\r\n3,3,3\r\n'},
    {name: 'numeric compound operators retain scalar overflow and bitwise behavior', source: source(
        'DIM a%(2),b%(2)', 'a%()=8,10,12:b%()=2,2,2', 'a%()-=b%()',
        'a%()/=2', 'a%()^=2', 'a%()AND=15', 'a%()OR=16', 'a%()EOR=3', show('a%'), 'END'), output: '26,19,26\r\n'},
    {name: 'byte array copies and arithmetic apply checked signed32 then low-byte stores', source: source(
        'DIM a&(2),b%(2)', 'b%()=255,256,-1', 'a&()=b%()+2', show('a&'),
        'a&()+=b%()', show('a&'), 'END'), output: '1,2,1\r\n0,2,0\r\n'},
    {name: 'partial lists retain untouched tails after full-array and scalar operands', source: source(
        'DIM a%(2),b%(2)', 'a%()=9:b%()=1,2,3', 'a%()=b%(),8', show('a%'), 'END'), output: '1,8,9\r\n'},
    {name: 'array expressions may precede partial scalar initializer tails', source: source(
        'DIM a%(2),b%(2)', 'a%()=9:b%()=1,2,3', 'a%()=b%()+2,8', show('a%'),
        'a%()=2+b%(),7', show('a%'), 'a%()+=b%(),1', show('a%'), 'END'), output: '3,8,9\r\n3,7,9\r\n4,8,9\r\n'},
    {name: 'string array copies, concatenation and compound self-appends preserve ownership', source: source(
        'DIM a$(2),b$(2)', 'a$()="a","b","c":b$()="X","Y","Z"',
        'a$()=b$()+"!"+a$()', show('a$'), 'a$()+=a$()', show('a$'), 'END'), output: 'X!a,Y!b,Z!c\r\nX!aX!a,Y!bY!b,Z!cZ!c\r\n'},
    {name: 'empty and binary string elements survive array copies and partial updates', source: source(
        'DIM a$(2),b$(2)', 'b$()="",CHR$(0)+CHR$(255),"tail"', 'a$()=b$()',
        'a$()+=CHR$(65)', show('a$'), 'a$()=b$(),"new"', show('a$'), 'END'), output: 'A,\0ÿA,tailA\r\n,new,tailA\r\n'},
    {name: 'scalar RHS functions run once and observe staged arrays before commit', source: source(
        'DIM a%(2)', 'a%()=1,2,3', 'a%()=a%()+(FNobserve)', show('a%'), 'END',
        'DEF FNobserve', show('a%'), 'a%(0)=20', '=5'), output: '1,2,3\r\n6,7,8\r\n'},
    {name: 'compound final stores observe changes made by RHS functions', source: source(
        'DIM a%(2)', 'a%()=1,2,3', 'a%()+=(FNchange)', show('a%'), 'END',
        'DEF FNchange', 'a%()=10', '=2.5'), output: '12,12,12\r\n'},
    {name: 'RHS function writes affect later array operands but not earlier staged values', source: source(
        'DIM a$(2)', 'a$()="a","b","c"', 'a$()=a$()+(FNchange$)+a$()', show('a$'), 'END',
        'DEF FNchange$', 'a$()="X","Y","Z"', '="!"'), output: 'a!X,b!Y,c!Z\r\n'},
    {name: 'target identity survives a later function swapping global descriptors', source: source(
        'DIM a%(2),b%(1)', 'a%()=1,2,3:b%()=9', 'a%()=a%()+(FNswap)',
        'PRINT ;a%(0);",";a%(1)', show('b%'), 'END',
        'DEF FNswap', 'SWAP a%(),b%()', '=4'), output: '9,9\r\n5,6,7\r\n'},
    {name: 'array-reference parameters support copies and staged mutations', source: source(
        'DIM a%(2)', 'a%()=1,2,3', 'PROCtwice(a%(),a%())', show('a%'), 'END',
        'DEF PROCtwice(x%(),y%())', 'x%()=y%()+y%()', 'ENDPROC'), output: '2,4,6\r\n'},
    {name: 'LOCAL arrays retain ownership across repeated numeric and string expressions', source: source(
        'PROCwork:PROCwork', 'END', 'DEF PROCwork', 'LOCAL a%(),s$()',
        'DIM a%(2),s$(2)', 'a%()=1,2,3:s$()="a","b","c"',
        'a%()=a%()+3', 's$()=s$()+"!"', show('a%'), show('s$'), 'ENDPROC'), output: '4,5,6\r\na!,b!,c!\r\n4,5,6\r\na!,b!,c!\r\n'},
    {name: 'MOD computes the numeric Euclidean norm without changing array values', source: source(
        'DIM a%(1),b#(1),c&(1)', 'a%()=3,4:b#()=1.5,2:c&()=6,8',
        'PRINT ;MOD(a%());",";MOD b#();",";MOD(c&())', 'PRINT ;a%(0);",";a%(1)', 'END'), output: '5,2.5,10\r\n3,4\r\n'},
    {name: 'MOD preserves profile-specific subnormal multiplication', source: source(
        'DIM a#(1)', 'a#()=1E-160,2E-160', 'PRINT ;MOD(a#())', 'END'),
        output: '2.23606798E-160\r\n', binary64: {output: '2.23605553E-160\r\n'}},
    {name: 'MOD retains profile-specific underflow', source: source(
        'DIM a#(1)', 'a#()=1E-300,2E-300', 'PRINT ;MOD(a#())', 'END'),
        output: '2.23606798E-300\r\n', binary64: {output: '0\r\n'}},
    {name: 'MOD checks overflow while accumulating squared elements', source: source(
        'DIM a#(1)', 'a#()=1E300,2E300', 'PRINT ;MOD(a#())', 'END'),
        output: '2.23606798E300\r\n', binary64: {output: '', line: 3, code: 20}},
    {name: 'native int64 copies retain exact values and norms promote integer overflow', source: source(
        'DIM a%%(1),b%%(1)', 'a%%()=3037000499,3037000500', 'PRINT ;MOD(a%%())',
        'a%%()=9007199254740993,9007199254740995', 'b%%()=a%%()+2',
        'PRINT ;b%%(0)-a%%(0);",";b%%(1)-a%%(1)', 'END'),
        output: '4.2949673E9\r\n2,2\r\n', nativeOnly: true},
    {name: 'continued array operands and operators retain evaluation order', source: source(
        'DIM a%(2),b%(2)', 'b%()=1,2,3', 'a%()=b%()+\\', '\\2*3', show('a%'), 'END'), output: '7,8,9\r\n'}
];

export const arrayExpressionErrors = [
    {name: 'undimensioned target stops before RHS side effects', source: source(
        'PRINT "before"', 'a%()+=(FNside)', 'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 2, code: 14},
    {name: 'undimensioned source stops before later scalar side effects', source: source(
        'DIM a%(1)', 'PRINT "before"', 'a%()=b%()+(FNside)', 'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 3, code: 26},
    {name: 'unequal element counts fail before later RHS expressions', source: source(
        'DIM a%(1),b%(2)', 'PRINT "before"', 'a%()=b%()+(FNside)', 'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 3, code: 6},
    {name: 'string and numeric array copies are type mismatches', source: source(
        'DIM a%(1),b$(1)', 'PRINT "before"', 'a%()=b$()', 'END'), line: 3, code: 6},
    {name: 'intermediate checked stores fail before the following operand', source: source(
        'DIM a%(1)', 'PRINT "before"', 'a%()=2147483647+1+(FNside)', 'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 3, code: 20},
    {name: 'division failure in an array operand stops before later functions', source: source(
        'DIM a%(1),b%(1)', 'b%()=1,0', 'PRINT "before"', 'a%()=4/b%()+(FNside)', 'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 4, code: 18},
    {name: 'excess list values following an array expression are never evaluated', source: source(
        'DIM a%(0),b%(0)', 'PRINT "before"', 'a%()=b%()+1,FNside', 'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 3, code: 16},
    {name: 'MOD refuses string array inputs at runtime', source: source(
        'DIM a$(1)', 'PRINT "before"', 'PRINT ;MOD(a$())', 'END'), line: 3, code: 6},
    {name: 'continued source array lookup fails on its own physical record', source: source(
        'DIM a%(1)', 'PRINT "before"', 'a%()=missing%()\\', '\\+1', 'END'), line: 3, code: 26},
    {name: 'continued overflow follows lookahead to the next physical record', source: source(
        'DIM a%(1)', 'PRINT "before"', 'a%()=2147483647+1\\', '\\+2', 'END'), line: 4, code: 20},
    {name: 'matrix dot product refuses mismatched numeric element types', source: source(
        'DIM a%(1,1),b(1,1),c(1,1)', 'PRINT "before"', 'c()=a%().b()+(FNside)',
        'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 3, code: 6},
    {name: 'matrix dot product refuses mismatched inner dimensions', source: source(
        'DIM a%(1,2),b%(1,1),c%(1,1)', 'PRINT "before"', 'c%()=a%().b%()', 'END'), line: 3, code: 6},
    ...['0,1', '1,0', '0,0,1'].map(bounds => ({
        name: `vector dot product refuses a nonsingleton destination (${bounds}) before later effects`, source: source(
            `DIM left%(2),right%(2),out%(${bounds})`, 'PRINT "before"',
            'out%()=left%().right%()+(FNside)', 'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 3, code: 6})),
    ...[4, 6].map(bound => ({
        name: `matrix dot product refuses destination element count ${bound + 1} instead of six`, source: source(
            `DIM left%(1,1),right%(1,2),out%(${bound})`, 'PRINT "before"',
            'out%()=left%().right%()+(FNside)', 'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 3, code: 6})),
    ...[['0,0,0', '0'], ['0', '0,0,0']].map(([left, right]) => ({
        name: `matrix dot product refuses rank-three operands (${left}) and (${right})`, source: source(
            `DIM left%(${left}),right%(${right}),out%(0,0)`, 'PRINT "before"',
            'out%()=left%().right%()', 'END'), line: 3, code: 6})),
    {name: 'numeric matrix dot product refuses a string destination', source: source(
        'DIM left%(2),right%(2),out$(0,0)', 'PRINT "before"',
        'out$()=left%().right%()', 'END'), line: 3, code: 6},
    {name: 'matrix dot product refuses string operands and destination', source: source(
        'DIM left$(2),right$(2),out$(0,0)', 'PRINT "before"',
        'out$()=left$().right$()', 'END'), line: 3, code: 6},
    ...['%', '&'].map(suffix => ({
        name: `matrix dot product checks the ${suffix} destination conversion before later effects`, source: source(
            `DIM left#(1),right#(1),out${suffix}(0,0)`, 'left#()=2147483648,0:right#()=1,0',
            'PRINT "before"', `out${suffix}()=left#().right#()+(FNside)`,
            'END', 'DEF FNside', 'PRINT "bad"', '=1'), line: 4, code: 20,
        diagnostic: /number too big for integer assignment/}))
];

// Destination rank and bounds are independent of the product's row/column
// layout. These original examples have fixed native and WASM byte anchors.
export const matrixDestinationCases = [
    {name: 'vector dot product fills singleton destinations of different ranks', source: source(
        'DIM left%(2),right%(2),flat%(0),matrix%(0,0),cube%(0,0,0)',
        'left%()=2:right%()=3',
        'flat%()=left%().right%():matrix%()=left%().right%():cube%()=left%().right%()',
        'PRINT ;flat%(0);"|";matrix%(0,0);"|";cube%(0,0,0)', 'END'), output: '18|18|18\r\n'},
    ...['5', '2,1', '1,0,2'].map(bounds => ({
        name: `matrix dot product fills destination (${bounds}) in storage order`, source: source(
            `DIM left%(1,1),right%(1,2),out%(${bounds}),flat%(5)`,
            'left%()=1,2,3,4:right%()=2,3,4,5,6,7', 'out%()=left%().right%()',
            'flat%()=out%()', 'FOR i%=0 TO 5:PRINT ;flat%(i%);"|";:NEXT:PRINT', 'END'),
        output: '12|15|18|26|33|40|\r\n'})),
    {name: 'matrix-vector dot product fills a rank-three destination', source: source(
        'DIM left%(1,1),right%(1),out%(0,0,1)', 'left%()=1,2,3,4:right%()=2,3',
        'out%()=left%().right%()', 'PRINT ;out%(0,0,0);"|";out%(0,0,1)', 'END'), output: '8|18\r\n'},
    {name: 'vector-matrix dot product fills a rank-three destination', source: source(
        'DIM left%(1),right%(1,2),out%(0,0,2)', 'left%()=1,2:right%()=2,3,4,5,6,7',
        'out%()=left%().right%()', 'PRINT ;out%(0,0,0);"|";out%(0,0,1);"|";out%(0,0,2)', 'END'), output: '12|15|18\r\n'},
    {name: 'real vector dot product stages a singleton compound assignment', source: source(
        'DIM left#(1),right#(1),out#(0,0)', 'left#()=1.5,-2:right#()=2,4:out#()=7',
        'out#()+=left#().right#()', 'PRINT ;out#(0,0)', 'END'), output: '2\r\n'},
    {name: 'real matrix dot products convert the final accumulated value to destination storage', source: source(
        'DIM left#(1),right#(1),out%(0,0),byte&(0,0),real(0,0)',
        'left#()=2.5,2.5:right#()=2.5,2.5', 'out%()=left#().right#():PRINT ;out%(0,0)',
        'left#()=.75,.75:right#()=.75,.75', 'out%()=left#().right#():PRINT ;out%(0,0)',
        'left#()=1.5,128:right#()=2,2', 'byte&()=left#().right#():real()=left#().right#()',
        'PRINT ;byte&(0,0);"|";real(0,0)', 'END'), output: '12\r\n1\r\n3|259\r\n'},
    {name: 'integer matrix dot products convert to real and byte destinations', source: source(
        'DIM left%(1),right%(1),real(0,0),byte&(0,0)',
        'left%()=2,-3:right%()=4,5', 'real()=left%().right%()',
        'left%()=200,200:right%()=1,1', 'byte&()=left%().right%()',
        'PRINT ;real(0,0);"|";byte&(0,0)', 'END'), output: '-7|144\r\n'},
    {name: 'native int64 dot destinations and sources retain exact accumulation and final conversion', source: source(
        'DIM left%(1),right%(1),out%%(0,0),wide%%(1),ones%%(1),small%(0,0),real#(1)',
        'left%()=2147483647,2147483647:right%()=2147483647,2147483647',
        'out%%()=left%().right%():PRINT ;out%%(0,0)-9223372028264841218',
        'wide%%()=9007199254740993,-9007199254740992:ones%%()=1,1',
        'small%()=wide%%().ones%%():PRINT ;small%(0,0)',
        'real#()=2.5,2.5:out%%()=real#().real#():PRINT ;out%%(0,0)', 'END'),
        output: '0\r\n1\r\n12\r\n', nativeOnly: true}
];

arrayExpressionCases.push(
    {name: 'matrix dot product supports 2D×2D, 2D×1D, 1D×2D, and 1D×1D shapes', source: source(
        'DIM a%(1,2),b%(2,1),c%(1,1),v%(2),r1%(1),u%(1),r2%(2),w%(2),s%(0)',
        'a%()=1,2,3,4,5,6 : b%()=7,8,9,10,11,12 : v%()=10,20,30 : u%()=2,3 : w%()=4,5,6',
        'c%()=a%().b%() : r1%()=a%().v%() : r2%()=u%().a%() : s%()=v%().w%()',
        'PRINT ;c%(0,0);"|";c%(0,1);"|";c%(1,0);"|";c%(1,1);"|";r1%(0);"|";r1%(1);"|";r2%(0);"|";r2%(1);"|";r2%(2);"|";s%(0)',
        'END'), output: '58|64|139|154|140|320|14|19|24|320\r\n'},
    {name: 'matrix dot product stages self-aliasing and supports compound assignment', source: source(
        'DIM a%(1,1),b%(1,1),c%(1,1)',
        'a%()=1,2,3,4 : b%()=1,0,0,1 : c%()=10,10,10,10',
        'a%()=a%().a%() : c%()+=a%().b%()',
        'PRINT ;a%(0,0);"|";a%(0,1);"|";a%(1,0);"|";a%(1,1);"|";c%(0,0);"|";c%(1,1)',
        'END'), output: '7|10|15|22|17|32\r\n'},
    ...matrixDestinationCases
);

export function registerArrayExpressions({name, createSession, numericProfile, binary64Arithmetic = numericProfile === 'binary64'}) {
    for (const original of [...arrayExpressionCases, ...arrayExpressionErrors]
        .filter(fixture => numericProfile !== 'binary64' || !fixture.nativeOnly)) {
        const fixture = {...original, ...(binary64Arithmetic ? original.binary64 : {})};
        test(`compiler array expressions / ${name}: ${fixture.name}`, async t => {
            const session = createSession(); t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'array-expression.bas'});
            assert.equal(reference.status, fixture.line ? 'error' : 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output ?? 'before\r\n', 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected, 'Independent reference bytes');
            if (fixture.line) { assert.equal(reference.error.line, fixture.line); assert.equal(reference.error.code, fixture.code); }
            const result = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(result.status, fixture.line ? 1 : 0, result.stderr.toString());
            assert.deepEqual(result.stdout, expected, 'Compiled bytes');
            if (fixture.line) {
                assert.match(result.stderr.toString(), new RegExp(`BASIC line ${fixture.line}:`));
                if (fixture.diagnostic) assert.match(result.stderr.toString(), fixture.diagnostic);
            }
            else assert.equal(result.stderr.length, 0);
        });
    }
}
