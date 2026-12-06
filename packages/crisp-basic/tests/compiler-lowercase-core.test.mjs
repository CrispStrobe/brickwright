// SPDX-License-Identifier: BSD-3-Clause
// *LOWERCASE ON/OFF (bbccli.c/bbccos.c LOWERCASE: liston bit 3). The recorded
// reference outputs replayed by compiled programs under UBSan and ASan, the
// compile-time contract for literals, and the routes. Live comparison with
// the native console interpreter is compiler-lowercase.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {lowercaseCases, runLowercase} from './compiler-lowercase-cases.mjs';

const posix = {skip: process.platform === 'win32' && 'POSIX sanitizers and memory profile 1 receipts'};

for (const fixture of lowercaseCases)
    for (const numericProfile of fixture.profiles)
        test(`*LOWERCASE replays the reference / ${numericProfile}: ${fixture.name}`, posix, async t => {
            const result = await runLowercase(t, fixture.source, {numericProfile, input: fixture.input});
            assert.equal(result.stderr, '');
            assert.equal(result.status, 0);
            assert.equal(result.stdout, fixture.output);
        });

test('*LOWERCASE under ASan and UBSan: EVAL tokenising, READ and VAL stay inside their buffers', posix, async t => {
    for (const fixture of lowercaseCases) {
        const result = await runLowercase(t, fixture.source, {input: fixture.input, sanitize: ['-fsanitize=address,undefined', '-g']});
        assert.equal(result.stderr, '', fixture.name);
        assert.equal(result.stdout, fixture.output, fixture.name);
    }
});

const refusal = (source, options = {}) => {
    try {
        compileSource(source, {filename: 'lower.bas', ...options});
    } catch (error) {
        if (error instanceof CompileError) return error;
        throw error;
    }
    return null;
};

test('the flag is compiled only when the program can set it', () => {
    const define = /#define CB_HAS_LOWERCASE 1/;
    // OFF alone, and defaults: the flag is the constant 0.
    for (const source of ['*LOWERCASE OFF\nPRINT VAL("1e3")\n', 'OSCLI "LOWERCASE OFF"\n', 'PRINT 1\n']) {
        const c = compileSource(source, {filename: 'lower.bas'}).c;
        assert.doesNotMatch(c, define, source);
        assert.doesNotMatch(c, /cb_lowercase = /, source);
    }
    for (const source of ['*lowercase\n', '*LOWERCASE ON\n*LOWERCASE OFF\n', 'OSCLI "lowercase 0"\n',
        'c$="X":OSCLI c$\n', 'OSCLI "LOW"+c$\n']) {
        const c = compileSource(source, {filename: 'lower.bas'}).c;
        assert.match(c, define, source);
    }
    // A computed string whose prefix selects another command cannot set it.
    assert.doesNotMatch(compileSource('OSCLI "CD "+c$\n', {filename: 'lower.bas', allowFileIO: true}).c, define);
    // Every C99 route compiles the statement; compact routes refuse ON only.
    for (const target of ['wasm32-wasi', 'wasm32-brickwright', 'pico'])
        assert.match(compileSource('*LOWERCASE ON\nPRINT VAL("1e3")\n', {filename: 'lower.bas', target}).c, define, target);
    assert.ok(compileSource('*LOWERCASE OFF\nPRINT 1\n', {filename: 'lower.bas', target: 'msdos'}).c);
    assert.match(refusal('*LOWERCASE ON\nPRINT 1\n', {target: 'msdos'})?.message ?? '', /LOWERCASE ON is outside the compact integer subset/);
});

test('a literal whose reading the flag changes is refused in a program that sets it', posix, async t => {
    // con() reads program literals again each time they run: 1e3 is 1000
    // with the flag on and 1 followed by e3 with it off.
    for (const source of ['*LOWERCASE ON\nPRINT 1e3\n', 'PRINT 2.5e1\nOSCLI "LOWERCASE"\n',
        'IF FALSE THEN *lowercase\nPRINT 7e0\n']) {
        const error = refusal(source);
        assert.equal(error?.code, 'unsupported-os-command', source);
        assert.match(error.message, /lowercase e \(bbeval\.c con\(\)/, source);
    }
    // Uppercase exponents read the same either way.
    assert.ok(compileSource('*LOWERCASE ON\nPRINT 1E3, VAL("1e3")\n', {filename: 'lower.bas'}).c);
    // Only a run-time string could set it: the program compiles without the
    // flag, and that string refuses ON when it runs (a compiler boundary).
    const source = 'ON ERROR PRINT "trapped":END\nIF FALSE THEN PRINT 1e3\nPRINT "before"\nc$ = "LOWERCASE OFF" : OSCLI c$\nc$ = "LOWERCASE ON" : OSCLI c$\nPRINT "after"\n';
    assert.doesNotMatch(compileSource(source, {filename: 'lower.bas'}).c, /#define CB_HAS_LOWERCASE 1/);
    const result = await runLowercase(t, source);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, 'before\r\n');
    assert.match(result.stderr, /^BASIC line 5: .*\*LOWERCASE ON changes how con\(\) reads this program's literals/);
});

test('liston bit 3 is readable at ?419 but a write may not change it', posix, async t => {
    const result = await runLowercase(t, '*LOWERCASE ON\nPRINT ?419\n?419 = ?419\nPRINT "same"\n?419 = ?419 AND &F7\nPRINT "changed"\n');
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '        56\r\nsame\r\n');
    assert.match(result.stderr, /static block offset 419 is a read-only value/);
});

test('CHAIN refuses while the flag is on: the reference keeps liston for the chained program', () => {
    const graphics = {filename: 'lower.bas', target: 'native', allowNativeGraphics: true, allowFileIO: true};
    const on = compileSource('*LOWERCASE ON\nCHAIN "next"\n', graphics).c;
    assert.match(on, /if \(cb_lowercase\) \{ cb_release\(value\); cb_chain_refuse\("with \*LOWERCASE ON/);
    assert.match(on, /#define CB_HAS_LOWERCASE 1/);
    assert.doesNotMatch(compileSource('*LOWERCASE OFF\nCHAIN "next"\n', graphics).c, /#define CB_HAS_LOWERCASE 1/);
});
