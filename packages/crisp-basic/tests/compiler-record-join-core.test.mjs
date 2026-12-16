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
import {elseTailCases, elseTailOracleRefusals, recordJoinReferenceErrors} from './compiler-record-join-cases.mjs';

const slash = '\\';
const source = (...lines) => lines.join('\n') + '\n';
const richProfiles = process.platform === 'win32' ? ['binary64'] : ['native-bbcsdl', 'binary64'];
const targets = listCompilerTargets();
const routes = [...targets.map(target => ({target: target.id})), {numericProfile: 'binary64'}];

async function execute(t, code, numericProfile) {
    const directory = await workspace(t), file = join(directory, 'else-tail.c');
    const binary = join(directory, process.platform === 'win32' ? 'else-tail.exe' : 'else-tail');
    await writeFile(file, compileSource(code, {numericProfile, filename: 'else-tail.bas'}).c);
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

// Expected bytes come from the separately observed interpreter fixtures.
for (const numericProfile of richProfiles) {
    for (const item of elseTailCases) {
        test(numericProfile + ': continued ELSE tail fixed output: ' + item.name, async t => {
            const result = await execute(t, item.source, numericProfile);
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(item.output, 'latin1'));
            assert.equal(result.stderr.length, 0);
        });
    }
    test(numericProfile + ': computed entry into a continued ELSE record is terminal', async t => {
        const item = elseTailOracleRefusals.find(candidate => candidate.runtime);
        const result = await execute(t, item.source, numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stdout.length, 0);
        assert.equal(result.stderr.toString(), item.runtime);
    });
}
for (const numericProfile of richProfiles) {
    test(numericProfile + ': computed entry into a joined WHEN record is terminal', async t => {
        const item = recordJoinReferenceErrors.find(candidate => candidate.runtime);
        const result = await execute(t, item.source, numericProfile);
        assert.equal(result.status, 1);
        assert.equal(result.stdout.length, 0);
        assert.equal(result.stderr.toString(), item.runtime);
    });
}
for (const item of recordJoinReferenceErrors.filter(candidate => candidate.code)) {
    test('all routes refuse: ' + item.name, () => {
        for (const options of routes) {
            assert.throws(() => compileSource(item.source, {...options, filename: 'record-entry.bas'}),
                error => error instanceof CompileError && error.code === item.code &&
                    error.line === item.line && error.column === item.column);
        }
    });
}
for (const item of elseTailCases.filter(candidate => candidate.compact)) {
    test('portable-integer: continued ELSE tail fixed output: ' + item.name, async t => {
        const result = await execute(t, item.source, 'portable-integer');
        assert.equal(result.status, 0, result.stderr.toString());
        assert.deepEqual(result.stdout, Buffer.from(item.output, 'latin1'));
        assert.equal(result.stderr.length, 0);
    });
}

// The compact profile has no ON ERROR; the reference raises error 18 here
// (fixture when-rest-error), so the item must not be skipped after the match.
test('portable-integer: the rest of a matched WHEN list is evaluated', async t => {
    const result = await execute(t, source('x%=0', 'CASE 1 OF', 'WHEN 1, 1 DIV x%: PRINT "m"', 'ENDCASE', 'PRINT "t"'),
        'portable-integer');
    // The reference reports error 18 at the CASE statement's line 2.
    // The compact runtime writes its diagnostic to the output stream.
    assert.equal(result.status, 1);
    assert.equal(result.stdout.toString(), 'BASIC line 2: division by zero\r\n');
});

test('all catalog targets emit ELSE-tail and WHEN-list joins', () => {
    assert.equal(targets.length, CANONICAL_COMPILER_TARGETS.length);
    for (const target of targets) for (const item of elseTailCases.filter(candidate => candidate.compact)) {
        const result = compileSource(item.source, {target: target.id});
        assert.equal(result.metadata.target, target.id);
        assert.equal(result.metadata.independentImplementation, true);
        assert.equal(result.metadata.interpreterEmbedded, false);
    }
});

for (const item of elseTailOracleRefusals.filter(candidate => candidate.code)) {
    test('all routes retain independently observed ELSE-tail boundary: ' + item.name, () => {
        for (const options of routes) {
            assert.throws(() => compileSource(item.source, {...options, filename: 'else-tail-refusal.bas'}),
                error => error instanceof CompileError && error.code === item.code &&
                    error.filename === 'else-tail-refusal.bas' && error.line === item.line &&
                    error.column === item.column);
        }
    });
}

const malformed = [
    {name: 'a join after an operator is not an ELSE tail', column: 23, source: source(
        'IF 0 PRINT "a" ELSE 1+' + slash, slash + '2', 'END')},
    {name: 'CASE in a continued clause', column: 21, source: source(
        'IF 0 PRINT "a" ELSE ' + slash, slash + ' CASE 1 OF', 'WHEN 1:PRINT "w"', 'ENDCASE')},
    {name: 'computed ON GOTO before the join', column: 37, source: source(
        'ON 2 GOTO 10,20 ELSE PRINT "x" ELSE ' + slash, slash + ' PRINT "y"', 'END')},
    {name: 'LOCAL as a statement in a continued clause', column: 21, source: source(
        'IF 0 PRINT "a" ELSE ' + slash, slash + ' LOCAL x%', 'END')},
    {name: 'DATA in a continued clause', column: 21, source: source(
        'IF 0 PRINT "a" ELSE ' + slash, slash + ' DATA 1', 'END')},
    {name: 'a nested CASE inside a joined WHEN list', column: 9, source: source(
        'WHEN 1, ' + slash, slash + ' 2: CASE 1 OF', 'ENDCASE')},
    {name: 'IF after a joined WHEN list', column: 9, source: source(
        'WHEN 1, ' + slash, slash + ' 2: IF 1 PRINT "a"', 'END')}
];
for (const item of malformed) {
    test('all routes refuse ELSE-tail form: ' + item.name, () => {
        for (const options of routes) {
            assert.throws(() => compileSource(item.source, {...options, filename: 'else-tail-malformed.bas'}),
                error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                    error.line === 1 && error.column === item.column);
        }
    });
}

// TouchIDE 397-398: the join is admitted and the handler compiles where a
// graphics host provides events (revision 5); other routes refuse the
// graphics requirement at ON, before any C is emitted.
const graphicsRoutes = new Set(['wasm32-wasi', 'wasm32-brickwright']);
test('a continued ON CLOSE LOCAL handler compiles only on event-provider routes', () => {
    const code = source('PROCe', 'END', 'DEF PROCe',
        'ON CLOSE LOCAL IF FNa QUIT ELSE ' + slash,
        slash + '              IF FNa QUIT ELSE RETURN', 'ENDPROC', 'DEF FNa = 0');
    for (const options of routes) {
        if (graphicsRoutes.has(options.target)) {
            assert.match(compileSource(code, {...options, filename: 'on-close.bas'}).c, /cb_event_set\(2, 1\);/);
            continue;
        }
        assert.throws(() => compileSource(code, {...options, filename: 'on-close.bas'}),
            error => error instanceof CompileError && error.code === 'unsupported-graphics-target' &&
                error.line === 4 && error.column === 1);
    }
    assert.match(compileSource(code, {allowNativeGraphics: true, filename: 'on-close.bas'}).c, /cb_event_set\(2, 1\);/);
});
for (const event of ['TIME', 'MOVE', 'MOUSE', 'SYS']) {
    test(`ON ${event} compiles only on event-provider routes`, () => {
        for (const options of routes) {
            const code = source(`ON ${event} PRINT 1 : RETURN`, 'END');
            if (graphicsRoutes.has(options.target)) { compileSource(code, options); continue; }
            assert.throws(() => compileSource(code, options),
                error => error instanceof CompileError && error.code === 'unsupported-graphics-target' &&
                    error.line === 1 && error.column === 1);
        }
    });
}

// TouchIDE 2404-2405: a SYS call joined before TO. WASM accepts a single
// argument for an SDL heap handle, so it rejects the comma after env%%.
// Routes with no provider reject SYS itself.
test('a continued multi-argument SYS ... TO requires the native SDL provider', () => {
    const code = source('SYS `GetMethodID`, env%%, clazz%%, "getExternalFilesDirs", ' + slash,
        slash + '                  "(Ljava/lang/String;)[Ljava/io/File;" TO GetExternalFilesDirs%%', 'END');
    for (const options of routes) {
        const wasm = graphicsRoutes.has(options.target);
        assert.throws(() => compileSource(code, options),
            error => error instanceof CompileError && error.code === 'unsupported-sys-call' &&
                error.line === 1 && error.column === (wasm ? 25 : 1) &&
                (!wasm || /unexpected argument to WASM SYS by address/.test(error.message)));
    }
    // With it, `GetMethodID` is a variable (a backtick is a name character):
    // a call by address, which the renderer admits only for its own results.
    assert.match(compileSource(code, {allowNativeGraphics: true}).c, /= cb_sys_call\(/);
    for (const options of routes) {
        assert.throws(() => compileSource(source('SYS "f", 1, ' + slash, slash + ' 2 TO x% : PRINT', 'END'), options),
            error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                error.line === 1 && error.column === 13);
    }
});
