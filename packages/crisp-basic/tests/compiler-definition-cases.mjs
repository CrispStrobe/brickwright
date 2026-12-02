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
        source: 'ERROR 201,FNmessage$\nDEF FNmessage$\n="from fn"\n', output: '', line: 1, code: 201}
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
