// A machine-bench breakpoint hit must publish "paused" by itself.
// wireMachineBench used to hand createDebugSession onHalt/onRun callbacks the
// session never calls (it reports through onChange only). The target halted at
// the breakpoint and the pump stopped, but no snapshot followed, so the panel
// said "running" until an unrelated click re-rendered it. Found by the 386
// forward-debug probe (row 0x7C13 clicked, Run, never paused). The Z80 bench
// shares the wiring, so it is the fixture here; pause/resume stay covered.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, rmSync} from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {createRunnerOwnership} from '../overlay/scratch-gui/src/lib/bw-debug/runner-ownership.js';
import {clearBreakpoints, conditionOf, isBreakpoint, setCondition, toggleBreakpoint} from
    '../overlay/scratch-gui/src/lib/bw-debug/breakpoints.js';

function browserShims () {
    const events = new EventTarget();
    const saved = {window: globalThis.window, document: globalThis.document,
        raf: globalThis.requestAnimationFrame, caf: globalThis.cancelAnimationFrame};
    globalThis.window = Object.assign(Object.create(globalThis), {
        addEventListener: events.addEventListener.bind(events),
        removeEventListener: events.removeEventListener.bind(events),
        dispatchEvent: events.dispatchEvent.bind(events)
    });
    globalThis.document ??= {baseURI: 'http://localhost/'};
    globalThis.requestAnimationFrame = fn => setTimeout(() => fn(Date.now()), 16);
    globalThis.cancelAnimationFrame = clearTimeout;
    return () => {
        globalThis.window = saved.window;
        globalThis.requestAnimationFrame = saved.raf;
        globalThis.cancelAnimationFrame = saved.caf;
        if (saved.document === undefined) delete globalThis.document;
    };
}
const until = async (fn, ms = 3000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (fn()) return true; await new Promise(r => setTimeout(r, 10)); }
    return false;
};

async function breakpointPublishes (createDebugRunner) {
    const restore = browserShims();
    const seen = [];
    const vm = {runtime: {stc: {device: 'z80', pins: []}, targets: [], on () {}, off () {}, emit () {}}};
    // 0000: nop ; 0001: jp 0000  -- a tight loop the breakpoint at 0001 must catch.
    const runner = createDebugRunner({vm, targetKind: 'z80',
        bootMedia: {slot: 'rom', bytes: Uint8Array.of(0x00, 0xc3, 0x00, 0x00), name: 'loop'},
        onChange: ui => seen.push(ui.phase)});
    try {
        await runner.start();
        assert.ok(await until(() => runner.state().phase === 'running'), 'bench runs: ' + seen.join(',') + ' ' + runner.state().message);
        runner.pause();
        assert.ok(await until(() => seen.at(-1) === 'paused'), 'explicit pause still publishes paused');
        assert.equal(runner.toggleAddressBreakpoint(1), true);
        runner.resume();
        assert.ok(await until(() => seen.at(-1) === 'running'), 'resume publishes running');
        const mark = seen.length;
        // No further UI action: only the breakpoint hit may produce "paused".
        assert.ok(await until(() => seen.slice(mark).includes('paused')),
            `breakpoint hit published paused by itself: ${seen.slice(mark).join(',')}`);
        assert.equal(globalThis.window.__benchTarget?.state?.() ?? 'halted', 'halted');
    } finally {
        runner.destroy();
        restore();
    }
}

test('a bench breakpoint hit publishes paused with no other UI action, and resume publishes running',
    () => breakpointPublishes(createDebugRunner));

test('mutation check: restoring the ignored onHalt/onRun wiring makes the hit invisible again', async () => {
    const url = new URL('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url);
    const src = readFileSync(url, 'utf8');
    // The bench's onChange may first hand a source step's own halts to it; the
    // mutation replaces the whole publication, guard included.
    const halt = src.indexOf('                if (st.halted && !benchHalted) {');
    const start = src.lastIndexOf('            onChange: (st) => {\n', halt);
    const end = src.indexOf('                } else emit();\n            },\n', start);
    assert.ok(start > 0 && end > start, 'fix anchor');
    const mutant = src.slice(0, start) +
        "            onHalt: () => setStatus('paused'),\n            onRun: () => setStatus('running'),\n" +
        src.slice(end + '                } else emit();\n            },\n'.length);
    const file = fileURLToPath(url).replace(/debug-runner\.js$/, `debug-runner.mutant-${process.pid}.js`);
    writeFileSync(file, mutant);
    try {
        const mod = await import(pathToFileURL(file).href);
        await assert.rejects(breakpointPublishes(mod.createDebugRunner), /breakpoint hit published paused by itself/);
    } finally {
        rmSync(file, {force: true});
    }
});

test('mutation check: the fix is the onChange publication, not a stray re-render', () => {
    const src = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url), 'utf8');
    const start = src.indexOf('function wireMachineBench(');
    const body = src.slice(start, src.indexOf('\n    }\n', start));
    assert.match(body, /createDebugSession\(target, \{[\s\S]*?onChange: \(st\) =>/);
    assert.doesNotMatch(body, /\bonHalt:|\bonRun:/, 'createDebugSession has no onHalt/onRun options');
});

async function pausedRunner (t) {
    const ownership = createRunnerOwnership();
    const claim = ownership.claim();
    const runner = createDebugRunner({targetKind: 'z80', ownsRunner: () => ownership.isCurrent(claim),
        bootMedia: {slot: 'rom', bytes: Uint8Array.of(0x00, 0xc3, 0x00, 0x00), name: 'loop'}});
    t.after(() => runner.destroy());
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    return {runner, retire: () => ownership.release()};
}

test('retired debugger cannot remove or add an address breakpoint', async t => {
    const {runner, retire} = await pausedRunner(t);
    assert.equal(runner.toggleAddressBreakpoint(1), true);
    retire();
    assert.equal(runner.toggleAddressBreakpoint(1), false);
    assert.equal(runner.toggleAddressBreakpoint(2), false);
    assert.deepEqual(runner.addressBreakpoints(), [1]);
});

test('retired debugger cannot remove or add a memory write watchpoint', async t => {
    const {runner, retire} = await pausedRunner(t);
    assert.equal(runner.toggleWatchpoint('mem', 0x8000).added, true);
    const before = runner.watchpoints();
    retire();
    for (const address of [0x8000, 0x8001]) {
        assert.equal(runner.toggleWatchpoint('mem', address).code, 'cancelled');
    }
    assert.deepEqual(runner.watchpoints(), before);
});

test('retired debugger cannot edit shared block breakpoint marks', async t => {
    const {runner, retire} = await pausedRunner(t);
    t.after(clearBreakpoints);
    assert.equal(runner.toggleBreakpoint('first-block'), true);
    retire();
    assert.equal(runner.toggleBreakpoint('first-block'), false);
    assert.equal(runner.toggleBreakpoint('new-block'), false);
    assert.equal(isBreakpoint('first-block'), true);
    assert.equal(isBreakpoint('new-block'), false);
    assert.equal(toggleBreakpoint('editor-block'), true, 'the active editor still owns project marks');
});

test('retired debugger cannot edit conditions for shared block marks', async t => {
    const {runner, retire} = await pausedRunner(t);
    t.after(clearBreakpoints);
    assert.equal(runner.setCondition('loop-block', 'counter > 10'), undefined);
    retire();
    assert.match(runner.setCondition('loop-block', 'counter > 5').error, /no longer active/);
    assert.equal(conditionOf('loop-block'), 'counter > 10');
    setCondition('loop-block', 'counter > 20');
    assert.equal(conditionOf('loop-block'), 'counter > 20');
});

test('retired debugger cannot change event breakpoint definitions or their enabled state', async t => {
    const {runner, retire} = await pausedRunner(t);
    const first = runner.addEventBreakpoint({id: 'enabled', kind: 'execute', address: 1});
    const second = runner.addEventBreakpoint({id: 'disabled', kind: 'execute', address: 2});
    assert.equal(first.ok, true, JSON.stringify(first));
    assert.equal(second.ok, true, JSON.stringify(second));
    assert.equal(runner.disableEventBreakpoint('disabled', second.breakpoint.generation), true);
    const before = runner.eventBreakpoints();
    retire();
    assert.equal(runner.addEventBreakpoint({id: 'new', kind: 'execute', address: 3}).refusal.code, 'cancelled');
    assert.equal(runner.removeEventBreakpoint('enabled', first.breakpoint.generation), false);
    assert.equal(runner.disableEventBreakpoint('enabled', first.breakpoint.generation), false);
    assert.equal(runner.enableEventBreakpoint('disabled', second.breakpoint.generation), false);
    assert.equal(runner.clearEventBreakpoints(), 0);
    assert.deepEqual(runner.eventBreakpoints(), before);
});

test('retired debugger cannot consume one-shot event breakpoints', async t => {
    const {runner, retire} = await pausedRunner(t);
    const added = runner.addEventBreakpoint({id: 'once', kind: 'execute', address: 1, oneShot: true});
    assert.equal(added.ok, true, JSON.stringify(added));
    retire();
    const before = runner.eventBreakpoints();
    const plan = runner.evaluateEventBreakpoints({kind: 'instruction', pcBefore: 1});
    assert.deepEqual(plan.matchingIds, []);
    assert.deepEqual(runner.eventBreakpoints(), before);
});
