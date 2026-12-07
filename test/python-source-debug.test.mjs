// SPDX-License-Identifier: BSD-3-Clause
// Source debugging for Python in the console worker: Skulpt compiled with
// debugging suspends before a statement when the line-event core wants a
// look, and the worker holds that suspension (a real pause, not a replay)
// until debug-resume. The core's rules are tested directly; the worker is
// driven through the real Skulpt (packages/scratch-gui's dependency, or
// BW_SKULPT_DIR holding skulpt.min.js and optionally skulpt-stdlib.js).
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import test from 'node:test';
import {Worker} from 'node:worker_threads';
import {createLineEventCore} from '../overlay/scratch-gui/src/lib/bw-debug/line-event-core.js';
import {createPythonWorkerSource} from '../overlay/scratch-gui/src/lib/code-execution-workers.js';

test('line-event core: breakpoints, line steps, over and out', () => {
    const core = createLineEventCore();
    core.setBreakpoints([3]);
    assert.equal(core.wants(1), false);
    assert.equal(core.wants(3), true);
    assert.equal(core.decide(3, 1), 'breakpoint');
    // A breakpoint fires on every statement of its line, so a one-line loop
    // stops on each pass (Skulpt reports statements, not backward jumps).
    core.resume('continue', {line: 3, depth: 1});
    assert.equal(core.decide(3, 1), 'breakpoint');
    // line: a second statement on the stopped line runs on, the next line stops.
    core.setBreakpoints([]);
    core.resume('line', {line: 3, depth: 1});
    assert.equal(core.decide(3, 1), null);
    assert.equal(core.decide(4, 1), 'step');
    // line-over: a deeper frame runs on; back at the depth, the next line stops.
    core.resume('line-over', {line: 4, depth: 1});
    assert.equal(core.decide(8, 2), null);
    assert.equal(core.decide(9, 2), null);
    assert.equal(core.decide(5, 1), 'step');
    // statement: inside the call.
    core.resume('statement', {line: 5, depth: 1});
    assert.equal(core.decide(8, 2), 'step');
    // line-out: the caller's next event.
    core.resume('line-out', {line: 8, depth: 2});
    assert.equal(core.decide(9, 2), null);
    assert.equal(core.decide(5, 1), 'step');
    // continue: only breakpoints, and a pause.
    core.resume('continue', {line: 5, depth: 1});
    assert.equal(core.wants(6), false);
    core.pause();
    assert.equal(core.decide(6, 1), 'pause');
    // The worker embeds the core as text; it must stand alone.
    assert.equal(typeof new Function(`return ${createLineEventCore.toString()}`)()().decide, 'function');
});

function skulptSources () {
    const dir = process.env.BW_SKULPT_DIR || (() => {
        try {
            const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
            return join(requireGui.resolve('skulpt/dist/skulpt.min.js'), '..');
        } catch {
            return null;
        }
    })();
    if (!dir || !existsSync(join(dir, 'skulpt.min.js'))) return null;
    const stdlib = join(dir, 'skulpt-stdlib.js');
    return {core: readFileSync(join(dir, 'skulpt.min.js'), 'utf8'),
        stdlib: existsSync(stdlib) ? readFileSync(stdlib, 'utf8') : ''};
}

const sources = skulptSources();

/** Run Python with debugging; `onStop(stop, resume)` answers each stop. */
async function debugRun (code, debug, onStop) {
    const worker = new Worker(`const {parentPort} = require('node:worker_threads');
        globalThis.self = globalThis;
        globalThis.postMessage = value => parentPort.postMessage(value);
        ${createPythonWorkerSource(sources)}
        parentPort.on('message', data => self.onmessage({data}));`, {eval: true, execArgv: []});
    const stops = [];
    let output = '';
    try {
            await new Promise((resolve, reject) => {
                const timeout = setTimeout(() => reject(new Error(`debug run timed out after ${JSON.stringify(stops)}`)), 10000);
                worker.once('error', reject);
                worker.on('message', message => {
                    if (message.type === 'out') output += message.text;
                    else if (message.type === 'debug-stop') {
                        stops.push({...message, output});
                        const kind = onStop(message, stops.length);
                        worker.postMessage({type: 'debug-resume', runId: 'dbg', kind});
                    } else if (message.type === 'done') { clearTimeout(timeout); resolve(); }
                    else if (message.type !== 'output-reset') { clearTimeout(timeout); reject(new Error(message.text || message.type)); }
                });
                worker.postMessage({type: 'run', runId: 'dbg', code, maxOutputChars: 65536, debug});
            });
    } finally {
        await worker.terminate();
    }
    return {stops, output};
}

const PROGRAM = [
    'def square(n):',       // 1
    '    result = n * n',   // 2
    '    return result',    // 3
    'total = 0',            // 4
    'for i in range(1, 4):',// 5
    '    total += square(i)', // 6
    '    print(i, total)',  // 7
    'print("done")'         // 8
].join('\n');

test('Python breakpoint stops once per loop iteration, with variables', {skip: !sources && 'no Skulpt'}, async () => {
    const {stops, output} = await debugRun(PROGRAM, {breakpoints: [7]}, () => 'continue');
    assert.deepEqual(stops.map(stop => [stop.reason, stop.line, stop.depth]),
        [['breakpoint', 7, 1], ['breakpoint', 7, 1], ['breakpoint', 7, 1]]);
    assert.deepEqual(stops.map(stop => stop.output.trim().split('\n').filter(Boolean).length), [0, 1, 2],
        'each stop comes before its print');
    const vars = Object.fromEntries(stops[1].variables.map(({name, value}) => [name, value]));
    assert.equal(vars.total, '5');
    assert.equal(vars.i, '2');
    assert.equal(output.trim(), '1 1\n2 5\n3 14\ndone');
});

test('Python steps: into the call, out of it, over the next one', {skip: !sources && 'no Skulpt'}, async () => {
    const plan = ['statement', 'line', 'line-out', 'line', 'line-over', 'continue'];
    const {stops} = await debugRun(PROGRAM, {breakpoints: [6]}, (stop, n) => plan[n - 1] || 'continue');
    const trail = stops.map(stop => `${stop.line}@${stop.depth}`);
    // 6 (bp) -statement-> 2 in square -line-> 3 -out-> back to 6 (the += after the call)
    // or 7; -line-> ...; the second iteration's breakpoint at 6 also stops.
    assert.equal(trail[0], '6@1');
    assert.equal(trail[1], '2@2', `step into the call: ${trail}`);
    assert.equal(trail[2], '3@2');
    assert.ok(stops[3].depth === 1, `step out returns to the caller: ${trail}`);
    assert.ok(stops.slice(4).every(stop => stop.depth === 1), `line-over never stops inside square: ${trail}`);
    const inner = Object.fromEntries(stops[1].variables.map(({name, value}) => [name, value]));
    assert.equal(inner.n, '1', `square's own variables: ${JSON.stringify(stops[1].variables)}`);
});

test('Python stop on entry, then run to the end', {skip: !sources && 'no Skulpt'}, async () => {
    const {stops, output} = await debugRun('x = 1\nprint(x + 1)', {breakpoints: [], stopOnEntry: true}, () => 'continue');
    assert.deepEqual(stops.map(stop => [stop.reason, stop.line]), [['pause', 1]]);
    assert.equal(output.trim(), '2');
});

test('Python without debug runs as before, with no stops', {skip: !sources && 'no Skulpt'}, async () => {
    const {stops, output} = await debugRun(PROGRAM, undefined, () => 'continue');
    assert.deepEqual(stops, []);
    assert.equal(output.trim(), '1 1\n2 5\n3 14\ndone');
});

test('Code IDE drives a Python run: stop, inspect, step, continue', {skip: !sources && 'no Skulpt'}, async () => {
    const {createCodeExecutionSession} = await import('../overlay/scratch-gui/src/lib/code-execution-session.js');
    const {createLineEventIdeAdapter} = await import('../overlay/scratch-gui/src/lib/bw-debug/line-event-ide-adapter.js');
    const {createCodeIdeSession} = await import('../overlay/scratch-gui/src/lib/code-ide-session.js');
    const workerSource = createPythonWorkerSource(sources);
    const createWorker = source => {
        const worker = new Worker(`const {parentPort} = require('node:worker_threads');
            globalThis.self = globalThis;
            globalThis.postMessage = value => parentPort.postMessage(value);
            ${source}
            parentPort.on('message', data => self.onmessage({data}));`, {eval: true, execArgv: []});
        const port = {postMessage: message => worker.postMessage(message), terminate: () => worker.terminate(),
            onmessage: null, onerror: null, onmessageerror: null};
        worker.on('message', data => port.onmessage?.({data}));
        worker.on('error', error => port.onerror?.({message: error.message}));
        return {worker: port};
    };
    const ide = createCodeIdeSession();
    const views = [];
    ide.subscribe(view => views.push(view));
    let handle = null;
    let adapter = null;
    let stopped;
    const firstStop = new Promise(resolve => { stopped = resolve; });
    const session = createCodeExecutionSession({workerSource, code: PROGRAM, createWorker, timeoutMs: 10000,
        debug: {breakpoints: [7]},
        onDebugStop: stop => {
            if (handle) handle.publish(adapter.read());
            if (stop) stopped(stop);
        }});
    adapter = createLineEventIdeAdapter({debug: session.debug, source: 'python:test', breakpoints: [7],
        onStop: () => session.stop()});
    handle = ide.register(adapter);
    try {
    await firstStop;
    const paused = ide.read();
    assert.equal(paused.phase, 'paused');
    assert.equal(paused.line, 7, 'the stop is on the editor line');
    assert.equal(paused.stopReason, 'breakpoint');
    assert.ok(paused.commands.includes('continue') && paused.commands.includes('step:line-over'), paused.commands.join());
    const inspected = await ide.inspect(paused.generation);
    assert.equal(inspected.accepted, true);
    assert.deepEqual(Object.fromEntries(inspected.value.variables.map(({name, value}) => [name, value])),
        {total: '1', i: '1'});
    // Clear the breakpoint, then continue to the end.
    adapter.setBreakpoints([]);
    assert.equal((await ide.command(paused.generation, 'continue')).accepted, true);
    const result = await session.promise;
    assert.equal(result.status, 'completed');
    assert.equal(result.output.trim(), '1 1\n2 5\n3 14\ndone');
    adapter.end();
    handle.release();
    assert.ok(views.some(view => view.phase === 'running'), 'the view showed the run between stops');
    } finally {
        session.stop();
    }
});
