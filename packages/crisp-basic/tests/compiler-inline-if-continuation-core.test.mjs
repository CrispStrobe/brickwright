// SPDX-License-Identifier: BSD-3-Clause
import {CANONICAL_COMPILER_TARGETS} from './fixtures/compiler-target-cases.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets, verifyNativeCompiledExecutable} from '../src/compiler-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {profileTargetedReturns} from './compiler-gosub-return-cases.mjs';
import {chainedIfJump} from './compiler-chained-if-cases.mjs';
import {inlineIfContinuationCases, inlineIfContinuationOracleRefusals} from './compiler-inline-if-continuation-cases.mjs';

const slash = '\\';
const source = (...lines) => lines.join('\n') + '\n';
const richProfiles = process.platform === 'win32' ? ['binary64'] : ['native-bbcsdl', 'binary64'];
const targets = listCompilerTargets();
const routes = [...targets.map(target => ({target: target.id})), {numericProfile: 'binary64'}];

function fixture(id) {
    const item = inlineIfContinuationCases.find(candidate => candidate.id === id);
    assert.ok(item, 'missing independent fixture ' + id);
    return item;
}

async function execute(t, code, numericProfile) {
    const directory = await workspace(t), file = join(directory, 'inline-if.c');
    const binary = join(directory, process.platform === 'win32' ? 'inline-if.exe' : 'inline-if');
    await writeFile(file, compileSource(code, {numericProfile, filename: 'inline-if.bas'}).c);
    const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', [
        numericProfile === 'portable-integer' ? '-std=c89' : '-std=c99',
        '-pedantic-errors', '-Werror=implicit-function-declaration', '-O2',
        ...(process.platform === 'win32' ? [] : ['-fsanitize=undefined', '-fno-sanitize-recover=all']),
        file, '-lm', '-o', binary
    ]);
    const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    assert.equal(verifyNativeCompiledExecutable(await readFile(binary)).architecture, process.arch);
    const result = spawnSync(binary, [], {timeout: 5000, maxBuffer: 1 << 20});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr.toString());
    return result;
}

// Every expected byte string below is authored in the separately observed
// interpreter fixtures. Generated C never supplies its own expected output.
for (const numericProfile of richProfiles) {
    for (const item of inlineIfContinuationCases) {
        test(numericProfile + ': continued inline IF fixed output: ' + item.name, async t => {
            const result = await execute(t, item.source, numericProfile);
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(item.output, 'latin1'));
            assert.equal(result.stderr.length, 0);
        });
    }
}
for (const item of inlineIfContinuationCases.filter(candidate => candidate.compact)) {
    test('portable-integer: continued inline IF fixed output: ' + item.name, async t => {
        const result = await execute(t, item.source, 'portable-integer');
        assert.equal(result.status, 0, result.stderr.toString());
        assert.deepEqual(result.stdout, Buffer.from(item.output, 'latin1'));
        assert.equal(result.stderr.length, 0);
    });
}

test('all catalog targets emit continued inline selection, outer skips and marker-only joins', () => {
    assert.equal(targets.length, CANONICAL_COMPILER_TARGETS.length);
    for (const target of targets) {
        for (const id of ['simple-bare-0-noelse', 'simple-then-1-else', 'many-body-0',
            'continued-outer-0', 'continued-outer-1', 'marker-only-0', 'marker-only-1', 'loop']) {
            const result = compileSource(fixture(id).source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.equal(result.metadata.numericProfile, target.numericProfile);
            assert.equal(result.metadata.independentImplementation, true);
            assert.equal(result.metadata.interpreterEmbedded, false);
        }
    }
});

test('continued inline structure and RETURN-array conditions retain every compact boundary', () => {
    for (const target of targets) for (const id of ['numeric-member-1', 'return-search-8']) {
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(fixture(id).source, {target: target.id}),
                error => error instanceof CompileError && error.code === 'target-profile');
        } else {
            const result = compileSource(fixture(id).source, {target: target.id});
            assert.equal(result.metadata.target, target.id);
            assert.equal(result.metadata.independentImplementation, true);
            assert.equal(result.metadata.interpreterEmbedded, false);
        }
    }
});

test('continued inline conditions retain physical records and explicit BASIC source identities', () => {
    const result = compileSource(fixture('blank-record').source, {filename: 'inline-numbered.bas'});
    assert.deepEqual(result.sourceMap, {10: 1, 70: 3, 100: 4, 300: 5});
});

const malformed = [
    {name: 'missing leading marker', column: 7, source: source(
        '10 IF 1+' + slash, '70 0 PRINT "wrong"', '100 END')},
    {name: 'spaces after trailing marker', column: 7, source: source(
        '10 IF 1+' + slash + ' ', '70 ' + slash + '0 PRINT "wrong"', '100 END')},
    {name: 'THEN occurs before the join', column: 12, source: source(
        '10 IF 1 THEN ' + slash, '70 ' + slash + 'PRINT "wrong"', '100 END')},
    // A condition with no final-record body is compiled: the reference only
    // evaluates it (continued-condition-only in compiler-control-forms-cases.mjs).
    {name: 'trailing-space THEN has no inline body', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 THEN ', '100 END')},
    {name: 'the true clause is empty before ELSE', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 THEN ELSE PRINT "wrong"', '100 END')},
    {name: 'a preceding statement shares the first record', column: 13, source: source(
        '10 x%=1:IF x%+' + slash, '70 ' + slash + '0 PRINT "wrong"', '100 END')},
    {name: 'an enclosing inline IF shares the first record', column: 17, source: source(
        '10 IF 1 THEN IF 1+' + slash, '70 ' + slash + '0 PRINT "wrong"', '100 END')},
    {name: 'the selected body continues onto another record', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 PRINT "wrong";' + slash,
        '90 ' + slash + '"body"', '100 END')},
    {name: 'the ELSE body continues onto another record', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 PRINT "yes" ELSE PRINT "wrong";' + slash,
        '90 ' + slash + '"body"', '100 END')},
    {name: 'the body starts a nested inline IF', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 IF 1 PRINT "wrong"', '100 END')},
    {name: 'the body starts an event handler', column: 7, source: source(
        '10 IF 1+' + slash, '70 ' + slash + '0 ON CLOSE PROCclose', '100 END',
        '200 DEF PROCclose', '210 ENDPROC')},
    {name: 'a continued event handler remains outside the subset', column: 21, source: source(
        '10 ON CLOSE PROCclose:' + slash, '70 ' + slash + 'END', '100 END',
        '200 DEF PROCclose', '210 ENDPROC')},
    {name: 'a function name is split from its opening delimiter', column: 12, source: source(
        '10 IF FNvalue' + slash, '70 ' + slash + '(1) PRINT "wrong"', '100 END',
        '200 DEF FNvalue(n%)=n%')},
    {name: 'a decimal exponent is incomplete before the join', column: 5, source: source(
        '10 IF 1E' + slash, '70 ' + slash + '+2 PRINT "wrong"', '100 END')},
    {name: 'a comparison operator crosses a join', column: 7, source: source(
        '10 IF 1<' + slash, '70 ' + slash + '=2 PRINT "wrong"', '100 END')}
];

for (const item of malformed) {
    test('all routes retain continued-inline refusal coordinates: ' + item.name, () => {
        for (const options of routes) {
            assert.throws(() => compileSource(item.source, {...options, filename: 'inline-if-malformed.bas'}),
                error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                    error.filename === 'inline-if-malformed.bas' && error.line === 1 &&
                    error.basicLine === 10 && error.column === item.column);
        }
    });
}
for (const item of inlineIfContinuationOracleRefusals) {
    test('all routes retain independently observed inline boundary: ' + item.name, () => {
        for (const options of routes) {
            assert.throws(() => compileSource(item.source, {...options, filename: 'inline-if-refusal.bas'}),
                error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                    error.filename === 'inline-if-refusal.bas');
        }
    });
}

// Keep the BASIC numbers distinct from their physical record numbers. Both
// executable continuation records and marker-only records are illegal entry.
const jumpProgram = (jump, {markerOnly = false, handler = false, returnJump = false} = {}) => source(
    handler ? '10 ON ERROR PRINT "caught":END' : '10 PRINT "before"',
    returnJump ? '20 n%=50:GOSUB 200' : '20 ' + jump,
    '30 IF 0+' + slash,
    '50 ' + slash + (markerOnly ? slash : '0+' + slash),
    '90 ' + slash + '0 PRINT "wrong" ELSE PRINT "no"',
    '100 PRINT "tail":END',
    ...(returnJump ? ['200 ' + jump] : [])
);
const staticModes = [
    {name: 'GOTO', statement: line => 'GOTO ' + line},
    {name: 'GOSUB', statement: line => 'GOSUB ' + line},
    {name: 'ON GOTO', statement: line => 'ON 1 GOTO ' + line + ',100'},
    {name: 'ON GOSUB', statement: line => 'ON 1 GOSUB ' + line + ',100'},
    {name: 'targeted RETURN', statement: line => 'RETURN ' + line, returnJump: true}
];

for (const markerOnly of [false, true]) for (const targetLine of [50, 90]) {
    for (const mode of staticModes) {
        test('static ' + mode.name + ' refuses inline header record ' + targetLine +
            (markerOnly ? ' with marker-only middle' : ''), () => {
            const code = jumpProgram(mode.statement(targetLine), {markerOnly, returnJump: mode.returnJump});
            for (const options of routes) {
                assert.throws(() => compileSource(code, options),
                    error => error instanceof CompileError && error.code === 'unsupported-jump' &&
                        error.line === (mode.returnJump ? 7 : 2) &&
                        error.basicLine === (mode.returnJump ? 200 : 20));
            }
        });
    }
}
test('unreachable literal jumps still refuse entry into a later inline header record', () => {
    for (const options of routes) {
        assert.throws(() => compileSource(jumpProgram('IF 0 THEN GOTO 90'), options),
            error => error instanceof CompileError && error.code === 'unsupported-jump' &&
                error.line === 2 && error.basicLine === 20);
    }
});

const dynamicModes = [
    {name: 'GOTO', statement: line => 'n%=' + line + ':GOTO n%'},
    {name: 'GOSUB', statement: line => 'n%=' + line + ':GOSUB n%'},
    {name: 'ON GOTO', statement: line => 'n%=' + line + ':ON 2 GOTO 100,n%'},
    {name: 'ON GOSUB', statement: line => 'n%=' + line + ':ON 2 GOSUB 100,n%'},
    {name: 'targeted RETURN', statement: line => 'n%=' + line + ':RETURN n%', returnJump: true}
];
for (const numericProfile of richProfiles) {
    for (const markerOnly of [false, true]) for (const targetLine of [50, 90]) {
        for (const mode of dynamicModes) {
            test(numericProfile + ': dynamic ' + mode.name + ' refuses inline header record ' + targetLine +
                (markerOnly ? ' with marker-only middle' : ''), async t => {
                const code = jumpProgram(mode.statement(targetLine),
                    {markerOnly, handler: true, returnJump: mode.returnJump});
                const result = await execute(t, code, numericProfile);
                assert.equal(result.status, 1);
                assert.equal(result.stdout.length, 0, 'terminal refusal must not enter the inline body or ON ERROR');
                assert.equal(result.stderr.toString(), 'BASIC line ' + (mode.returnJump ? 7 : 2) +
                    ': unsupported-jump: cannot enter a continued inline-IF condition\n');
            });
        }
    }
}

test('compact routes retain explicit refusal of computed inline-header entry', () => {
    for (const target of targets.filter(item => item.numericProfile === 'portable-integer')) {
        assert.throws(() => compileSource(jumpProgram('n%=90:GOTO n%'), {target: target.id}),
            error => error instanceof CompileError && error.code === 'target-profile' &&
                /dynamic GOTO\/GOSUB targets require the full C99 profile/.test(error.message));
    }
});

for (const numericProfile of richProfiles) {
    test(numericProfile + ': first-record GOSUB and targeted RETURN entries still evaluate the inline condition', async t => {
        for (const [mode, code] of [
            ['GOSUB', source('10 ON ERROR PRINT "caught":END', '20 GOSUB 100',
                '30 PRINT "tail":END', '100 IF 0+' + slash,
                '150 ' + slash + '0 PRINT "wrong" ELSE PRINT "no"', '200 RETURN')],
            ['targeted RETURN', source('10 ON ERROR PRINT "caught":END', '20 GOSUB 200',
                '30 PRINT "wrong":END', '100 IF 0+' + slash,
                '150 ' + slash + '0 PRINT "wrong" ELSE PRINT "no"',
                '170 PRINT "tail":END', '200 n%=100:RETURN n%')]
        ]) {
            const result = await execute(t, code, numericProfile);
            assert.equal(result.status, 0, mode + ': ' + result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from('no\r\ntail\r\n'), mode);
            assert.equal(result.stderr.length, 0);
        }
    });
}

test('each target preserves its PROC/FN profile for two-record guard chains', () => {
    for (const target of targets) {
        const code = fixture('chain-guard-order').source;
        if (target.numericProfile === 'portable-integer') {
            assert.throws(() => compileSource(code, {target: target.id}),
                error => error instanceof CompileError && error.code === 'target-profile' &&
                    error.message.includes('user PROC/FN definitions require the full C99 profile'));
        } else {
            const {metadata} = compileSource(code, {target: target.id});
            assert.equal(metadata.target, target.id);
            assert.equal(metadata.independentImplementation, true);
        }
    }
});

const rejectedChains = [
    ['a preceding statement', 'x%=1:IF 1 ' + slash, slash + ' IF 1 ENDPROC'],
    ['THEN before the join', 'IF 1 THEN ' + slash, slash + ' IF 1 ENDPROC'],
    ['THEN after the join', 'IF 1 ' + slash, slash + ' IF 1 THEN ENDPROC'],
    ['an ELSE body', 'IF 1 ' + slash, slash + ' IF 1 ENDPROC ELSE PRINT "no"'],
    ['a trailing body', 'IF 1 ' + slash, slash + ' IF 1 ENDPROC:PRINT "no"'],
    ['a trailing colon', 'IF 1 ' + slash, slash + ' IF 1 ENDPROC:'],
    ['another terminal statement', 'IF 1 ' + slash, slash + ' IF 1 PRINT "yes"'],
    ['a marker-only intermediate record', 'IF 1 ' + slash, slash + slash, slash + ' IF 1 ENDPROC'],
    ['a third guard record', 'IF 1 ' + slash, slash + ' IF 1 ' + slash, slash + ' IF 1 ENDPROC'],
    ['an expression crossing the join', 'IF 1 IF 1+' + slash, slash + ' 0 IF 1 ENDPROC'],
    ['a delimiter crossing the join', 'IF (1' + slash, slash + ') IF 1 ENDPROC'],
    ['an expression missing after the first IF', 'IF ' + slash, slash + ' IF 1 ENDPROC']
];

for (const [reason, ...lines] of rejectedChains) {
    test('continued ENDPROC chain refuses ' + reason, () => {
        const code = source('PROCcheck:END', 'DEF PROCcheck', ...lines, 'ENDPROC');
        for (const options of routes)
            assert.throws(() => compileSource(code, options), error => error instanceof CompileError &&
                error.code === 'unsupported-continuation' && error.line === 3);
    });
}

test('continued ENDPROC chain cannot terminate the main program or a function', () => {
    for (const lines of [
        ['IF 1 ' + slash, slash + ' IF 1 ENDPROC', 'END'],
        ['PRINT ;FNvalue:END', 'DEF FNvalue', 'IF 1 ' + slash, slash + ' IF 1 ENDPROC', '=1']
    ]) {
        for (const options of routes)
            assert.throws(() => compileSource(source(...lines), options),
                error => error instanceof CompileError && ['syntax', 'unsupported-continuation'].includes(error.code));
    }
});

test('a literal GOTO inside a PROC cannot enter the second chained-guard record', () => {
    for (const target of targets.filter(item => item.numericProfile !== 'portable-integer'))
        assert.throws(() => compileSource(chainedIfJump('GOTO 180'), {target: target.id}),
            error => error instanceof CompileError && error.code === 'unsupported-jump' &&
                error.line === 3 && error.basicLine === 110);
});

for (const numericProfile of richProfiles) {
    test(numericProfile + ': a computed GOTO inside a PROC refuses second-record guard entry', async t => {
        const result = await execute(t, chainedIfJump('n%=180:GOTO n%'), numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stdout.length, 0);
        assert.match(result.stderr.toString(), /^BASIC line 3: unsupported-jump: cannot enter a continued [^\n]+\n$/);
    });
}

for (const numericProfile of ['native-bbcsdl', 'extended']) {
    for (const fixture of profileTargetedReturns.filter(item => item.routine)) {
        test(numericProfile + ': refuse ' + fixture.name + ' at the RETURN statement', () => {
            assert.throws(() => compileSource(fixture.source, {numericProfile}),
                error => error instanceof CompileError && error.code === 'unsupported-jump' &&
                    error.line === 6 && error.basicLine === fixture.targetLine);
        });
    }
}

for (const numericProfile of richProfiles) {
    test(numericProfile + ': ordinary nested RETURN and depth-one targeted RETURN still resume correctly', async t => {
        const code = source('10 GOSUB 100', '20 PRINT "caller":END',
            '100 GOSUB 300', '110 RETURN 500', '300 PRINT "sub":RETURN',
            '500 PRINT "target":END');
        const result = await execute(t, code, numericProfile);
        assert.equal(result.status, 0, result.stderr.toString());
        assert.deepEqual(result.stdout, Buffer.from('sub\r\ntarget\r\n'));
        assert.equal(result.stderr.length, 0);
    });
}
