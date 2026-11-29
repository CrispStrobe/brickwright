// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const definitions = `
200 DEF FNnumber
210 PRINT "number"
220 =1
300 DEF FNtext$
310 PRINT "text"
320 ="abc"
400 DEF FNempty$
410 PRINT "empty"
420 =""
`;

export function registerCompilerStringArguments({name, createSession, numericProfile,
    saturatingIntegerConversions = false}) {
    const typeFailures = [
        'LEFT$(1,FNnumber)',
        'RIGHT$(1,FNnumber)',
        'MID$(1,FNnumber,FNnumber)',
        'MID$("abc","bad",FNnumber)',
        'STRING$("bad",FNtext$)',
        'INSTR(1,FNtext$)',
        'INSTR("abc",1,FNnumber)'
    ];
    for (const expression of typeFailures) {
        test(`string argument order / BBCSDL ${name}: ${expression}`, async t => {
            const source = `10 PRINT "before"\n\n120 PRINT ${expression}\n130 END\n${definitions}`;
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source, {filename: 'arguments.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, 6);
            assert.equal(reference.error.line, 3);
            assert.equal(reference.error.basicLine, 120);
            assert.deepEqual(Buffer.from(reference.output), Buffer.from('before\r\n'));
            const compiled = await execute(await build(await workspace(t), source, [], numericProfile));
            assert.equal(compiled.status, 1);
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.match(compiled.stderr.toString(), /^BASIC line 3: (?:type mismatch: string required|number required)\n$/);
        });
    }
    for (const expression of [
        'MID$("abc",1E100,FNnumber)',
        'MID$("abc",-1E100,FNnumber)',
        'STRING$(1E100,FNempty$)',
        'STRING$(-1E100,FNempty$)'
    ]) {
        test(`string argument conversion order / BBCSDL ${name}: ${expression}`, async t => {
            const source = `10 PRINT "before"\n\n120 PRINT ${expression}\n130 END\n${definitions}`;
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source, {filename: 'arguments.bas'});
            assert.equal(reference.status, saturatingIntegerConversions ? 'completed' : 'error',
                JSON.stringify(reference));
            const compiled = await execute(await build(await workspace(t), source, [], numericProfile));
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            if (saturatingIntegerConversions) {
                assert.equal(compiled.status, 0);
                assert.equal(compiled.stderr.length, 0);
            } else {
                assert.equal(reference.error.code, 20);
                assert.equal(reference.error.line, 3);
                assert.equal(reference.error.basicLine, 120);
                assert.deepEqual(Buffer.from(reference.output), Buffer.from('before\r\n'));
                assert.equal(compiled.status, 1);
                assert.match(compiled.stderr.toString(), /^BASIC line 3: number too big/);
            }
        });
    }
    for (const [expression, output] of [
        ['LEFT$(FNtext$,FNnumber)', 'text\r\nnumber\r\na\r\n'],
        ['RIGHT$(FNtext$,FNnumber)', 'text\r\nnumber\r\nc\r\n'],
        ['MID$(FNtext$,FNnumber,FNnumber)', 'text\r\nnumber\r\nnumber\r\na\r\n'],
        ['STRING$(FNnumber,FNtext$)', 'number\r\ntext\r\nabc\r\n'],
        ['STRING$(-1,FNtext$)', 'text\r\n\r\n'],
        ['INSTR(FNtext$,FNtext$,FNnumber)', 'text\r\ntext\r\nnumber\r\n         1\r\n']
    ]) {
        test(`valid string arguments execute once / BBCSDL ${name}: ${expression}`, async t => {
            const source = `10 PRINT ${expression}\n20 END\n${definitions}`;
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source, {filename: 'arguments.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(output));
            const compiled = await execute(await build(await workspace(t), source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
}
