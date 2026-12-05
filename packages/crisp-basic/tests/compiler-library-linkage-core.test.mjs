// SPDX-License-Identifier: BSD-3-Clause
// Static INSTALL linkage (P20-C4, inventory W2): resolution, precedence,
// refusals and the run-time INSTALL contract. The behaviours asserted here
// were observed in the native BBCSDL reference (tests/compiler-library-
// linkage.test.mjs compares the pinned libraries byte for byte).
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError, collectCompilerDiagnostics} from '../src/compiler/index.mjs';
import {libraryFileName, scanInstalls} from '../src/compiler/linkage.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const hash = character => character.repeat(64);
const library = (name, lines, digit = 'a') => ({filename: `lib/${name}.bbc`, source: lines.join('\n') + '\n', sha256: hash(digit)});
const lines = (...items) => items.join('\n') + '\n';

const liba = library('liba', [
    'REM a test library',
    ';',
    'DEF FNa(x) = x * 2',
    'DEF PROCa : PRINT "liba PROCa" : ENDPROC',
    'DEF FNlast = 1',
    'DEF FNlast = 2',
    'DEF FNdivide(x) = 1 / x',
    'DEF PROCfall(n)',
    'PRINT "fall";n',
    'DEF PROCnext',
    'PRINT "next"',
    'ENDPROC',
    'DEF FNunused = $$$ this record is never linked',
    'DEF FNcallsprogram = FNprogram + 1',
    'DEF FN_private@liba(x) = x + 100',
    'DEF FNviaprivate(x) = FN_private@liba(x)',
    'DEF PROCthrow : ERROR 77, "thrown" : ENDPROC',
    'DEF PROCjump : GOTO 10 : ENDPROC',
    'DEF FNrefused = 1 + USR(1)'
]);
const libb = library('libb', ['DEF FNa(x) = x * 3', 'DEF FNb = 42'], 'b');
const libraries = {'@lib$/liba.bbc': liba, '@lib$/libb.bbc': libb};

const refusal = (source, code, options = {}) => {
    let caught;
    try { compileSource(source, {libraries, filename: 'main.bas', ...options}); } catch (error) { caught = error; }
    assert.ok(caught instanceof CompileError, `expected ${code}, compiled instead`);
    assert.equal(caught.code, code, caught.message);
    return caught;
};

async function run(t, source, numericProfile = 'native-bbcsdl') {
    const directory = await workspace(t), file = join(directory, 'linked.c'), binary = join(directory, 'linked');
    await writeFile(file, compileSource(source, {libraries, numericProfile, filename: 'main.bas'}).c);
    const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', [
        '-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration', '-O2',
        ...(process.platform === 'win32' ? [] : ['-fsanitize=undefined', '-fno-sanitize-recover=all']),
        file, '-lm', '-o', binary]);
    const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 60000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {encoding: 'latin1', timeout: 10000});
    assert.ifError(result.error);
    return result;
}

test('INSTALL paths follow the reference extension rule and only literal forms are scanned', () => {
    assert.equal(libraryFileName('stringlib'), 'stringlib.bbc');
    assert.equal(libraryFileName('  stringlib.bbc'), 'stringlib.bbc');
    assert.equal(libraryFileName('stringlib.'), 'stringlib');
    assert.equal(libraryFileName('sub/stringlib'), null);
    assert.equal(libraryFileName('"stringlib"'), null);
    assert.equal(libraryFileName('a..b'), null);
    const parsed = compileSource(lines('INSTALL @lib$ + "liba" : INSTALL @lib$+"liba.bbc"', 'PRINT FNa(1)'), {libraries});
    assert.deepEqual(parsed.metadata.libraries.map(entry => entry.install), [['@lib$/liba.bbc']]);
    assert.equal(scanInstalls([{kind: 'keyword', value: 'INSTALL'}, {kind: 'string', value: 'x'}, {kind: 'eol'}])[0].key, 'x.bbc');
});

test('only definitions reachable by name are linked, closed over library-to-library and fall-through references', () => {
    const {metadata} = compileSource(lines('INSTALL @lib$+"liba"', 'PRINT FNviaprivate(1)', 'PROCfall(1)', 'END',
        'DEF FNprogram = 5'), {libraries});
    assert.deepEqual(metadata.libraries[0].definitions.sort(), ['FN_private@liba(', 'FNviaprivate(', 'PROCfall(', 'PROCnext'].sort());
    assert.equal(metadata.libraries[0].sha256, hash('a'));
    assert.equal(metadata.libraries[0].filename, 'lib/liba.bbc');
});

test('a program DEF wins over a library DEF; within one file the last DEF wins', async t => {
    const result = await run(t, lines('INSTALL @lib$+"liba"', 'PRINT FNa(5);" ";FNlast;" ";FNdup', 'PROCdup', 'END',
        'DEF FNa(x) = x * 10', 'DEF FNdup = 1', 'DEF FNdup = 2', 'DEF PROCdup : PRINT "first" : ENDPROC',
        'DEF PROCdup : PRINT "second" : ENDPROC'));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '        50 2 2\r\nsecond\r\n');
});

test('library code calls program routines and private @-suffixed names', async t => {
    const result = await run(t, lines('INSTALL @lib$+"liba"', 'PRINT FNcallsprogram;" ";FNviaprivate(1)', 'PROCfall(3)', 'END',
        'DEF FNprogram = 41'));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '        42 101\r\nfall3\r\nnext\r\n');
});

test('No such FN/PROC before INSTALL, repeated INSTALL, ERL 0 and the module name in REPORT$', async t => {
    const result = await run(t, lines(
        'ON ERROR PRINT "A:";ERR;"|";ERL;"|";REPORT$ : GOTO 3',
        'PRINT FNa(1)',
        'ON ERROR r$ = REPORT$ : PRINT "B:";ERR;"|";ERL;"|";LEFT$(r$, INSTR(r$, " in module ") + 10);MID$(r$, LEN(r$) - 3) : GOTO 5',
        'INSTALL @lib$+"liba" : INSTALL @lib$+"liba" : PRINT FNa(2) : PRINT FNdivide(0)',
        'ON ERROR PRINT "C:";ERR;"|";ERL;"|";LEFT$(REPORT$, 17);RIGHT$(REPORT$, 4) : END',
        'PROCthrow'));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, 'A:29|2|No such FN/PROC\r\n' +
        '         4\r\nB:18|0|Division by zero in module liba\r\n' +
        'C:77|0|thrown in module liba\r\n');
});

test('an untrapped No such FN/PROC stops the program with error 29', async t => {
    const result = await run(t, lines('PRINT "x"', 'IF FALSE THEN INSTALL @lib$+"liba"', 'PROCa'));
    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'x\r\n');
    assert.match(result.stderr, /error 29: No such FN\/PROC/);
});

test('raising HIMEM above the library base (HIMEM at the first INSTALL) discards every library', async t => {
    const result = await run(t, lines(
        'ON ERROR PRINT "E:";ERR;"|";REPORT$ : GOTO 3',
        'h%% = HIMEM : HIMEM = h%% - 65536 : INSTALL @lib$+"liba" : PRINT FNa(1) : HIMEM = h%% - 4096 : PRINT FNa(2) : HIMEM = h%% : PRINT FNa(3)',
        'ON ERROR PRINT "F:";ERR : END',
        'INSTALL @lib$+"liba" : PRINT FNa(4) : HIMEM = h%% - 8 : PRINT FNa(5)'));
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, '         2\r\nE:29|No such FN/PROC\r\n         8\r\nF:29\r\n');
});

test('INSTALL refusals are exact', () => {
    let error = refusal(lines('a$ = "liba"', 'INSTALL @lib$ + a$'), 'unsupported-install');
    assert.match(error.message, /computed path/);
    refusal(lines('INSTALL @lib$ + "liba" + ""'), 'unsupported-install');
    refusal(lines('INSTALL a$'), 'unsupported-install');
    error = refusal(lines('INSTALL @lib$ + "nolib"'), 'unsupported-install');
    assert.match(error.message, /nolib\.bbc is not in the locked library set/);
    error = refusal(lines('INSTALL "liba"'), 'unsupported-install');
    assert.match(error.message, /current directory/);
    refusal(lines('INSTALL @lib$ + "../liba"'), 'unsupported-install');
    refusal(lines('INSTALL @lib$ + "liba"'), 'unsupported-install', {libraries: null});
    // A plain literal resolves when the caller's table names it.
    assert.ok(compileSource(lines('INSTALL "liba"', 'PRINT FNa(1)'), {libraries: {'liba.bbc': liba}}).c);
    assert.throws(() => compileSource(lines('INSTALL @lib$+"liba"'), {libraries: {'@lib$/liba.bbc': {...liba, sha256: 'x'}}}),
        /SHA-256/);
});

test('library collisions, line jumps and refusals inside linked code name the library file and line', () => {
    let error = refusal(lines('INSTALL @lib$+"liba" : INSTALL @lib$+"libb"', 'PRINT FNa(1)'), 'library-collision');
    assert.equal(error.filename, 'lib/libb.bbc');
    assert.equal(error.line, 1);
    assert.equal(error.basicLine, 0);
    // The program's own FNa removes the collision.
    assert.ok(compileSource(lines('INSTALL @lib$+"liba" : INSTALL @lib$+"libb"', 'PRINT FNa(1);FNb', 'END', 'DEF FNa(x) = 0'), {libraries}).c);
    error = refusal(lines('INSTALL @lib$+"liba"', 'PROCjump'), 'unsupported-library-form');
    assert.equal(error.filename, 'lib/liba.bbc');
    assert.equal(error.line, 18);
    error = refusal(lines('INSTALL @lib$+"liba"', 'PRINT FNrefused'), 'forbidden-feature');
    assert.equal(error.filename, 'lib/liba.bbc');
    assert.equal(error.line, 19);
    const {diagnostics} = collectCompilerDiagnostics(lines('INSTALL @lib$+"liba"', 'PRINT FNrefused', 'PRINT USR(2)'),
        {libraries, filename: 'main.bas'});
    assert.deepEqual(diagnostics.map(d => [d.filename, d.line]), [['main.bas', 3], ['lib/liba.bbc', 19]]);
});

test('linked BASIC libraries resolve opt-in CrispLib reporters in both parser passes', () => {
    const source = lines('INSTALL @lib$+"provider"', 'PRINT FNfromlib(7)', 'END');
    const wrapper = 'DEF FNfromlib(n)=FNclcrc16(65535,FNclsearchmid(FNclsortafter(n,0),n))';
    const options = {
        allowCrispLibCRC16: true, allowCrispLibSearch: true, allowCrispLibSort: true,
        libraries: {'@lib$/provider.bbc': library('provider', [wrapper])}
    };
    const {c, metadata} = compileSource(source, options);
    assert.deepEqual(metadata.libraries[0].definitions, ['FNfromlib(']);
    assert.ok(c.includes('cl_basic_crc16('));
    assert.ok(c.includes('cl_basic_search_mid('));
    assert.ok(c.includes('cl_basic_sort_after('));

    for (const name of ['FNclsearchmid', 'FNclsortafter']) {
        options.libraries['@lib$/provider.bbc'] = library('provider', [wrapper, `DEF ${name}(a,b)=a`]);
        assert.throws(() => compileSource(source, options), error =>
            error.code === 'duplicate-definition' && error.filename === 'lib/provider.bbc' && error.line === 2);
    }
});

test('linkage is opt-in: without a library table INSTALL keeps its refusal and @ names are one name', () => {
    refusal(lines('INSTALL @lib$+"liba"'), 'unsupported-install', {libraries: undefined});
    const {metadata} = compileSource(lines('PRINT FNx@y(1)', 'END', 'DEF FNx@y(a) = a'));
    assert.equal(metadata.procedures, 1);
});

test('the pinned library lock matches the BBCSDL checkout when one is present', {skip: !existsSync(new URL('../.build/BBCSDL/.git', import.meta.url))}, async () => {
    const {loadLockedLibraries} = await import('../src/library-lock.mjs');
    const pinned = loadLockedLibraries({checkout: new URL('../.build/BBCSDL', import.meta.url).pathname});
    assert.deepEqual(Object.keys(pinned).sort(), ['@lib$/dlglib.bbc', '@lib$/fnusing.bbc', '@lib$/script.bbc',
        '@lib$/sortlib.bbc', '@lib$/stringlib.bbc', '@lib$/utf8lib.bbc']);
    for (const entry of Object.values(pinned)) assert.ok(entry.source.length > 0);
});
