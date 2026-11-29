// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

export const compilerOutputCases = [
    {name: 'WIDTH wraps printed text', source: 'WIDTH 5\nPRINT "12345678"\nEND\n', output: '12345\r\n678\r\n'},
    {name: 'raw VDU preserves PRINT comma count', source: 'PRINT "A";\nVDU 66\nPRINT ,"C"\nEND\n', output: 'AB         C\r\n'},
    {name: 'raw carriage return preserves PRINT comma count', source: 'PRINT "ABC";\nVDU 13\nPRINT ,"C"\nEND\n', output: 'ABC\r       C\r\n'},
    {name: 'graphics bytes bypass PRINT count and WIDTH', source: 'WIDTH 4\nPRINT "A";\nGCOL 1,65\nMOVE 65,66\nDRAW BY -3,4\nPLOT 69,100,200\nVDU 65,300;12|\nPRINT ,"C"\nEND\n'},
    {name: 'GCOL evaluates arguments before command output', source: 'GCOL FNarg(1),FNarg(2)\nEND\nDEF FNarg(n%)\nPRINT ;n%;\n=n%\n', output: '12\x12\x01\x02'},
    {name: 'MODE and PLOT evaluate arguments in order', source: 'MODE FNarg(7)\nPLOT FNarg(69),FNarg(100),FNarg(200)\nEND\nDEF FNarg(n%)\nPRINT ;n%;",";\n=n%\n'},
    {name: 'VDU retains optional commas and all trailing delimiters', source: 'VDU 65 66\nVDU 67,\nVDU 68;\nVDU 69|\nEND\n', output: 'ABCD\0E' + '\0'.repeat(9)},
    {name: 'PRINT control bytes retain BBCSDL count behavior', source: 'PRINT "A";CHR$(12);CHR$(14);\nPRINT ,"C"\nEND\n', output: 'A\x0c\x0e         C\r\n'},
    {name: 'COUNT and WIDTH reflect logical output state', source: 'PRINT ;COUNT;",";WIDTH\nWIDTH 5\nPRINT "12345678";\nPRINT ;COUNT;",";WIDTH\nEND\n', output: '0,0\r\n12345\r\n6783,\r\n5\r\n'},
    {name: 'COUNT can exceed 255', source: 'PRINT STRING$(260,"a");\nPRINT ;COUNT\nEND\n', output: 'a'.repeat(260) + '260\r\n'},
    {name: 'changing WIDTH does not retroactively wrap', source: 'PRINT "abcdef";\nWIDTH 3\nPRINT "ghi"\nEND\n', output: 'abcdefghi\r\n'},
    {name: 'WIDTH narrows integer expressions to eight bits', source: 'WIDTH 261.9\nPRINT "12345678"\nWIDTH -251\nPRINT "12345678"\nEND\n', output: '12345\r\n678\r\n12345\r\n678\r\n'},
    {name: 'CLS and MODE reset COUNT while CLG and OFF retain it', source: 'PRINT "AB";\nCLG\nOFF\nPRINT ;COUNT\nPRINT "AB";\nCLS\nPRINT ;COUNT\nPRINT "AB";\nMODE 7\nPRINT ;COUNT\nEND\n'},
    {name: 'WIDTH stops comma padding after a wrapped line', source: 'WIDTH 5\nPRINT "AB","C"\nEND\n', output: 'AB   \r\nC\r\n'},
    {name: 'PRINT trailing comma keeps its final newline', source: 'PRINT "AB",\nPRINT "C"\nEND\n', output: 'AB        \r\nC\r\n'},
    {name: 'PRINT hex mode persists across adjacent values', source: 'PRINT ~10 11,12\nEND\n', output: '         A         B        12\r\n'},
    {name: 'PRINT hex mode permits strings', source: 'PRINT ~"hi" 15\nEND\n', output: 'hi         F\r\n'},
    {name: 'PRINT hex marker without a value', source: 'PRINT ~\nEND\n', output: '\r\n'},
    {name: 'PRINT newline retains hex mode', source: "PRINT ~10'11\nEND\n", output: '         A\r\n         B\r\n'},
    {name: 'PRINT semicolon and comma reset hex mode', source: 'PRINT ~10;11,12\nPRINT ;~10 11;12\nEND\n'},
    {name: 'nested PRINT does not change its caller hex mode', source: 'PRINT ~10 FNnested 12\nEND\nDEF FNnested\nPRINT ;15;\n=11\n'},
];

const invalidOutputCases = [
    {name: 'empty VDU', source: 'VDU', code: 'unsupported-syntax'},
    {name: 'excess GCOL arguments', source: 'GCOL 1,2,3', code: 'arity'},
    {name: 'comma following a VDU word separator', source: 'VDU 65;,66', code: 'unsupported-syntax'},
];

export function registerCompilerOutput({name, createSession, numericProfile}) {
    for (const fixture of compilerOutputCases) {
        test('compiler output / BBCSDL ' + name + ': ' + fixture.name, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'output.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            if (fixture.output !== undefined)
                assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
    for (const statement of ['VDU "bad"', 'MODE "bad"', 'GCOL 1,"bad"', 'PLOT 1,"bad",2', 'MOVE "bad",2', 'DRAW BY 1,"bad"']) {
        test('compiler output failure / BBCSDL ' + name + ': ' + statement, async t => {
            const source = 'PRINT "before"\n' + statement + '\nEND\n';
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source, {filename: 'output.bas'});
            assert.equal(reference.status, 'error');
            assert.equal(reference.error.line, 2);
            assert.deepEqual(Buffer.from(reference.output), Buffer.from('before\r\n'));
            const compiled = await execute(await build(await workspace(t), source, [], numericProfile));
            assert.notEqual(compiled.status, 0);
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.match(compiled.stderr.toString(), /^BASIC line 2: number required\n$/);
        });
    }
    for (const fixture of invalidOutputCases) {
        test('compiler output diagnostic / BBCSDL ' + name + ': ' + fixture.name, async t => {
            const source = '10 REM header\n120 ' + fixture.source + '\n130 END\n';
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source, {filename: 'output.bas'});
            assert.equal(reference.status, 'error');
            assert.equal(reference.error.line, 2);
            for (const target of ['native', 'pico', 'arduino-uno']) {
                assert.throws(() => compileSource(source, {target, filename: 'output.bas'}), error => {
                    assert.ok(error instanceof CompileError);
                    assert.equal(error.code, fixture.code);
                    assert.equal(error.line, 2);
                    assert.equal(error.basicLine, 120);
                    return true;
                });
            }
        });
    }
}
