// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';
const two = source('END', 'DEF PROCa', 'PRINT "a"', 'ENDPROC',
    'DEF PROCb', 'PRINT "b"', 'ENDPROC');

export const onProcedureCases = [
    ...[[1, 'a'], [2, 'b'], [2.9, 'b'], [4294967298, 'b'], [-4294967295, 'a']].map(([index, expected]) => ({
        name: `selector ${index} converts to a one-based signed32 index`,
        source: source(`ON ${index} PROCa,PROCb`, 'PRINT "after"') + two,
        output: `${expected}\r\nafter\r\n`
    })),
    ...[0, -1, 3, -2147483648, 2147483647].map(index => ({
        name: `out-of-range selector ${index} executes only its ELSE clause`,
        source: source(`ON ${index} PROCa,PROCb ELSE PRINT "fallback":PRINT "tail"`, 'PRINT "after"') + two,
        output: 'fallback\r\ntail\r\nafter\r\n'
    })),
    {name: 'a selected call skips the complete ELSE physical tail',
        source: source('ON 1 PROCa,PROCb ELSE PRINT "fallback":PRINT "tail"', 'PRINT "after"') + two,
        output: 'a\r\nafter\r\n'},
    {name: 'selected calls resume after a colon before any ELSE',
        source: source('ON 2 PROCa,PROCb:PRINT "tail"', 'PRINT "after"') + two,
        output: 'b\r\ntail\r\nafter\r\n'},
    {name: 'an empty ELSE resumes on the following physical line',
        source: source('ON 0 PROCa,PROCb ELSE', 'PRINT "after"') + two,
        output: 'after\r\n'},
    ...[[false, 0, 'fallback'], [false, 1, 'fallback'], [true, 0, 'fallback'], [true, 1, 'a']].map(([condition, index, expected]) => ({
        name: `inline IF ${condition} and ON ${index} share their physical ELSE`,
        source: source(`IF ${condition ? 'TRUE' : 'FALSE'} THEN ON ${index} PROCa,PROCb ELSE PRINT "fallback"`, 'PRINT "after"') + two,
        output: `${expected}\r\nafter\r\n`
    })),
    {name: 'an IF inside a fallback can transfer to the next physical ELSE',
        source: source('ON 0 PROCa,PROCb ELSE IF FALSE THEN PRINT "bad" ELSE PRINT "second"', 'PRINT "after"') + two,
        output: 'second\r\nafter\r\n'},
    {name: 'nested computed dispatches chain physical fallback clauses',
        source: source('ON 0 PROCa ELSE ON 0 PROCb ELSE PRINT "second"', 'PRINT "after"') + two,
        output: 'second\r\nafter\r\n'},
    {name: 'dispatch with ELSE works inside a block IF',
        source: source('IF TRUE THEN', 'ON 2 PROCa,PROCb ELSE PRINT "bad"', 'ENDIF', 'PRINT "after"') + two,
        output: 'b\r\nafter\r\n'},
    {name: 'selector and selected arguments evaluate once in order, ignoring commas inside strings',
        source: source('seen%=0', 'ON FNchoose PROCtake(FNarg(1),"left"),PROCtake(FNarg(2),"a,b"),PROCtake(FNarg(3),"right")',
            'PRINT ;seen%', 'END', 'DEF FNchoose', 'PRINT "select"', '=2',
            'DEF FNarg(n%)', 'seen%+=1', 'PRINT ;n%', '=n%*10',
            'DEF PROCtake(value%,word$)', 'PRINT word$;":";value%', 'ENDPROC'),
        output: 'select\r\n2\r\na,b:20\r\n1\r\n'},
    {name: 'unselected division failures and array lookups have no effects',
        source: source('ON 2 PROCtake(1 DIV 0),PROCtake(7),PROCtake(missing%(0))', 'END',
            'DEF PROCtake(n%)', 'PRINT ;n%', 'ENDPROC'), output: '7\r\n'},
    {name: 'selected scalar RETURN parameters retain staged copyback',
        source: source('a%=1:b%=2', 'ON 2 PROCchange(b%,a%),PROCchange(a%,b%)', 'PRINT ;a%;":";b%', 'END',
            'DEF PROCchange(RETURN b%,RETURN a%)', 'b%+=10:a%+=20', 'ENDPROC'), output: '11:22\r\n'},
    {name: 'selected array references mutate only the selected storage',
        source: source('DIM a%(0),b%(0)', 'a%()=1:b%()=2', 'ON 2 PROCchange(a%()),PROCchange(b%())',
            'PRINT ;a%(0);":";b%(0)', 'END', 'DEF PROCchange(values%())', 'values%(0)+=7', 'ENDPROC'),
        output: '1:9\r\n'},
    {name: 'LOCAL dynamic bindings survive selected nested procedure calls',
        source: source('value%=90', 'PROCouter', 'PRINT ;value%', 'END', 'DEF PROCouter',
            'LOCAL value%', 'value%=4', 'ON 2 PROCbad,PROCtouch', 'PRINT ;value%', 'ENDPROC',
            'DEF PROCbad', 'value%=0', 'ENDPROC', 'DEF PROCtouch', 'value%+=3', 'ENDPROC'),
        output: '7\r\n90\r\n'},
    {name: 'recursive dispatch keeps each selected invocation independent',
        source: source('PROCrecur(3)', 'END', 'DEF PROCrecur(n%)', 'PRINT ;n%',
            'ON (n%>0)+2 PROCnext(n%-1),PROCdone', 'ENDPROC', 'DEF PROCnext(m%)', 'PROCrecur(m%)', 'ENDPROC',
            'DEF PROCdone', 'PRINT "done"', 'ENDPROC'), output: '3\r\n2\r\n1\r\n0\r\ndone\r\n'},
    {name: 'fallback returns retain owned FN string results and LOCAL lifetimes',
        source: source('PRINT FNchoose$(0)', 'PRINT FNchoose$(1)', 'END', 'DEF FNchoose$(index%)',
            'LOCAL text$', 'text$="retained"', 'ON index% PROCshow ELSE =text$+" fallback"', '=text$+" selected"',
            'DEF PROCshow', 'PRINT "show"', 'ENDPROC'), output: 'retained fallback\r\nshow\r\nretained selected\r\n'},
    {name: 'fallback EXIT FOR preserves enclosing CASE string ownership',
        source: source('FOR i%=1 TO 3', 'CASE "owned" OF', 'WHEN "owned"',
            'ON 0 PROCnever ELSE EXIT FOR i%', 'OTHERWISE', 'PRINT "bad"', 'ENDCASE', 'NEXT',
            'PRINT ;i%', 'END', 'DEF PROCnever', 'PRINT "bad"', 'ENDPROC'), output: '1\r\n'},
    {name: 'selected calls can include nested function calls and strings containing parentheses',
        source: source('ON 2 PROCtake("unused"),PROCtake(FNword$("a,(b,c)"))', 'END',
            'DEF FNword$(value$)', '=value$+"!"', 'DEF PROCtake(value$)', 'PRINT value$', 'ENDPROC'),
        output: 'a,(b,c)!\r\n'},
];

export function registerCompilerOnProcedure({name, createSession, numericProfile, saturatingIntegerConversions = false}) {
    for (const fixture of onProcedureCases) {
        test(`compiler ON PROC / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'on-proc.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output, 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected);
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, expected);
            assert.equal(compiled.stderr.length, 0);
        });
    }
    for (const index of ['0', '-1', '3', '-2147483648', '2147483647']) {
        test(`compiler ON PROC / BBCSDL ${name}: selector ${index} reports ON range without ELSE`, async t => {
            const program = source('PRINT "before"', `ON ${index} PROCa,PROCb`, 'PRINT "bad"') + two;
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(program, {filename: 'on-range.bas'});
            assert.equal(reference.status, 'error');
            assert.equal(reference.error.code, 40);
            assert.equal(reference.error.line, 2);
            assert.deepEqual(Buffer.from(reference.output), Buffer.from('before\r\n'));
            const compiled = await execute(await build(await workspace(t), program, [], numericProfile));
            assert.equal(compiled.status, 1);
            assert.deepEqual(compiled.stdout, Buffer.from('before\r\n'));
            assert.equal(compiled.stderr.toString(), 'BASIC line 2: error 40: ON range\n');
        });
    }
    for (const [statement, code, message, prefix] of [
        ['ON "bad" PROCa,PROCb', 6, 'number required', ''],
        ['ON 1E100 PROCa,PROCb', saturatingIntegerConversions ? 40 : 20,
            saturatingIntegerConversions ? 'error 40: ON range' : 'number too big for integer conversion', ''],
        ['IF TRUE THEN ON 3 PROCa,PROCb:PRINT "bad" ELSE PRINT "not-reached"', 40, 'error 40: ON range', ''],
        ['ON 1 PROCtake("bad",FNmark),PROCtake(1,2)', 6, 'type mismatch: number required', '']
    ]) {
        test(`compiler ON PROC / BBCSDL ${name}: checked selection failure ${statement}`, async t => {
            const program = source('PRINT "before"', statement) + two +
                source('DEF PROCtake(x%,y%)', 'PRINT "bad"', 'ENDPROC', 'DEF FNmark', 'PRINT "bad"', '=1');
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(program, {filename: 'on-error.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, code);
            assert.equal(reference.error.line, 2);
            const expected = Buffer.from('before\r\n' + prefix);
            assert.deepEqual(Buffer.from(reference.output), expected);
            const compiled = await execute(await build(await workspace(t), program, [], numericProfile));
            assert.equal(compiled.status, 1);
            assert.deepEqual(compiled.stdout, expected);
            assert.equal(compiled.stderr.toString(), `BASIC line 2: ${message}\n`);
        });
    }
}
