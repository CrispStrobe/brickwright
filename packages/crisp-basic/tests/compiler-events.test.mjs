// SPDX-License-Identifier: BSD-3-Clause
// Revision 5 event handlers (ON CLOSE/TIME/MOVE/MOUSE/SYS) and RESTORE LOCAL.
// Generated applications run against a scripted host that keeps the
// reference's model: operation 23 sets a trap slot to a handler id, events
// are queued only while their trap is set and carry the id current at queue
// time, and operation 24 dequeues one. Behavior that the scripted host
// asserts was checked against native BBCSDL in native-sdl-events.test.mjs.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {buildExtendedCompiledC} from '../src/compiler-extended-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {createCompiledWasmSession, runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';
import {GRAPHICS_EVENT_KINDS, GRAPHICS_OPERATIONS, GRAPHICS_STATUS_ESCAPE, graphicsOperation,
    graphicsOperationRevision} from '../src/graphics-protocol.mjs';

const compiler = process.env.WASI_CC || (process.env.WASI_SDK_PATH && path.join(process.env.WASI_SDK_PATH, 'bin', 'clang')) || process.env.EMCC || 'emcc';
const available = (() => {
    try {
        const command = resolveToolCommand(compiler, ['--version']);
        return spawnSync(command.executable, command.args, {timeout: 10000}).status === 0;
    } catch { return false; }
})();
const options = {skip: !available && process.env.CRISPBASIC_REQUIRE_WASM_TOOLCHAIN !== '1' && 'WASI compiler unavailable'};
const text = bytes => Buffer.from(bytes).toString('latin1').replace(/\r\n/g, '\n');
const lines = (...items) => items.join('\n') + '\n';
const WM_TIMER = 0x113, WM_CLOSE = 16;

async function compile(t, source, target = 'wasm32-wasi') {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-events-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
    const c = compileSource(source, {target, filename: 'events.bas'}).c;
    await writeFile(sourcePath, c);
    await buildExtendedCompiledC({sourcePath, target, output, cc: compiler});
    return {c, bytes: await readFile(output)};
}

/** The reference's event model. script(operation, args, host) may fire
 * events (host.fire) before the request completes, or return a reply. */
function eventHost(script = () => {}) {
    const traps = [0, 0, 0, 0, 0, 0], queue = [], requests = [];
    const host = {requests, traps, queue, fired: 0, polls: 0,
        fire(kind, msg, wparam = 0, lparam = 0) {
            // putevt: only while the trap is set; 31 usable slots.
            if (traps[kind] && queue.length < 31) queue.push([traps[kind], msg, wparam, lparam]);
        },
        request(operation, args) {
            requests.push([operation, ...Array.from(args)]);
            const reply = script(operation, Array.from(args), host);
            if (reply !== undefined) return reply;
            if (operation === GRAPHICS_OPERATIONS.EVENT_TRAP) { traps[args[0]] = args[1]; return []; }
            if (operation === GRAPHICS_OPERATIONS.EVENT_POLL) return queue.shift() ?? [0, 0, 0, 0];
            return new Array(graphicsOperation(operation).resultsCount).fill(0);
        }};
    return host;
}

async function both(bytes, script) {
    const direct = eventHost(script), directResult = await runCompiledWasm(bytes, {onGraphics: (o, a) => direct.request(o, a)});
    const worker = eventHost(script);
    const session = createCompiledWasmSession({timeoutMs: 30000});
    try {
        const workerResult = await session.run(bytes, {onGraphics: async (o, a) => worker.request(o, a)});
        assert.deepEqual(text(workerResult.stdout), text(directResult.stdout));
        assert.equal(workerResult.exitCode, directResult.exitCode);
        assert.deepEqual(worker.requests.filter(([o]) => o !== 24), direct.requests.filter(([o]) => o !== 24));
    } finally { await session.dispose(); }
    return {requests: direct.requests, workerRequests: worker.requests, stdout: text(directResult.stdout), exitCode: directResult.exitCode,
        stderr: text(directResult.stderr ?? [])};
}
// Requests without the empty polls, for exact sequence assertions.
const significant = requests => requests.filter(([o, ...rest]) => o !== 24).map(r => r.join(','));

test('operations 23 and 24 are revision 5', () => {
    assert.equal(GRAPHICS_OPERATIONS.EVENT_TRAP, 23);
    assert.equal(GRAPHICS_OPERATIONS.EVENT_POLL, 24);
    assert.deepEqual(graphicsOperation(23), {argumentsCount: 2, resultsCount: 0});
    assert.deepEqual(graphicsOperation(24), {argumentsCount: 0, resultsCount: 4});
    assert.deepEqual([21, 23, 24].map(graphicsOperationRevision), [4, 5, 5]);
    assert.deepEqual(GRAPHICS_EVENT_KINDS, {TIME: 1, CLOSE: 2, MOVE: 3, SYS: 4, MOUSE: 5});
});

test('registration stores the handler without running it; RETURN resumes', options, async t => {
    const {bytes} = await compile(t, lines('PRINT ;@msg%;",";@wparam%;",";@lparam%',
        'ON TIME PRINT "tick";@msg% : RETURN', 'PRINT "registered"', 'WAIT 1', 'PRINT "after"', 'ON TIME OFF', 'WAIT 1', 'PRINT "off"'));
    const run = await both(bytes, (operation, args, host) => { if (operation === 6) host.fire(1, WM_TIMER); });
    assert.equal(run.stdout, '0,0,0\nregistered\ntick275\nafter\noff\n');
    assert.deepEqual(significant(run.requests), ['23,1,1', '6,1', '23,1,0', '6,1']);
});

test('queued events nest: each handler statement boundary delivers the next event', options, async t => {
    // Native BBCSDL with three queued close events prints <16<16<16>>> too.
    const {bytes} = await compile(t, lines('ON CLOSE PRINT "<";@msg%;:PRINT ">";:RETURN', 'WAIT 5', 'PRINT', 'PRINT "end"'));
    const run = await both(bytes, (operation, args, host) => {
        if (operation === 6) for (let i = 0; i < 3; i++) host.fire(2, WM_CLOSE);
    });
    assert.equal(run.stdout, '<16<16<16>>>\nend\n');
});

test('LOCAL saves the trap and ENDPROC restores it; OFF continues the record', options, async t => {
    const {bytes} = await compile(t, lines('ON TIME PRINT "outer";:RETURN', 'PROCa', 'WAIT 1', 'PRINT', 'END',
        'DEF PROCa', 'ON TIME LOCAL PRINT "inner";:RETURN', 'WAIT 1', 'ON MOUSE LOCAL OFF : PRINT "|";', 'ENDPROC'));
    const run = await both(bytes, (operation, args, host) => { if (operation === 6) host.fire(1, WM_TIMER); });
    assert.equal(run.stdout, 'inner|outer\n');
    // MOUSE was 0 and stays 0: LOCAL OFF changes nothing the host must hear.
    assert.deepEqual(significant(run.requests), ['23,1,1', '23,1,2', '6,1', '23,1,1', '6,1']);
});

test('an event queued before OFF still runs its original handler', options, async t => {
    const {bytes} = await compile(t, lines('ON TIME PRINT "late";:RETURN', 'ON TIME OFF', 'PRINT "|"'));
    const run = await both(bytes, (operation, args, host) => {
        // The event arrives while the program is switching the trap off.
        if (operation === 23 && args[1] === 0) host.fire(1, WM_TIMER);
    });
    assert.equal(run.stdout, 'late|\n');
});

test('QUIT, END and ERROR inside handlers', options, async t => {
    const quit = await compile(t, lines('ON CLOSE IF @lparam%=0 PRINT "bye" : QUIT 3 ELSE RETURN', 'WAIT 1', 'WAIT 1', 'PRINT "no"'));
    const closing = await both(quit.bytes, (operation, args, host) => {
        if (operation === 6) host.fire(2, WM_CLOSE, 0, host.fired++ ? 0 : 7);
    });
    assert.equal(closing.stdout, 'bye\n');
    assert.equal(closing.exitCode, 3);
    const trapped = await compile(t, lines('ON ERROR PRINT "E";ERR;" ";REPORT$;" ";ERL : END',
        'ON MOUSE ERROR 100, "boom" : RETURN', 'x%=1', 'WAIT 1', 'PRINT "not reached"'));
    const error = await both(trapped.bytes, (operation, args, host) => { if (operation === 6) host.fire(5, 0x201, 1, 0x100020); });
    assert.equal(error.stdout, 'E100 boom 2\n');
});

test('the interrupted statement keeps its line for later errors', options, async t => {
    const {bytes} = await compile(t, lines('ON ERROR PRINT "E";ERR;" at ";ERL : END', 'ON SYS z%=@wparam% : RETURN',
        'WAIT 1', 'PRINT z%', 'y%=1/0'));
    const run = await both(bytes, (operation, args, host) => { if (operation === 6) host.fire(4, 0x802, 65536, 0); });
    assert.equal(run.stdout, '     65536\nE18 at 5\n');
});

test('events queued during WAIT run before the next statement', options, async t => {
    const {bytes} = await compile(t, lines('n%=0', 'ON MOVE n%+=1 : RETURN', 'WAIT 1 : PRINT n%', 'PRINT n%'));
    const run = await both(bytes, (operation, args, host) => { if (operation === 6) host.fire(3, 5, 1, 0x1000100); });
    assert.equal(run.stdout, '         1\n         1\n');
});

test('LOCAL $$ restores the guarded WASM EVAL snapshot after a timer runs', options, async t => {
    const source = lines('ON TIME PROCtimer : RETURN',
        'IF EVAL("@platform%:PRINT 7") THEN', 'outer$=$(!332)', 'ENDIF',
        'PRINT RIGHT$(outer$,1);RIGHT$(middle$,1);RIGHT$(inner$,1);":";ticks%', 'END',
        'DEF PROCtimer', 'LOCAL $$!332',
        'IF EVAL("1:PRINT 8") middle$=$(!332)', 'PROCinner(!332)', 'ticks%+=1', 'ENDPROC',
        'DEF PROCinner(ptr%%)', 'LOCAL $$ptr%%',
        'IF EVAL("1:PRINT 9") inner$=$(!332)', 'ENDPROC');
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {bytes} = await compile(t, source, target);
        const clockGate = new Int32Array(new SharedArrayBuffer(4));
        const run = await both(bytes, (operation, args, host) => {
            if (operation === GRAPHICS_OPERATIONS.HOST_TEXT && args[0] === 6) {
                host.fire(GRAPHICS_EVENT_KINDS.TIME, WM_TIMER);
                // Advance the clock by a full polling interval after EVAL
                // has begun. The timer then arrives at the guarded statement.
                Atomics.wait(clockGate, 0, 0, 20);
                return [4, 1, 0];
            }
        });
        assert.equal(run.exitCode, 0, run.stderr);
        assert.equal(run.stdout, '789:1\n');
    }
});

test('a trapped error discards a WASM LOCAL accumulator frame', options, async t => {
    const {bytes} = await compile(t, lines('ON ERROR PRINT ERR : END', 'PROCfail(!332)', 'END',
        'DEF PROCfail(ptr%%)', 'LOCAL $$ptr%%', 'n%=EVAL("1")', 'ERROR 42,"discard"', 'ENDPROC'));
    const run = await both(bytes);
    assert.equal(run.exitCode, 0, run.stderr);
    assert.equal(run.stdout.trim(), '42');
});

test('the WASM LOCAL accumulator rejects other addresses even without EVAL', options, async t => {
    const {bytes} = await compile(t, lines('ON ERROR PRINT ;ERR : END', 'PROCtry(0)', 'PRINT "unexpected return"', 'END',
        'DEF PROCtry(ptr%%)', 'LOCAL $$ptr%%', 'ENDPROC'));
    const run = await both(bytes);
    assert.equal(run.exitCode, 0, run.stderr);
    assert.equal(run.stdout, '8\n');
});

test('a statement loop observes events without any other request', options, async t => {
    const {bytes} = await compile(t, lines('n%=0', 'ON TIME n%+=1 : RETURN', 'REPEAT UNTIL n%>=3', 'PRINT "done"'));
    const run = await both(bytes, (operation, args, host) => {
        if (operation === 24 && ++host.polls % 2 === 0) host.fire(1, WM_TIMER);
    });
    assert.equal(run.stdout, 'done\n');
});

test('an idle trap polls at most about once per centisecond', options, async t => {
    const {bytes} = await compile(t, lines('ON TIME RETURN', 'T%=TIME', 'FOR I%=1 TO 300000 : NEXT', 'PRINT TIME-T%'));
    for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
        const host = eventHost(), result = await run(bytes, {onGraphics: (o, a) => host.request(o, a)});
        assert.equal(result.exitCode, 0, text(result.stderr));
        const elapsed = Number(text(result.stdout).trim());
        const polls = host.requests.filter(([operation]) => operation === GRAPHICS_OPERATIONS.EVENT_POLL).length;
        assert.ok(polls > 0 && polls <= elapsed + 3, `${run.name}: ${polls} polls in ${elapsed} cs`);
        t.diagnostic(`${run.name}: ${polls} empty polls in ${elapsed} cs`);
    }
});

test('ON event LOCAL needs the routine frame on top of the stack (error 12)', options, async t => {
    const {bytes} = await compile(t, lines('ON ERROR PRINT "E";ERR : END', 'PROCa', 'END',
        'DEF PROCa', 'REPEAT', 'ON TIME LOCAL OFF', 'UNTIL TRUE', 'ENDPROC'));
    const run = await both(bytes);
    assert.equal(run.stdout, 'E12\n');
});

test('Escape reported on a poll is BASIC error 17 at the statement boundary', options, async t => {
    const {bytes} = await compile(t, lines('ON ERROR PRINT "E";ERR : END', 'n%=0', 'ON TIME RETURN', 'REPEAT : n%+=1 : UNTIL FALSE'));
    const run = await both(bytes, (operation, args, host) =>
        operation === 24 && ++host.polls === 3 ? {status: GRAPHICS_STATUS_ESCAPE} : undefined);
    assert.equal(run.stdout, 'E17\n');
});

test('RESTORE LOCAL restores LOCALs and the previous handler before ERROR', options, async t => {
    const source = lines('ON ERROR PRINT "outer ";ERR;" ";x%;" ";y% : END', 'x%=1 : y%=2', 'PROCa(9)', 'END',
        'DEF PROCa(y%)', 'LOCAL x%', 'x%=5', 'ON ERROR LOCAL IF ERR<>17 RESTORE LOCAL : ERROR ERR, REPORT$ ELSE PRINT "esc"',
        'ERROR 42, "boom"', 'ENDPROC');
    const {bytes} = await compile(t, source);
    assert.equal((await both(bytes)).stdout, 'outer 42 1 2\n');
    // The library form: simple statements may run before the ERROR.
    const later = await compile(t, source.replace('RESTORE LOCAL : ERROR ERR, REPORT$', 'RESTORE LOCAL : PRINT ;x%;" "; : ERROR ERR, REPORT$'));
    assert.equal((await both(later.bytes)).stdout, '1 outer 42 1 2\n');
});

const refuses = (source, code, line, column, options = {target: 'wasm32-wasi'}) => {
    assert.throws(() => compileSource(source, {filename: 'events.bas', ...options}),
        error => error instanceof CompileError && error.code === code && error.line === line && error.column === column,
        source);
};
test('handler and RESTORE LOCAL forms outside the compiled subset refuse explicitly', () => {
    // A path that leaves the line would run the program after the registration.
    refuses('ON TIME PRINT 1\nEND\n', 'unsupported-event-handler', 1, 4);
    refuses('ON TIME IF x% RETURN\nEND\n', 'unsupported-event-handler', 1, 4);
    refuses('ON TIME IF x% RETURN ELSE IF y% RETURN\nEND\n', 'unsupported-event-handler', 1, 4);
    refuses('ON CLOSE GOTO 20 : RETURN\nEND\n', 'unsupported-event-handler', 1, 10);
    refuses('ON CLOSE ON TIME RETURN : RETURN\nEND\n', 'unsupported-event-handler', 1, 13);
    refuses('IF x% ON TIME RETURN\nEND\n', 'unsupported-event-handler', 1, 10);
    refuses('ON TIME LOCAL OFF\nEND\n', 'syntax', 1, 1);
    refuses('ON TIME RETURN 20\nEND\n', 'unsupported-event-handler', 1, 9);
    refuses('PROCa\nEND\nDEF PROCa\nRESTORE LOCAL\nENDPROC\n', 'unsupported-restore-local', 4, 1);
    refuses('PROCa\nEND\nDEF PROCa\nRESTORE LOCAL : PRINT\nENDPROC\n', 'unsupported-restore-local', 4, 1);
    refuses('PROCa\nEND\nDEF PROCa\nREPEAT : RESTORE LOCAL : UNTIL TRUE : ERROR 1, "x"\nENDPROC\n', 'unsupported-restore-local', 4, 10);
    refuses('RESTORE LOCAL : ERROR 1, "x"\n', 'syntax', 1, 1);
    // Without an event provider the trap is a graphics-host requirement.
    assert.throws(() => compileSource('ON TIME RETURN\nEND\n', {filename: 'events.bas'}),
        error => error instanceof CompileError && error.code === 'unsupported-graphics-target');
});

test('handlers admit the other revision-5 statements; a slice RHS that reaches a handler is checked with it', () => {
    // Straight-line SYS, OSCLI and indirection stores are handler statements.
    const native = {target: 'native', allowNativeGraphics: true, filename: 'events.bas'};
    compileSource('ON SYS SYS "SDL_GetPerformanceCounter" TO t% : RETURN\nWAIT 1\nEND\n', native);
    compileSource('DIM b%% 8\nON TIME ?b%% = 1 : RETURN\nWAIT 1\nEND\n', native);
    compileSource('ON CLOSE OSCLI "TEMPO 3" : QUIT\nWAIT 1\nEND\n', {target: 'wasm32-wasi', filename: 'events.bas'});
    // A FN called by the slice RHS reaches statement boundaries, where a
    // handler that writes the target may run.
    refuses('ON TIME s$ = "zz" : RETURN\ns$ = "abc"\nLEFT$(s$) = FNx\nEND\nDEF FNx\nt$ = "q"\n= "X"\n', 'reentrant-slice', 3, 13);
    refuses('DIM b%% 8\nON TIME ?b%% = 1 : RETURN\ns$ = "abc"\nLEFT$(s$) = FNx\nEND\nDEF FNx\nt$ = "q"\n= "X"\n', 'reentrant-slice', 4, 13,
        {target: 'native', allowNativeGraphics: true});
    compileSource('ON TIME t$ = "zz" : RETURN\ns$ = "abc"\nLEFT$(s$) = FNx\nEND\nDEF FNx\nt$ = "q"\n= "X"\n',
        {target: 'wasm32-wasi', filename: 'events.bas'});
});

test('SDLIDE and TouchIDE handler lines compile in isolation', () => {
    const source = lines('*SYS 4', 'ON SYS Zoom% += @wparam% : RETURN', 'ON MOVE Reset% OR= @msg% == 5 : RETURN',
        'ON TIME PROCtimer : RETURN',
        'ON CLOSE IF @lparam%=0 IF FNoktoditch IF FNexit PROCcleanup : QUIT ELSE RETURN',
        'ON MOVE PROCmove(@msg%, @wparam%, @lparam%) : RETURN', 'ON TIME PROCtimer : RETURN',
        'ON MOUSE PROCmouse(@wparam%, @lparam%) : RETURN', 'ON SYS PROCscroll(@lparam%) : RETURN',
        'PROCedit', 'END',
        'DEF PROCedit', 'LOCAL changed%, undolevel%, click%()', 'DIM click%(2)',
        'ON TIME LOCAL OFF', 'ON MOUSE LOCAL OFF', 'ON MOUSE LOCAL click% = TRUE : RETURN',
        'ON MOVE LOCAL Resized% OR= (@msg% == 5) : RETURN', 'ON MOUSE LOCAL click%() = @msg%,@wparam%,@lparam% : RETURN',
        'ON CLOSE LOCAL IF FNsafetoexit(changed%, undolevel%) QUIT ELSE \\',
        '\\              IF FNsafetoexit(changed%, undolevel%) QUIT ELSE RETURN',
        'ON ERROR LOCAL IF ERR<>17 RESTORE LOCAL : ERROR ERR, REPORT$ ELSE \\',
        '\\ PRINT "Escape"',
        'ENDPROC',
        'DEF PROCtimer : ENDPROC', 'DEF PROCcleanup : ENDPROC', 'DEF PROCmove(m%, w%, l%) : ENDPROC',
        'DEF PROCmouse(w%, l%) : ENDPROC', 'DEF PROCscroll(l%) : ENDPROC',
        'DEF FNoktoditch = TRUE', 'DEF FNexit = TRUE', 'DEF FNsafetoexit(c%, u%) = TRUE');
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) compileSource(source, {target, filename: 'ide-events.bas'});
    compileSource(source, {allowNativeGraphics: true, filename: 'ide-events.bas'});
});

// RESTORE LOCAL needs no host: native C against the pinned console
// interpreter (built by npm run build:native, or named by
// CRISP_BASIC_TEST_NATIVE_EXECUTABLE).
const consoleReference = (await import('./native-test-executable.mjs')).executable;
const {existsSync} = await import('node:fs');
const consoleOptions = {skip: !existsSync(consoleReference) && 'native console interpreter not built', timeout: 120000};
const restoreLocalPrograms = [
    lines('ON ERROR PRINT "outer ";ERR;" ";x%;" ";y%;" ";z% : END', 'x%=1 : y%=2 : z%=3', 'PROCa(9)', 'END',
        'DEF PROCa(y%)', 'LOCAL x%', 'x%=5', 'ON ERROR LOCAL PRINT "first" : END',
        'ON ERROR LOCAL IF ERR<>17 RESTORE LOCAL : PRINT ;x%;" "; : ERROR ERR, REPORT$ ELSE PRINT "esc"',
        'PROCb', 'ENDPROC', 'DEF PROCb', 'LOCAL z%', 'z%=7',
        'ON ERROR LOCAL RESTORE LOCAL : PRINT "b";z%;" "; : ERROR ERR+1, REPORT$', 'ERROR 42, "boom"', 'ENDPROC'),
    lines('ON ERROR PRINT "outer ";ERR;" ";DIM(a%(),1);" ";n% : END', 'DIM a%(2) : n%=1', 'v%=FNf(4)', 'END',
        'DEF FNf(n%)', 'LOCAL a%() : DIM a%(n%)', 'ON ERROR LOCAL RESTORE LOCAL : ERROR 50, "x"', 'ERROR 1, "y"', '=0'),
    // TouchIDE FNfindreplace: RESTORE LOCAL pops the body's records, then
    // unret() copies RETURN formals (strings, numbers, arrays, crossed and
    // shadowed names) to the caller's actuals, then restores the formals.
    lines('f$ = "outer f" : r$ = "outer r" : n = 1 : k% = 2 : x$ = "x0" : y$ = "y0"',
        'DIM arr(2) : arr() = 1, 2, 3',
        'PROCtry(1) : PRINT x$, y$, n, k%',
        'PROCtry(2) : PRINT x$, y$, n, k%',
        'x$ = "x0"',
        'PROCself : PRINT f$, r$',
        'PROCarr : PRINT arr(0), arr(1), arr(2)',
        'PROCnested : PRINT x$, y$',
        'PRINT FNnormal(x$, y$), x$, y$',
        'END',
        'DEF PROCtry(mode%)',
        'ON ERROR LOCAL PRINT "outer trap "; ERR; " "; REPORT$ : ENDPROC',
        'PRINT FNfr(x$, y$, n, k%, mode%)',
        'ENDPROC',
        'DEF FNfr(RETURN f$, RETURN r$, RETURN a, RETURN b%, m%)',
        'LOCAL z$, x$',
        'ON ERROR LOCAL IF ERR = 17 THEN = FALSE ELSE RESTORE LOCAL : ERROR ERR, REPORT$',
        'f$ = "changed f" + STR$ m% : r$ = "changed r" : a = 42.5 : b% = 7 : z$ = "z" : x$ = "lx"',
        'IF m% = 1 ERROR 100, "boom"',
        'ERROR 17, "Escape"',
        '= TRUE',
        'DEF PROCself',
        'ON ERROR LOCAL PRINT "self trap "; REPORT$ : ENDPROC',
        'PROCs2(f$, r$)',
        'ENDPROC',
        'DEF PROCs2(RETURN r$, RETURN f$)',
        'ON ERROR LOCAL RESTORE LOCAL : ERROR 101, "s2"',
        'r$ = "R from f" : f$ = "F from r"',
        'PRINT "inside "; f$; " "; r$',
        'ERROR 1, "x"',
        'ENDPROC',
        'DEF PROCarr',
        'ON ERROR LOCAL PRINT "arr trap "; REPORT$ : ENDPROC',
        'PROCa2(arr())',
        'ENDPROC',
        'DEF PROCa2(RETURN q())',
        'LOCAL t',
        'ON ERROR LOCAL RESTORE LOCAL : PRINT "restored" : ERROR 102, "a2"',
        'q() = 9, 8, 7',
        'ERROR 1, "y"',
        'ENDPROC',
        'DEF PROCnested',
        'ON ERROR LOCAL PRINT "nested trap "; REPORT$; " "; x$ : ENDPROC',
        'PROCn1(x$)',
        'ENDPROC',
        'DEF PROCn1(RETURN x$)',
        'ON ERROR LOCAL RESTORE LOCAL : ERROR ERR, REPORT$ + " via n1"',
        'x$ = "n1 " + x$',
        'PROCn2(y$)',
        'ENDPROC',
        'DEF PROCn2(RETURN y$)',
        'ON ERROR LOCAL RESTORE LOCAL : ERROR ERR, REPORT$ + " via n2"',
        'y$ = "n2 set"',
        'ERROR 103, "deep"',
        'ENDPROC',
        'DEF FNnormal(RETURN p$, RETURN q$)',
        'ON ERROR LOCAL IF ERR = 17 THEN p$ = "esc" : = 5 ELSE RESTORE LOCAL : ERROR ERR, REPORT$',
        'q$ = "q set"',
        'ERROR 17, "Escape"',
        '= 0')
];
test('RESTORE LOCAL matches the native console interpreter', consoleOptions, async t => {
    const {createNativeSession} = await import('../index.mjs');
    const session = createNativeSession({executable: consoleReference});
    t.after(() => session.dispose());
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-restore-local-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    for (const [index, source] of restoreLocalPrograms.entries()) {
        const reference = await session.run(source);
        assert.equal(reference.status, 'completed', JSON.stringify(reference.error));
        const cPath = path.join(directory, `p${index}.c`), executable = path.join(directory, `p${index}`);
        await writeFile(cPath, compileSource(source, {filename: 'restore-local.bas'}).c);
        const build = spawnSync(process.env.CRISP_BASIC_C99_CC || (process.platform === 'darwin' ? 'cc' : 'gcc'),
            ['-std=c99', '-O1', cPath, '-lm', '-o', executable], {encoding: 'utf8', timeout: 60000});
        assert.equal(build.status, 0, build.stderr);
        const run = spawnSync(executable, {encoding: 'latin1', timeout: 10000});
        assert.equal(run.stdout, reference.text, source);
        t.diagnostic(JSON.stringify(reference.text));
    }
});

test('a busy timer coalesces ticks and yields to the main program on both WASM routes', options, async t => {
    const {EVENT_POLL, EVENT_TRAP, POINT, WAIT} = GRAPHICS_OPERATIONS;
    const {bytes} = await compile(t, lines('n%=0',
        'ON TIME n%+=1 : p%=POINT(0,0) : WAIT 1 : p%=POINT(0,0) : WAIT 1 : RETURN',
        'FOR i%=1 TO 3', 'WAIT 77', 'PRINT ;i%;":";n%', 'NEXT', 'ON TIME OFF', 'END'));
    const run = await both(bytes, (operation, args, host) => {
        if ((operation === WAIT && args[0] === 77) || operation === POINT) host.fire(GRAPHICS_EVENT_KINDS.TIME, WM_TIMER);
    });
    assert.equal(run.exitCode, 0, run.stderr);
    assert.equal(run.stdout, '1:1\n2:2\n3:3\n');
    const iteration = [[WAIT, 77], [POINT, 0, 0], [WAIT, 1], [POINT, 0, 0], [WAIT, 1]];
    for (const [mode, requests] of [['direct', run.requests], ['worker', run.workerRequests]]) {
        assert.deepEqual(requests.filter(([operation]) => operation !== EVENT_POLL),
            [[EVENT_TRAP, GRAPHICS_EVENT_KINDS.TIME, 1], ...iteration, ...iteration, ...iteration,
                [EVENT_TRAP, GRAPHICS_EVENT_KINDS.TIME, 0]], mode);
        const polls = requests.filter(([operation]) => operation === EVENT_POLL).length;
        assert.ok(polls <= 36, `${mode}: received ${polls} event polls before the program stopped the timer`);
        t.diagnostic(`${mode}: ${polls} event polls across three iterations`);
    }
});
