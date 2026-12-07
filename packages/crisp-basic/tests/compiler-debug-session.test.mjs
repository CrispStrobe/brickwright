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
    const wasm = compileSource(sample, {target: 'wasm32-wasi', debug: true});
    assert.equal(wasm.metadata.debugProtocol, 1);
    assert.equal(wasm.metadata.numericProfile, 'binary64');
    assert.match(wasm.c, /import_module\("crispbasic_debug"\), import_name\("read_command"\)/);
    assert.doesNotMatch(wasm.c, /CRISPBASIC_DBG_(?:EVT|CMD)_FD|#include <poll.h>/);
    assert.doesNotMatch(compileSource(sample, {target: 'wasm32-wasi'}).c, /crispbasic_debug|cb_debug_hook/);
    assert.throws(() => compileSource('10 REM debugger\n20 PRINT POINT(0,0)\n', {target: 'wasm32-wasi', debug: true}),
        error => error.code === 'unsupported-graphics-target' && error.line === 2 && error.basicLine === 20);
    assert.throws(() => compileSource(sample, {target: 'wasm32-brickwright', debug: true}), TypeError);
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

test('array element watches read exact values and current LOCAL bindings without executing BASIC', posix, async t => {
    const zeroAxes = Array(32).fill(0);
    const bytes = Buffer.from(Array.from({length: 256}, (_, index) => index)).toString('latin1');
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const binary64 = numericProfile === 'binary64' || ['arm', 'arm64'].includes(process.arch);
        const source = [
            `10 DIM Grid%%(1,2),grid%%(2),bytes$(1),real#(1),wide(0),edges%(${zeroAxes.join(',')})`,
            '20 Grid%%=41:Grid%%(0,2)=7:Grid%%(1,0)=11:Grid%%(1,2)=9007199254740993:grid%%(1)=-13',
            '30 FOR b%=0 TO 255:bytes$(0)+=CHR$(b%):NEXT:real#(0)=1.25:real#(1)=-1E-400',
            `40 wide(0)=VAL(STRING$(${binary64 ? 309 : 4933},"9")):edges%(${zeroAxes.join(',')})=79`,
            '45 DIM `ticks&(0):`ticks&(0)=255',
            '50 PROCshadow',
            '60 PRINT ;Grid%%;":";Grid%%(1,2)=9007199254740993;":";LEN(bytes$(0));":";real#(1);":";wide(0)',
            '70 END',
            '100 DEF PROCshadow',
            '110 LOCAL Grid%%()',
            '120 DIM Grid%%(1)',
            '130 Grid%%(1)=-9007199254740993',
            '140 PRINT ;Grid%%(1)=-9007199254740993',
            '150 ENDPROC'
        ].join('\n') + '\n';
        const {executable} = await build(t, source, {numericProfile});
        const debug = session(t, executable);
        await debug.waitForStop();
        assert.equal(await debug.inspectElement('Grid%%', [1, 2]), null);
        debug.setBreakpoints([50, 60, 120, 140], {lineKind: 'basic'});
        debug.continue();
        assert.equal((await debug.waitForStop()).basicLine, 50);

        const scalarSnapshot = await debug.inspect();
        assert.deepEqual(await debug.listArrays(), ['Grid%%', '`ticks&', 'bytes$', 'edges%', 'grid%%', 'real#', 'wide']);
        assert.deepEqual(scalarSnapshot.find(v => v.name === 'Grid%%'),
            {name: 'Grid%%', kind: 'integer', value: '41'});
        for (const [name, indices, kind, value] of [
            ['Grid%%', [0, 0], 'integer', '0'], ['Grid%%', [0, 2], 'integer', '7'],
            ['Grid%%', [1, 0], 'integer', '11'], ['Grid%%', [1, 2], 'integer', '9007199254740993'],
            ['grid%%', [1], 'integer', '-13'], ['edges%', zeroAxes, 'integer', '79'], ['`ticks&', [0], 'integer', '255'],
            ['bytes$', [0], 'string', bytes], ['bytes$', [1], 'string', ''],
            ['real#', [0], 'real', '1.25'], ['real#', [1], 'real', '-0'], ['wide', [0], 'real', 'inf']
        ]) {
            assert.deepEqual(await debug.inspectElement(name, indices), {kind, value}, `${name}(${indices})`);
        }
        for (const [name, indices] of [
            ['Grid%%', [2, 0]], ['Grid%%', [0, 3]], ['Grid%%', [0]], ['Grid%%', [0, 0, 0]],
            ['GRID%%', [1, 2]], ['b%', [0]], ['missing$', [0]], ['bytes$', [0x7fffffff]]
        ]) {
            assert.equal(await debug.inspectElement(name, indices), null, `${name}(${indices})`);
        }
        for (const [name, indices] of [
            ['Grid%%(1,2)', [0]], ['bytes$', []], ['grid%%', [-1]], ['grid%%', [1.5]],
            ['grid%%', ['b%']], ['bytes$', [0x80000000]], ['edges%', Array(33).fill(0)]
        ]) {
            await assert.rejects(async () => debug.inspectElement(name, indices));
        }

        const pendingElement = debug.inspectElement('bytes$', [0]);
        assert.throws(() => debug.inspect(), /pending/);
        assert.throws(() => debug.continue(), /pending/);
        assert.deepEqual(await pendingElement, {kind: 'string', value: bytes});
        const pendingScalars = debug.inspect();
        await assert.rejects(async () => debug.inspectElement('bytes$', [1]), /pending/);
        assert.deepEqual(await pendingScalars, scalarSnapshot);

        debug.continue();
        assert.equal((await debug.waitForStop()).basicLine, 120);
        assert.equal(await debug.inspectElement('Grid%%', [1, 2]), null);
        debug.continue();
        assert.equal((await debug.waitForStop()).basicLine, 140);
        assert.deepEqual(await debug.inspectElement('Grid%%', [1]), {kind: 'integer', value: '-9007199254740993'});
        assert.equal(await debug.inspectElement('Grid%%', [1, 2]), null);
        debug.continue();
        assert.equal((await debug.waitForStop()).basicLine, 60);
        assert.deepEqual(await debug.inspectElement('Grid%%', [1, 2]), {kind: 'integer', value: '9007199254740993'});
        debug.continue();
        await assert.rejects(async () => debug.inspectElement('Grid%%', [1, 2]), /stopped/);
        const done = await debug.waitForExit();
        assert.equal(done.exitCode, 0, done.stderr.toString());
        assert.equal(done.stdout.toString('latin1'), '-1\r\n41:-1:256:-0:INF\r\n');
        assert.equal(done.stderr.length, 0);
    }
});

test('structure field inspection follows LOCAL and formal bindings without advancing the program', posix, async t => {
    const source = [
        '10 DIM Rec{n%%(1),n%%,0$,real#,vec%(1),child{x%}}',
        '20 Rec.n%%=9007199254740993:Rec.n%%(0)=7:Rec.0$=CHR$(0)+CHR$(255):Rec.real#=1.25',
        '30 PROCshadow(Rec{})',
        '40 PRINT ;Rec.n%%=9007199254740993;":";LEN(Rec.0$);":";Rec.n%%(0)',
        '50 END',
        '100 DEF PROCshadow(alias{})',
        '110 LOCAL Rec{}',
        '120 DIM Rec{n%%,0$}',
        '130 Rec.n%%=-9007199254740993', '135 Rec.0$="local"',
        '140 PRINT ;Rec.n%%=-9007199254740993;":";Rec.0$',
        '150 ENDPROC'
    ].join('\n') + '\n';
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const {executable} = await build(t, source, {numericProfile});
        const debug = session(t, executable);
        await debug.waitForStop();
        assert.equal(await debug.inspectField('Rec', 'n%%'), null);
        const stops = [
            [30, '9007199254740993', '\x00\xff', false],
            [120, null, null, true], [130, '0', '', true],
            [140, '-9007199254740993', 'local', true], [40, '9007199254740993', '\x00\xff', false]
        ];
        debug.setBreakpoints(stops.map(([line]) => line), {lineKind: 'basic'});
        for (const [line, integer, string, inProc] of stops) {
            debug.continue();
            assert.equal((await debug.waitForStop()).basicLine, line);
            assert.deepEqual(await debug.inspectField('Rec', 'n%%'), integer === null ? null : {kind: 'integer', value: integer});
            assert.deepEqual(await debug.inspectField('Rec', '0$'), string === null ? null : {kind: 'string', value: string});
            assert.deepEqual(await debug.inspectField('alias', 'n%%'), inProc ? {kind: 'integer', value: '9007199254740993'} : null);
            assert.deepEqual(await debug.inspectField('Rec', 'real#'), inProc ? null : {kind: 'real', value: '1.25'});
        }
        for (const [name, field] of [['rec', 'n%%'], ['Rec', 'N%%'], ['Rec', 'missing%'], ['Rec', 'vec%'], ['Rec', 'child']])
            assert.equal(await debug.inspectField(name, field), null, name + '.' + field);
        const inspecting = debug.inspectField('Rec', '0$');
        assert.throws(() => debug.continue(), /pending/);
        assert.deepEqual(await inspecting, {kind: 'string', value: '\x00\xff'});
        debug.continue();
        assert.throws(() => debug.inspectField('Rec', 'n%%'), /stopped/);
        const done = await debug.waitForExit();
        assert.equal(done.exitCode, 0, done.stderr.toString());
        assert.equal(done.stdout.toString('latin1'), '-1:local\r\n-1:2:7\r\n');
        assert.equal(done.stderr.length, 0);
    }
});

test('field inspection leaves raw-memory-bound structure members available to BASIC', posix, async t => {
    const source = [
        '10 DIM item{n%,text$}', '20 item.n%=7:item.text$="kept"',
        '30 p%%=^item.n%', '40 !p%%=21',
        '50 PRINT ;item.n%;":";item.text$', '60 END'
    ].join('\n') + '\n';
    const {executable} = await build(t, source);
    const debug = session(t, executable);
    await debug.waitForStop();
    debug.setBreakpoints([30, 50], {lineKind: 'basic'});
    debug.continue();
    assert.equal((await debug.waitForStop()).basicLine, 30);
    assert.deepEqual(await debug.inspectField('item', 'n%'), {kind: 'integer', value: '7'});
    debug.continue();
    assert.equal((await debug.waitForStop()).basicLine, 50);
    assert.equal(await debug.inspectField('item', 'n%'), null);
    assert.equal(await debug.inspectField('item', 'text$'), null);
    debug.continue();
    const done = await debug.waitForExit();
    assert.equal(done.exitCode, 0, done.stderr.toString());
    assert.equal(done.stdout.toString('latin1'), '21:kept\r\n');
});

test('array inspection reports inclusive DIM bounds through nested LOCAL and formal bindings', posix, async t => {
    const globalBounds = [1, 2, 0];
    const maxRankBounds = [...Array(31).fill(0), 2];
    const source = [
        `10 DIM Grid%(1,2,0),grid%(0),deep%(${maxRankBounds.join(',')})`,
        '15 DIM bag{n%(3)},rows{(1) n%(3)}',
        '20 scalar%=99:Grid%=42:Grid%(1,2,0)=7',
        '30 PROCouter(Grid%())',
        '40 PRINT ;Grid%;":";DIM(Grid%());":";Grid%(1,2,0)',
        '50 END',
        '100 DEF PROCouter(alias%())',
        '110 LOCAL Grid%()',
        '120 DIM Grid%(0)',
        '130 PROCinner',
        '140 PRINT ;DIM(Grid%(),1);":";alias%(1,2,0)',
        '150 ENDPROC',
        '200 DEF PROCinner',
        '210 LOCAL Grid%()',
        '220 DIM Grid%(3,1)',
        '230 PRINT ;DIM(Grid%(),1);":";DIM(Grid%(),2)',
        '240 ENDPROC'
    ].join('\n') + '\n';

    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const {executable} = await build(t, source, {numericProfile});
        const direct = execFileSync(executable, {env: {...process.env, CRISPBASIC_DBG_EVT_FD: '', CRISPBASIC_DBG_CMD_FD: ''}});
        assert.equal(direct.toString('latin1'), '3:1\r\n0:7\r\n42:3:7\r\n');
        const debug = session(t, executable);
        await debug.waitForStop();
        assert.equal(await debug.inspectArray('Grid%'), null);
        assert.deepEqual(await debug.listArrays(), []);

        const stops = [
            // The formal keeps the global array while two LOCAL bindings replace Grid%.
            [30, globalBounds, null], [120, null, globalBounds], [130, [0], globalBounds],
            [220, null, globalBounds], [230, [3, 1], globalBounds],
            [140, [0], globalBounds], [40, globalBounds, null]
        ];
        debug.setBreakpoints(stops.map(([line]) => line), {lineKind: 'basic'});
        for (const [line, bounds, aliasBounds] of stops) {
            debug.continue();
            assert.equal((await debug.waitForStop()).basicLine, line);
            assert.deepEqual(await debug.inspectArray('Grid%'), bounds, `Grid% at ${line}`);
            assert.deepEqual(await debug.inspectArray('alias%'), aliasBounds, `alias% at ${line}`);
            const names = [...(bounds ? ['Grid%'] : []), ...(aliasBounds ? ['alias%'] : []), 'deep%', 'grid%'];
            assert.deepEqual(await debug.listArrays(), names, `visible ordinary arrays at ${line}`);
            const tail = await debug.inspectArrayPage('Grid%', [1, 2, 0], 1);
            if (bounds === globalBounds) {
                assert.deepEqual(tail.cells, [{indices: [1, 2, 0], value: {kind: 'integer', value: '7'}}]);
                assert.equal(tail.nextIndices, null);
            } else {
                assert.equal(tail, null, `the outer cursor must not read through a LOCAL at ${line}`);
            }
        }
        assert.deepEqual(await debug.inspectArray('grid%'), [0]);
        assert.deepEqual(await debug.inspectArray('deep%'), maxRankBounds);
        const deepPage = await debug.inspectArrayPage('deep%', [...Array(31).fill(0), 1], 1);
        assert.deepEqual(deepPage.nextIndices, maxRankBounds);
        assert.equal((await debug.inspectArrayPage('deep%', deepPage.nextIndices, 1)).nextIndices, null);
        assert.equal(await debug.inspectArray('GRID%'), null);
        assert.deepEqual(await debug.inspectElement('Grid%', [1, 2, 0]), {kind: 'integer', value: '7'});
        debug.continue();
        const done = await debug.waitForExit();
        assert.equal(done.exitCode, 0, done.stderr.toString());
        assert.deepEqual(done.stdout, direct);
        assert.equal(done.stderr.length, 0);
    }
});

test('array discovery follows PRIVATE bindings through a caught error and normal return', posix, async t => {
    const source = [
        '10 DIM global%(2)', '20 PROCrun', '30 PRINT ;DIM(global%(),1)', '40 END',
        '100 DEF PROCrun', '110 PRIVATE global%(),stash$()', '120 DIM global%(0),stash$(1)',
        '130 ON ERROR LOCAL GOTO 145', '140 ERROR 100,"handled"', '145 PRINT ;ERR', '150 ENDPROC'
    ].join('\n') + '\n';
    const {executable} = await build(t, source);
    const debug = session(t, executable);
    await debug.waitForStop();
    debug.setBreakpoints([20, 120, 140, 145, 30], {lineKind: 'basic'});
    for (const [line, names, bounds] of [
        [20, ['global%'], [2]], [120, [], null],
        [140, ['global%', 'stash$'], [0]], [145, ['global%', 'stash$'], [0]],
        [30, ['global%'], [2]]
    ]) {
        debug.continue();
        assert.equal((await debug.waitForStop()).basicLine, line);
        assert.deepEqual(await debug.listArrays(), names);
        assert.deepEqual(await debug.inspectArray('global%'), bounds);
    }
    debug.continue();
    const result = await debug.waitForExit();
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.stdout.toString('latin1'), '100\r\n2\r\n');
});

test('array discovery preserves all names up to the exact event byte limit', posix, async t => {
    const longName = 'a'.repeat(2049) + '%';
    const names = [longName, ...Array.from({length: 65}, (_, i) => 'row' + String(i).padStart(2, '0'))];
    const declarations = names.slice().reverse().map(name => name + '(0)').join(',');
    const {executable} = await build(t, `DIM ${declarations}\nEND\n`);
    const eventBytes = Buffer.byteLength(JSON.stringify({event: 'arrays', names}));
    const debug = session(t, executable, {maxEventBytes: eventBytes});
    await debug.waitForStop();
    await debug.step();
    assert.deepEqual(await debug.listArrays(), names);
    assert.throws(() => debug.inspectArray(longName), TypeError);
    debug.continue();
    assert.equal((await debug.waitForExit()).exitCode, 0);

    const limited = session(t, executable, {maxEventBytes: eventBytes - 1});
    await limited.waitForStop();
    await limited.step();
    await assert.rejects(limited.listArrays(), /Debug event exceeded/);
    await assert.rejects(limited.waitForExit(), /Debug event exceeded/);
});

test('array pages traverse BASIC subscripts at one stop and resume at the first unread cell', posix, async t => {
    const source = [
        '10 DIM grid%%(1,0,2),line%(64)',
        '20 FOR i%=0 TO 1:FOR j%=0 TO 2:grid%%(i%,0,j%)=10*i%+j%:NEXT:NEXT',
        '30 grid%%(1,0,1)=9007199254740993',
        '40 PRINT ;grid%%(1,0,1)=9007199254740993',
        '50 END'
    ].join('\n') + '\n';
    const cell = (indices, value) => ({indices, value: {kind: 'integer', value}});
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const {executable} = await build(t, source, {numericProfile});
        const debug = session(t, executable);
        await debug.waitForStop();
        assert.equal(await debug.inspectArrayPage('grid%%'), null);
        debug.setBreakpoints([40], {lineKind: 'basic'});
        debug.continue();
        assert.equal((await debug.waitForStop()).basicLine, 40);

        for (const invalid of [0, -1, 65, 1.5, '2'])
            await assert.rejects(async () => debug.inspectArrayPage('grid%%', null, invalid));
        for (const invalid of [[], [-1], [1.5], [0x80000000], Array(33).fill(0)])
            await assert.rejects(async () => debug.inspectArrayPage('grid%%', invalid));
        for (const cursor of [[0, 0], [0, 1, 0], [0, 0, 3]])
            assert.equal(await debug.inspectArrayPage('grid%%', cursor), null);
        assert.equal(await debug.inspectArrayPage('i%'), null);

        const pending = debug.inspectArrayPage('grid%%', null, 4);
        assert.throws(() => debug.continue(), /pending/);
        await assert.rejects(async () => debug.inspectArrayPage('line%'), /pending/);
        const first = await pending;
        assert.deepEqual(first, {
            upperBounds: [1, 0, 2],
            cells: [cell([0, 0, 0], '0'), cell([0, 0, 1], '1'), cell([0, 0, 2], '2'), cell([1, 0, 0], '10')],
            nextIndices: [1, 0, 1]
        });
        const cursor = [...first.nextIndices];
        const pendingLast = debug.inspectArrayPage('grid%%', cursor);
        cursor.fill(0);
        const last = await pendingLast;
        assert.deepEqual(last, {
            upperBounds: [1, 0, 2],
            cells: [cell([1, 0, 1], '9007199254740993'), cell([1, 0, 2], '12')],
            nextIndices: null
        });
        assert.deepEqual(first.nextIndices, [1, 0, 1]);

        const defaultPage = await debug.inspectArrayPage('line%');
        assert.equal(defaultPage.cells.length, 16);
        assert.deepEqual(defaultPage.nextIndices, [16]);
        const fullPage = await debug.inspectArrayPage('line%', [1], 64);
        assert.deepEqual(fullPage.cells.map(entry => entry.indices[0]), Array.from({length: 64}, (_, i) => i + 1));
        assert.equal(fullPage.nextIndices, null);
        debug.continue();
        const done = await debug.waitForExit();
        assert.equal(done.exitCode, 0, done.stderr.toString());
        assert.equal(done.stdout.toString('latin1'), '-1\r\n');
    }
});

test('array watches preserve BASIC string descriptors during raw-memory updates', posix, async t => {
    const source = [
        '10 DIM a$(2)', '20 a$(0)="sample"', '30 a$(1)="neighbour"', '40 p%%=^a$(0)',
        '50 save%=!p%%', '60 !p%%=0', '70 t%=1', '80 !p%%=save%', '90 PRINT a$(0)', '100 END'
    ].join('\n') + '\n';
    const {executable} = await build(t, source);
    const debug = session(t, executable);
    await debug.waitForStop();
    debug.setBreakpoints([70, 90], {lineKind: 'basic'});
    debug.continue();
    assert.equal((await debug.waitForStop()).basicLine, 70);
    assert.deepEqual(await debug.listArrays(), ['a$']);
    assert.deepEqual(await debug.inspectArray('a$'), [2]);
    assert.equal(await debug.inspectElement('a$', [0]), null);
    assert.deepEqual(await debug.inspectElement('a$', [1]), {kind: 'string', value: 'neighbour'});
    assert.equal(await debug.inspectElement('a$', [0]), null);
    assert.deepEqual(await debug.inspectArrayPage('a$'), {
        upperBounds: [2],
        cells: [
            {indices: [0], value: null},
            {indices: [1], value: {kind: 'string', value: 'neighbour'}},
            {indices: [2], value: {kind: 'string', value: ''}}
        ],
        nextIndices: null
    });
    debug.continue();
    assert.equal((await debug.waitForStop()).basicLine, 90);
    assert.deepEqual(await debug.inspectArray('a$'), [2]);
    assert.deepEqual(await debug.inspectElement('a$', [0]), {kind: 'string', value: 'sample'});
    debug.continue();
    const done = await debug.waitForExit();
    assert.equal(done.exitCode, 0, done.stderr.toString());
    assert.equal(done.stdout.toString('latin1'), 'sample\r\n');
    assert.equal(done.stderr.length, 0);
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
        '{"cmd":"listArrays","name":"a%"}\n',
        '{"cmd":"inspectField","name":"rec"}\n',
        '{"cmd":"inspectField","name":"rec","field":"field%(0)"}\n',
        '{"cmd":"inspectField","name":"rec","field":"child.x%"}\n',
        '{"cmd":"inspectField","name":"rec","field":"x%","extra":1}\n',
        '{"cmd":"inspectArray"}\n',
        '{"cmd":"inspectArray","name":""}\n',
        '{"cmd":"inspectArray","name":"a(0)"}\n',
        '{"cmd":"inspectArray","name":"x%","indices":[0]}\n',
        '{"cmd":"inspectElement","name":"a%%","indices":[]}\n',
        '{"cmd":"inspectElement","name":"a%%","indices":[01]}\n',
        '{"cmd":"inspectElement","name":"a%%","indices":[-1]}\n',
        '{"cmd":"inspectElement","name":"a%%","indices":[1e1]}\n',
        '{"cmd":"inspectElement","name":"a%%","indices":[2147483648]}\n',
        '{"cmd":"inspectElement","name":"a(0)","indices":[0]}\n',
        '{"cmd":"inspectElement","indices":[0],"name":"a"}\n',
        '{"cmd":"inspectElement","name":"a","indices":[0],"extra":1}\n',
        JSON.stringify({cmd: 'inspectElement', name: 'a', indices: Array(33).fill(0)})+'\n',
        JSON.stringify({cmd: 'setBasicBreakpoints', lines: Array(65).fill(10)})+'\n']) {
        const run = await runRawDebug(executable, command, {end: true});
        assert.equal(run.code, 1);
        assert.equal(run.stdout, '');
        assert.match(run.stderr, /Compiled debug protocol: invalid/);
    }
});
