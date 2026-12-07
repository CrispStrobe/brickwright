// SPDX-License-Identifier: BSD-3-Clause
// Original fixtures for the IDE control and record forms (inventory W7/W9):
// THEN; blocks and ELSE IF ... THEN; chains, ';' statements, IF guard chains
// before a block IF, DEF section markers, routine names with and without
// '(', shared PROC bodies, ON ERROR handlers that open a block IF, ON ERROR
// LOCAL at top level and ON ERROR LOCAL OFF, statements without separators,
// relative RESTORE, continued UNTIL and graphics operands, TRACE OFF, '=' in
// a PROC, main-program SWAP of a localized array, FN-led array initializers
// and slices whose RHS cannot write the target. Every expected byte string
// was observed in the pinned interpreters before the sources were compiled.
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const b = '\\';
const lines = (...items) => items.join('\n') + '\n';
const trap = 'ON ERROR PRINT "E";ERR;" ";REPORT$;" L";ERL : END';
const vdu = (...bytes) => String.fromCharCode(...bytes);

// compact: integer-only and free of ON ERROR/DEF, also run as portable C89.
// nativeOnly: the WASM reference refuses the form by sandbox design.
export const controlFormCases = [
    {
        id: 'else-if-then-semicolon', compact: true,
        name: 'ELSE IF ... THEN; chains share the enclosing ENDIF',
        source: lines('FOR i%=0 TO 3', 'IF i%=0 THEN', 'PRINT "zero"', 'ELSE IF i%=1 THEN;', 'PRINT "one"',
            'ELSE IF i%=2 THEN;', 'PRINT "two"', 'ELSE', 'PRINT "many"', 'ENDIF', 'PRINT "t";i%', 'NEXT'),
        output: 'zero\r\nt0\r\none\r\nt1\r\ntwo\r\nt2\r\nmany\r\nt3\r\n'
    },
    {
        id: 'elseif-guard-chain', compact: true,
        name: 'ELSEIF, a guard chain before THEN;, statements after the shared ENDIF and an own-ENDIF THEN;',
        source: lines('FOR i%=0 TO 3', 'IF i%=0 THEN', 'PRINT "zero"', 'ELSEIF i%=1 THEN;', 'PRINT "one"',
            'ELSE IF i% AND 2 IF i%=2 THEN;', 'PRINT "two"', 'ELSE', 'PRINT "many"', 'ENDIF : PRINT "after";',
            'PRINT "t";i%', 'NEXT', 'IF 1 THEN;', 'PRINT "own"', 'ENDIF'),
        output: 'zero\r\naftert0\r\none\r\naftert1\r\ntwo\r\naftert2\r\nmany\r\naftert3\r\nown\r\n'
    },
    {
        id: 'else-tail-then-semicolon', compact: true,
        name: 'a THEN; block later in an ELSE branch shares the ENDIF',
        source: lines('FOR k%=0 TO 2', 'IF k%=0 THEN', 'PRINT "z"', 'ELSE', 'PRINT "nz"', 'IF k%=1 THEN;',
            'PRINT "one"', 'ELSE', 'PRINT "two"', 'ENDIF', 'NEXT'),
        output: 'z\r\nnz\r\none\r\nnz\r\ntwo\r\n'
    },
    {
        id: 'then-semicolon-inline', compact: true,
        name: 'semicolons adjacent to THEN are skipped on both paths',
        source: lines('IF 1 THEN;;PRINT "a"', 'IF 0 THEN;PRINT "b" ELSE PRINT "c"', 'IF 1 THEN; ELSE PRINT "d"', 'PRINT "e"'),
        output: 'a\r\nc\r\ne\r\n'
    },
    {
        id: 'if-guard-block', compact: true,
        name: 'IF a IF b THEN: a failed first guard reaches the block ELSE',
        source: lines('FOR i%=0 TO 3', 'IF i% AND 1 IF i% AND 2 THEN', 'PRINT "both ";i%', 'ELSE', 'PRINT "else ";i%',
            'ENDIF', 'NEXT'),
        output: 'else 0\r\nelse 1\r\nelse 2\r\nboth 3\r\n'
    },
    {
        id: 'if-guard-block-no-else', compact: true,
        name: 'IF a IF b THEN without ELSE; statements after ENDIF run on every path',
        source: lines('FOR k%=0 TO 3', 'IF k% AND 1 IF k% AND 2 THEN', 'PRINT "both ";k%', 'ENDIF : PRINT "p";k%', 'NEXT'),
        output: 'p0\r\np1\r\np2\r\nboth 3\r\np3\r\n'
    },
    {
        id: 'semicolon-statement',
        name: 'a ; statement raises Syntax error when reached; guard statements precede a block',
        source: lines(trap, 'FOR i%=0 TO 3', 'IF i% AND 1 PRINT "x"; : IF i% AND 2 THEN', 'PRINT "both ";i%', 'ELSE',
            'PRINT "else ";i%', 'ENDIF : PRINT "post"', 'NEXT', ';"never"'),
        output: 'else 0\r\npost\r\nxelse 1\r\npost\r\nelse 2\r\npost\r\nxboth 3\r\npost\r\nE16 Syntax error L9\r\n'
    },
    {
        id: 'def-markers',
        name: 'DEF section markers are empty statements in the main program and in a PROC body',
        source: lines('PRINT "a"', 'DEF __marker__', 'PRINT "b"', 'PROCx', 'END', 'DEF __mid__', 'DEF PROCx', 'PRINT "x"',
            'DEF __in__ junk 1 2', 'PRINT "y"', 'ENDPROC'),
        output: 'a\r\nb\r\nx\r\ny\r\n'
    },
    {
        id: 'paren-names',
        name: 'FNa(x) and FNa are different routines',
        source: lines('PRINT FNa(1);FNa', 'END', 'DEF FNa(x)=x*10', 'DEF FNa=7'),
        output: '        107\r\n'
    },
    {
        id: 'shared-bodies',
        name: 'PROC bodies that run into the next DEF share its later records',
        source: lines(trap, 'debug%=3 : imm%=4', 'PROCimm : PROCprof : PROCdbg : PROCrun', 'PRINT "g ";debug%;" ";imm%',
            'PROCa(2) : PROCa', 'PROCxx(5,6,7) : PROCx(9)', 'END',
            'DEF PROCimm : LOCAL debug%, imm% : imm% = 1', 'DEF PROCprof : LOCAL debug%, imm% : debug% = 1',
            'DEF PROCdbg : LOCAL debug%, imm% : debug% = TRUE', 'DEF PROCrun : LOCAL debug%, imm%', 'LOCAL z%', 'z% = 5',
            'IF debug% THEN', 'PRINT "debug ";debug%;" imm ";imm%', 'ELSE', 'PRINT "plain imm ";imm%', 'ENDIF',
            'IF imm% ENDPROC', 'PRINT "tail ";z%', 'ENDPROC', 'DEF PROCa(D%)', 'PRINT "dark ";D%', 'IF D%>1 ENDPROC',
            'DEF PROCa', 'PRINT "light"', 'ENDPROC', 'DEF PROCxx(D%,X%,Y%)', 'DEF PROCx(D%) : LOCAL X%,Y% : X%=1',
            'PRINT D%;X%;Y%', 'ENDPROC'),
        output: 'plain imm 1\r\ndebug 1 imm 0\r\ntail 5\r\ndebug -1 imm 0\r\ntail 5\r\nplain imm 0\r\ntail 5\r\ng 3 4\r\n' +
            'dark 2\r\nlight\r\n         567\r\n         910\r\n'
    },
    {
        id: 'shared-body-error',
        name: 'an ON ERROR LOCAL on the DEF record traps an error in the shared records',
        source: lines(trap, 'm%=0', 'FOR k%=1 TO 3', 'PROCa(k%)', 'NEXT', 'PROCb', 'END',
            'DEF PROCa(n%) : LOCAL m% : m% = n% * 2 : ON ERROR LOCAL PRINT "trap ";ERR;" ";ERL;" m";m% : ENDPROC',
            'DEF PROCb', 'PRINT "shared ";m%', 'IF m% = 4 THEN x = 1/0', 'PRINT "after"', 'ENDPROC'),
        output: 'shared 2\r\nafter\r\nshared 4\r\ntrap 18 11 m4\r\nshared 6\r\nafter\r\nshared 0\r\nafter\r\n'
    },
    {
        id: 'handler-block-local',
        name: 'an ON ERROR LOCAL handler that opens a block IF: normal flow runs the first branch',
        source: lines('PROCt', 'PRINT "end"', 'END', 'DEF PROCt', 'PRINT "a"', 'ON ERROR LOCAL IF FALSE THEN', 'PRINT "b"',
            'x = 1/0', 'PRINT "c"', 'ENDIF : RESTORE ERROR', 'PRINT "d"', 'ENDPROC'),
        output: 'a\r\nb\r\nd\r\nend\r\n'
    },
    {
        id: 'handler-block-branches',
        name: 'a handler prefix, both branches and ON ERROR LOCAL OFF in a PROC',
        source: lines('PROCt', 'PRINT "end"', 'END', 'DEF PROCt', 'LOCAL n%', 'ON ERROR LOCAL OFF', 'PRINT "x"',
            'RESTORE ERROR', 'ON ERROR LOCAL PRINT "trap ";ERR : n%+=1 : IF n%<3 THEN', 'PRINT "body ";n%', 'x = 1/0',
            'ELSE', 'PRINT "else ";n%', 'ENDIF : RESTORE ERROR', 'PRINT "d"', 'ENDPROC'),
        output: 'x\r\nbody 0\r\ntrap 18\r\nbody 1\r\ntrap 18\r\nbody 2\r\ntrap 18\r\nelse 3\r\nd\r\nend\r\n'
    },
    {
        id: 'top-level-local-handlers',
        name: 'ON ERROR LOCAL IF FALSE THEN blocks in the main program (SDLIDE font checks)',
        source: lines('ON ERROR PRINT "outer ";ERR;" ";ERL : END', 'REM check', 'ON ERROR LOCAL IF FALSE THEN',
            'PRINT "try 1"', 'x = 1/0', 'PRINT "never"', 'ENDIF : RESTORE ERROR', 'ON ERROR LOCAL IF FALSE THEN',
            'PRINT "try 2"', 'ENDIF : RESTORE ERROR', 'PRINT "after"', 'y = 1/0'),
        output: 'try 1\r\ntry 2\r\nafter\r\nouter 18 12\r\n'
    },
    {
        id: 'top-level-local-off',
        name: 'ON ERROR LOCAL OFF and RESTORE ERROR in the main program (TouchIDE)',
        source: lines('ON ERROR PRINT "outer ";ERR;" ";ERL : END', 'PRINT "a"', 'ON ERROR LOCAL OFF', 'PRINT "b"',
            'RESTORE ERROR', 'PRINT "c"', 'x = 1/0'),
        output: 'a\r\nb\r\nc\r\nouter 18 7\r\n'
    },
    {
        id: 'on-error-on-error-off',
        name: 'ON ERROR ON ERROR OFF continues with a statement without a separator',
        source: lines('ON ERROR ON ERROR OFF PRINT "h ";ERR : PRINT "two" : END', 'PRINT "a"', 'x = 1/0'),
        output: 'a\r\nh 18\r\ntwo\r\n'
    },
    {
        id: 'no-separator', compact: false,
        name: 'statements without separators after assignments (TouchIDE 170 and 1066)',
        source: lines('dlevel% = 2 : I% = 0', 'FOR k%=1 TO 3', 'IF dlevel% dlevel% -= 1 cd$ = "up" + STR$dlevel% ELSE I% = 1',
            'PRINT dlevel%;" ";cd$;" ";I%', 'NEXT', 'file$ = "name(3).txt"', 'FOR k%=1 TO 2', 'I% = INSTR(file$, "(")',
            'IF I% P% = INSTR(file$, ")", I%) IF P% THEN', 'N% = VAL MID$(file$, I%+1)',
            'file$ = LEFT$(file$, I%-1) + MID$(file$, P%+1)', 'ELSE', 'PRINT "none"', 'ENDIF', 'PRINT file$;" ";N%', 'NEXT'),
        output: '         1 up1 0\r\n         0 up0 0\r\n         0 up0 1\r\nname.txt 3\r\nnone\r\nname.txt 3\r\n'
    },
    {
        id: 'relative-restore',
        name: 'RESTORE +n selects the first DATA at or after the n-th following record',
        source: lines('FOR k%=-1 TO 4', 'RESTORE +k%', 'READ a$', 'PRINT k%;" ";a$', 'NEXT', 'PROCx', 'END', 'DATA "first"',
            'DEF PROCx', 'RESTORE +1', 'READ b$ : PRINT b$', 'RESTORE + 2', 'READ b$ : PRINT b$', 'ENDPROC',
            'DATA "second"', 'DATA "third"'),
        output: '        -1 first\r\n         0 first\r\n         1 first\r\n         2 first\r\n         3 first\r\n' +
            '         4 first\r\nsecond\r\nsecond\r\n'
    },
    {
        id: 'relative-restore-out-of-data',
        name: 'RESTORE + past the last DATA record leaves READ out of data',
        source: lines('ON ERROR PRINT ERR;" ";REPORT$;" ";ERL : END', 'DATA 1', 'RESTORE +1', 'READ a', 'PRINT a'),
        output: '        42 Out of data 4\r\n'
    },
    {
        id: 'continued-operands',
        name: 'continued UNTIL, MOVE, RECTANGLE, CIRCLE and condition-only IF records',
        source: lines(trap, 'n%=0', 'REPEAT', 'n%+=1', 'PRINT n%', `UNTIL n% > 2 AND ${b}`, `${b}     n% < 10 AND ${b}`,
            `${b}     FNchk(n%)`, `MOVE 1, ${b}`, `${b}    FNv(2)`, `RECTANGLE FILL 1, 2, ${b}`, `${b}              3, 4`,
            `CIRCLE FILL 5, ${b}`, `${b} 6, 7`, 'DRAW 8, 9', `IF FNv(1) + ${b}`, `${b}  FNv(2)`, 'PRINT "x"',
            `RECTANGLE 1, 2, ${b}`, `${b}  3, 1/0`, 'END', 'DEF FNchk(x)', '= x >= 4', 'DEF FNv(x)', 'PRINT "v";x', '= x'),
        output: '         1\r\n         2\r\n         3\r\n         4\r\nv2\r\n' + vdu(25, 4, 1, 0, 2, 0, 25, 4, 1, 0, 2, 0,
            25, 97, 3, 0, 4, 0, 25, 4, 5, 0, 6, 0, 25, 153, 7, 0, 0, 0, 25, 5, 8, 0, 9, 0) + 'v1\r\nv2\r\nx\r\nE18 Division by zero L20\r\n'
    },
    {
        id: 'continued-until-error', compact: false,
        name: 'an error on a continued UNTIL record and in a function called there',
        source: lines(trap, 'REPEAT', `UNTIL 1 AND ${b}`, `${b} 1/0`),
        output: 'E18 Division by zero L4\r\n'
    },
    {
        id: 'continued-lookahead',
        name: 'operand lookahead joins before a comma on the next record',
        source: lines(trap, `MOVE 2^40 ${b}`, `${b} , 2`, 'n%=0', 'REPEAT n%+=1', `UNTIL n% ${b}`, `${b} > 2 : PRINT "d";n%`,
            'MOVE 1/0, 2'),
        output: vdu(25, 4, 0, 0, 2, 0) + 'd3\r\nE18 Division by zero L8\r\n'
    },
    {
        id: 'continued-condition-only',
        name: 'a continued IF without THEN or body only evaluates its condition',
        source: lines(trap, 'PRINT "a"', `IF FNv(1) + ${b}`, `${b}  FNv(2)`, 'PRINT "b"', `IF FNv(0) * ${b}`, `${b}  FNbad`,
            'END', 'DEF FNv(x)', 'PRINT "v";x', '=x', 'DEF FNbad', '=1/0'),
        output: 'a\r\nv1\r\nv2\r\nb\r\nv0\r\nE18 Division by zero L13\r\n'
    },
    {
        id: 'continued-condition-zero', compact: true,
        name: 'a false continued condition without a body (formerly the bare-empty-0 boundary)',
        source: lines('IF 0+' + b, b + '0', 'PRINT "tail"', 'END'),
        output: 'tail\r\n'
    },
    {
        id: 'trace-off', compact: true,
        name: 'TRACE OFF is an empty statement while tracing is never on',
        source: lines('PRINT "a" : TRACE OFF : PRINT "b"', 'TRACE OFF', 'PRINT "c"'),
        output: 'a\r\nb\r\nc\r\n'
    },
    {
        id: 'proc-result',
        name: '= in a PROC restores LOCALs and LOCAL handlers, then raises Not in a function',
        source: lines('ON ERROR PRINT "E";ERR;" ";REPORT$;" L";ERL;" a=";a;" b$=";b$ : END', 'a = 1 : b$ = "g"', 'PROCt(5)',
            'PRINT "no"', 'END', 'DEF PROCt(a)', 'LOCAL b$', 'b$ = "local"', 'ON ERROR LOCAL PRINT "local handler" : ENDPROC',
            'IF a = 5 THEN = FNv', 'PRINT "no2"', 'ENDPROC', 'DEF FNv', 'PRINT "v"', '= 3'),
        output: 'v\r\nE7 Not in a function L10 a=1 b$=g\r\n'
    },
    {
        id: 'main-swap-localized',
        name: 'the main program swaps arrays that a routine localizes',
        source: lines('DIM click%(2), Click%(1)', 'click%() = 1, 2, 3 : Click%() = 7, 8', 'FOR k% = 1 TO 2',
            'SWAP click%(), Click%()', 'PRINT DIM(click%(),1);" ";click%(0);" ";DIM(Click%(),1);" ";Click%(0)',
            'PROCt(click%())', 'PRINT DIM(click%(),1);" ";click%(0)', 'NEXT', 'END', 'DEF PROCt(a%())', 'LOCAL click%()',
            'DIM click%(5)', 'click%(0) = 99', 'PRINT "in ";DIM(click%(),1);" ";a%(0)', 'ENDPROC'),
        output: '         1 7 2 1\r\nin 5 7\r\n         1 7\r\n         2 1 1 7\r\nin 5 1\r\n         2 1\r\n'
    },
    {
        id: 'fn-initializer', nativeOnly: true,
        name: 'an FN-led array initializer inside a routine (the DEF scan has run)',
        source: lines('DIM a%(2), b$(1)', 'PROCp', 'PRINT a%(0);",";a%(1);",";a%(2)', 'PRINT b$(0);b$(1)', 'END', 'DEF PROCp',
            'a%() = FNf(5), 2, 3', 'b$() = FNs$, "y"', 'a%() = FNf(1)', 'PRINT a%(0);",";a%(1);",";a%(2)', 'a%() = -FNf(2), 7',
            'ENDPROC', 'DEF FNf(x)', 'PRINT "f";x', '=x*10', 'DEF FNs$', '="x"'),
        output: 'f5\r\nf1\r\n        10,10,10\r\nf2\r\n       -20,7,10\r\nxy\r\n'
    },
    {
        id: 'slice-other-string',
        name: 'a slice RHS that binds and writes only other strings (stringlib FN_upper)',
        source: lines('A$ = "hello world" : S% = 0', 'REPEAT', 'MID$(A$,S%+1,1) = FN_up(MID$(A$,S%+1,1))',
            'S% = INSTR(A$, " ", S%+1)', 'UNTIL S% = 0', 'PRINT A$', 'LEFT$(A$, 3) = FN_up("xyzw")', 'PRINT A$', 'END',
            'DEF FN_up(a$)', 'LOCAL i%, b$', 'FOR i% = 1 TO LEN(a$)', 'b$ += CHR$(ASC(MID$(a$,i%,1)) AND &DF)', 'NEXT',
            'a$ = b$', '= a$'),
        output: 'Hello World\r\nXYZlo World\r\n'
    }
];

// The reference stops with an untrapped error; the compiled program exits 1
// with the same BASIC line on stderr.
export const controlFormErrors = [
    {
        id: 'semicolon-untrapped', compact: true, name: 'an untrapped ; statement',
        source: lines('IF 1 THEN;;PRINT "a"', 'IF 0 THEN;PRINT "b" ELSE PRINT "c"', 'IF 1 THEN ;PRINT "d"'),
        output: 'a\r\nc\r\n', error: {code: 16, basicLine: 3}, stderr: 'BASIC line 3: Syntax error\n'
    },
    {
        id: 'local-off-untrapped', name: 'ON ERROR LOCAL OFF leaves the next error untrapped',
        source: lines('ON ERROR PRINT "outer ";ERR;" ";ERL : END', 'ON ERROR LOCAL OFF', 'PRINT "b"', 'y = 1/0'),
        output: 'b\r\n', error: {code: 18, basicLine: 4}, stderr: 'BASIC line 4: division by zero\n'
    },
    {
        id: 'local-off-proc-untrapped', name: 'ON ERROR LOCAL OFF in a PROC hides the caller handler',
        source: lines('ON ERROR PRINT "outer ";ERR;" ";ERL : END', 'PROCt', 'END', 'DEF PROCt', 'ON ERROR LOCAL OFF',
            'PRINT "b"', 'y = 1/0', 'ENDPROC'),
        output: 'b\r\n', error: {code: 18, basicLine: 7}, stderr: 'BASIC line 7: division by zero\n'
    },
    {
        id: 'proc-result-untrapped', name: 'an untrapped = in a PROC',
        source: lines('PROCt', 'END', 'DEF PROCt', '= 1', 'ENDPROC'),
        output: '', error: {code: 7, basicLine: 4}, stderr: 'BASIC line 4: Not in a function\n'
    }
];

// The reference completes (or errors) differently from the structured form;
// every route refuses these at the given coordinate.
export const controlFormRefusals = [
    {
        id: 'then-semicolon-own-endif-nested', code: 'unsupported-physical-if', line: 3, column: 10,
        name: 'a THEN; block with its own ENDIF inside another block: the outer ELSE search stops at that ENDIF',
        source: lines('FOR i%=0 TO 1', 'IF i% THEN', 'IF 1 THEN;', 'PRINT "in"', 'ENDIF', 'PRINT "y";i%', 'ENDIF', 'NEXT'),
        output: 'y0\r\nin\r\ny1\r\n'
    },
    {
        id: 'empty-def-parameters', code: 'syntax', line: 6, column: 10,
        name: 'an empty DEF parameter list',
        source: lines(trap, 'PROCa()', 'PRINT "back"', 'PROCa', 'END', 'DEF PROCa()', 'PRINT "in"', 'ENDPROC'),
        output: 'E16 Syntax error L2\r\n'
    },
    {
        id: 'paren-mismatch', code: 'arity', line: 4, column: 1,
        name: 'a call with parentheses to a routine defined without them',
        source: lines(trap, 'PROCa', 'PRINT "back"', 'PROCa()', 'END', 'DEF PROCa', 'PRINT "in"', 'ENDPROC'),
        output: 'in\r\nback\r\nE29 No such FN/PROC L4\r\n'
    },
    {
        id: 'main-fn-initializer', code: 'unsupported-array-initializer', line: 3, column: 8,
        name: 'an FN-led array initializer before any routine call (No such FN/PROC in the reference)',
        source: lines(trap, 'DIM a%(2)', 'a%() = FNg, 2, 3', 'PRINT a%(0)', 'END', 'DEF FNg', '=4'),
        output: 'E29 No such FN/PROC L3\r\n'
    },
    {
        id: 'slice-writes-target', code: 'reentrant-slice', line: 2, column: 16,
        name: 'a slice RHS that writes the target',
        source: lines('A$="abc"', 'MID$(A$,1,1) = FNw', 'PRINT A$', 'END', 'DEF FNw', 'A$="zzzz"', '="q"'),
        output: 'zzzz\r\n'
    }
];

const compiledError = async (fixture, numericProfile, t) => {
    const result = await execute(await build(await workspace(t), fixture.source,
        ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
    assert.equal(result.status, 1);
    assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'));
    assert.equal(result.stderr.toString(), fixture.stderr);
};

export function registerCompilerControlForms({name, createSession, numericProfile, native = false}) {
    for (const fixture of controlFormCases.filter(item => native || !item.nativeOnly)) {
        test(`control forms / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'control.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            const result = await execute(await build(await workspace(t), fixture.source,
                ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(result.stderr.length, 0);
        });
    }
    for (const fixture of controlFormErrors) {
        test(`control forms error / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'control-error.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, fixture.error.code);
            assert.equal(reference.error.basicLine, fixture.error.basicLine);
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            await compiledError(fixture, numericProfile, t);
        });
    }
    for (const fixture of controlFormRefusals) {
        test(`control forms boundary / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'control-refusal.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'control-refusal.bas'}),
                error => error instanceof CompileError && error.code === fixture.code);
        });
    }
}

export {compiledError};
