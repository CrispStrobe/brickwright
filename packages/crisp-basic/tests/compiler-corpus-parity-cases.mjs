// SPDX-License-Identifier: BSD-3-Clause
// Differential parity and refusal regressions for real-world BBC BASIC corpus
// semantics, verified against both native and WASM BBCSDL references.
import assert from 'node:assert/strict';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {registerCompilerParity} from './compiler-parity-runner.mjs';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';

export function registerCompilerCorpusParity({
    name,
    createSession,
    numericProfile,
    saturatingIntegerConversions = false
}) {
    const testCase = (title, fn) => test(`${name}: ${title}`, fn);

    registerCompilerParity({
        name,
        createSession,
        numericProfile,
        fixtures: [
            {
                name: 'unassigned scalar getput and compound assignment operators',
                source: `x% += 5
y += 1.5
z# += 2.25
b& += 260
s$ += "hi"
u% = u% + 7
t$ = t$ + "ok"
fresh% += FNreadFresh
PRINT ;x%;"|";y;"|";z#;"|";b&;"|";s$;"|";u%;"|";t$;"|";fresh%
c% = 3 : c% ^= 3 : PRINT ;c%
m% = 15 : m% AND= 6 : m% OR= 16 : m% EOR= 3 : PRINT ;m%
d% = 29 : d% DIV = 6 : r% = 29 : r% MOD = 6 : PRINT ;d%;":";r%
END
DEF FNreadFresh
=fresh% + 11
`
            },
            {
                name: 'IF WHILE and UNTIL truncate fractional conditions via expri',
                source: `IF 0.5 THEN PRINT "bad1" ELSE PRINT "ok1"
IF -0.9 THEN PRINT "bad2" ELSE PRINT "ok2"
IF 1.1 THEN PRINT "ok3" ELSE PRINT "bad3"
IF -1.9 THEN
  PRINT "ok4"
ELSE
  PRINT "bad4"
ENDIF
IF 0.99 THEN
  PRINT "bad5"
ELSE
  PRINT "ok5"
ENDIF
w = 0.75
WHILE w
  PRINT "bad-while"
  w = 0
ENDWHILE
w = 2.5
n% = 0
WHILE w
  n% += 1
  w -= 1.0
ENDWHILE
u = 0.5
k% = 0
REPEAT
  k% += 1
  IF k% = 3 THEN u = -1.2
UNTIL u
PRINT ;n%;":";k%
END
`
            },
            {
                name: 'single-line IF chaining short-circuits to next ELSE on physical line',
                source: `FOR i% = 0 TO 1
  FOR j% = 0 TO 1
    a% = (i% = 1)
    b% = (j% = 1)
    y% = FALSE
    IF NOT FNa(a%) IF NOT FNb(b%) ELSE y% = TRUE
    PRINT ;y%
  NEXT
NEXT
IF 0 THEN IF 1 THEN PRINT "bad" ELSE PRINT "inner-01" ELSE PRINT "outer-01"
IF 1 THEN IF 0 THEN PRINT "bad" ELSE PRINT "inner-10" ELSE PRINT "outer-10"
IF 1 THEN IF 1 THEN PRINT "both-11" ELSE PRINT "inner-11" ELSE PRINT "outer-11"
IF 0 THEN PRINT "a" ELSE IF 1 THEN PRINT "b" ELSE PRINT "c"
IF 0 THEN PRINT "a" ELSE IF 0 THEN PRINT "b" ELSE PRINT "c"
IF 0 THEN ELSE PRINT "empty-then"
IF 1 : : PRINT "colon-yes" : : ELSE : PRINT "colon-no"
END
DEF FNa(v%)
PRINT "A";
=v%
DEF FNb(v%)
PRINT "B";
=v%
`
            },
            {
                name: 'PRINT adjacent string-unary boundary shift precedence and relational aliases',
                source: `PRINT "a"-1
PRINT "b"+"c"-2; "x"+CHR$(65)-42
PRINT "a"="a"-1
PRINT ("a"="a")-1
PRINT "a"="a" AND 1
PRINT 1 << 2 + 1; 32 >> 1 + 2; 1 << (3 + 2) MOD 4
PRINT 1 == 1; 1 == 2; 1 =< 2; 2 =< 2; 3 =< 2
PRINT 2 => 1; 2 => 2; 1 => 2; 1 >< 2; 2 >< 2
PRINT "cat" == "cat"; "ant" =< "bee"; "zoo" => "ant"; "a" >< "b"
r% = 2
CASE TRUE OF
  WHEN r% == 1 x% = 10
  WHEN r% == 2 x% = 20
  OTHERWISE x% = 30
ENDCASE
PRINT ;x%
END
`
            },
            {
                name: 'backtick identifiers digit-prefixed PROC/FN and inline DEF bodies',
                source: "a` = 42 : `b% = 8 : `s`$ = \"ok\"\n" +
                    "DIM `arr%(2) : `arr%(1) = 19\n" +
                    "PROC1(`b%) : PROC`step(3)\n" +
                    "PRINT ;a`;\":\";`arr%(1);\":\";`s`$;\":\";FN1(5);\":\";FN`fib(6)\n" +
                    "FOR i% = 0 TO 7 : PRINT ;FNf(i%);\",\";FNm(i%);\";\"; : NEXT : PRINT\n" +
                    "END\n" +
                    "DEF PROC1(v%) a` += v% : ENDPROC\n" +
                    "DEF PROC`step(v%) `arr%(1) += v% : ENDPROC\n" +
                    "DEF FN1(x%) IF x% = 5 = 55\n" +
                    "= 0\n" +
                    "DEF FN`fib(n%) IF n% <= 1 THEN = n% ELSE = FN`fib(n% - 1) + FN`fib(n% - 2)\n" +
                    "DEF FNf(n%) IF n% = 0 THEN = 1 ELSE = n% - FNm(FNf(n% - 1))\n" +
                    "DEF FNm(n%) IF n% = 0 THEN = 0 ELSE = n% - FNf(FNm(n% - 1))\n"
            },
            {
                name: 'EXIT FOR with optional outer control variable exits matching nested loop',
                source: `FOR row% = 1 TO 4
  FOR col% = 1 TO 4
    PRINT ;row%;",";col%;";"
    IF row% = 2 AND col% = 3 EXIT FOR row%
  NEXT
NEXT row%
PRINT "after-outer"
END
`
            },
            {
                name: 'raw VDU graphics byte sequences for ORIGIN PLOT FILL LINE CIRCLE ELLIPSE RECTANGLE',
                source: `ORIGIN 10, -2
MOVE BY -3, 4
DRAW BY 5, -6
PLOT 100, 200
PLOT BY -5, 6
PLOT 69, 7, 8
FILL 10, 20
FILL BY -3, 4
LINE 1, -2, 300, -400
CIRCLE 10, 20, 30
CIRCLE FILL -10, 20, 15
ELLIPSE 10, 20, 30, 40
ELLIPSE FILL -10, -20, 25, 35
RECTANGLE 10, 20, 30
RECTANGLE 10, 20, 30, 40
RECTANGLE FILL 10, 20, 30, 40
RECTANGLE 1, 2, 3, 4 TO 5, 6
RECTANGLE FILL 1, 2, 3 TO 5, 6
RECTANGLE SWAP 1, 2, 3, 4 TO -5, -6
PRINT "done"
END
`
            }
        ]
    });

    async function compareRuntimeError(t, source, expectedCode, stderrPattern, line = 2) {
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(source, {filename: 'parity-error.bas'});
        assert.equal(reference.status, 'error', JSON.stringify(reference));
        assert.equal(reference.error.code, expectedCode);
        assert.equal(reference.error.line, line);
        const compiled = await execute(await build(await workspace(t), source, [], numericProfile));
        assert.equal(compiled.status, 1);
        assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
        assert.match(compiled.stderr.toString(), new RegExp(`^BASIC line ${line}: ${stderrPattern}`));
    }

    for (const statement of [
        'IF "bad" THEN PRINT "unreachable"',
        'WHILE "bad"\nENDWHILE',
        'REPEAT\nUNTIL "bad"',
        'PRINT "a"+1',
        'PRINT "a"<<1',
        'CIRCLE FNemit(10), FNemit(20), "bad"'
    ]) {
        const errorLine = statement.startsWith('REPEAT') ? 3 : 2;
        testCase(`runtime type error matches BBCSDL output and line: ${statement.replace(/\n/g, ' / ')}`, async t => {
            const full = `PRINT "before"\n${statement}\nPRINT "after"\nEND\nDEF FNemit(v%)\nPRINT ;v%;":";\n=v%\n`;
            await compareRuntimeError(t, full, 6, '(?:type mismatch|number required)', errorLine);
        });
    }

    testCase('RECTANGLE ... TO emits source setup VDU packets before evaluating destination', async t => {
        const source = `PRINT "before"\nRECTANGLE 1, 2, 3, 4 TO FNemit(5), "bad"\nEND\nDEF FNemit(v%)\nPRINT "DEST";\n=v%\n`;
        await compareRuntimeError(t, source, 6, '(?:type mismatch|number required)', 2);
    });

    for (const statement of [
        'IF 1E100 THEN PRINT "sat"',
        'w = 1E100 : WHILE w : PRINT "sat" : w = 0 : ENDWHILE',
        'REPEAT : UNTIL 1E100 : PRINT "sat"'
    ]) {
        testCase(`condition integer range matches target BBCSDL profile: ${statement}`, async t => {
            const source = `10 PRINT "before"\n20 ${statement}\n30 PRINT "done"\n40 END\n`;
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source, {filename: 'cond-range.bas'});
            assert.equal(reference.status, saturatingIntegerConversions ? 'completed' : 'error', JSON.stringify(reference));
            const compiled = await execute(await build(await workspace(t), source, [], numericProfile));
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            if (saturatingIntegerConversions) {
                assert.equal(compiled.status, 0);
                assert.equal(compiled.stderr.length, 0);
            } else {
                assert.equal(reference.error.code, 20);
                assert.equal(reference.error.line, 2);
                assert.equal(compiled.status, 1);
                assert.match(compiled.stderr.toString(), /^BASIC line 2: number too big/);
            }
        });
    }

    testCase('compiler diagnoses non-chaining relops, invalid assignments, and graphics syntax errors', () => {
        for (const bad of [
            'PRINT 1 < 2 < 3',
            'PRINT 4 = 1 << 2',
            'x% = 1 == 2 == 3',
            'x% == 1',
            'TIME += 1',
            's$ -= "a"',
            's$ AND= "a"',
            'a$ = "a" - 1',
            'PRINT "a" * 2',
            'PRINT "a" << "b"',
            'RECTANGLE SWAP 1, 2, 3, 4',
            'ELLIPSE 1, 2, 3, 4, 5',
            'FOR i% = 1 TO 2 : EXIT FOR j% : NEXT',
            'CIRCLE = 1',
            'ORIGIN = 1',
            'RECTANGLE = 1',
            'FILL = 1',
            'ELLIPSE = 1'
        ]) {
            assert.throws(
                () => compileSource(`10 END\n200 ${bad}\n`, {filename: 'bad.bas'}),
                error => error instanceof CompileError && error.line === 2 && error.basicLine === 200,
                bad
            );
        }
    });
}
