// SPDX-License-Identifier: BSD-3-Clause
// Original fixtures: compare independently generated C with the actual BBCSDL
// evaluator, including physical-line cursor movement at expression lookahead.
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {registerCompilerParity} from './compiler-parity-runner.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const slash = '\\';
const source = (...lines) => lines.join('\n') + '\n';

export const continuationFixtures = [
    {name: 'continued literal strings concatenate across three physical records', source: source(
        'message$="alpha"+' + slash,
        slash + '" beta"+' + slash,
        slash + '" gamma"',
        'PRINT message$', 'END')},
    {name: 'continued string functions keep evaluation order and results', source: source(
        's$=FNpiece("left")+' + slash,
        slash + 'FNpiece("middle")+' + slash,
        slash + 'FNpiece("right")',
        'PRINT s$', 'END', 'DEF FNpiece(s$)', 'PRINT "call:";s$', '=s$')},
    {name: 'continued arithmetic retains precedence and unary binding', source: source(
        'x%=2+' + slash,
        slash + '3*' + slash,
        slash + '(-4+5)^2',
        'PRINT ;x%', 'PRINT ;10-' + slash, slash + '-2', 'END')},
    {name: 'continued PRINT apostrophes follow completed function calls', source: source(
        'PRINT FNvalue(1)' + slash,
        slash + "'FNvalue(2)" + slash,
        slash + "'FNvalue(3)",
        'END', 'DEF FNvalue(n)=n')},
    {name: 'continued PRINT items retain width instead of merging numeric tokens', source: source(
        'PRINT 12' + slash, slash + '34', 'END')},
    {name: 'continued PRINT preserves separators and Latin-1 strings', source: source(
        'PRINT "£";' + slash,
        '  \t' + slash + '"é";' + slash,
        slash + '"ÿ"', 'END')},
    {name: 'continued function arguments retain left-to-right side effects', source: source(
        'PRINT ;FNjoin(FNargument(1),' + slash,
        slash + 'FNargument(2))',
        'END', 'DEF FNargument(n)', 'PRINT "arg:";n', '=n',
        'DEF FNjoin(a,b)=a*10+b')},
    {name: 'continued arguments may begin after an opening parenthesis', source: source(
        'PRINT ;FNsum(' + slash, slash + '7,' + slash, slash + '8)',
        'END', 'DEF FNsum(a,b)=a+b')},
    {name: 'continued array expressions retain multidimensional indexing', source: source(
        'DIM grid%(2,3)', 'grid%(2,3)=42',
        'PRINT ;grid%(1+' + slash, slash + '1,' + slash, slash + '3)', 'END')},
    {name: 'continued statements execute within ordinary structured loops', source: source(
        'FOR i%=1 TO 2',
        'x%=i%*' + slash, slash + '10+' + slash, slash + '1',
        'PRINT ;x%', 'NEXT', 'END')},
    {name: 'continued arithmetic inside a parenthesis closes on a later record', source: source(
        'PRINT ;(1+' + slash, slash + '2' + slash, slash + ')*3', 'END')},
    {name: 'literal backslashes remain data in strings REM and DATA', source: source(
        's$="C:' + slash + 'folder"+' + slash, slash + '"' + slash + 'file"',
        'PRINT s$', 'REM literal ' + slash + ' does not join a record',
        'READ t$:PRINT t$', 'END', 'DATA C:' + slash + 'data')},
    {name: 'numbered continuation records retain their source identities', source: source(
        '10 s$="first"+' + slash, '90 ' + slash + '"second"', '150 PRINT s$', '300 END')},
    {name: 'continued DIM declarations support multi-line arrays and structures', source: source(
        'DIM a%(2), ' + slash,
        slash + ' b%(3)',
        'DIM s{x%, ' + slash,
        slash + ' name$, ' + slash,
        slash + ' sub{k%, v$}}',
        'DIM items{(2) id%, ' + slash,
        slash + ' label$}',
        'a%(2)=11:b%(3)=22:s.x%=5:s.name$="ok":s.sub.k%=9:items{(2)}.label$="two"',
        'PRINT ;a%(2);"|";b%(3);"|";s.x%;"|";s.name$;"|";s.sub.k%;"|";items{(2)}.label$',
        'END')},
    {name: 'continued structure fields may begin after adjacent opening braces', source: source(
        'DIM item{' + slash, slash + 'value%, sub{' + slash, slash + 'name$}}',
        'item.value%=7:item.sub.name$="ok"', 'PRINT ;item.value%;":";item.sub.name$', 'END')}

];

export const structureDelimiterRefusals = [
    {name: 'top-level structure', source: source('10 DIM item' + slash, '90 ' + slash + '{value%}', '100 END'),
        markerLine: 1, markerBasicLine: 10, markerColumn: 10, referenceLine: 2},
    {name: 'nested structure', source: source('10 DIM item{sub' + slash, '90 ' + slash + '{value%}}', '100 END'),
        markerLine: 1, markerBasicLine: 10, markerColumn: 14, referenceLine: 2},
    {name: 'structure array', source: source('10 DIM item' + slash, '90 ' + slash + '{(1) value%}', '100 END'),
        markerLine: 1, markerBasicLine: 10, markerColumn: 10, referenceLine: 2},
    {name: 'prototype target', source: source('10 DIM proto{value%}', '20 DIM item' + slash,
        '90 ' + slash + '{}=proto{}', '100 END'),
        markerLine: 2, markerBasicLine: 20, markerColumn: 10, referenceLine: 3}
];

export const continuationErrors = [
    {name: 'division after a continued operand is attributed to that record', line: 3, source: source(
        'PRINT "before"', 'x%=1 DIV' + slash, slash + '0', 'END')},
    {name: 'DIV lookahead crosses a continuation before performing the operation', line: 3, source: source(
        'PRINT "before"', 'x%=1 DIV 0' + slash, slash + '+1', 'END')},
    {name: 'exponentiation fails before its subsequent continuation lookahead', line: 2, source: source(
        'PRINT "before"', 'x=0^-1' + slash, slash + '+1', 'END')},
    {name: 'a closing parenthesis keeps inner arithmetic before the continuation', line: 2, source: source(
        'PRINT "before"', 'x%=(1 DIV 0)' + slash, slash + '+1', 'END')},
    {name: 'an undefined leaf before continuation fails before lookahead', line: 2, source: source(
        'PRINT "before"', 'x%=missing%' + slash, slash + '+1', 'END')},
    {name: 'an undefined leaf after continuation uses the later record', line: 3, source: source(
        'PRINT "before"', 'x%=1+' + slash, slash + 'missing%', 'END')},
    {name: 'a failing complete builtin precedes following continuation lookahead', line: 2, source: source(
        'PRINT "before"', 'x=SQR(-1)' + slash, slash + '+1', 'END')},
    {name: 'a builtin with a continued argument fails on the argument record', line: 3, source: source(
        'PRINT "before"', 'x=SQR(' + slash, slash + '-1)', 'END')},
    {name: 'a builtin argument lookahead crosses the join before its closing parenthesis', line: 3, source: source(
        'PRINT "before"', 'x=SQR(-1' + slash, slash + ')', 'END')},
    {name: 'a continued FN call restores its caller line before later arithmetic', line: 3, source: source(
        'PRINT "before"', 'x=FNvalue(' + slash, slash + '2) DIV 0',
        'END', 'DEF FNvalue(n)=n')},
    {name: 'a function failure retains the function body source line', line: 5, source: source(
        'PRINT "before"', 'x=FNvalue(' + slash, slash + '2)',
        'END', 'DEF FNvalue(n)=1 DIV 0')},
    {name: 'a first FN argument fails before later continued arguments', line: 2, source: source(
        'PRINT "before"', 'x=FNvalue(missing%,' + slash, slash + '2)',
        'END', 'DEF FNvalue(a,b)=a+b')},
    {name: 'a later FN argument failure uses its continuation record', line: 3, source: source(
        'PRINT "before"', 'x=FNvalue(1,' + slash, slash + 'missing%)',
        'END', 'DEF FNvalue(a,b)=a+b')},
    {name: 'an earlier string argument type failure prevents later continued effects', line: 2, source: source(
        'PRINT "before"', 'x$=MID$(42,' + slash, slash + 'FNside)',
        'END', 'DEF FNside', 'PRINT "unexpected"', '=1')},
    {name: 'an earlier array bound failure prevents later continued effects', line: 3, source: source(
        'DIM a%(1,1)', 'PRINT "before"', 'x=a%(2,' + slash, slash + 'FNside)',
        'END', 'DEF FNside', 'PRINT "unexpected"', '=1')},
    {name: 'numbered runtime failures retain physical and BASIC line identities', line: 3, basicLine: 90, source: source(
        '10 PRINT "before"', '20 x%=1 DIV' + slash, '90 ' + slash + '0', '100 END')}
];

// These successful interpreter programs demonstrate why this increment keeps
// physical control records and unusual numeric spellings outside its contract.
const oracleRefusalBoundaries = [
    {name: 'false IF cannot see ELSE on a continuation record', output: 'after\r\n', source: source(
        'IF 0 THEN PRINT "yes";' + slash,
        slash + '"tail" ELSE PRINT "no"', 'PRINT "after"', 'END')},
    {name: 'THEN followed by a join is not physical end-of-line block syntax', output: 'yes\r\nafter\r\n', source: source(
        'IF 0 THEN ' + slash, slash, 'PRINT "yes"', 'ENDIF', 'PRINT "after"', 'END')},
    {name: 'REM followed by a final slash skips a following leading-slash record', output: 'after\r\n', source: source(
        'REM comment ' + slash, slash + 'PRINT "ignored"', 'PRINT "after"', 'END')},
    {name: 'an incomplete exponent before continuation is not a separate E variable', output: '3\r\n', source: source(
        'PRINT ;1E' + slash, slash + '+2', 'END')}
];

export function registerCompilerContinuation({name, createSession, numericProfile}) {
    registerCompilerParity({name: `${name} continuation`, createSession, numericProfile, fixtures: continuationFixtures});

    for (const fixture of structureDelimiterRefusals) {
        test(`continued DIM delimiter / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'continued-struct.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, 16);
            assert.equal(reference.error.line, fixture.referenceLine);
            assert.equal(reference.error.basicLine, 90);
            assert.equal(reference.output.length, 0);
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'continued-struct.bas'}),
                error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                    error.filename === 'continued-struct.bas' && error.line === fixture.markerLine &&
                    error.basicLine === fixture.markerBasicLine && error.column === fixture.markerColumn);
        });
    }

    for (const fixture of continuationErrors) {
        test(`independent continuation errors / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'continuation-error.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.line, fixture.line);
            if (fixture.basicLine) assert.equal(reference.error.basicLine, fixture.basicLine);
            assert.deepEqual(Buffer.from(reference.output), Buffer.from('before\r\n'));
            const directory = await workspace(t);
            const result = await execute(await build(directory, fixture.source, [], numericProfile));
            assert.equal(result.status, 1);
            assert.deepEqual(result.stdout, Buffer.from(reference.output));
            assert.match(result.stderr.toString(), new RegExp(`BASIC line ${fixture.line}:`));
        });
    }

    for (const fixture of oracleRefusalBoundaries) {
        test(`explicit continuation boundary / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source);
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output));
            assert.throws(() => compileSource(fixture.source, {filename: 'continuation-boundary.bas', numericProfile}),
                error => error instanceof CompileError && error.filename === 'continuation-boundary.bas');
        });
    }

    test(`${name}: unsupported continuation shapes retain source-position diagnostics`, () => {
        const cases = [
            source('x%=1+' + slash + ' ', slash + '2', 'END'),
            source('x%=1+' + slash + ' ignored text', slash + '2', 'END'),
            source('x%=1+' + slash, 'PRINT "missing marker"', 'END'),
            source('x%=1+', slash + '2', 'END'),
            source('x%=1+' + slash, '', slash + '2', 'END'),
            source('LET' + slash, slash + 'x%=7', 'END'),
            source('PRINT ;1E+' + slash, slash + '2', 'END'),
            source('PRINT ;1E-' + slash, slash + '2', 'END'),
            source('PRINT ;FNvalue' + slash, slash + '(3)', 'END', 'DEF FNvalue(n)=n'),
            source('DIM a%(1)', 'PRINT ;a%' + slash, slash + '(1)', 'END'),
            source('PRINT ;1<' + slash, slash + '=2', 'END'),
            source('x%=1', 'x%+' + slash, slash + '=2', 'END'),
            source('IF 1+' + slash, slash + '0 PRINT "yes"', 'END'),
            source('FOR i%=1 TO' + slash, slash + '2', 'NEXT', 'END'),
            source('WHILE 0+' + slash, slash + '0', 'ENDWHILE', 'END'),
            source('CASE 1+' + slash, slash + '0 OF', 'WHEN 1:PRINT "one"', 'ENDCASE', 'END'),
            source('END', 'DEF FNvalue(n)=' + slash, slash + 'n'),
            source('PRINT "unfinished' + slash, slash + 'string"', 'END')
        ];
        for (const code of cases) {
            assert.throws(() => compileSource(code, {filename: 'continuation-refusal.bas', numericProfile}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.filename, 'continuation-refusal.bas');
                assert.ok(Number.isInteger(error.line) && error.line > 0);
                assert.ok(Number.isInteger(error.column) && error.column > 0);
                assert.ok(Number.isInteger(error.basicLine) && error.basicLine > 0);
                return true;
            }, code);
        }
    });
}
