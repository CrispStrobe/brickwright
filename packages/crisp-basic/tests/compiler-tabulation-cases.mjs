// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';
const mark = source('DEF FNmark(n%)', 'PRINT ;n%;', '=n%');

// Fixed bytes, independently checked against both pinned BBCSDL references.
// A final format item keeps CRLF; only a final semicolon suppresses it.
export const tabulationCases = [
    {name: 'SPC positive zero and negative counts', compact: true,
        source: source('PRINT "a";SPC(3);"b";SPC(0);"c";SPC(-3);"d"', 'END'),
        output: 'a   bcd\r\n'},
    {name: 'unparenthesized SPC consumes one primary', compact: true,
        source: source('n%=2', 'PRINT SPCn%+1', 'PRINT SPC(n%+1)', 'END'),
        output: '           1\r\n   \r\n'},
    {name: 'SPC without a trailing semicolon keeps the newline', compact: true,
        source: source('PRINT SPC(3)', 'PRINT "x"', 'END'), output: '   \r\nx\r\n'},
    {name: 'TAB without a trailing semicolon keeps the newline', compact: true,
        source: source('PRINT TAB(3)', 'PRINT "x"', 'END'), output: '   \r\nx\r\n'},
    {name: 'two-coordinate TAB without a semicolon keeps the newline', compact: true,
        source: source('PRINT TAB(3,4)', 'PRINT "x"', 'END'), output: '\x1f\x03\x04\r\nx\r\n'},
    {name: 'semicolons suppress newlines after every format item', compact: true,
        source: source('PRINT SPC(3);', 'PRINT TAB(5);', 'PRINT TAB(3,4);', 'PRINT "x"', 'END'),
        output: '     \x1f\x03\x04x\r\n'},
    {name: 'TAB uses current column and emits a newline only for a lower unsigned target', compact: true,
        source: source('PRINT "ab";TAB(2);"c";TAB(1);"d";TAB(4);"e"', 'END'),
        output: 'abc\r\n d  e\r\n'},
    {name: 'TAB zero and negative arguments retain unsigned column comparison', compact: true,
        source: source('PRINT TAB(-2147483648);"a";TAB(-1);"b";TAB(0);"c"', 'END'),
        output: 'ab\r\nc\r\n'},
    {name: 'TAB coordinate bytes do not update COUNT', compact: true,
        source: source('PRINT "abc";TAB(13,10);COUNT', 'END'), output: 'abc\x1f\r\n3\r\n'},
    {name: 'TAB coordinates narrow to bytes after signed32 conversion', compact: true,
        source: source('PRINT TAB(-1,258);COUNT', 'END'), output: '\x1f\xff\x020\r\n'},
    {name: 'SPC and TAB narrow wide integers to signed32',
        source: source('PRINT SPC(4294967299);"x"', 'PRINT TAB(-4294967293);"y"', 'END'),
        output: '   x\r\n   y\r\n'},
    {name: 'SPC and TAB truncate fractional arguments before formatting',
        source: source('PRINT SPC(2.9);TAB(4.9);TAB(-1.9,258.9);"x"', 'END'),
        output: '    \x1f\xff\x02x\r\n'},
    {name: 'SPC contributes to COUNT beyond sixteen-bit columns', compact: true,
        source: source('PRINT SPC(65538);COUNT', 'END'), output: ' '.repeat(65538) + '65538\r\n'},
    {name: 'TAB tracks columns beyond sixteen bits', compact: true,
        source: source('PRINT SPC(65536);TAB(65538);COUNT', 'END'),
        output: ' '.repeat(65538) + '65538\r\n'},
    {name: 'SPC obeys WIDTH wrapping',
        source: source('WIDTH 5', 'PRINT "ab";SPC(5);"!"', 'END'), output: 'ab   \r\n  !\r\n'},
    {name: 'TAB computes padding once when WIDTH wraps',
        source: source('WIDTH 5', 'PRINT "ab";TAB(12);"!"', 'END'), output: 'ab   \r\n     \r\n  !\r\n'},
    {name: 'TAB bytes bypass WIDTH and logical COUNT',
        source: source('WIDTH 4', 'PRINT "ab";TAB(65,66);COUNT;"!"', 'END'),
        output: 'ab\x1fAB2!\r\n\r\n'},
    {name: 'TAB observes PRINT control characters and ignores raw VDU output',
        source: source('PRINT "ab";', 'VDU 13,65', 'PRINT TAB(4);"x";CHR$(13);TAB(2);"y"', 'END'),
        output: 'ab\rA  x\r  y\r\n'},
    {name: 'SPC and TAB preserve active hexadecimal formatting and field width', compact: true,
        source: source('PRINT ~10 SPC(2) 11 TAB(30) 12', 'END'),
        output: '         A           B                 C\r\n'},
    {name: 'SPC and TAB preserve a semicolon-suppressed numeric field width', compact: true,
        source: source('PRINT ;~10 SPC(2) 11 TAB(8) 12', 'END'), output: 'A  B    C\r\n'},
    {name: 'formatting honors configured fields and separator resets',
        source: source('@%=5', 'PRINT ~10 SPC(2) 11 TAB(20) 12,13;14', 'END'),
        output: '    A      B            C   1314\r\n'},
    {name: 'TAB remains an ordinary scalar without its adjacent opening parenthesis', compact: true,
        source: source('TAB=17', 'PRINT ;TAB', 'END'), output: '17\r\n'},
    {name: 'SPC evaluates its argument once and preserves the caller format',
        source: source('PRINT ~10 SPC FNmark(2) 11', 'END') + mark,
        output: '         A2           B\r\n'},
    {name: 'TAB completes left-to-right argument effects before emitting cursor bytes',
        source: source('PRINT TAB(FNmark(5),FNmark(7));COUNT', 'END') + mark,
        output: '57\x1f\x05\x072\r\n'},
    {name: 'TAB reads COUNT after its argument side effects',
        source: source('PRINT TAB(FNmark(5));COUNT', 'END') + mark,
        output: '5    5\r\n'},
    {name: 'nested PRINT width is restored before the following numeric value',
        source: source('@%=5', 'PRINT SPC FNmark(2) 9', 'END') + mark,
        output: '2      9\r\n'},
    {name: 'paired PRINT continuations include format arguments', compact: true,
        source: source('PRINT SPC(1+\\', '\\2);TAB(5,\\', '\\6);COUNT', 'END'),
        output: '   \x1f\x05\x063\r\n'}
];

export const tabulationFailures = [
    {statement: 'PRINT SPC "bad"', prefix: '', diagnostic: 'number required'},
    {statement: 'PRINT TAB("bad",FNmark(2))', prefix: '', diagnostic: 'number required'},
    {statement: 'PRINT TAB(FNmark(1),"bad")', prefix: '1', diagnostic: 'number required'},
    {statement: 'PRINT SPC(1E100)', prefix: '', saturated: '\r\n', diagnostic: 'number too big for integer conversion'},
    {statement: 'PRINT TAB(1E100,FNmark(2))', prefix: '', saturated: '2\x1f\xff\x02\r\n', diagnostic: 'number too big for integer conversion'},
    {statement: 'PRINT TAB(FNmark(1),1E100)', prefix: '1', saturated: '1\x1f\x01\xff\r\n', diagnostic: 'number too big for integer conversion'},
];

export function registerCompilerTabulation({name, createSession, numericProfile, saturatingIntegerConversions = false}) {
    for (const fixture of tabulationCases) {
        test(`compiler tabulation / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'tabulation.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output, 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected);
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, expected);
            assert.equal(compiled.stderr.length, 0);
        });
    }
    for (const fixture of tabulationFailures) {
        test(`compiler tabulation error / BBCSDL ${name}: ${fixture.statement}`, async t => {
            const program = source('PRINT "before"', fixture.statement, 'END') + mark;
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(program, {filename: 'tabulation-error.bas'});
            const saturated = saturatingIntegerConversions && fixture.saturated !== undefined;
            assert.equal(reference.status, saturated ? 'completed' : 'error', JSON.stringify(reference));
            if (!saturated) assert.equal(reference.error.line, 2);
            const expected = Buffer.from('before\r\n' + (saturated ? fixture.saturated : fixture.prefix), 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected);
            const compiled = await execute(await build(await workspace(t), program, [], numericProfile));
            assert.equal(compiled.status, saturated ? 0 : 1);
            assert.deepEqual(compiled.stdout, expected);
            assert.equal(compiled.stderr.toString(), saturated ? '' : `BASIC line 2: ${fixture.diagnostic}\n`);
        });
    }
    for (const format of ['SPC(3)', 'TAB(3)', 'TAB(3,4)']) {
        test(`BBCSDL ${name}: INPUT ${format} remains an explicit compiler boundary`, async t => {
            const program = source(`INPUT ${format}a%`, 'PRINT ;a%', 'END');
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(program, {input: '4\n'});
            assert.equal(reference.status, 'completed');
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(
                (format.includes(',') ? '\x1f\x03\x04' : '   ') + '\r\n4\r\n'));
            assert.throws(() => compileSource(program, {numericProfile}), CompileError);
        });
    }
}
