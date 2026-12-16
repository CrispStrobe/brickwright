// SPDX-License-Identifier: BSD-3-Clause
// Run-time EVAL (P20-C4): the recorded reference outputs replayed by the
// compiled programs, the subset's refusals, the accumulator window and the
// routes. Live reference comparisons are compiler-eval.test.mjs (native) and
// compiler-eval-wasm.test.mjs (binary64).
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {evalCasesFor} from './compiler-eval-cases.mjs';

const posix = {skip: process.platform === 'win32' && 'POSIX sanitizers and memory profile 1 receipts'};

export async function runEval(t, source, numericProfile = 'native-bbcsdl', sanitize = ['-fsanitize=undefined']) {
    const directory = await workspace(t), file = join(directory, 'eval.c'), binary = join(directory, 'eval');
    await writeFile(file, compileSource(source, {numericProfile, filename: 'eval.bas'}).c);
    const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'cc', [
        '-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration', '-O1', ...sanitize,
        '-fno-sanitize-recover=all', file, '-lm', '-o', binary]);
    const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 120000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {encoding: 'latin1', timeout: 20000});
    assert.ifError(result.error);
    return result;
}

for (const profile of ['native-bbcsdl', 'binary64'])
    for (const fixture of evalCasesFor(profile))
        test(`EVAL replays the reference / ${profile}: ${fixture.name}`, posix, async t => {
            const result = await runEval(t, fixture.source, profile);
            assert.equal(result.stderr, '');
            assert.equal(result.status, 0);
            assert.equal(result.stdout, fixture.output);
        });

test('EVAL under ASan and UBSan: the tokeniser and evaluator stay inside their buffers', posix, async t => {
    for (const fixture of evalCasesFor('native-bbcsdl').filter(c => /tokeniser|operators|subscript errors/.test(c.name))) {
        const result = await runEval(t, fixture.source, 'native-bbcsdl', ['-fsanitize=address,undefined', '-g']);
        assert.equal(result.stderr, '');
        assert.equal(result.stdout, fixture.output);
    }
});

test('forms outside the subset are run-time refusals, never different values', posix, async t => {
    const lines = text => text + '\n';
    for (const [source, reason] of [
        ['PRINT EVAL("RND(1)")', /unsupported-eval: this function is outside the EVAL subset/],
        ['X = 1 : PRINT EVAL("FNx")', /unsupported-eval: this function is outside the EVAL subset/],
        ['PRINT EVAL("b(1)")', /unsupported-eval: arrays and structures are outside the EVAL subset/],
        ['PRINT EVAL("s.x%")', /unsupported-eval: arrays and structures are outside the EVAL subset/],
        ['a% = 1 : PRINT EVAL("a%!4")', /unsupported-eval: infix indirection/],
        ['PRINT EVAL("!4")', /unsupported-eval: indirection is outside the EVAL subset/],
        ['PRINT EVAL("^x")', /unsupported-eval: address-of/],
        ['PRINT EVAL("@vdu%")', /unsupported-eval: this system variable is outside the EVAL subset/],
        ['PRINT EVAL("1+\\\\")', /unsupported-eval: a \\ continuation/],
        ['PRINT EVAL("G.1")', /unsupported-eval: the tokenised text is longer than the text/],
        ['PRINT EVAL("1:GOTO\t")', /unsupported-eval: tokenising this text reads past its end/]
    ]) {
        const result = await runEval(t, lines(`ON ERROR PRINT "trapped" : END\n${source}`));
        assert.equal(result.status, 1, source);
        assert.equal(result.stdout, '', source);
        assert.match(result.stderr, reason, source);
    }
    const binary64 = await runEval(t, 'PRINT EVAL("@lib$")\n', 'binary64');
    assert.match(binary64.stderr, /unsupported-eval: @ system variables in EVAL text have no binary64 reference/);
});

test('the accumulator is readable only in the statement IF EVAL(...) guards, and only if EVAL wrote no string', posix, async t => {
    const prefix = 'Accs%% = ]332\n';
    const window = await runEval(t, prefix + 'a$ = "PRINT 1"\nIF EVAL("1RECTANGLERECTANGLE:" + a$) a$ = $(Accs%%+4)\nPRINT ~ASC a$, LEN a$\n');
    assert.equal(window.stdout, '        F1         3\r\n');
    for (const source of [
        'X = EVAL("1") : a$ = $(Accs%%)',                       // not the guarded statement
        'IF EVAL("""a""=""a""") a$ = $(Accs%%)',                 // the evaluation wrote a string
        'IF EVAL("1") a$ = $(Accs%%) : b$ = $(Accs%%)',          // only the first guarded statement
        'IF EVAL("1") a$ = $(Accs%%+LEN(STR$(1)))'              // the address expression builds a string
    ]) {
        const result = await runEval(t, prefix + source + '\n');
        assert.equal(result.status, 1, source);
        assert.match(result.stderr, /the interpreter's string accumulator has no compiled contents/, source);
    }
});

test('EVAL compiles on hosted targets and its operand is an item', () => {
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {c, metadata} = compileSource('PRINT EVAL("@lib$")\n', {target});
        assert.equal(metadata.graphicsHostABI, 1);
        assert.equal(metadata.graphicsRevision, 5);
        assert.match(c, /if \(!strcmp\(name, "lib\$"\)\) return cb_eval_string_item\(cb_host_string\(1\)\)/);
        assert.doesNotMatch(c, /system variables in EVAL text have no binary64 reference/);
    }
    assert.throws(() => compileSource('PRINT EVAL("1")\n', {target: 'c64'}), error =>
        error instanceof CompileError && error.code === 'unsupported-eval' && error.line === 1 && error.column === 7);
    const c = compileSource('PRINT EVAL a$ + "x"\n').c;
    assert.match(c, /cb_eval\(cb_t_\d+\);\n(?:[^\n]*\n)?[^\n]*cb_binary\("\\053", cb_t_\d+/);
    assert.match(c, /#define CB_HAS_EVAL 1/);
    assert.match(c, /\{"Z%", &cb_v_\d+, 0\}/, 'every static integer variable is in the name table');
    assert.doesNotMatch(compileSource('PRINT 1\n').c, /#define CB_HAS_EVAL|cb_eval_names|static cb_value cb_eval\(/);
});

test('WASM emits a guarded string-accumulator read and limits its doubleword lookup', () => {
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const source = 'IF @platform% AND &40 Accs%% = ]332 ELSE Accs%% = !332\n' +
            'IF EVAL("1RECTANGLERECTANGLE:PRINT 1") a$ = $(!332+4)\n';
        const {metadata, c} = compileSource(source, {target});
        assert.equal(metadata.memoryProfile, 2);
        assert.match(c, /CB_WASM_LINE_BUFFER \* INT64_C\(4294967296\) \+ CB_WASM_ACCUMULATOR/);
        assert.match(c, /cb_eval_window = cb_eval_serial == cb_eval_guard;/);
        assert.doesNotMatch(c, /#define CB_HAS_RAW_MEMORY/);
        for (const outside of ['PRINT ]336\n', ']332 = 0\n', 'PROCtimer\nEND\nDEF PROCtimer : LOCAL $!332 : ENDPROC\n'])
            assert.throws(() => compileSource(outside, {target}),
                error => error instanceof CompileError && error.code === 'unsupported-memory-profile');
    }
});
