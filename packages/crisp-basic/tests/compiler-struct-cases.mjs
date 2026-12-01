// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';

export const structCases = [
    {
        name: 'scalar, string, nested sub-structure, and array members',
        source: [
            'DIM p{x%, s$, sub{a%, b$}, arr%(2)}',
            'p.x% = 7 : p.s$ = "hi" : p.sub.a% = 9 : p.sub.b$ = "ok" : p.arr%(1) = 42',
            'PRINT ;p.x%;"|";p.s$;"|";p.sub.a%;"|";p.sub.b$;"|";p.arr%(1)'
        ].join('\n') + '\n'
    },
    {
        name: 'prototype DIM zero-initializes and whole-struct copy deep-copies strings',
        source: [
            'DIM Proto{x%, s$}',
            'Proto.x% = 5 : Proto.s$ = "abc"',
            'DIM a{} = Proto{}',
            'PRINT ;a.x%;"|";a.s$',
            'a{} = Proto{}',
            'a.s$ += "!"',
            'PRINT ;a.x%;"|";a.s$;"|";Proto.s$'
        ].join('\n') + '\n'
    },
    {
        name: 'inline and prototype structure arrays including 2D arrays',
        source: [
            'DIM items{(2) k%, tag$}',
            'FOR i% = 0 TO 2',
            '  items{(i%)}.k% = i% * 10',
            '  items{(i%)}.tag$ = "t" + STR$(i%)',
            'NEXT',
            'items{(2)} = items{(0)}',
            'items{(2)}.tag$ = "modified"',
            'PRINT ;items{(0)}.k%;"|";items{(0)}.tag$;"|";items{(2)}.k%;"|";items{(2)}.tag$',
            'DIM Proto{v%, s$}',
            'DIM grid{(1, 1)} = Proto{}',
            'grid{(1, 0)}.v% = 77 : grid{(1, 0)}.s$ = "g"',
            'PRINT ;grid{(0, 0)}.v%;"|";grid{(1, 0)}.v%;"|";grid{(1, 0)}.s$'
        ].join('\n') + '\n'
    },
    {
        name: 'whole-structure SWAP and member SWAP',
        source: [
            'DIM a{x%, s$}, b{x%, s$}',
            'a.x% = 1 : a.s$ = "one" : b.x% = 2 : b.s$ = "two"',
            'SWAP a{}, b{}',
            'PRINT ;a.x%;"|";a.s$;"|";b.x%;"|";b.s$',
            'SWAP a.x%, b.x%',
            'PRINT ;a.x%;"|";b.x%'
        ].join('\n') + '\n'
    },
    {
        name: 'structure reference parameters with plain, nested, and array-element actuals',
        source: [
            'DIM a{x%, s$, sub{x%, s$}}',
            'a.x% = 10 : a.s$ = "init" : a.sub.x% = 20 : a.sub.s$ = "sub"',
            'PROCmut(a{})',
            'PROCmutSub(a{})',
            'DIM arr{(1) x%, s$}',
            'arr{(1)}.x% = 30 : arr{(1)}.s$ = "el"',
            'PROCmut(arr{(1)})',
            'PRINT ;a.x%;"|";a.s$;"|";a.sub.x%;"|";a.sub.s$;"|";arr{(1)}.x%;"|";arr{(1)}.s$',
            'END',
            'DEF PROCmut(p{})',
            'p.x% += 5 : p.s$ += "!"',
            'ENDPROC',
            'DEF PROCmutSub(p{})',
            'p.sub.x% += 7 : p.sub.s$ += "?"',
            'ENDPROC'
        ].join('\n') + '\n'
    },
    {
        name: 'LOCAL and PRIVATE structure bindings preserve caller and persistent state',
        source: [
            'DIM a{x%, s$}',
            'a.x% = 1 : a.s$ = "outer"',
            'PROCloc',
            'PRINT ;a.x%;"|";a.s$',
            'PROCpriv(1) : PROCpriv(2)',
            'PRINT ;a.x%;"|";a.s$',
            'END',
            'DEF PROCloc',
            'LOCAL a{}',
            'DIM a{x%, s$}',
            'a.x% = 99 : a.s$ = "inner"',
            'PRINT ;a.x%;"|";a.s$;"|";',
            'ENDPROC',
            'DEF PROCpriv(first%)',
            'PRIVATE a{}',
            'IF first% = 1 THEN DIM a{x%, s$} : a.x% = 50 : a.s$ = "p"',
            'a.x% += 1 : a.s$ += "+"',
            'PRINT ;a.x%;"|";a.s$',
            'ENDPROC'
        ].join('\n') + '\n'
    },
    {
        name: 'READ, slice assignment, FOR, and compound assignment on structure members',
        source: [
            'DATA 12, "hello"',
            'DIM r{n%, txt$}',
            'READ r.n%, r.txt$',
            'MID$(r.txt$, 2, 2) = "XY"',
            'r.n% += 8',
            'PRINT ;r.n%;"|";r.txt$'
        ].join('\n') + '\n'
    }
];

export function registerCompilerStructs({name, createSession, numericProfile = 'native-bbcsdl'}) {
    for (const fixture of structCases) {
        test(`compiler structs / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'struct.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
}
