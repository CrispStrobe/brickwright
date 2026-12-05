// SPDX-License-Identifier: BSD-3-Clause
// Original fixtures for physical-record joins. ELSE tails: every marker
// directly follows ELSE, so each later record begins a statement of that ELSE
// clause. WHEN lists: every marker precedes the WHEN's first colon. Every
// fixed byte output was observed in the locked interpreters before these
// sources were compiled; generated C never supplies its own expectation.
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const b = '\\';
const lines = (...items) => items.join('\n') + '\n';

const chain = (a, c) => ({
    id: `chain-${a}${c}`, name: `two IFs across three records, a=${a} c=${c}`, compact: true,
    source: lines(`a%=${a}:c%=${c}`, `IF a% PRINT "a" ELSE ${b}`, `${b} IF c% PRINT "c" ELSE ${b}`,
        `${b}  PRINT "d"`, 'PRINT "tail"', 'END'),
    output: (a ? 'a' : c ? 'c' : 'd') + '\r\ntail\r\n'
});

export const elseTailCases = [
    chain(0, 0), chain(0, 1), chain(1, 0), chain(1, 1),
    {
        id: 'true-skips-records', name: 'a completed THEN clause skips every continued record', compact: true,
        source: lines(`IF 1 THEN PRINT "a" ELSE ${b}`, `${b} PRINT "wrong"`, 'PRINT "tail"'),
        output: 'a\r\ntail\r\n'
    },
    {
        id: 'colon-body', name: 'the continued clause keeps colon statements and its own ELSE', compact: true,
        source: lines(`IF 0 PRINT "a" ELSE ${b}`, `${b} PRINT "b" : PRINT "c" ELSE PRINT "x"`, 'PRINT "tail"'),
        output: 'b\r\nc\r\ntail\r\n'
    },
    {
        id: 'four-records', name: 'a four-record selection inside FOR', compact: true,
        source: lines('FOR i%=0 TO 3', `IF i%=0 PRINT "zero" ELSE ${b}`, `${b} IF i%=1 PRINT "one" ELSE ${b}`,
            `${b} IF i%=2 PRINT "two" ELSE ${b}`, `${b} PRINT "many"`, 'NEXT'),
        output: 'zero\r\none\r\ntwo\r\nmany\r\n'
    },
    {
        id: 'quit', name: 'QUIT on the continued record', compact: true,
        source: lines('PRINT "q"', `IF 0 PRINT "a" ELSE ${b}`, `${b} IF 0 PRINT "b" ELSE QUIT`, 'PRINT "no"'),
        output: 'q\r\n'
    },
    {
        id: 'endproc', name: 'ENDPROC on the continued record',
        source: lines('PROCp', 'PRINT "back"', 'END', 'DEF PROCp', `IF 0 PRINT "a" ELSE ${b}`,
            `${b} PRINT "p" : ENDPROC`, 'PRINT "no"', 'ENDPROC'),
        output: 'p\r\nback\r\n'
    },
    {
        id: 'on-error-chain', name: 'a continued ON ERROR handler selects by ERR and reports ERL',
        source: lines('n%=0', `ON ERROR IF ERR=18 PRINT "div ";ERL ELSE ${b}`,
            `${b} IF ERR=6 PRINT "type ";ERL ELSE ${b}`, `${b} PRINT "other ";ERR;" ";ERL : END`,
            'n%+=1', 'IF n%=1 x=1/0', 'IF n%=2 x$=1', 'IF n%=3 ERROR 99, "boom"', 'PRINT "unreached"'),
        output: 'div 6\r\ntype 7\r\nother 99 8\r\n'
    },
    {
        id: 'erl-continued-record', name: 'an error on the continued record reports that record',
        source: lines('10 ON ERROR PRINT "E";ERR;" L";ERL : END', `20 IF 0 PRINT "a" ELSE ${b}`,
            `30 ${b} PRINT 1/0`, '40 PRINT "no"'),
        output: 'E18 L30\r\n'
    },
    {
        id: 'on-error-local-exit-repeat', name: 'a continued ON ERROR LOCAL handler leaves REPEAT',
        source: lines('PROCt', 'PRINT "after"', 'END', 'DEF PROCt', 'LOCAL n%', 'REPEAT',
            `ON ERROR LOCAL IF n%>=3 EXIT REPEAT ELSE ${b}`, `${b} PRINT "again ";n%`, 'n% += 1',
            'IF n%<9 ERROR 17, "esc"', 'UNTIL n%>9', 'PRINT "out ";n%', 'ENDPROC'),
        output: 'again 1\r\nagain 2\r\nout 3\r\nafter\r\n'
    },
    ...[1, 2, 3, 4].map(x => ({
        id: `when-num-${x}`, name: `a WHEN list joined after a comma, x=${x}`, compact: true,
        source: lines(`x%=${x}`, 'CASE x% OF', `WHEN 1, ${b}`, `${b}    2: PRINT "a"`, 'WHEN 3: PRINT "b"',
            'OTHERWISE PRINT "o"', 'ENDCASE', 'PRINT "tail"'),
        output: (x < 3 ? 'a' : x === 3 ? 'b' : 'o') + '\r\ntail\r\n'
    })),
    {
        id: 'when-three-records', name: 'a WHEN list across three records without a colon', compact: true,
        source: lines('FOR k%=1 TO 5', 'CASE k% OF', `WHEN 1, ${b}`, `${b} 2, ${b}`, `${b} 3`, 'PRINT "low"',
            'WHEN 4: PRINT "four"', 'ENDCASE', 'NEXT'),
        output: 'low\r\nlow\r\nlow\r\nfour\r\n'
    },
    {
        id: 'when-function-arguments', name: 'TouchIDE 646 shape: a join inside FN arguments, then AND NOT',
        source: lines('FOR k%=0 TO 2', 'CASE TRUE OF', `WHEN FNin(k%, ${b}`, `${b}          1) AND NOT k%=2:`,
            'PRINT "in ";k%', 'OTHERWISE', 'PRINT "out ";k%', 'ENDCASE', 'NEXT', 'END', 'DEF FNin(a%, b%) = a% = b%'),
        output: 'out 0\r\nout 1\r\nout 2\r\n'
    },
    {
        id: 'when-string', name: 'a joined string WHEN list',
        source: lines('FOR k%=0 TO 2', 'CASE MID$("xyz",k%+1,1) OF', `WHEN "x", ${b}`, `${b} "z": PRINT "xz"`,
            'OTHERWISE PRINT "y"', 'ENDCASE', 'NEXT'),
        output: 'xz\r\ny\r\nxz\r\n'
    },
    {
        id: 'when-erl', name: 'an error in the joined WHEN record reports that record',
        source: lines('10 ON ERROR PRINT "E";ERR;" L";ERL : END', '20 CASE 5 OF', `30 WHEN 1, ${b}`,
            `40 ${b} 1/0: PRINT "no"`, '50 ENDCASE'),
        output: 'E18 L40\r\n'
    },
    {
        id: 'when-rest-joined', name: 'after a match the joined rest of the list is still evaluated',
        source: lines('CASE 1 OF', `WHEN FNp(1), ${b}`, `${b} FNp(2): PRINT "m"`, 'ENDCASE', 'END',
            'DEF FNp(n%) PRINT "p";n% : =n%'),
        output: 'p1\r\np2\r\nm\r\n'
    },
    {
        id: 'when-rest-single', name: 'single record: the rest of a matched list is evaluated',
        source: lines('CASE 1 OF', 'WHEN FNp(1), FNp(2): PRINT "m"', 'ENDCASE', 'END', 'DEF FNp(n%) PRINT "p";n% : =n%'),
        output: 'p1\r\np2\r\nm\r\n'
    },
    {
        id: 'when-rest-uncompared', name: 'the rest of a matched string list is evaluated but never compared',
        source: lines('CASE "a" OF', 'WHEN FNs("a"), FNs("b"), 3: PRINT "m"', 'ENDCASE', 'END', 'DEF FNs(s$) PRINT "s";s$ : =s$'),
        output: 'sa\r\nsb\r\nm\r\n'
    },
    {
        id: 'when-rest-error', name: 'an error in the rest of a matched list is raised',
        source: lines('ON ERROR PRINT "E";ERR : END', 'x%=0', 'CASE 1 OF', 'WHEN 1, 1 DIV x%: PRINT "m"', 'ENDCASE'),
        output: 'E18\r\n'
    },
    {
        id: 'when-erl-single', name: 'an unjoined WHEN error reports the CASE line',
        source: lines('10 ON ERROR PRINT "E";ERR;" L";ERL : END', '20 CASE 5 OF', '30 WHEN 1, 1/0: PRINT "no"', '40 ENDCASE'),
        output: 'E18 L20\r\n'
    },
    {
        id: 'when-unmatched-side', name: 'an unmatched list evaluates every item',
        source: lines('CASE 9 OF', 'WHEN FNp(1), FNp(2): PRINT "m"', 'WHEN FNp(9), FNp(3): PRINT "n"', 'ENDCASE', 'END',
            'DEF FNp(n%) PRINT "p";n% : =n%'),
        output: 'p1\r\np2\r\np9\r\np3\r\nn\r\n'
    }
];

// Each source completes in the interpreter, but the compiler keeps an
// explicit refusal: the reference observes a different physical record.
export const elseTailOracleRefusals = [
    {
        id: 'final-record-then', code: 'unsupported-continuation', line: 1, column: 21,
        name: 'THEN ending the final record opens a block IF',
        source: lines(`IF 0 PRINT "a" ELSE ${b}`, `${b} IF 1 THEN`, 'PRINT "b"', 'ENDIF', 'PRINT "c"'),
        output: 'b\r\nc\r\n'
    },
    {
        id: 'gosub', code: 'unsupported-continuation', line: 1, column: 22,
        name: 'GOSUB in a continued clause',
        source: lines(`10 IF 0 PRINT "a" ELSE ${b}`, `20 ${b} GOSUB 100`, '30 PRINT "c"', '40 END',
            '100 PRINT "s"', '110 RETURN'),
        output: 's\r\nc\r\n'
    },
    {
        id: 'marker-after-body', code: 'unsupported-continuation', line: 1, column: 21,
        name: 'a join after a body: the reference ELSE scan never reaches the next record',
        source: lines(`IF 0 PRINT "a" ELSE ${b}`, `${b} IF 0 PRINT "b" ${b}`, `${b} ELSE PRINT "c"`, 'PRINT "d"'),
        output: 'd\r\n'
    },
    {
        id: 'when-body-join', code: 'unsupported-continuation', line: 2, column: 19,
        name: 'a WHEN body continued after its colon',
        source: lines('CASE 1 OF', `WHEN 1: PRINT "a";${b}`, `${b} "b"`, 'ENDCASE'),
        output: 'ab\r\n'
    },
    {
        id: 'dynamic-entry', runtime: 'BASIC line 1: unsupported-jump: cannot enter a continued ELSE clause\n',
        name: 'a computed GOTO into a continued record joins forward in the reference',
        source: lines('10 n%=30 : GOTO n%', `20 IF 0 PRINT "a" ELSE ${b}`, `30 ${b} IF 0 PRINT "b" ELSE ${b}`,
            `40 ${b} PRINT "c"`, '50 PRINT "d"'),
        output: 'c\r\nd\r\n'
    },
    {
        id: 'static-entry', code: 'unsupported-jump', line: 1, column: 7,
        name: 'a static GOTO into a continued record joins forward in the reference',
        source: lines('10 GOTO 30', `20 IF 0 PRINT "a" ELSE ${b}`, `30 ${b} IF 0 PRINT "b" ELSE ${b}`,
            `40 ${b} PRINT "c"`, '50 PRINT "d"'),
        output: 'c\r\nd\r\n'
    }
];

// The reference stops with an error here; the compiler refuses earlier.
export const recordJoinReferenceErrors = [
    {
        id: 'when-static-entry', code: 'unsupported-jump', line: 1, column: 7, error: {code: 55, basicLine: 50},
        name: 'a static GOTO into a joined WHEN record',
        source: lines('10 GOTO 40', '20 CASE 2 OF', `30 WHEN 1, ${b}`, `40 ${b} 2: PRINT "a"`, '50 ENDCASE', '60 PRINT "t"')
    },
    {
        id: 'when-dynamic-entry', runtime: 'BASIC line 1: unsupported-jump: cannot enter a continued WHEN list\n',
        error: {code: 55, basicLine: 50}, name: 'a computed GOTO into a joined WHEN record',
        source: lines('10 n%=40 : GOTO n%', '20 CASE 2 OF', `30 WHEN 1, ${b}`, `40 ${b} 2: PRINT "a"`, '50 ENDCASE', '60 PRINT "t"')
    }
];

export function registerCompilerRecordJoin({name, createSession, numericProfile}) {
    for (const fixture of elseTailCases) {
        test(`continued ELSE tail / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'else-tail.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            const result = await execute(await build(await workspace(t), fixture.source,
                ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(result.stderr.length, 0);
        });
    }
    for (const fixture of elseTailOracleRefusals) {
        test(`continued ELSE tail boundary / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'else-tail-refusal.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            if (fixture.runtime) return;
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'else-tail-refusal.bas'}),
                error => error instanceof CompileError && error.code === fixture.code);
        });
    }
    for (const fixture of recordJoinReferenceErrors) {
        test(`joined record entry / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'record-entry.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, fixture.error.code);
            assert.equal(reference.error.basicLine, fixture.error.basicLine);
            if (fixture.runtime) return;
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'record-entry.bas'}),
                error => error instanceof CompileError && error.code === fixture.code);
        });
    }
}
