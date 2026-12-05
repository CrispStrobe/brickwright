// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {createCompiledDebugSession} from '../src/compiled-debug-session.mjs';
import {encodeDebugCommand, parseDebugEvent, validateBreakpoints} from '../src/debug-protocol.mjs';

test('debug protocol validators and default non-debug invariance', () => {
    assert.deepEqual(validateBreakpoints([5, 2, 5]), [5, 2]);
    assert.throws(() => validateBreakpoints([0]), TypeError);
    assert.throws(() => validateBreakpoints('5'), TypeError);
    assert.throws(() => encodeDebugCommand('bogus'), TypeError);
    const stop = {event: 'stopped', reason: 'entry', line: 3, basicLine: 30, depth: 0};
    assert.deepEqual(parseDebugEvent(JSON.stringify(stop)), stop);
    assert.throws(() => parseDebugEvent('{"event":"stopped","line":3}'));
    assert.throws(() => encodeDebugCommand('continue', {cmd: 'terminate'}), TypeError);
    assert.throws(() => validateBreakpoints([0x80000000]), TypeError);
    assert.equal(encodeDebugCommand('setBreakpoints', {lines: [5, 2, 5]}),
        '{"cmd":"setBreakpoints","lines":[5,2]}\n');
    assert.equal(encodeDebugCommand('setBasicBreakpoints', {lines: [10, 65279, 10]}),
        '{"cmd":"setBasicBreakpoints","lines":[10,65279]}\n');
    assert.deepEqual(validateBreakpoints([65279], {lineKind: 'basic'}), [65279]);
    assert.deepEqual(validateBreakpoints([0x7fffffff], {lineKind: 'physical'}), [0x7fffffff]);
    for (const line of [0, -1, 65280, 0x7fffffff, NaN, 1.5, '10']) {
        assert.throws(() => validateBreakpoints([line], {lineKind: 'basic'}), TypeError);
        assert.throws(() => encodeDebugCommand('setBasicBreakpoints', {lines: [line]}), TypeError);
    }
    for (const options of [null, [], 'basic', {lineKind: 'BASIC'}, {lineKind: null}, {kind: 'basic'}])
        assert.throws(() => validateBreakpoints([], options), TypeError);
    assert.throws(() => validateBreakpoints(Array(65).fill(10), {lineKind: 'basic'}), RangeError);
    assert.throws(() => encodeDebugCommand('setBasicBreakpoints', {lines: [10], lineKind: 'basic'}), TypeError);

    const sample = 'x% = 1\nPRINT ;x%\nEND\n';
    assert.equal(compileSource(sample).c, compileSource(sample, {debug: false}).c);
    assert.doesNotMatch(compileSource(sample).c, /cb_debug_hook/);
    assert.throws(() => compileSource(sample, {debug: 'true'}), TypeError);
    assert.throws(() => compileSource(sample, {target: 'pico', debug: true}), TypeError);
    assert.throws(() => compileSource(sample, {target: 'native', numericProfile: 'portable-integer', debug: true}), TypeError);
    assert.throws(() => compileSource(sample, {debug: true, allowNativeGraphics: true}), TypeError);
    assert.match(compileSource(sample, {debug: true}).c, /#error "Compiled debug protocol v1 requires POSIX file descriptors"/);
});

const posix = {skip: process.platform === 'win32' ? 'POSIX descriptor transport; Windows explicitly unsupported' : false};
test('compiled debug session supports breakpoints, step, next, stepOut, inspect, and clean exit under ASan/UBSan', posix, async t => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-debug-'));
    t.after(() => rm(dir, {recursive: true, force: true}));

    const source = [
        'total% = 0',
        'label$ = "run"',
        'FOR i% = 1 TO 3',
        '  PROCadd(i%)',
        'NEXT',
        'PRINT ;label$;":";total%',
        'END',
        'DEF PROCadd(n%)',
        '  total% += n%',
        'ENDPROC'
    ].join('\n') + '\n';

    const compiled = compileSource(source, {filename: 'debug_demo.bas', target: 'native', debug: true});
    assert.equal(compiled.metadata.debugProtocol, 1);
    const cPath = path.join(dir, 'debug_demo.c');
    const exePath = path.join(dir, 'debug_demo');
    await writeFile(cPath, compiled.c);
    execFileSync('gcc', [
        '-std=c99', '-O1', '-fsanitize=address,undefined', '-fno-omit-frame-pointer',
        cPath, '-lm', '-o', exePath
    ], {stdio: 'pipe'});

    // Without debug pipe env vars, binary executes normally without pausing.
    const direct = execFileSync(exePath, {
        encoding: 'latin1',
        env: {...process.env, CRISPBASIC_DBG_EVT_FD: '', CRISPBASIC_DBG_CMD_FD: ''}
    });
    assert.equal(direct, 'run:6\r\n');

    // Interactive debug session: entry -> breakpoint -> inspect -> step into -> stepOut -> next -> continue.
    const session = createCompiledDebugSession(exePath);
    t.after(() => session.dispose());

    const entry = await session.waitForStop();
    assert.equal(entry.reason, 'entry');
    assert.equal(entry.line, 1);
    assert.equal(entry.depth, 0);

    // Set breakpoint on line 4 (PROCadd(i%)) and continue.
    session.setBreakpoints([4]);
    session.continue();
    const bp = await session.waitForStop();
    assert.equal(bp.reason, 'breakpoint');
    assert.equal(bp.line, 4);
    assert.equal(bp.depth, 0);

    const varsBefore = await session.inspect();
    const byName = Object.fromEntries(varsBefore.map(v => [v.name, v]));
    assert.equal(byName['total%'].value, '0');
    assert.equal(byName['label$'].value, 'run');
    assert.equal(byName['i%'].value, '1');

    // Step into PROCadd -> hits line 9 at depth 1.
    const inside = await session.step();
    assert.equal(inside.line, 9);
    assert.equal(inside.depth, 1);

    // Step out of PROCadd -> returns to depth 0.
    const afterOut = await session.stepOut();
    assert.equal(afterOut.depth, 0);

    // At the next PROC call, step-over bypasses its statements.
    assert.equal(afterOut.line, 4);
    session.setBreakpoints([]);
    const over = await session.next();
    assert.equal(over.depth, 0);
    assert.equal(over.line, 4);

    // Clear breakpoints and continue to completion.
    session.setBreakpoints([]);
    session.continue();
    const done = await session.waitForExit();
    assert.equal(done.exitCode, 0, done.stderr.toString('utf8'));
    assert.equal(done.stdout.toString('latin1'), 'run:6\r\n');

    // Clean mid-session terminate leaves no hung process.
    const termSession = createCompiledDebugSession(exePath);
    t.after(() => termSession.dispose());
    await termSession.waitForStop();
    const terminated = await termSession.terminate();
    assert.equal(terminated.exitCode, 0);

    // The same sanitized binary supports BASIC coordinates for automatically
    // numbered source, and replacing that list restores physical selection.
    const basicSession = createCompiledDebugSession(exePath);
    t.after(() => basicSession.dispose());
    await basicSession.waitForStop();
    basicSession.setBreakpoints([4], {lineKind: 'basic'});
    basicSession.continue();
    assert.equal((await basicSession.waitForStop()).basicLine, 4);
    basicSession.setBreakpoints([9]);
    basicSession.continue();
    assert.equal((await basicSession.waitForStop()).line, 9);
    basicSession.setBreakpoints([], {lineKind: 'basic'});
    basicSession.continue();
    const basicDone = await basicSession.waitForExit();
    assert.equal(basicDone.exitCode, 0, basicDone.stderr.toString('utf8'));
    assert.equal(basicDone.stdout.toString('latin1'), 'run:6\r\n');
});

async function build(t, source, options = {}) {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-debug-contract-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const cPath = path.join(dir, 'program.c'), exePath = path.join(dir, 'program');
    await writeFile(cPath, compileSource(source, {debug: true, ...options}).c);
    execFileSync('gcc', ['-std=c99', '-O1', cPath, '-lm', '-o', exePath], {stdio: 'pipe'});
    return {dir, executable: exePath};
}
function session(t, executable, options) {
    const result = createCompiledDebugSession(executable, options);
    t.after(() => result.dispose());
    return result;
}

async function runRawDebug(executable, commands, {end = false} = {}) {
    const child = spawn(executable, [], {env: {...process.env, CRISPBASIC_DBG_EVT_FD: '3', CRISPBASIC_DBG_CMD_FD: '4'},
        stdio: ['ignore', 'pipe', 'pipe', 'pipe', 'pipe'], timeout: 5000, killSignal: 'SIGKILL'});
    const stdout = [], stderr = [], events = [];
    child.stdout.on('data', chunk => stdout.push(chunk));
    child.stderr.on('data', chunk => stderr.push(chunk));
    child.stdio[3].on('data', chunk => events.push(chunk));
    const exit = new Promise((resolve, reject) => {
        child.once('close', resolve);
        child.once('error', reject);
        // Invalid input may terminate the child before its command pipe drains.
        child.stdio[4].on('error', error => {
            if (error.code !== 'EPIPE' && error.code !== 'ECONNRESET') reject(error);
        });
    });
    if (end) child.stdio[4].end(commands);
    else child.stdio[4].write(commands);
    return {code: await exit, stdout: Buffer.concat(stdout).toString('latin1'),
        stderr: Buffer.concat(stderr).toString(), events: Buffer.concat(events).toString()};
}

test('continued arithmetic ERL and handler breakpoint coordinates remain independent', posix, async t => {
    // Exact #64 counterexample: the error cursor reaches BASIC70 on physical4,
    // while the first subsequent executable hook is the BASIC80 handler.
    const source = '10 ON ERROR GOTO 80\n20 x%=1 DIV\\\n\n70 \\0\n80 PRINT ;ERR;":";ERL\n90 END\n';
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const {executable} = await build(t, source, {numericProfile});
        assert.equal(execFileSync(executable, {encoding: 'latin1',
            env: {...process.env, CRISPBASIC_DBG_EVT_FD: '', CRISPBASIC_DBG_CMD_FD: ''}}), '18:70\r\n');
        const debug = session(t, executable);
        assert.equal((await debug.waitForStop()).basicLine, 10);
        debug.setBreakpoints([70, 80], {lineKind: 'basic'});
        debug.continue();
        assert.deepEqual(await debug.waitForStop(),
            {event: 'stopped', reason: 'breakpoint', line: 5, basicLine: 80, depth: 0});
        debug.setBreakpoints([], {lineKind: 'basic'});
        debug.continue();
        const done = await debug.waitForExit();
        assert.equal(done.exitCode, 0, done.stderr.toString('utf8'));
        assert.equal(done.stdout.toString('latin1'), '18:70\r\n');
        assert.equal(done.stderr.length, 0);
    }
});

test('BASIC breakpoints select numbered statements and preserve PROC step/next/out depth', posix, async t => {
    const source = '10 total%=0\n\n20 FOR i%=1 TO 2\n30 PROCadd(i%)\n40 NEXT\n50 PRINT ;total%\n60 END\n\n100 DEF PROCadd(n%)\n110 total%+=n%\n120 ENDPROC\n';
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const {executable} = await build(t, source, {numericProfile});
        const debug = session(t, executable);
        assert.deepEqual(await debug.waitForStop(),
            {event: 'stopped', reason: 'entry', line: 1, basicLine: 10, depth: 0});
        // BASIC 3 is absent even though physical line 3 has an executable FOR.
        debug.setBreakpoints([3, 30], {lineKind: 'basic'});
        debug.continue();
        assert.deepEqual(await debug.waitForStop(),
            {event: 'stopped', reason: 'breakpoint', line: 4, basicLine: 30, depth: 0});
        assert.deepEqual(await debug.step(),
            {event: 'stopped', reason: 'step', line: 10, basicLine: 110, depth: 1});
        debug.setBreakpoints([50], {lineKind: 'basic'});
        assert.deepEqual(await debug.stepOut(),
            {event: 'stopped', reason: 'step', line: 4, basicLine: 30, depth: 0});
        assert.deepEqual(await debug.next(),
            {event: 'stopped', reason: 'step', line: 6, basicLine: 50, depth: 0});
        debug.setBreakpoints([7]);
        debug.continue();
        assert.deepEqual(await debug.waitForStop(),
            {event: 'stopped', reason: 'breakpoint', line: 7, basicLine: 60, depth: 0});
        debug.setBreakpoints([], {lineKind: 'basic'});
        debug.continue();
        const done = await debug.waitForExit();
        assert.equal(done.exitCode, 0, done.stderr.toString('utf8'));
        assert.equal(done.stdout.toString('latin1'), '3\r\n');
    }
});

test('replacing physical and BASIC breakpoint sets never retains the other coordinate kind', posix, async t => {
    const source = '10 n%=0\n20 n%+=1\n30 n%+=2\n40 n%+=3\n50 PRINT ;n%\n60 END\n';
    const {executable} = await build(t, source);
    const debug = session(t, executable);
    await debug.waitForStop();
    debug.setBreakpoints([2]);
    debug.setBreakpoints([30], {lineKind: 'basic'});
    debug.continue();
    assert.equal((await debug.waitForStop()).basicLine, 30);
    debug.setBreakpoints([40], {lineKind: 'basic'});
    debug.setBreakpoints([5]);
    debug.continue();
    assert.equal((await debug.waitForStop()).line, 5);
    debug.setBreakpoints([60], {lineKind: 'basic'});
    debug.setBreakpoints([]);
    debug.continue();
    const done = await debug.waitForExit();
    assert.equal(done.exitCode, 0);
    assert.equal(done.stdout.toString('latin1'), '6\r\n');
});

test('BASIC breakpoints follow original continuation token locations and accepted upper bound', posix, async t => {
    for (const fixture of [
        {source: '10 x%=1+\\\n\n90 \\2\n100 PRINT ;x%\n65279 END\n',
            breakpoints: [90, 100], stop: {line: 4, basicLine: 100}, endLine: 5},
        {source: '10 x%=1+\\\n90 \\2:PRINT ;x%\n65279 END\n',
            breakpoints: [90], stop: {line: 2, basicLine: 90}, endLine: 3}
    ]) {
        const {executable} = await build(t, fixture.source);
        const debug = session(t, executable);
        await debug.waitForStop();
        debug.setBreakpoints(fixture.breakpoints, {lineKind: 'basic'});
        debug.continue();
        assert.deepEqual(await debug.waitForStop(),
            {event: 'stopped', reason: 'breakpoint', ...fixture.stop, depth: 0});
        assert.equal((await debug.inspect()).find(variable => variable.name === 'x%').value, '3');
        debug.setBreakpoints([65279], {lineKind: 'basic'});
        debug.continue();
        assert.deepEqual(await debug.waitForStop(),
            {event: 'stopped', reason: 'breakpoint', line: fixture.endLine, basicLine: 65279, depth: 0});
        debug.continue();
        const done = await debug.waitForExit();
        assert.equal(done.exitCode, 0);
        assert.equal(done.stdout.toString('latin1'), '3\r\n');
    }
});

test('BASIC breakpoints use automatically assigned lines and ignore non-statement locations', posix, async t => {
    const {executable} = await build(t, 'REM comment\nx%=1\n\nx%+=2\nPRINT ;x%\nEND\n');
    const debug = session(t, executable);
    assert.equal((await debug.waitForStop()).basicLine, 2);
    debug.setBreakpoints([1, 3, 4], {lineKind: 'basic'});
    debug.continue();
    assert.deepEqual(await debug.waitForStop(),
        {event: 'stopped', reason: 'breakpoint', line: 4, basicLine: 4, depth: 0});
    debug.setBreakpoints([99], {lineKind: 'basic'});
    debug.continue();
    const done = await debug.waitForExit();
    assert.equal(done.exitCode, 0);
    assert.equal(done.stdout.toString('latin1'), '3\r\n');
});

test('debug step-over and global/local error unwinding retain the actual PROC frame depth', posix, async t => {
    const fixtures = [
        {source: '10 ON ERROR GOTO 40\n20 PROCfail\n30 END\n40 PRINT "caught"\n50 END\n60 DEF PROCfail\n70 ERROR 100,"failure"\n80 ENDPROC\n', line: 4, basicLine: 40},
        {source: '10 PROCouter\n20 PRINT "caught"\n30 END\n40 DEF PROCouter\n50 ON ERROR LOCAL ENDPROC\n60 PROCinner\n70 ENDPROC\n80 DEF PROCinner\n90 ERROR 100,"failure"\n100 ENDPROC\n', line: 2, basicLine: 20}
    ];
    for (const fixture of fixtures) {
        const {executable} = await build(t, fixture.source);
        const debug = session(t, executable);
        assert.equal((await debug.waitForStop()).reason, 'entry');
        debug.setBreakpoints([fixture.line]); debug.continue();
        const stopped = await debug.waitForStop();
        assert.equal(stopped.line, fixture.line);
        assert.equal(stopped.basicLine, fixture.basicLine);
        assert.equal(stopped.depth, 0);
        assert.equal((await debug.next()).depth, 0);
        debug.continue();
        const done = await debug.waitForExit();
        assert.equal(done.exitCode, 0);
        assert.equal(done.stdout.toString('latin1'), 'caught\r\n');
    }
});

test('debug snapshots preserve exact int64, real precision and all BASIC string bytes', posix, async t => {
    const {executable} = await build(t, 'n%%=9007199254740993\nr=1/10\ns$=CHR$(0)+CHR$(128)+CHR$(255)+"\\\"\nPRINT ;n%%\nEND\n');
    const debug = session(t, executable);
    await debug.waitForStop(); debug.setBreakpoints([4]); debug.continue();
    await debug.waitForStop();
    const variables = Object.fromEntries((await debug.inspect()).map(variable => [variable.name, variable]));
    assert.equal(variables['n%%'].value, '9007199254740993');
    assert.equal(variables.r.kind, 'real');
    assert.equal(typeof variables.r.value, 'string');
    assert.equal(Number(variables.r.value), 0.1);
    assert.equal(variables['s$'].value, '\x00\x80\xff\\');
    debug.continue();
    assert.equal((await debug.waitForExit()).exitCode, 0);

    const binary = await build(t, 'r=1.2345678901234567\nEND\n', {numericProfile: 'binary64'});
    const binaryDebug = session(t, binary.executable);
    await binaryDebug.waitForStop(); await binaryDebug.step();
    assert.equal((await binaryDebug.inspect())[0].value, '1.2345678901234567');
    await binaryDebug.terminate();
});

test('terminate cancels running code and empty loops, while dispose absorbs pipe closure', {...posix, timeout: 8000}, async t => {
    for (const source of ['REPEAT\nx%=1\nUNTIL FALSE\n', 'REPEAT\nUNTIL FALSE\n']) {
        const {executable} = await build(t, source);
        const debug = session(t, executable, {timeoutMs: 2000});
        await debug.waitForStop(); debug.continue();
        assert.throws(() => debug.inspect(), /stopped/);
        const done = await debug.terminate();
        assert.equal(done.terminated, true);
        assert.ok(done.exitCode === 0 || done.signal === 'SIGKILL');
        assert.equal(done.stderr.length, 0);
    }
    const {executable} = await build(t, 'REPEAT\nx%=1\nUNTIL FALSE\n');
    const debug = session(t, executable);
    await debug.waitForStop(); debug.continue(); await debug.dispose();
    assert.equal((await debug.waitForExit()).signal, 'SIGKILL');
});

test('cooperative pause interrupts step-over inside a PROC and resumes at its BASIC breakpoint', posix, async t => {
    const source = '10 n%=42\n20 PROCspin\n30 END\n40 DEF PROCspin\n50 REPEAT\n60 n%=n% EOR 1\n70 UNTIL FALSE\n80 ENDPROC\n';
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const {executable} = await build(t, source, {numericProfile});
        const debug = session(t, executable);
        assert.equal((await debug.waitForStop()).reason, 'entry');
        assert.equal((await debug.step()).basicLine, 20);
        // The procedure never returns. Its own hooks remain interruptible while
        // step-over is waiting for a statement at the caller's depth.
        const stopped = debug.next();
        debug.pause();
        const event = await stopped;
        assert.equal(event.reason, 'pause');
        assert.equal(event.depth, 1);
        assert.ok([5, 6].includes(event.line));
        assert.equal(event.basicLine, event.line * 10);
        assert.match((await debug.inspect()).find(v => v.name === 'n%').value, /^(42|43)$/);

        debug.setBreakpoints([60], {lineKind: 'basic'});
        debug.continue();
        assert.deepEqual(await debug.waitForStop(),
            {event: 'stopped', reason: 'breakpoint', line: 6, basicLine: 60, depth: 1});
        debug.setBreakpoints([]);
        debug.continue();
        debug.pause();
        assert.deepEqual(await debug.waitForStop(),
            {event: 'stopped', reason: 'pause', line: 6, basicLine: 60, depth: 1});
        const done = await debug.terminate();
        assert.equal(done.exitCode, 0);
        assert.equal(done.stderr.length, 0);
    }
});

test('queued pauses preserve entry, breakpoint and step stops without replay on continue', posix, async t => {
    const {executable} = await build(t, '10 x%=1\n20 x%+=2\n30 x%+=4\n40 PRINT ;x%\n50 END\n');
    // A single write fixes the command order even when stop notifications
    // have not reached the host. Keep the pipe open until program exit.
    const run = await runRawDebug(executable, [
        {cmd: 'pause'}, {cmd: 'setBasicBreakpoints', lines: [20]}, {cmd: 'continue'},
        {cmd: 'pause'}, {cmd: 'step'}, {cmd: 'pause'}, {cmd: 'continue'}
    ].map(command => JSON.stringify(command) + '\n').join(''));
    assert.equal(run.code, 0, run.stderr);
    assert.deepEqual(run.events.trimEnd().split('\n').map(parseDebugEvent), [
        {event: 'stopped', reason: 'entry', line: 1, basicLine: 10, depth: 0},
        {event: 'stopped', reason: 'breakpoint', line: 2, basicLine: 20, depth: 0},
        {event: 'stopped', reason: 'step', line: 3, basicLine: 30, depth: 0}
    ]);
    assert.equal(run.stdout, '7\r\n');
    assert.equal(run.stderr, '');

    const invalid = await runRawDebug(executable, '{"cmd":"continue"}\n{"cmd":"inspect"}\n');
    assert.equal(invalid.code, 1);
    assert.equal(invalid.stdout, '');
    assert.match(invalid.stderr, /only pause or terminate is permitted while running/);
});

test('cooperative debugger termination flushes the existing managed file cache', posix, async t => {
    const output = path.join(os.tmpdir(), `crispbasic-debug-file-${process.pid}-${Date.now()}.bin`);
    t.after(() => rm(output, {force: true}));
    const {executable} = await build(t, `h%=OPENOUT("${output}")\nBPUT#h%,65\nPRINT "pause"\nCLOSE#h%\nEND\n`, {allowFileIO: true});
    const debug = session(t, executable);
    await debug.waitForStop(); debug.setBreakpoints([3]); debug.continue();
    await debug.waitForStop();
    assert.equal((await debug.terminate()).exitCode, 0);
    assert.deepEqual(await readFile(output), Buffer.from([65]));
});

test('compiled command parser refuses lookalikes, oversized and truncated JSON commands', posix, async t => {
    const {executable} = await build(t, 'PRINT "must not run"\nEND\n');
    for (const command of ['{"wrong":"continue"}\n', '{"cmd":"con\rti\rnue"}\n', '{"cmd":"pause","lines":[]}\n',
        '{"cmd":"continue"', 'x'.repeat(2048)+'\n',
        '{"cmd":"setBasicBreakpoints","lines":[0]}\n',
        '{"cmd":"setBasicBreakpoints","lines":[65280]}\n',
        '{"cmd":"setBasicBreakpoints","lines":[10.5]}\n',
        '{"cmd":"setBasicBreakpoints","lines":[1e1]}\n',
        '{"cmd":"setBasicBreakpoints","lines":[10],"kind":"basic"}\n',
        '{"cmd":"setBasicBreakpoints","lines":[10]',
        JSON.stringify({cmd: 'setBasicBreakpoints', lines: Array(65).fill(10)})+'\n']) {
        const run = await runRawDebug(executable, command, {end: true});
        assert.equal(run.code, 1);
        assert.equal(run.stdout, '');
        assert.match(run.stderr, /Compiled debug protocol: invalid/);
    }
});
