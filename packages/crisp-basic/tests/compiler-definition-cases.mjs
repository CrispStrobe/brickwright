// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

// Original cases, with byte anchors observed independently in pinned BBCSDL.
export const definitionCases = [
    {id: 'first', name: 'a single-line FN before main code is skipped then callable',
        source: 'DEF FNsq(x%)=x%*x%\nPRINT ;FNsq(7)\nEND\n', output: '49\r\n'},
    {id: 'forward', name: 'a single-line FN between callers supports forward and backward calls',
        source: 'PRINT ;FNtwice(3)\nDEF FNtwice(x%)=x%*2\nPRINT ;FNtwice(5)\nEND\n', output: '6\r\n10\r\n'},
    {id: 'types', name: 'adjacent early definitions preserve actual numeric and string result types',
        source: 'DEF FNstr$(s$)=s$+"!"\nDEF FNother$=4\nPRINT FNstr$("a");FNother$\nEND\n', output: 'a!4\r\n'},
    {id: 'nested', name: 'early definitions can call a later single-line definition',
        source: 'DEF FNleft(x%)=FNright(x%)+1\nPRINT ;FNleft(3)\nDEF FNright(x%)=x%*2\nEND\n', output: '7\r\n'},
    {id: 'numbered', name: 'indented numbered single-line definitions retain discovery',
        source: '20   DEF FNvalue=8\n90 PRINT ;FNvalue\n100 END\n', output: '8\r\n'},
    {id: 'post-end', name: 'definitions after END retain the existing call behavior',
        source: 'PRINT ;FNvalue\nEND\nDEF FNvalue=8\n', output: '8\r\n'},
    {id: 'error-proc', name: 'unconditional ERROR terminates main before a multiline PROC',
        source: 'PRINT "before"\nERROR 200,"stopped"\nDEF PROCunused\nPRINT "never"\nENDPROC\n',
        output: 'before\r\n', line: 2, code: 200},
    {id: 'error-fn', name: 'an ERROR message can call a multiline FN defined after it',
        source: 'ERROR 201,FNmessage$\nDEF FNmessage$\n="from fn"\n', output: '', line: 1, code: 201},
    {id: 'inline-guard-shared-tail', name: 'a final ELSE IF can fall through to the next FN shared records',
        source: ['FOR k%=0 TO 2:PRINT ;FNpick(k%):NEXT', 'PRINT ;FNnext(4)', 'END',
            'DEF FNpick(n%) IF n%=1 THEN =11 ELSE IF n%=2 THEN =22',
            'DEF FNnext(n%): n%+=100', '=n%+7', ''].join('\n'),
        output: '7\r\n11\r\n22\r\n111\r\n'},
    {id: 'inline-return-before-blank', name: 'a blank record and REM after exhaustive inline FN results stay unreachable',
        source: ['PRINT ;FNfirst(0);",";FNfirst(1);",";FNsecond(4)', 'END',
            'DEF FNfirst(n%) IF n% THEN =11 ELSE =22:', '', 'REM Between the definitions',
            'DEF FNsecond(n%)=n%+3', ''].join('\n'),
        output: '22,11,7\r\n'},
    {id: 'inline-return-side-entry', name: 'a numbered REM after exhaustive inline FN results can enter shared records',
        source: ['10 FOR k%=0 TO 2:PRINT ;FNfirst(k%):NEXT', '20 PRINT ;FNnext(4)', '30 END',
            '100 DEF FNfirst(n%)', '110 IF n%=2 THEN 140', '120 IF n%=1 THEN =11 ELSE =22',
            '140 REM Shared entry', '150 DEF FNnext(n%): n%+=100', '160 =n%+7', ''].join('\n'),
        output: '22\r\n11\r\n9\r\n111\r\n'},
    {id: 'inline-return-static-target', name: 'a jump before exhaustive results leaves later REM records unreachable',
        source: ['10 PRINT ;FNfirst(0);",";FNfirst(1)', '20 END', '100 DEF FNfirst(n%)',
            '110 IF n%=0 THEN GOTO 130', '120 n%=7', '130 IF n%=0 THEN =11 ELSE =n%',
            '140 REM No jump here', '150 DEF FNnext=88', ''].join('\n'),
        output: '11,7\r\n'},
    {id: 'inline-return-dynamic-entry', name: 'computed jumps can enter trailing REM records after inline results',
        source: ['10 FOR k%=0 TO 2:PRINT ;FNfirst(k%):NEXT', '20 END', '100 DEF FNfirst(n%)',
            '110 IF n%=2 THEN GOTO (n%*70)', '120 IF n%=1 THEN =11 ELSE =22',
            '140 REM Shared entry', '150 DEF FNnext(n%)', '160 =n%+7', ''].join('\n'),
        output: '22\r\n11\r\n9\r\n'}
];

export function registerCompilerDefinitions({name, createSession, numericProfile}) {
    for (const fixture of definitionCases) {
        test(`compiler definition / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'definition.bas'});
            assert.equal(reference.status, fixture.line ? 'error' : 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output, 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected, 'reference matches fixed observed bytes');
            if (fixture.line) {
                assert.equal(reference.error.line, fixture.line);
                assert.equal(reference.error.code, fixture.code);
            }
            const actual = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(actual.status, fixture.line ? 1 : 0, actual.stderr.toString());
            assert.deepEqual(actual.stdout, expected);
            if (fixture.line) assert.match(actual.stderr.toString(), new RegExp(`BASIC line ${fixture.line}:`));
            else assert.equal(actual.stderr.length, 0);
        });
    }
}
