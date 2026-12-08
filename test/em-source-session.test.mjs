// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createEmSourceSession, EM_SOURCE_STEP_KINDS} from '../overlay/scratch-gui/src/lib/bw-lang/em-source-session.js';

// The line events of ACK's em_int for
//   int square(int n) { int r = n * n; return r; }            (lines 3-7)
//   int main(void) { ... for (i = 1; i <= 3; i++) total += square(i); ... }
// compiled with `ack -mem44 -NL`, as measured on the native interpreter.
const MAIN = 2147483572;
const SQUARE = 2147483536;
const TRACE = [[11, MAIN], [12, MAIN], [12, MAIN],
    ...[0, 1, 2].flatMap(() => [[13, MAIN], [5, SQUARE], [6, SQUARE], [12, MAIN], [12, MAIN]]),
    [15, MAIN], [16, MAIN]];

/** A runner that applies em_int's -E/-B/-S rules to TRACE. */
const fakeRunner = () => {
    const requests = [];
    const run = async request => {
        requests.push(request);
        const {after = 0, breakpoints = [], step = null, frame = null} = request.lineStop ?? {};
        for (let index = after; request.lineStop && index < TRACE.length; index++) {
            const [line, at] = TRACE[index];
            if (breakpoints.includes(line) || step === 'into' || step === 'over' && at >= frame ||
                step === 'out' && at > frame) {
                return {exitCode: null, stdout: new TextEncoder().encode(`${index}`), stderr: new Uint8Array(),
                    lineStop: {events: index + 1, instructionsExecuted: 10 * (index + 1), line, file: 'prog.c',
                        frame: at, nextPC: 4 * line}};
            }
        }
        return {exitCode: 0, stdout: new TextEncoder().encode('14\n'), stderr: new Uint8Array(),
            ...(request.lineStop ? {lineStop: null} : {})};
    };
    return {run, requests};
};

const session = runner => createEmSourceSession({run: runner.run, artifact: new Uint8Array([0xad, 0x0e]),
    file: 'prog.c', source: {id: 'code:c', digest: 'd'}});

test('EM source sessions offer the same step kinds as the instruction-level debugger', () => {
    assert.deepEqual(EM_SOURCE_STEP_KINDS, ['statement', 'line', 'line-over', 'line-out']);
});

test('without breakpoints Start runs the program plainly to its end', async () => {
    const runner = fakeRunner();
    const debug = session(runner);
    const end = await debug.start();
    assert.deepEqual(end, {exitCode: 0});
    assert.equal(runner.requests[0].lineStop, undefined);
    assert.equal(new TextDecoder().decode(debug.output.stdout), '14\n');
});

test('breakpoints stop in the callee and Continue replays to the next hit', async () => {
    const runner = fakeRunner();
    const debug = session(runner);
    debug.setBreakpoints([5, 5, 0, -1]);
    assert.deepEqual(debug.breakpoints, [5]);
    const first = await debug.start();
    assert.equal(first.reason, 'breakpoint');
    assert.deepEqual([first.events, first.location.line, first.location.frame], [5, 5, SQUARE]);
    const second = await debug.continue();
    assert.equal(second.events, 10);
    assert.ok(second.id > first.id, 'every stop gets a new id');
    assert.deepEqual(runner.requests[1].lineStop, {after: 5, breakpoints: [5]});
    await debug.continue();
    assert.deepEqual(await debug.continue(), {exitCode: 0});
    assert.equal(debug.stop, null);
});

test('step over, into and out follow frames from the current stop', async () => {
    const runner = fakeRunner();
    const debug = session(runner);
    debug.setBreakpoints([13]);
    assert.equal((await debug.start()).location.line, 13);
    const over = await debug.step('line-over');
    assert.deepEqual([over.reason, over.location.line, over.location.frame], ['step', 12, MAIN]);
    assert.deepEqual(runner.requests.at(-1).lineStop, {after: 4, step: 'over', frame: MAIN, breakpoints: [13]});
    debug.setBreakpoints([]);
    await debug.continue().then(() => null);
    const fresh = session(fakeRunner());
    fresh.setBreakpoints([13]);
    await fresh.start();
    const into = await fresh.step('line');
    assert.deepEqual([into.location.line, into.location.frame], [5, SQUARE]);
    const out = await fresh.step('line-out');
    assert.deepEqual([out.reason, out.location.line, out.location.frame], ['step', 12, MAIN]);
});

test('a breakpoint reached in a deeper frame during step over is reported as a breakpoint', async () => {
    const debug = session(fakeRunner());
    debug.setBreakpoints([13]);
    await debug.start();
    debug.setBreakpoints([13, 6]);
    const hit = await debug.step('line-over');
    assert.deepEqual([hit.reason, hit.location.line], ['breakpoint', 6]);
});

test('step over and out need a stop; unknown steps and too many breakpoints are refused', async () => {
    const debug = session(fakeRunner());
    assert.ok((await debug.step('line-over')).unsupported);
    assert.ok((await debug.step('sideways')).unsupported);
    assert.ok((await debug.continue()).unsupported);
    assert.ok(debug.setBreakpoints(Array.from({length: 65}, (_, i) => i + 1)).unsupported);
    const first = await debug.step('line');
    assert.deepEqual([first.events, first.location.line], [1, 11]);
});

test('stops in another file run on to the next stop in the authored file', async () => {
    const requests = [];
    const stopAt = (events, line, file) => ({exitCode: null, stdout: new Uint8Array(), stderr: new Uint8Array(),
        lineStop: {events, instructionsExecuted: events, line, file, frame: 9, nextPC: 0}});
    const debug = createEmSourceSession({file: 'editor.bas', artifact: new Uint8Array(1),
        run: async request => {
            requests.push(request.lineStop);
            return request.lineStop.after === 0 ? stopAt(1, 40, 'main.c') :
                request.lineStop.after === 1 ? stopAt(2, 41, 'main.c') : stopAt(3, 10, 'editor.bas');
        }});
    const stop = await debug.step('line');
    assert.deepEqual([stop.events, stop.location.line, stop.location.file], [3, 10, 'editor.bas']);
    assert.deepEqual(requests.map(lineStop => lineStop.after), [0, 1, 2]);
    assert.ok(requests.every(lineStop => lineStop.step === 'into'));
});

test('a program that never returns to the authored file shows an unmapped stop', async () => {
    let runs = 0;
    const debug = createEmSourceSession({file: 'main.c', artifact: new Uint8Array(1),
        run: async request => ({exitCode: null, stdout: new Uint8Array(), stderr: new Uint8Array(),
            lineStop: {events: (request.lineStop.after ?? 0) + 1, instructionsExecuted: ++runs, line: 40,
                file: 'helper.h', frame: 9, nextPC: 0}})});
    const stop = await debug.step('line');
    assert.equal(runs, 257);
    assert.deepEqual([stop.location.line, stop.location.unmapped, stop.location.file], [null, true, 'helper.h']);
});

test('host errors end the session with the output so far', async () => {
    const debug = createEmSourceSession({file: 'prog.c', artifact: new Uint8Array(1),
        run: async () => { throw Object.assign(new Error('EM execution exceeded 15000 ms'),
            {code: 'TIMEOUT', stdout: new TextEncoder().encode('partial'), stderr: new Uint8Array()}); }});
    const end = await debug.start();
    assert.equal(end.error.code, 'TIMEOUT');
    assert.equal(new TextDecoder().decode(debug.output.stdout), 'partial');
    assert.equal(debug.busy, false);
});

test('a second command while one runs is refused, and a disposed session ignores late results', async () => {
    let release;
    const debug = createEmSourceSession({file: 'prog.c', artifact: new Uint8Array(1),
        run: () => new Promise(resolve => { release = resolve; })});
    const pending = debug.step('line');
    assert.ok((await debug.step('line')).unsupported);
    debug.dispose();
    release({exitCode: null, stdout: new Uint8Array(), stderr: new Uint8Array(),
        lineStop: {events: 1, instructionsExecuted: 1, line: 1, file: 'prog.c', frame: 1, nextPC: 0}});
    assert.deepEqual(await pending, {stale: true});
    assert.equal(debug.stop, null);
});

// The program TRACE was measured on, compiled with line stops (ack -mem44 -NL)
// by the ACK package Brickwright ships, and run on that package's EM runner.
// ACK_EM_PACKAGE / ACK_EM_LINES_IMAGE still select another package or image.
const TRACED_PROGRAM = `#include <stdio.h>

int square(int n)
{
\tint r = n * n;
\treturn r;
}

int main(void)
{
\tint i, total = 0;
\tfor (i = 1; i <= 3; i++) {
\t\ttotal += square(i);
\t}
\tprintf("%d\\n", total);
\treturn 0;
}
`;
test('the real EM runner reproduces the measured trace', async () => {
    const {ackWasmBundle, loadAckCompiler} = await import('./helpers/ack-wasm-package.mjs');
    const packageDir = process.env.ACK_EM_PACKAGE || fileURLToPath(ackWasmBundle).replace(/\/$/, '');
    let image = process.env.ACK_EM_LINES_IMAGE ? new Uint8Array(readFileSync(process.env.ACK_EM_LINES_IMAGE)) : null;
    if (!image) {
        const {createCompiler} = await loadAckCompiler();
        const built = await createCompiler().compile({language: 'c', target: 'em44', lineNumbers: true,
            files: {'prog.c': TRACED_PROGRAM}});
        assert.equal(built.exitCode, 0, typeof built.stderr === 'string' ? built.stderr
            : new TextDecoder().decode(built.stderr ?? new Uint8Array()));
        image = built.artifact;
    }
    const {createEmRunner} = await import(pathToFileURL(`${packageDir}/em.mjs`));
    const runner = createEmRunner({baseURL: pathToFileURL(`${packageDir}/`), timeoutMs: 60000});
    const debug = createEmSourceSession({run: request => runner.run(request),
        artifact: image, file: 'prog.c'});
    const lines = [];
    // Statement steps report every line event; line steps merge a line's own events.
    for (let stop = await debug.step('statement'); stop?.location; stop = await debug.step('statement')) {
        lines.push([stop.location.line, stop.location.frame]);
    }
    assert.deepEqual(lines, TRACE);
    assert.equal(debug.finished.exitCode, 0);
    assert.equal(new TextDecoder().decode(debug.output.stdout), '14\n');
});

test('the Code IDE drives an EM session: breakpoints, steps, run to line and stop', async () => {
    const {createCodeIdeSession} = await import('../overlay/scratch-gui/src/lib/code-ide-session.js');
    const {createEmIdeAdapter} = await import('../overlay/scratch-gui/src/lib/bw-lang/em-ide-adapter.js');
    const ide = createCodeIdeSession();
    const runner = fakeRunner();
    let handle;
    const debug = createEmSourceSession({run: runner.run, artifact: new Uint8Array(1), file: 'prog.c',
        onChange: () => handle?.publish(adapter.read())});
    const ended = [];
    const adapter = createEmIdeAdapter({session: debug, source: 'c-source:abc', route: 'em44',
        onStopped: end => ended.push(end)});
    handle = ide.register(adapter);
    assert.equal(ide.read().phase, 'idle');
    debug.setBreakpoints([5]);
    await debug.start();
    let view = ide.read();
    assert.deepEqual([view.phase, view.line, view.stopReason], ['paused', 5, 'breakpoint']);
    assert.ok(view.commands.includes('continue') && view.commands.includes('step:line-over'));
    assert.ok(!view.commands.includes('pause'));
    assert.deepEqual(view.breakpoints.map(b => [b.requested, b.status]), [[5, 'bound']]);
    assert.equal(view.canRunToLine, true);

    const added = await ide.setBreakpoints(view.generation, [5, 15], 'c-source:abc');
    assert.deepEqual(added.value.map(b => [b.requested, b.status]), [[5, 'bound'], [15, 'requested']]);
    assert.deepEqual(await ide.command(view.generation, 'step:line-out', 'em44'), {accepted: true});
    view = ide.read();
    assert.deepEqual([view.line, view.stopReason], [12, 'step']);
    assert.ok(view.stopId > 1);

    await ide.setBreakpoints(view.generation, [], 'c-source:abc');
    assert.deepEqual(await ide.runToLine(view.generation, 15, 'c-source:abc'), {accepted: true, value: {line: 15}});
    view = ide.read();
    assert.deepEqual([view.line, view.stopReason], [15, 'run-to']);

    assert.deepEqual(await ide.command(view.generation, 'continue', 'em44'), {accepted: true});
    assert.equal(ide.read().phase, 'idle');
    assert.deepEqual(ended, [{exitCode: 0}]);
    assert.equal(new TextDecoder().decode(debug.output.stdout), '14\n');
});

test('Stop from the IDE ends the EM session at once', async () => {
    const {createCodeIdeSession} = await import('../overlay/scratch-gui/src/lib/code-ide-session.js');
    const {createEmIdeAdapter} = await import('../overlay/scratch-gui/src/lib/bw-lang/em-ide-adapter.js');
    const ide = createCodeIdeSession();
    const debug = session(fakeRunner());
    const ended = [];
    ide.register(createEmIdeAdapter({session: debug, source: 's', onStopped: end => ended.push(end)}));
    debug.setBreakpoints([13]);
    await debug.start();
    const {generation} = ide.read();
    assert.deepEqual(await ide.command(generation, 'stop'), {accepted: true});
    assert.equal(ide.read().phase, 'idle');
    assert.deepEqual(ended, [null]);
    assert.ok((await debug.continue()).unsupported, 'a stopped session runs nothing more');
});

test('a line step runs on through events of its own line, but a loop back stops', async () => {
    // One BASIC line lowered to C emits LIN per C statement and after each call.
    const events = [[7, 100, 40], [7, 100, 48], [7, 100, 56], [8, 100, 60], [7, 100, 40], [7, 100, 48]];
    const run = async request => {
        const {after = 0, step} = request.lineStop;
        const index = after;
        if (index >= events.length) return {exitCode: 0, stdout: new Uint8Array(), stderr: new Uint8Array(), lineStop: null};
        const [line, frame, nextPC] = events[index];
        return {exitCode: null, stdout: new Uint8Array(), stderr: new Uint8Array(),
            lineStop: {events: index + 1, instructionsExecuted: index, line, file: 'editor.bas', frame, nextPC}};
    };
    const debug = createEmSourceSession({run, artifact: new Uint8Array(1), file: 'editor.bas'});
    assert.equal((await debug.step('line')).events, 1);
    const next = await debug.step('line');
    assert.deepEqual([next.events, next.location.line], [4, 8]);
    const loop = await debug.step('line');
    assert.deepEqual([loop.events, loop.location.line], [5, 7]);
    const statement = await debug.step('statement');
    assert.deepEqual([statement.events, statement.location.line], [6, 7]);
});

test('known code lines bind breakpoints up front: bound, adjusted to the next code line, or unbound', async () => {
    const {createEmIdeAdapter, emModuleCodeLines} = await import('../overlay/scratch-gui/src/lib/bw-lang/em-ide-adapter.js');
    assert.deepEqual(emModuleCodeLines(' mes 2,2,2\n lin 13\n loc 1\n lin 5\nlabel1\n lin 13\n lin 6\n'), [5, 6, 13]);
    const runner = fakeRunner();
    const debug = session(runner);
    const adapter = createEmIdeAdapter({session: debug, source: 's', codeLines: [5, 6, 11, 12, 13, 15, 16]});
    // 4 has no code: it binds to 5 (the callee's first line). 40 is past the last code line.
    assert.deepEqual(adapter.setBreakpoints([4, 13, 40]).map(b => [b.requested, b.status, b.line]),
        [[4, 'adjusted', 5], [13, 'bound', 13], [40, 'unbound', null]]);
    assert.deepEqual(debug.breakpoints, [5, 13]);
    await debug.start();
    assert.equal(debug.stop.location.line, 13);
    await debug.continue();
    assert.equal(debug.stop.location.line, 5);
    const view = adapter.read();
    assert.deepEqual(view.sourceDebug.lines, [5, 6, 11, 12, 13, 15, 16]);
    assert.deepEqual(view.sourceDebug.breakpoints.map(b => b.status), ['adjusted', 'bound', 'unbound']);
    adapter.setBreakpoints([]);
    assert.deepEqual((await adapter.runToLine(14)).binding, {requested: 14, status: 'adjusted', line: 15});
    assert.equal(debug.stop.location.line, 15);
    assert.equal((await adapter.runToLine(99)).code, 'unbound-line');
});
