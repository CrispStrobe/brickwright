// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource, parseCompilerSource} from '../src/compiler/index.mjs';
import {generateCompactC} from '../src/compiler/compact.mjs';
import {createNativeSession} from '../src/native-session.mjs';
import {buildCompactC, validateCompactArtifact} from '../src/compiler-compact-targets.mjs';
import {compactPlatform} from '../src/compiler/compact-platforms.mjs';

function compile(source, filename = 'compact.bas') {
    return generateCompactC({...parseCompilerSource(source, {filename}), target: 'compact-host'});
}

test('STC89C52RC stores runtime counters in direct RAM and preserves large physical line numbers', () => {
    const sourceAtLine = line => '\n'.repeat(line - 1) + '10 PRINT 1 DIV 0\n';
    for (const [line, type] of [[255, 'char'], [256, 'int'], [65536, 'long']]) {
        const {c} = generateCompactC({...parseCompilerSource(sourceAtLine(line)), target: 'stc89c52rc'});
        assert.ok(c.includes(`static __data unsigned ${type} cb_line;`));
        assert.ok(c.includes('static __data cb_uint cb_column;'));
        assert.ok(c.includes(`cb_line = ${line}UL;`));
    }
    assert.match(compile(sourceAtLine(256)).c, /static unsigned long cb_line;/);
});

async function execute(t, source) {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-compact-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const result = compile(source), filename = path.join(directory, 'program.c'), binary = path.join(directory, 'program');
    await writeFile(filename, result.c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c89', '-pedantic-errors', '-O2', '-fsanitize=undefined', '-fno-sanitize-recover=all', filename, '-o', binary],
        {encoding: 'utf8', timeout: 30000});
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(binary, [], {encoding: 'latin1', timeout: 10000});
    assert.equal(run.signal, null, run.stderr);
    assert.equal(run.stderr, '');
    return {...run, compiled: result};
}

test('compact C89 preserves post-test FOR, IF, WHILE, REPEAT, CASE and EXIT behavior', async t => {
    const run = await execute(t, `total%=0
FOR i%=1 TO 5
total%+=i%
NEXT
FOR j%=5 TO 1
PRINT ;j%;":";
NEXT
PRINT ;j%
WHILE total%>12
total%-=1
ENDWHILE
REPEAT
total%+=1
UNTIL total%=15
CASE total% OF
WHEN 0,1: PRINT "bad"
WHEN 15: PRINT "case"
OTHERWISE: PRINT "bad"
ENDCASE
FOR row%=1 TO 3
FOR col%=1 TO 3
IF row%=2 AND col%=2 EXIT FOR row%
NEXT
NEXT
IF row%=2 THEN
PRINT "block"
ELSE
PRINT "bad"
ENDIF
PRINT ;row%;":";col%;":";total%
END
`);
    assert.equal(run.status, 0);
    assert.equal(run.stdout, '5:6\r\ncase\r\nblock\r\n2:2:15\r\n');
    assert.equal(run.compiled.metadata.arithmetic, 'checked-signed32');
    assert.equal(run.compiled.metadata.dynamicAllocation, false);
    assert.doesNotMatch(run.compiled.c, /\b(?:malloc|calloc|realloc|double|int64_t)\b/);
});

test('static inclusive arrays retain values on repeat DIM and nested indexing is correct', async t => {
    const run = await execute(t, `DIM grid%(2,3)
grid%(2,3)=42
DIM grid%(2,3)
FOR n%=1 TO 2
DIM saved%(1)
saved%(1)+=n%
NEXT
PRINT ;grid%(2,3);":";saved%(1);":";grid%(0,0)
END
`);
    assert.equal(run.status, 0);
    assert.equal(run.stdout, '42:3:0\r\n');
});

test('an independent door-toggle program executes static arrays, NOT and inline IF', async t => {
    const run = await execute(t, `DIM state%(100)
FOR stride%=1 TO 100
FOR index%=stride% TO 100 STEP stride%
state%(index%)=NOT state%(index%)
NEXT
NEXT
FOR index%=1 TO 100
IF state%(index%) PRINT ;index%;",";
NEXT
PRINT
END
`);
    assert.equal(run.status, 0);
    assert.equal(run.stdout, '1,4,9,16,25,36,49,64,81,100,\r\n');
    assert.ok(run.compiled.metadata.staticVariableBytes < 512);
});

test('signed arithmetic, bit operators and integer builtins execute without C undefined behavior', async t => {
    const run = await execute(t, `a%=-17:b%=5
PRINT ;a% DIV b%;",";a% MOD b%;",";17 DIV -5;",";17 MOD -5
lowest%=-2147483648
PRINT ;lowest% MOD -1;",";lowest% DIV 1
PRINT ;ABS(-42);",";SGN(-42);",";INT(42);",";LEN("hello");",";ASC("A")
PRINT ;~(-1 >>> 1)
PRINT ;~(1 << 31)
PRINT ;(-8 >> 2);",";(NOT 0);",";(15 AND 6);",";(8 OR 3);",";(9 EOR 3)
END
`);
    assert.equal(run.status, 0);
    assert.equal(run.stdout, '-3,-2,-3,2\r\n0,-2.14748365E9\r\n42,-1,42,5,65\r\n7FFFFFFF\r\n80000000\r\n-2,-1,6,11,10\r\n');
});

test('PRINT retains nine significant digits, CRLF, semicolons, commas, bytes and hexadecimal', async t => {
    const run = await execute(t, `PRINT 1;2,3
PRINT ;2147483647;",";-2147483648;",";1000000000
PRINT ;1234567895;",";1234567885;",";-123456789
PRINT "A";CHR$(0)
END
`.replace('PRINT "A";CHR$(0)', 'PRINT "A";"£é"'));
    assert.equal(run.status, 0);
    assert.equal(run.stdout, '         12                  3\r\n2.14748365E9,-2.14748365E9,1E9\r\n1.2345679E9,1.23456788E9,-123456789\r\nA£é\r\n');
});

test('compact integer output matches the independently executing native BBC BASIC interpreter',
    {skip: !existsSync('.build/crispbasic-native') && 'native interpreter unavailable'}, async t => {
        let state = 6173;
        const lines = ['DIM a%(3)', 'a%(3)=42', 'DIM a%(3)', 'PRINT ;a%(3)',
            'PRINT 1;2,3', 'PRINT ;2147483647;",";-2147483648;",";1234567895;",";1234567885'];
        for (let index = 0; index < 20; index++) {
            state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
            const left = state % 2001 - 1000, right = (state >>> 12) % 255 + 1;
            lines.push(`a%=${left}:b%=${index % 2 ? -right : right}`);
            lines.push('PRINT ;a%+b%;",";a%-b%;",";a%*b%;",";a% DIV b%;",";a% MOD b%');
            lines.push('PRINT ;a% AND b%;",";a% OR b%;",";a% EOR b%;",";a% >> 2;",";a% >>> 2');
        }
        lines.push('END');
        const source = lines.join('\n') + '\n', run = await execute(t, source);
        assert.equal(run.status, 0);
        const session = createNativeSession({timeoutMs: 10000});
        t.after(() => session.dispose());
        const reference = await session.run(source);
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        assert.deepEqual(Buffer.from(run.stdout, 'latin1'), Buffer.from(reference.output));
    });

test('nested inline IF advances to the next ELSE clause without accidental fallthrough', async t => {
    const run = await execute(t, `IF 0 THEN IF 1 THEN PRINT "bad" ELSE PRINT "first" ELSE PRINT "bad"
IF 1 THEN IF 0 THEN PRINT "bad" ELSE PRINT "second" ELSE PRINT "bad"
IF 1 THEN IF 1 THEN PRINT "third" ELSE PRINT "bad" ELSE PRINT "bad"
END
`);
    assert.equal(run.status, 0);
    assert.equal(run.stdout, 'first\r\nsecond\r\nthird\r\n');
});

for (const expression of ['2147483647 + 1', '-2147483648 - 1', '50000 * 50000', '-2147483648 DIV -1', 'ABS(-2147483648)']) {
    test(`signed32 overflow is explicit for ${expression}`, async t => {
        const run = await execute(t, `x%=1\nPRINT ;${expression}\nEND\n`);
        assert.equal(run.status, 1);
        assert.match(run.stdout, /BASIC line 2: portable-integer overflow\r\n$/);
    });
}

for (const [source, message] of [
    ['PRINT ;7 DIV 0', 'division by zero'],
    ['PRINT ;7 MOD 0', 'division by zero'],
    ['DIM a%(3)\na%(4)=1', 'subscript out of range'],
    ['PRINT ;a%(0)\nDIM a%(1)', 'array not dimensioned'],
    ['PRINT ;1 << 32', 'shift count must be 0..31']
]) test(`compact runtime refuses ${message}`, async t => {
    const run = await execute(t, `${source}\nEND\n`);
    assert.equal(run.status, 1);
    assert.ok(run.stdout.includes(message), run.stdout);
});

for (const [source, code] of [
    ['PRINT 1.25', 'target-precision'],
    ['PRINT 1E2', 'target-precision'],
    ['PRINT 2147483648', 'target-precision'],
    ['PRINT 1/2', 'target-profile'],
    ['PRINT SQR(81)', 'target-profile'],
    ['s$="text"', 'target-profile'],
    ['x%%=1', 'target-profile'],
    ['DIM a%(8192)', 'target-capacity'],
    ['n%=4\nDIM a%(n%)', 'target-profile'],
    ['DIM a%(1)\nDIM a%(2)', 'target-profile'],
    ['INPUT x%', 'target-profile'],
    ['END\nDEF FNx=1', 'target-profile']
]) test(`compact profile emits a positioned diagnostic for ${source.split('\n')[0]}`, () => {
    assert.throws(() => compile(source, 'refusal.bas'), error => error.code === code && error.filename === 'refusal.bas' &&
        Number.isInteger(error.line) && error.line >= 1 && Number.isInteger(error.column) && error.column >= 1 &&
        error.diagnostics?.[0]?.code === code);
});

test('CrispLib CRC emission is opt-in and only includes the used binding', () => {
    const source = 'PRINT FNclcrc16(65535,49)\n';
    for (const [target, header] of [['native', 'rich'], ['compact-host', 'arguments']]) {
        assert.throws(() => compileSource(source, {target}), /undefined FNclcrc16|outside the compact/);
        const options = {target, allowCrispLibCRC16: true};
        assert.ok(compileSource(source, options).c.includes(`#include "bindings/basic/${header}.h"`));
        assert.doesNotMatch(compileSource('PRINT 1\n', options).c, /bindings\/basic|cl_basic_crc16/);
        assert.throws(() => compileSource('PRINT FNclcrc16(1)\n', options), /expects state and octet/);
        assert.throws(() => compileSource('END\nDEF FNclcrc16(s,b)=s\n', options), /supplied by CrispLib/);
    }
    assert.doesNotThrow(() => compileSource('PRINT FNclcrc16(1,2)\nEND\nDEF FNclcrc16(s,b)=s+b\n'));
});

test('indexed CrispLib search requires an explicit numeric binding', () => {
    const source = 'PRINT FNclsearchmid(0,7),FNclsearchstep(0,7,-32768,1)\n';
    for (const [target, header] of [['native', 'search-rich'], ['compact-host', 'search-arguments']]) {
        assert.throws(() => compileSource(source, {target}), /undefined FNclsearchmid|outside the compact/);
        const options = {target, allowCrispLibSearch: true};
        const emitted = compileSource(source, options).c;
        assert.ok(emitted.includes(`#include "bindings/basic/${header}.h"`));
        assert.ok(emitted.includes('cl_basic_search_step('));
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic/);
        assert.throws(() => compileSource('PRINT FNclsearchstep(1,2)\n', options), /expects 4 arguments/);
    }
});

test('CrispLib sort validates opt-in, scalar arity and duplicate definitions', () => {
    const source = 'PRINT FNclsortafter(32767,-32768)\n';
    for (const [target, header] of [['native', 'sort-rich'], ['compact-host', 'sort-arguments']]) {
        const options = {target, allowCrispLibSort: true};
        assert.throws(() => compileSource(source, {target}), /undefined FNclsortafter|outside the compact/);
        const emitted = compileSource(source, options).c;
        assert.ok(emitted.includes(`#include "bindings/basic/${header}.h"`));
        assert.ok(emitted.includes('cl_basic_sort_after('));
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic/);
        assert.throws(() => compileSource('PRINT FNclsortafter(1)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('END\nDEF FNclsortafter(a,b)=a>b\n', options), /supplied by CrispLib/);
    }
});

test('CrispLib PRNG is opt-in and accepts one explicit state', () => {
    for (const [target, header] of [['native', 'rich'], ['compact-host', 'arguments']]) {
        const options = {target, allowCrispLibPrng: true};
        const program = 'PRINT FNclprngnext(FNclprngnext(1))\n';
        assert.throws(() => compileSource(program, {target}), /undefined FNclprngnext|outside the compact/);
        assert.ok(compileSource(program, options).c.includes(`bindings/basic/prng-${header}.h`));
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic/);
        assert.throws(() => compileSource('PRINT FNclprngnext(1,2)\n', options), /expects one argument/);
        assert.throws(() => compileSource('END\nDEF FNclprngnext(a)=a\n', options), /supplied by CrispLib/);
    }
});

test('CrispLib hex pair is opt-in and checks the two digit codes', () => {
    for (const [target, header] of [['native', 'rich'], ['compact-host', 'arguments']]) {
        const options = {target, allowCrispLibHex: true};
        const source = 'PRINT FNclhexpair(70,102)\n';
        assert.throws(() => compileSource(source, {target}), /undefined FNclhexpair|outside the compact/);
        assert.ok(compileSource(source, options).c.includes(`bindings/basic/hex-${header}.h`));
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic\/hex/);
        assert.throws(() => compileSource('PRINT FNclhexpair(48)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('END\nDEF FNclhexpair(a,b)=0\n', options), /supplied by CrispLib/);
    }
});

test('CrispLib tokenization emits checked calls only for opted-in applications', () => {
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibJson: true};
        for (const fn of ['FNcljsonput', 'FNcljsontokens', 'FNcljsonfield']) {
            const source = 'PRINT ' + fn + '(0,12)\n';
            assert.throws(() => compileSource(source, {target}));
            assert.match(compileSource(source, options).c, /bindings\/(shared\/json-stage|basic\/json-rich)\.h/);
            assert.throws(() => compileSource('PRINT ' + fn + '(0)\n', options), /expects two arguments/);
            assert.throws(() => compileSource('END\nDEF ' + fn + '(a,b)=0\n', options), /supplied by CrispLib/);
        }
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/.*json/);
    }
});

test('the Spectrum adapter and ROM format are bound to the standalone Z80 target', async () => {
    const source = await readFile(new URL('../compiler-platforms/retro/zx-spectrum-rom.c', import.meta.url), 'utf8');
    assert.equal(compactPlatform('zx-spectrum-rom'), source);
    const rom = Buffer.alloc(0x4000, 0xff);
    rom.set([0xc3, 0x00, 0x02]);
    rom[0x200] = 0x76;
    assert.equal(validateCompactArtifact('zx-spectrum-rom', rom).resetVector, 0x200);
    assert.throws(() => validateCompactArtifact('zx-spectrum-rom', rom.subarray(0, -1)), /must cover/);
    rom[2] = 0x40;
    assert.throws(() => validateCompactArtifact('zx-spectrum-rom', rom), /outside ROM/);
    rom[2] = 0x02;
    rom[0x200] = 0xff;
    assert.throws(() => validateCompactArtifact('zx-spectrum-rom', rom), /padding/);
});

const sdcc = process.env.SDCC || 'sdcc';
test('SDCC links a Spectrum reset ROM for compact BASIC',
    {skip: spawnSync(sdcc, ['--version']).status !== 0 && 'SDCC unavailable'}, async t => {
        const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-spectrum-'));
        t.after(() => rm(directory, {recursive: true, force: true}));
        const target = 'zx-spectrum-rom';
        const source = 'PRINT "HELLO, SPECTRUM!"\nFOR I = 1 TO 5\nPRINT ;I\nNEXT I\nEND';
        const {c} = generateCompactC({...parseCompilerSource(source), target});
        const sourcePath = path.join(directory, 'program.c');
        const output = path.join(directory, 'program.bin');
        await writeFile(sourcePath, c);
        await buildCompactC({sourcePath, target, output, cc: sdcc});
        const result = validateCompactArtifact(target, await readFile(output));
        assert.equal(result.bytes, 0x4000);
        assert.equal(result.loadAddress, 0);
    });

test('CrispLib INI lookup emits checked calls only for opted-in applications', () => {
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibIni: true};
        for (const fn of ['FNcliniput', 'FNclinifield']) {
            const source = 'PRINT ' + fn + '(0,12)\n';
            assert.throws(() => compileSource(source, {target}));
            assert.match(compileSource(source, options).c, /bindings\/(shared\/ini-stage|basic\/ini-rich)\.h/);
            assert.throws(() => compileSource('PRINT ' + fn + '(0)\n', options), /expects two arguments/);
            assert.throws(() => compileSource('END\nDEF ' + fn + '(a,b)=0\n', options), /supplied by CrispLib/);
        }
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/.*ini/);
    }
});

test('CRC-8/SMBUS is opt-in and consumes two arguments', () => {
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibCRC8: true};
        const program = 'PRINT FNclcrc8(0,128)\n';
        assert.throws(() => compileSource(program, {target}));
        assert.match(compileSource(program, options).c, /cl_basic_crc8/);
        assert.throws(() => compileSource('PRINT FNclcrc8(1)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('END\nDEF FNclcrc8(a,b)=0\n', options), /supplied by CrispLib/);
        assert.doesNotMatch(compileSource('END\n', options).c, /crc8/);
    }
});

test('raw Q8 multiplication is opt-in and consumes two arguments', () => {
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibQ8: true};
        const program = 'PRINT FNclq8mul(384,-128)\n';
        assert.throws(() => compileSource(program, {target}));
        assert.match(compileSource(program, options).c, /cl_basic_q8_mul/);
        assert.throws(() => compileSource('PRINT FNclq8mul(1)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('END\nDEF FNclq8mul(a,b)=0\n', options), /supplied by CrispLib/);
        assert.doesNotMatch(compileSource('END\n', options).c, /q8/);
    }
});


test('CrispLib Base64 decoding emits checked calls only for opted-in applications', () => {
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibBase64: true};
        for (const fn of ['FNclb64put', 'FNclb64read']) {
            const source = 'PRINT ' + fn + '(0,12)\n';
            assert.throws(() => compileSource(source, {target}));
            assert.match(compileSource(source, options).c, /bindings\/(shared\/base64-stage|basic\/base64-rich)\.h/);
            assert.throws(() => compileSource('PRINT ' + fn + '(0)\n', options), /expects two arguments/);
            assert.throws(() => compileSource('END\nDEF ' + fn + '(a,b)=0\n', options), /supplied by CrispLib/);
        }
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/.*base64/);
    }
});
test('CrispLib Base64 encoding emits checked calls only for opted-in applications', () => {
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibBase64Encode: true};
        for (const fn of ['FNclb64eput', 'FNclb64eread']) {
            const source = 'PRINT ' + fn + '(0,12)\n';
            assert.throws(() => compileSource(source, {target}));
            assert.match(compileSource(source, options).c, /bindings\/(shared\/base64_encode-stage|basic\/base64_encode-rich)\.h/);
            assert.throws(() => compileSource('PRINT ' + fn + '(0)\n', options), /expects two arguments/);
            assert.throws(() => compileSource('END\nDEF ' + fn + '(a,b)=0\n', options), /supplied by CrispLib/);
        }
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/.*base64_encode/);
    }
});

test('CrispLib lowercase hexadecimal encoding emits checked calls only for opted-in applications', () => {
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibHexEncode: true};
        for (const fn of ['FNclhexeput', 'FNclhexeread']) {
            const source = 'PRINT ' + fn + '(0,12)\n';
            assert.throws(() => compileSource(source, {target}));
            assert.match(compileSource(source, options).c, /bindings\/(shared\/hex_encode-stage|basic\/hex_encode-rich)\.h/);
            assert.throws(() => compileSource('PRINT ' + fn + '(0)\n', options), /expects two arguments/);
            assert.throws(() => compileSource('END\nDEF ' + fn + '(a,b)=0\n', options), /supplied by CrispLib/);
        }
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/.*hex_encode/);
    }
});

test('Gregorian month lengths reserve the API only when selected', () => {
    const source = 'PRINT FNcldaysinmonth(2000,2)\n';
    const definition = 'DEF FNcldaysinmonth(y,m)=99\n';
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibCalendar: true};
        assert.throws(() => compileSource(source, {target}), /FNcldaysinmonth/);
        assert.match(compileSource(source, options).c, /cl_basic_days_in_month/);
        assert.throws(() => compileSource('PRINT FNcldaysinmonth(1)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('END\n' + definition, options), /supplied by CrispLib/);
        assert.doesNotMatch(compileSource('END\n', options).c, /calendar/);
    }
});

test('calendar date validation checks all three inputs and respects user-defined functions', () => {
    const source = 'PRINT FNcldatevalid(2000,2,29)\n';
    const definition = 'DEF FNcldatevalid(year,month,day)=7\n';
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibCalendar: true};
        assert.match(compileSource(source, options).c, /cl_basic_date_valid/);
        assert.throws(() => compileSource('PRINT FNcldatevalid(2000,2)\n', options), /expects three arguments/);
        assert.throws(() => compileSource('PRINT FNcldatevalid(2000,2,29,1)\n', options), /expects three arguments/);
        assert.throws(() => compileSource('END\n' + definition, options), /supplied by CrispLib/);
        assert.throws(() => compileSource(source, {target}), /FNcldatevalid/);
        if (target === 'native')
            assert.doesNotMatch(compileSource(source + 'END\n' + definition, {target}).c, /cl_basic_date_valid/);
    }
});

test('ceiling division is intrinsic only for opted-in programs that call it', () => {
    const source = 'PRINT FNclceildiv(84,30)\n';
    const definition = 'DEF FNclceildiv(a,b)=99\n';
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibCeildiv: true};
        assert.throws(() => compileSource(source, {target}), /FNclceildiv/);
        assert.match(compileSource(source, options).c, /cl_basic_ceildiv/);
        assert.throws(() => compileSource('PRINT FNclceildiv(1)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('PRINT FNclceildiv(1,2,3)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('END\n' + definition, options), /supplied by CrispLib/);
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic\/ceildiv/);
    }
    assert.doesNotMatch(compileSource(source + 'END\n' + definition).c, /cl_basic_ceildiv/);
});

test('GCD is intrinsic only for opted-in programs that call it', () => {
    const source = 'PRINT FNclgcd(84,30)\n';
    const definition = 'DEF FNclgcd(a,b)=99\n';
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibGcd: true};
        assert.throws(() => compileSource(source, {target}), /FNclgcd/);
        assert.match(compileSource(source, options).c, /cl_basic_gcd/);
        assert.throws(() => compileSource('PRINT FNclgcd(1)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('END\n' + definition, options), /supplied by CrispLib/);
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic\/gcd/);
    }
    assert.doesNotMatch(compileSource(source + 'END\n' + definition).c, /cl_basic_gcd/);
});

test('16-bit population count is intrinsic only for opted-in programs that call it', () => {
    const source = 'PRINT FNclpopcount16(84,30)\n';
    const definition = 'DEF FNclpopcount16(a,b)=99\n';
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibPopcount16: true};
        assert.throws(() => compileSource(source, {target}), /FNclpopcount16/);
        assert.match(compileSource(source, options).c, /cl_basic_popcount16/);
        assert.throws(() => compileSource('PRINT FNclpopcount16(1)\n', options), /expects two arguments/);
        assert.throws(() => compileSource('END\n' + definition, options), /supplied by CrispLib/);
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic\/popcount16/);
    }
    assert.doesNotMatch(compileSource(source + 'END\n' + definition).c, /cl_basic_popcount16/);
});

test('integer square root reserves only the opted-in function and requires one argument', () => {
    const source = 'PRINT FNclisqrt(81)\n';
    const definition = 'DEF FNclisqrt(n)=99\n';
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibIsqrt: true};
        assert.throws(() => compileSource(source, {target}), /FNclisqrt/);
        assert.match(compileSource(source, options).c, /cl_basic_isqrt/);
        assert.throws(() => compileSource('PRINT FNclisqrt(81,9)\n', options), /expects one argument/);
        assert.throws(() => compileSource('END\n' + definition, options), /supplied by CrispLib/);
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic\/isqrt/);
    }
    assert.doesNotMatch(compileSource(source + 'END\n' + definition).c, /cl_basic_isqrt/);
});

test('packed BCD decoding reserves only the opted-in function and requires one argument', () => {
    const source = 'PRINT FNclbcddecode(81)\n';
    const definition = 'DEF FNclbcddecode(n)=99\n';
    for (const target of ['native', 'compact-host']) {
        const options = {target, allowCrispLibBcdDecode: true};
        assert.throws(() => compileSource(source, {target}), /FNclbcddecode/);
        assert.match(compileSource(source, options).c, /cl_basic_bcd_decode/);
        assert.throws(() => compileSource('PRINT FNclbcddecode(81,9)\n', options), /expects one argument/);
        assert.throws(() => compileSource('END\n' + definition, options), /supplied by CrispLib/);
        assert.doesNotMatch(compileSource('END\n', options).c, /bindings\/basic\/bcd_decode/);
    }
    assert.doesNotMatch(compileSource(source + 'END\n' + definition).c, /cl_basic_bcd_decode/);
});

test('compact Circuit reporter requires opt-in and emits a checked provider call', () => {
    const source = '10 PRINT FNclcircuit(7,2,1,0,65537)\n';
    const options = {target: 'cpm8080', allowCrispLibCircuit: true};
    assert.throws(() => compileSource(source, {target: 'cpm8080'}), /unknown|no such|outside/i);
    assert.throws(() => compileSource(source, {allowCrispLibCircuit: true}), /portable-integer/);
    assert.throws(() => compileSource('10 PRINT FNclcircuit(7,2,1,0)\n', options), /five arguments/);
    const {c} = compileSource(source, options);
    assert.match(c, /#include "bindings\/basic\/circuit-arguments\.h"/);
    assert.match(c, /cl_basic_circuit\(\(\(cb_int\)7L\), .*\(\(cb_int\)65537L\)\)/);
    assert.doesNotMatch(compileSource('10 PRINT 1\n', options).c, /circuit-arguments/);
});

test('compact named Circuit bindings check signatures and preserve the portable ABI', () => {
    const circuitApi = {
        schemaVersion: 1,
        functions: {FNCircuitMotorBegin: 'iii', FNCircuitMotorCoast: 'i', FNCircuitOledText: 'iiis', FNCircuitOledShow: ''}
    };
    const options = {target: 'cpm8080', allowCrispLibCircuit: true, circuitApi};
    const source = [
        'motor% = FNCircuitMotorBegin(1, 2, 65537)',
        'PRINT FNCircuitMotorCoast(motor%)',
        'PRINT FNCircuitOledText(1, 2, 1, "A")',
        'PRINT FNCircuitOledShow',
        'END'
    ].join('\n');
    const {c} = compileSource(source, options);
    assert.match(c, /#include <crisp\/circuit_api\.h>/);
    assert.doesNotMatch(c, /circuit-arguments\.h/);
    assert.match(c, /> 32767L.*\? \(cb_int\)-1 : \(cb_int\)clmotorbegin\(/);
    assert.match(c, /clmotorcoast\(\(int\)/);
    assert.match(c, /cloledtext\(.*"\\101", 1\)/);
    assert.match(c, /cloledshow\(\)/);
    assert.throws(() => compileSource('PRINT FNCircuitMotorCoast', options), /expects 1 argument/);
    assert.throws(() => compileSource('PRINT FNCircuitOledText(1,2,1,message$)', options), /requires a text literal/);
    assert.throws(() => compileSource('END\nDEF FNCircuitOledShow=0', options), /supplied by CrispLib/);
    assert.throws(() => compileSource(source, {target: 'cpm8080', circuitApi}), /requires allowCrispLibCircuit/);
    assert.throws(() => compileSource(source, {...options, circuitApi: {
        schemaVersion: 1, functions: {'FNCircuitBad);': 'i'}
    }}), /Invalid CrispLib Circuit API signature/);
    assert.doesNotMatch(compileSource('PRINT 1', options).c, /circuit_api\.h/);
});
