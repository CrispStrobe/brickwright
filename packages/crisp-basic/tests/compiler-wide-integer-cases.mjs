// SPDX-License-Identifier: BSD-3-Clause
// 64-bit integer (%%) storage on the binary64 routes, and the restored state
// of names that a PROC/FN parameter or LOCAL created. Each output anchor was
// observed in the pinned BBCSDL WASM reference and, unless a fixture is
// binary64Only, in the native console reference as well.
import assert from 'node:assert/strict';
import test from 'node:test';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';
// Errors are caught so both references complete with the same ERR/REPORT$.
const trapped = (...lines) => source('ON ERROR PRINT "E";ERR;" ";REPORT$:END', ...lines);

export const wideIntegerCases = [
    {id: 'storage-format', name: '%% stores exact int64 values and PRINT follows @%', source: source(
        'a%%=9223372036854775807:PRINT a%%:PRINT ;a%%',
        '@%=&1414:PRINT a%%:@%=10',
        'b%%=-9223372036854775807-1:PRINT ;b%%;" ";STR$(b%%)',
        'b%%=2147483648:@%=&01020A0A:PRINT b%%:@%=&00020A0A:PRINT b%%:@%=&20A:PRINT b%%',
        '@%=&01090A:PRINT 9223372036854775807:b%%=-12345678901:PRINT b%%', 'END'),
        output: '9.22337204E18\r\n9.22337204E18\r\n 9223372036854775807\r\n-9.22337204E18 -9.22337204E18\r\n' +
            '2147483648.0000000000\r\n2147483648.0000000000\r\n     2.1E9\r\n9.22337204E18 \r\n-1.23456789E10 \r\n'},
    {id: 'exact-above-2-53', name: '%% keeps integers above 2^53 exact until a real operation', source: source(
        '@%=&1414', 'c%%=2^53:c%%=c%%+1:PRINT c%%',
        'c%%=9007199254740993:PRINT c%%;" ";c%%+0;" ";c%%*1;" ";c%%/1',
        'd=c%%:d#=c%%:PRINT d;" ";d#;" ";d=c%%;" ";d#=c%%',
        'PRINT c%%=9007199254740992;" ";c%%>9007199254740992.0;" ";c%%<9007199254740994', 'END'),
        output: '    9007199254740993\r\n    9007199254740993 9007199254740993 9007199254740993 9007199254740992\r\n' +
            '    9007199254740993 9007199254740992 -1 -1\r\n                   0 0 -1\r\n'},
    {id: 'conversion', name: 'assignment truncates reals and widens %, & and # sources', source: source(
        '@%=&1414', 'd%%=1.9:PRINT d%%:d%%=-1.9:PRINT d%%',
        'a%=-1:b%%=a%:PRINT b%%:a&=255:b%%=a&:PRINT b%%:a#=2^62:b%%=a#:PRINT b%%',
        'b%%=2^63-1024:PRINT b%%:b%%=-2^63:PRINT b%%',
        'h%%=&7FFFFFFFFFFFFFFF:PRINT h%%:h%%=&FFFFFFFF:PRINT h%%:h%%=&FFFFFFFFFFFFFFFF:PRINT h%%',
        'q%%=TRUE:PRINT q%%:q%%=-0:PRINT q%%:q%%=0.0:PRINT q%%', 'END'),
        output: '                   1\r\n                  -1\r\n                  -1\r\n                 255\r\n' +
            ' 4611686018427387904\r\n 9223372036854774784\r\n-9223372036854775808\r\n                  -1\r\n' +
            '                  -1\r\n                  -1\r\n                  -1\r\n                   0\r\n                   0\r\n'},
    {id: 'arithmetic', name: 'int64 arithmetic stays exact and promotes overflow to binary64', source: source(
        '@%=&1414', 'a%%=9223372036854775807:b%%=-9223372036854775807-1',
        'PRINT a%%-1;" ";a%% DIV 3;" ";a%% MOD 1000;" ";a%%*2;" ";a%%+1',
        'PRINT -b%%;" ";ABS(b%%);" ";b%%-1;" ";b%% DIV 2;" ";b%% MOD 3',
        'c%%=2147483647:PRINT c%%+1;" ";c%%*2;" ";c%%*c%%',
        'd%%=-7:PRINT d%% DIV 2;d%% MOD 2;d%%/2', 'x%%=3:PRINT x%%^2;" ";SQR(x%%);" ";x%%*0.5',
        'PRINT 9223372036854775807=9223372036854775806+1;" ";SGN(b%%)', 'END'),
        output: ' 9223372036854775806 3074457345618258602 807 18446744073709551616 9223372036854775808\r\n' +
            ' 9223372036854775808 9223372036854775808 -9223372036854775808 -4611686018427387904 -2\r\n' +
            '          2147483648 4294967294 4611686014132420609\r\n                  -3-1-3.5\r\n' +
            '                   9 1.7320508075688771932 1.5\r\n                  -1 -1\r\n'},
    {id: 'minimum-mod-negative-one', name: 'INT64_MIN MOD -1 has zero remainder', source: source(
        'b%%=-9223372036854775807-1', 'PRINT "remainder=";b%% MOD -1', 'END'),
        output: 'remainder=0\r\n'},
    {id: 'bitwise', name: 'bitwise operators and shifts use the int64 operand', source: source(
        '@%=&1414', 'a%%=9223372036854775807:x%%=5',
        'PRINT a%% AND &FFFF;" ";a%% >> 4;" ";a%% << 1;" ";a%% EOR 1;" ";a%% OR 1;" ";NOT a%%',
        'PRINT TRUE AND x%%;" ";x%% EOR -1;" ";NOT x%%;" ";x%% OR &100000000',
        'b%%=TRUE:b%%=b%%<<63:PRINT b%%;" ";b%%>>1;" ";b%%>>>1', 'END'),
        output: '               65535 576460752303423487 -2 9223372036854775806 9223372036854775807 -9223372036854775808\r\n' +
            '                   5 -6 -6 5\r\n                   0 0 0\r\n'},
    {id: 'compound', name: 'compound assignments convert their result back to int64', source: source(
        '@%=&1414', 'x%%=5:x%%+=9223372036854775807-5:PRINT x%%:x%%-=1:PRINT x%%',
        'x%%=3:x%%*=2.5:PRINT x%%:x%%/=2:PRINT x%%:x%%=7:x%% DIV= 2:PRINT x%%:x%% MOD= 2:PRINT x%%',
        'x%%=2:x%%^=62:PRINT x%%', 'END'),
        output: ' 9223372036854775807\r\n 9223372036854775806\r\n                   7\r\n                   3\r\n' +
            '                   3\r\n                   1\r\n 4611686018427387904\r\n'},
    {id: 'narrowing', name: '%% values narrow to % with the checked 32-bit conversion', source: trapped(
        '@%=&1414', 'x%%=1234567:y%=x%%:PRINT y%', 'x%%=12345678912345:y%=x%%:PRINT y%', 'END'),
        output: '             1234567\r\nE20 Number too big\r\n'},
    {id: 'loops-data', name: 'FOR, REPEAT, READ, VAL and SWAP use %% storage', source: source(
        '@%=&1414', 'FOR i%%=9223372036854775800 TO 9223372036854775802:PRINT i%%:NEXT',
        'FOR i%%=-2 TO 2 STEP 1.5:PRINT i%%;:NEXT:PRINT',
        'i%%=5:REPEAT i%%-=2:PRINT i%%;:UNTIL i%%<0:PRINT',
        'READ r%%,s%%:PRINT r%%;s%%', 'r%%=VAL("9223372036854775807"):PRINT r%%',
        's%%=1:t%%=2:SWAP s%%,t%%:PRINT s%%;t%%', 'END', 'DATA 9223372036854775807,-5.5'),
        output: ' 9223372036854775800\r\n 9223372036854775801\r\n 9223372036854775802\r\n' +
            '                  -2                   0                   1\r\n' +
            '                   3                   1                  -1\r\n 9223372036854775807-5\r\n' +
            ' 9223372036854775807\r\n                   21\r\n'},
    {id: 'arrays', name: '%% arrays store, reduce and combine exact int64 elements', source: source(
        '@%=&1414', 'DIM a%%(3),m%%(1,1)', 'a%%(1)=9223372036854775807:a%%(2)=a%%(1)-1:PRINT a%%(1);" ";a%%(2);" ";a%%(0)',
        'm%%(1,1)=-5:PRINT m%%(1,1)', 'DIM b%%(2):b%%()=1,2,9223372036854775807:PRINT SUM(b%%());" ";b%%(0)+b%%(1)',
        'b%%()=5:b%%()=b%%()*3:PRINT b%%(1)', 'DIM r(2):r()=1.5:b%%()=r():PRINT b%%(0)',
        'b%%()=9007199254740993:PRINT b%%(2);" ";MOD(b%%())', 'END'),
        output: ' 9223372036854775807 9223372036854775806 0\r\n                  -5\r\n' +
            ' 9223372036854775808 3\r\n                  15\r\n                   1\r\n' +
            '    9007199254740993 15600926743107924\r\n'},
    {id: 'routines', name: '%% parameters, LOCAL, PRIVATE, RETURN and FN results', source: source(
        '@%=&1414', 'PROCp(9223372036854775806):PRINT FNf(4611686018427387904)', 'PROCl', 'PRINT FNg%%(3)',
        'x%%=1:PROCw(x%%):PRINT x%%', 'PRINT FNr(9223372036854775807);" ";FNd(9223372036854775807)',
        'PROCv:PROCv', 'END',
        'DEF PROCp(p%%):PRINT p%%+1:ENDPROC', 'DEF FNf(f%%)=f%%*2-1',
        'DEF PROCl:LOCAL l%%:l%%=7:PRINT l%%:ENDPROC',
        'DEF FNg%%(v%%):LOCAL w%%:w%%=v%%*3074457345618258602:=w%%+1',
        'DEF PROCw(RETURN q%%):q%%=q%%+9223372036854775805:ENDPROC',
        'DEF FNr(v)=v', 'DEF FNd(v#)=v#',
        'DEF PROCv:PRIVATE z%%:z%%+=4611686018427387903:PRINT z%%:ENDPROC'),
        output: ' 9223372036854775807\r\n 9223372036854775808\r\n                   7\r\n 9223372036854775807\r\n' +
            ' 9223372036854775806\r\n 9223372036854775807 9223372036854775808\r\n 4611686018427387903\r\n 9223372036854775806\r\n'},
    {id: 'structures', name: '%% structure members, member arrays and structure arrays', source: source(
        '@%=&1414', 'DIM s{a%%,b#,c%}:s.a%%=-9223372036854775807-1:s.b#=s.a%%:s.c%=s.a%% AND &7FFFFFFF',
        'PRINT s.a%%;s.b#;s.c%', 'DIM t{(3)a%%}:t{(2)}.a%%=7:PRINT t{(2)}.a%%;t{(0)}.a%%',
        'DIM u{a%%(2)}:u.a%%(1)=9223372036854775807:PRINT u.a%%(1);" ";u.a%%(0)',
        'DIM p{x%%,y%%}:DIM q{}=p{}:q.x%%=9223372036854775807:p{}=q{}:PRINT p.x%%',
        'PROCs(p{}):PRINT p.x%%', 'DIM n{0%%}:n.0%%=9007199254740993:PRINT n.0%%', 'END',
        'DEF PROCs(r{}):r.x%%=-2:ENDPROC'),
        output: '-9223372036854775808-92233720368547758080\r\n                   70\r\n' +
            ' 9223372036854775807 0\r\n 9223372036854775807\r\n                  -2\r\n    9007199254740993\r\n'},
    {id: 'errors', name: 'trapped %% type and lookup errors keep the reference identity', source: trapped(
        'x%%=1:y=2:SWAP x%%,y', 'END'), output: 'E6 Type mismatch\r\n'}
];

// The WASM reference checks real-to-int64 conversions; the native AArch64
// reference saturates them, so these anchors are binary64 only.
export const wideIntegerBinary64Cases = [
    ['real-too-big', 'a%%=1E19'], ['negative-too-big', 'a%%=-9.3E18'], ['two-to-63', 'b%%=2^63'],
    ['increment-overflow', 'a%%=9223372036854775807:a%%+=1'], ['product-overflow', 'a%%=4294967296*4294967296'],
    ['power-overflow', 'x%%=2:x%%^=63'], ['multiply-assign', 'x%%=9223372036854775807:x%%*=2'],
    ['val-overflow', 'x%%=VAL("12345678901234567890")'], ['member-overflow', 'DIM s{a%%}:s.a%%=1E19'],
    ['array-overflow', 'DIM a%%(2),b%%(2):a%%()=4611686018427387904:b%%()=a%%()+a%%()'],
    ['parameter-overflow', 'PRINT FNa(2.5E19)\nEND\nDEF FNa(v%%)=v%%'],
    ['read-overflow', 'READ x%%\nDATA 1E19'],
    ['for-overflow', 'FOR i%%=9223372036854775806 TO 9223372036854775807:PRINT ;i%%:NEXT']
].map(([id, body]) => ({id, name: `binary64 %% overflow: ${id}`, source: trapped(body, 'END'),
    output: (id === 'for-overflow' ? '9.22337204E18\r\n9.22337204E18\r\n' : '') + 'E20 Number too big\r\n'}));

// A name created by formal discovery or LOCAL stays present after ENDPROC:
// scalars read back as 0 or "", while arrays and structures return to their
// undimensioned/undeclared state.
export const restoredBindingCases = [
    {id: 'parameters', name: 'previously undefined scalar formals restore to zero and empty', source: source(
        'PROCa(1,2,3,4,5,"s")', 'PRINT n;" ";i%;" ";w%%;" ";b&;" ";d#;" ";s$;"|"',
        'PRINT FNf(7);" ";fx', 'n+=1:i%+=1:w%%+=1:b&+=1:d#+=1:s$+="t":PRINT n;i%;w%%;b&;d#;s$', 'END',
        'DEF PROCa(n,i%,w%%,b&,d#,s$):PRINT n;i%;w%%;b&;d#;s$:ENDPROC', 'DEF FNf(fx)=fx*2'),
        output: '         12345s\r\n         0 0 0 0 0 |\r\n        14 0\r\n         11111t\r\n'},
    {id: 'locals', name: 'previously undefined LOCAL scalars restore to zero and empty', source: source(
        'PROCl', 'PRINT ln;" ";li%;" ";lw%%;" ";lb&;" ";ld#;" ";ls$;"|"', 'PRINT FNg;" ";gx$;"|"', 'END',
        'DEF PROCl:LOCAL ln,li%,lw%%,lb&,ld#,ls$:ln=1:li%=2:lw%%=3:lb&=4:ld#=5:ls$="x":ENDPROC',
        'DEF FNg:LOCAL gx$:gx$="q":=1'),
        output: '         0 0 0 0 0 |\r\n         1 |\r\n'},
    {id: 'formal-before-actual', name: 'formal discovery creates the name before its actual is evaluated', source: source(
        'PROCp(x):PRINT x', 'PROCq(y$+"a"):PRINT y$;"|"', 'PROCr(z%%+1):PRINT z%%', 'END',
        'DEF PROCp(x):PRINT x:ENDPROC', 'DEF PROCq(y$):PRINT y$:ENDPROC', 'DEF PROCr(z%%):PRINT z%%:ENDPROC'),
        output: '         0\r\n         0\r\na\r\n|\r\n         1\r\n         0\r\n'},
    {id: 'error-unwind', name: 'ON ERROR LOCAL unwinding keeps restored formals present', source: source(
        'PROCe(3)', 'PRINT ev;" ";ex%', 'END',
        'DEF PROCe(ev):ON ERROR LOCAL PRINT "E";ERR:ENDPROC', 'LOCAL ex%:ex%=5:ERROR 1,"boom"', 'ENDPROC'),
        output: 'E1\r\n         0 5\r\n'},
    {id: 'arrays', name: 'LOCAL arrays restore to a present undimensioned name', source: source(
        'PROCl', 'ON ERROR PRINT ERR;" ";REPORT$:END', 'PRINT a(1)', 'END',
        'DEF PROCl:LOCAL a():DIM a(3):a(1)=2:ENDPROC'),
        output: '        14 Bad use of array\r\n'},
    {id: 'array-formals', name: 'array formals restore to a present undimensioned name', source: source(
        'DIM b%%(2):PROCp(b%%())', 'ON ERROR PRINT ERR;" ";REPORT$:END', 'PRINT a%%(1)', 'END',
        'DEF PROCp(a%%()):PRINT a%%(2):ENDPROC'),
        output: '         0\r\n        14 Bad use of array\r\n'},
    {id: 'structures', name: 'LOCAL and formal structures restore to an undeclared name', source: source(
        'PROCl', 'ON ERROR PRINT ERR;" ";REPORT$:END', 'DIM t{x}:t.x=4:PROCp(t{})', 'PRINT s.x', 'END',
        'DEF PROCl:LOCAL s{}:DIM s{x}:s.x=3:ENDPROC', 'DEF PROCp(s{}):PRINT s.x:ENDPROC'),
        output: '         4\r\n        26 No such variable\r\n'}
];

/** Compile each fixture with gcc and compare stdout with its fixed anchor and
 * the independent reference session (WASM for binary64, native otherwise). */
export function registerWideIntegerParity({name, createSession, numericProfile, fixtures, anchored = true}) {
    for (const fixture of fixtures) {
        test(`compiler %% and restored bindings / ${name}: ${fixture.id}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: `${fixture.id}.bas`});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const expected = Buffer.from(reference.output);
            if (anchored) assert.deepEqual(expected, Buffer.from(fixture.output, 'latin1'),
                'independent reference must match the fixed byte anchor');
            const result = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, expected);
            assert.equal(result.stderr.length, 0);
        });
    }
}
