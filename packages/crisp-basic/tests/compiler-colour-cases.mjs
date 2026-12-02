// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const markDefinition = 'DEF FNmark(n%)\nPRINT ;n%;\n=n%\n';
const bytes = values => Buffer.from(values);

// Anchors are BBCSDL's public VDU protocol, independently checked by executing
// the pinned interpreter. Both spellings must emit the identical protocol.
export const compilerColourCases = [
    {
        name: 'foreground and background text colours, including COLOR alias',
        source: 'COLOUR 2\nCOLOUR 130\nCOLOR 4\nEND\n',
        output: bytes([17, 2, 17, 130, 17, 4])
    },
    {
        name: 'colour keyword prefixes evaluate comparisons without assigning a variable',
        source: 'x=1\nCOLOURx=2\nCOLORx=2\nPRINT ;x\n' +
            'x=2\nCOLOURx=2\nCOLORx=2\nPRINT ;x\nEND\n',
        output: bytes([17, 0, 17, 0, 49, 13, 10, 17, 255, 17, 255, 50, 13, 10])
    },
    {
        name: 'logical palette mappings and RGB palette definitions',
        source: 'COLOUR 5,4\nCOLOR 3,17,128,255\nEND\n',
        output: bytes([19, 5, 4, 0, 0, 0, 19, 3, 16, 17, 128, 255])
    },
    {
        name: 'signed and fractional arguments truncate then narrow to bytes',
        source: 'COLOUR -1.9\nCOLOUR 257.9,258.9\nCOLOR -255.9,-1.9,512.9,-513.9\nEND\n',
        output: bytes([17, 255, 19, 1, 2, 0, 0, 0, 19, 1, 16, 255, 0, 255])
    },
    {
        name: 'integers beyond signed32 preserve their low byte',
        source: 'COLOUR 4294967297\nCOLOR -4294967297\nEND\n',
        output: bytes([17, 1, 17, 255])
    },
    {
        name: 'colour protocol bypasses PRINT count and WIDTH wrapping',
        source: 'WIDTH 4\nPRINT "A";\nCOLOUR 65\nCOLOUR 66,67\n' +
            'COLOUR 68,69,70,71\nPRINT ;COUNT\nEND\n',
        output: bytes([65, 17, 65, 19, 66, 67, 0, 0, 0, 19, 68, 16, 69, 70, 71, 49, 13, 10])
    },
    {
        name: 'single colour expression completes before command output',
        source: 'COLOUR FNmark(1)\nEND\n' + markDefinition,
        output: bytes([49, 17, 1])
    },
    {
        name: 'palette arguments evaluate left to right before command output',
        source: 'COLOR FNmark(1),FNmark(2)\nEND\n' + markDefinition,
        output: bytes([49, 50, 19, 1, 2, 0, 0, 0])
    },
    {
        name: 'RGB arguments evaluate once in order before command output',
        source: 'COLOUR FNmark(1),FNmark(2),FNmark(3),FNmark(4)\nEND\n' + markDefinition,
        output: bytes([49, 50, 51, 52, 19, 1, 16, 2, 3, 4])
    }
];

export function registerCompilerColour({name, createSession, numericProfile}) {
    for (const fixture of compilerColourCases) {
        test(`compiler colour / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'colour.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), fixture.output);
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, fixture.output);
            assert.equal(compiled.stderr.length, 0);
        });
    }

    for (const {statement, prefix, diagnostic = 'number required'} of [
        {statement: 'COLOURx=2', prefix: '', diagnostic: 'no such variable'},
        {statement: 'COLORx=2', prefix: '', diagnostic: 'no such variable'},
        {statement: 'COLOUR "bad"', prefix: ''},
        {statement: 'COLOR FNmark(1),"bad"', prefix: '1'},
        {statement: 'COLOUR "bad",FNmark(2),FNmark(3),FNmark(4)', prefix: ''},
        {statement: 'COLOUR FNmark(1),"bad",FNmark(3),FNmark(4)', prefix: '1'},
        {statement: 'COLOUR FNmark(1),FNmark(2),"bad",FNmark(4)', prefix: '12'},
        {statement: 'COLOUR FNmark(1),FNmark(2),FNmark(3),"bad"', prefix: '123'}
    ]) {
        test(`compiler colour failure / BBCSDL ${name}: ${statement}`, async t => {
            const source = `PRINT "before"\n${statement}\nEND\n` + markDefinition;
            const expected = Buffer.from('before\r\n' + prefix);
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source, {filename: 'colour-error.bas'});
            assert.equal(reference.status, 'error');
            assert.equal(reference.error.line, 2);
            assert.deepEqual(Buffer.from(reference.output), expected);
            const compiled = await execute(await build(await workspace(t), source, [], numericProfile));
            assert.notEqual(compiled.status, 0);
            assert.deepEqual(compiled.stdout, expected);
            assert.equal(compiled.stderr.toString(), `BASIC line 2: ${diagnostic}\n`);
        });
    }
}
