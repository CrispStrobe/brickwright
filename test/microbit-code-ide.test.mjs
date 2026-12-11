// SPDX-License-Identifier: BSD-3-Clause
// Exercise the pane's actual non-render methods, the real marker/trace debug
// controller and the shared IDE session. Only React commits and iframe
// transport are replaced; this is adapter qualification, not firmware proof.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createMicrobitDebugController} from '../overlay/scratch-gui/src/lib/bw-debug/microbit-debug.js';
import {codeIdeSessionFor} from '../overlay/scratch-gui/src/lib/code-ide-session.js';
import {usesMicrobitSensors} from '../overlay/scratch-gui/src/lib/microbit-sensor-use.js';
import {sourceDigest} from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {codeDebugSlotRef} from '../overlay/scratch-gui/src/lib/bw-debug/debug-view.js';

const source = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/microbit-sim-pane.jsx', import.meta.url), 'utf8');
const renderAt = source.indexOf('    render () {');
assert.ok(renderAt > 0);
class Component {
    constructor (props) { this.props = props; this.updates = []; }
    setState (update) {
        if (this.deferState) this.updates.push(update);
        else Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);
    }
}
const Pane = new Function('React', 'createMicrobitDebugController', 'codeIdeSessionFor', 'usesMicrobitSensors', 'sourceDigest', 'codeDebugSlotRef',
    source.slice(0, renderAt).replace(/^import .*;$/gm, '') + '\n}\nreturn MicrobitSimPane;')(
    {Component, createRef: () => ({current: null})}, createMicrobitDebugController, codeIdeSessionFor, usesMicrobitSensors, sourceDigest,
    codeDebugSlotRef);
const RS = '\x1e';

function fixture (t) {
    const previousWindow = globalThis.window;
    class ObservedWindow extends EventTarget {
        listeners = new Map();
        addEventListener (name, fn, ...args) {
            if (!this.listeners.has(name)) this.listeners.set(name, new Set());
            this.listeners.get(name).add(fn);
            super.addEventListener(name, fn, ...args);
        }
        removeEventListener (name, fn, ...args) {
            this.listeners.get(name)?.delete(fn);
            super.removeEventListener(name, fn, ...args);
        }
    }
    globalThis.window = new ObservedWindow();
    t.after(() => { globalThis.window = previousWindow; });
    const sent = [], glows = [];
    const route = {machine: 'microbit', lang: 'micropython', profile: 'microbit-micropython'};
    const vm = {runtime: {bwCodeRunRoute: route, glowBlock: (...args) => glows.push(args)}};
    const pane = new Pane({vm});
    const frame = {postMessage: (message, origin) => sent.push({message, origin})};
    pane._iframeRef.current = {contentWindow: frame};
    // Breakpoint condition lookup is an independent lazy module. This fixture
    // keeps the production debugger and transport while avoiding module IO.
    pane._wireConditions = () => {};
    const serial = data => pane._onMessage({source: frame, data: {kind: 'serial_output', data}});
    const bridge = codeIdeSessionFor(vm);
    const flash = (trace = false) => pane._flash('generated program', trace
        ? {trace: true, lineMap: {27: 'second'}}
        : {positions: [{block: 'first'}, {block: 'second'}], procNames: ['count']});
    return {pane, vm, route, bridge, frame, serial, flash, sent, glows};
}

test('only an actual debug flash registers the generated micro:bit execution', t => {
    const f = fixture(t);
    f.pane._handleFlash({code: 'generated program', debug: true, positions: [{block: 'first'}]});
    assert.equal(f.bridge.read().attached, false, 'staging before Play cannot advertise a live debugger');
    assert.equal(f.sent.length, 0);
    f.pane._flash(f.pane._pendingCode, f.pane._pendingDebug);
    assert.equal(f.sent[0].message.kind, 'flash');
    assert.equal(f.bridge.read().target, 'microbit-generated-blocks');
    assert.equal(f.bridge.read().route, f.route);
    assert.equal(f.bridge.read().phase, 'running');
    assert.deepEqual(f.bridge.read().steps, ['block']);
    assert.deepEqual(f.bridge.read().commands, ['stop'], 'there is no pause-on-demand in this adapter');
});

test('block stepping and continue use the real serial controller before React commits', async t => {
    const f = fixture(t);
    f.flash();
    f.pane.deferState = true;
    f.serial(`${RS}!1\n${RS}V{"count":2}\n`);
    const paused = f.bridge.read();
    assert.equal(paused.phase, 'paused');
    assert.equal(f.pane.state.dbg.halted, false, 'React is deliberately one commit behind the controller');
    assert.deepEqual(paused.commands, ['continue', 'stop', 'step:block']);
    assert.equal((await f.bridge.command(paused.generation, 'step:block')).accepted, true);
    assert.deepEqual(f.sent.at(-1), {message: {kind: 'serial_input', data: `${RS}s\r`}, origin: '*'});
    assert.equal(f.bridge.read().phase, 'running');
    const before = f.sent.length;
    assert.equal((await f.bridge.command(paused.generation, 'step:block')).accepted, false);
    assert.equal(f.sent.length, before, 'a running program cannot receive a second resume command');
    f.serial(`${RS}!0\n`);
    assert.equal((await f.bridge.command(paused.generation, 'continue')).accepted, true);
    assert.equal(f.sent.at(-1).message.data, `${RS}c\r`);
});

test('trace mode locates the stop in the exact generated program, never the authored buffer', async t => {
    const f = fixture(t);
    f.flash(true);
    f.serial(`${RS}L27\n${RS}K["counter","main"]\n${RS}V{"count":3}\n`);
    const view = f.bridge.read();
    assert.equal(view.target, 'microbit-generated-python');
    assert.deepEqual(view.steps, ['line']);
    assert.deepEqual(view.commands, ['continue', 'stop', 'step:line']);
    // Line 27 of the flashed program, identified by that program's digest.
    assert.equal(view.source, `micropython-generated:${sourceDigest('generated program')}`);
    assert.equal(view.line, 27);
    assert.equal(view.sourceText, 'generated program', 'Code can show the exact running text');
    assert.deepEqual([view.stopReason, view.stopBlock], ['breakpoint', 'second']);
    const firstStop = view.stopId;
    assert.ok(Number.isSafeInteger(firstStop));
    assert.deepEqual(view.executableLines, [27]);
    assert.equal(view.canBreak, false, 'no source breakpoints are offered for a generated program');
    assert.equal(f.pane._dbg.state().index, 27);
    assert.equal(f.pane._dbg.state().block, 'second');
    for (const command of ['pause', 'step:block', 'step:insn', 'step:over', 'step:out']) {
        const before = f.sent.length;
        assert.equal((await f.bridge.command(view.generation, command)).accepted, false);
        assert.equal(f.sent.length, before);
    }
    assert.equal((await f.bridge.command(view.generation, 'step:line')).accepted, true);
    assert.equal(f.sent.at(-1).message.data, `${RS}s\r`);
    f.serial(`${RS}L27\n${RS}V{"count":4}\n`);
    const after = f.bridge.read();
    assert.equal(after.line, 27, 'a one-line loop revisits its line');
    assert.ok(after.stopId > firstStop, 'the revisit is a new stop');
    assert.equal(after.stopReason, 'step');
});

test('typed MicroPython stops are published on the authored source, not as a generated program', async t => {
    const f = fixture(t);
    const authored = 'micropython-source:fnv1a:0123456789abcdef:12';
    f.pane._flash('traced program', {trace: true, lineMap: {3: null}, authoredSource: authored});
    f.serial(`${RS}L3\n${RS}K["<module>"]\n${RS}V{"n":0}\n`);
    const view = f.bridge.read();
    assert.deepEqual([view.source, view.line, view.sourceText, view.stopReason], [authored, 3, null, 'breakpoint']);
});

test('typed-program breakpoints apply at once while paused and at the next stop while running', async t => {
    const f = fixture(t);
    const authored = 'python-source:fnv1a:0123456789abcdef:20';
    f.pane._flash('traced program', {trace: true, lineMap: {1: null, 2: null, 3: null}, authoredSource: authored});
    f.serial(`${RS}L2\n`);
    let view = f.bridge.read();
    assert.equal(view.canBreak, true, 'breakpoints are accepted while the program runs');
    let result = await f.bridge.setBreakpoints(view.generation, [3, 9], authored);
    assert.deepEqual(result.value.map(binding => [binding.requested, binding.status]), [[3, 'requested'], [9, 'unbound']]);
    assert.equal(f.sent.some(entry => /\x1eb/.test(entry.message.data || '')), false, 'nothing is sent while running');
    f.serial(`${RS}L3\n${RS}V{}\n`);
    assert.ok(f.sent.some(entry => entry.message.data === `${RS}b3\r`), 'the held change is sent at the stop');
    view = f.bridge.read();
    assert.deepEqual(view.breakpoints.map(binding => [binding.requested, binding.status]), [[3, 'bound'], [9, 'unbound']]);
    // While paused, a change is sent at once.
    result = await f.bridge.setBreakpoints(view.generation, [1], authored);
    assert.equal(f.sent.at(-1).message.data, `${RS}b1\r`);
    assert.deepEqual(result.value.map(binding => binding.status), ['bound']);
});

test('IDE Stop stops the iframe and revokes pending flash and debug ownership', async t => {
    const f = fixture(t);
    f.flash();
    const generation = f.bridge.read().generation;
    f.pane._pendingCode = 'obsolete queued program';
    f.pane._pendingDebug = {trace: true};
    f.pane._autostart = true;
    const result = await f.bridge.command(generation, 'stop');
    assert.equal(result.accepted, true);
    assert.equal(f.sent.at(-1).message.kind, 'stop');
    assert.equal(f.bridge.read().attached, false);
    assert.equal(f.pane._dbg.active, false);
    assert.equal(f.pane._pendingCode, null);
    assert.equal(f.pane._pendingDebug, null);
    assert.equal(f.pane._autostart, false);
    assert.equal(f.pane.state.running, false);
});

test('staging a replacement releases old controls before the next play gesture', async t => {
    const f = fixture(t);
    f.flash();
    f.serial(`${RS}!0\n`);
    const generation = f.bridge.read().generation;
    f.pane._handleFlash({code: 'replacement', trace: true, lineMap: {40: 'replacement'}});
    assert.equal(f.bridge.read().attached, false);
    f.serial(`${RS}!1\n`);
    assert.equal(f.bridge.read().attached, false, 'late predecessor markers do not register an adapter');
    assert.equal((await f.bridge.command(generation, 'continue')).code, 'stale-session');
    assert.equal(f.pane._flash(f.pane._pendingCode, f.pane._pendingDebug), undefined,
        'the retired firmware iframe cannot receive the traced program');
    f.pane._iframeRef.current = {contentWindow: {postMessage: (message, origin) => f.sent.push({message, origin})}};
    assert.equal(f.pane._flash(f.pane._pendingCode, f.pane._pendingDebug), true);
    assert.equal(f.bridge.read().target, 'microbit-generated-python');
});

test('normal flash and reset do not retain or revive the debug adapter', t => {
    const f = fixture(t);
    f.flash();
    f.pane._flash('plain MicroPython', null);
    assert.equal(f.bridge.read().attached, false);
    f.serial(`${RS}!0\n`);
    assert.equal(f.bridge.read().attached, false);
    f.flash(true);
    f.pane._reset();
    assert.equal(f.sent.at(-1).message.kind, 'reset');
    assert.equal(f.bridge.read().attached, false);
    assert.equal(f.pane._dbg.active, false);
    f.serial(`${RS}L27\n${RS}V{}\n`);
    assert.equal(f.bridge.read().attached, false);
});

test('replacement engine keeps ownership through late micro:bit events and teardown', t => {
    const f = fixture(t);
    f.flash();
    const owner = f.pane._ideDebug;
    const replacement = f.bridge.register({target: 'other-machine', route: f.route,
        read: () => ({phase: 'paused', attached: true, capabilities: {steps: ['insn']}}),
        execute: () => ({accepted: true})});
    f.serial(`${RS}!1\n`);
    assert.equal(owner.handle.isCurrent(), false);
    assert.equal(f.pane._ideDebug, null);
    assert.equal(f.bridge.read().target, 'other-machine');
    f.pane._stop();
    f.pane.componentWillUnmount();
    assert.equal(replacement.isCurrent(), true);
    assert.equal(f.bridge.read().target, 'other-machine');
});

test('changed Code route rejects commands even before its route-change event', async t => {
    const f = fixture(t);
    f.pane.componentDidMount();
    f.flash();
    f.serial(`${RS}!0\n`);
    const generation = f.bridge.read().generation;
    f.vm.runtime.bwCodeRunRoute = {...f.route, lang: 'javascript'};
    const before = f.sent.length;
    assert.equal((await f.bridge.command(generation, 'continue')).accepted, false);
    assert.equal(f.sent.length, before);
    const event = new Event('bw-code-run-route-change');
    event.detail = {vm: f.vm};
    window.dispatchEvent(event);
    assert.equal(f.bridge.read().attached, false);
    f.serial(`${RS}!1\n`);
    assert.equal(f.bridge.read().attached, false);
});

test('changing VM stops the old iframe and releases only its own session', t => {
    const f = fixture(t);
    f.flash();
    const previous = f.pane.props;
    const nextVm = {runtime: {bwCodeRunRoute: {machine: 'pico', lang: 'python'}}};
    const nextBridge = codeIdeSessionFor(nextVm);
    const nextHandle = nextBridge.register({target: 'pico',
        read: () => ({phase: 'running', attached: true}), execute: () => true});
    f.pane.props = {vm: nextVm};
    f.pane.componentDidUpdate(previous, {...f.pane.state});
    assert.equal(f.sent.at(-1).message.kind, 'stop');
    assert.equal(f.bridge.read().attached, false);
    assert.equal(nextHandle.isCurrent(), true);
    f.serial(`${RS}!1\n`);
    assert.equal(nextBridge.read().target, 'pico');
});

test('unmount detaches route events and forbids late messages or flashes from reviving a session', t => {
    const f = fixture(t);
    f.pane.componentDidMount();
    assert.equal(window.listeners.get('bw-code-run-route-change').size, 1);
    f.flash();
    f.pane.componentWillUnmount();
    assert.ok([...window.listeners.values()].every(listeners => listeners.size === 0));
    const before = f.sent.length;
    const updates = f.pane.updates.length;
    f.serial(`${RS}!0\n`);
    f.pane._handleFlash({code: 'late debug', debug: true, autostart: true});
    f.pane._flash('late debug', {positions: []});
    assert.equal(f.sent.length, before);
    assert.equal(f.bridge.read().attached, false);
    assert.equal(f.pane.updates.length, updates);
});

test('missing or failed iframe transport never advertises a live debug session', t => {
    const f = fixture(t);
    f.pane._iframeRef.current = null;
    f.flash();
    assert.equal(f.bridge.read().attached, false);
    f.pane._iframeRef.current = {contentWindow: {postMessage () { throw new Error('transport failed'); }}};
    assert.throws(() => f.flash(), /transport failed/);
    assert.equal(f.pane._dbg.active, false);
    assert.equal(f.bridge.read().attached, false);
});

test('stop with a missing iframe still releases the live adapter', t => {
    const f = fixture(t);
    f.flash();
    f.pane._iframeRef.current = null;
    f.pane._stop();
    assert.equal(f.bridge.read().attached, false);
    assert.equal(f.pane._dbg.active, false);
    assert.equal(f.pane.state.running, false);
});

test('a replaced iframe cannot receive a resume command from the preceding debug session', async t => {
    const f = fixture(t);
    f.flash();
    f.serial(`${RS}!0\n`);
    const generation = f.bridge.read().generation;
    const replacementMessages = [];
    f.pane._iframeRef.current = {contentWindow: {postMessage: message => replacementMessages.push(message)}};
    assert.equal((await f.bridge.command(generation, 'continue')).accepted, false);
    assert.deepEqual(replacementMessages, []);
    f.pane._iframeRef.current = null;
    f.pane._flash('unavailable replacement', {positions: []});
    assert.equal(f.pane._ideDebug, null);
    assert.equal(f.bridge.read().attached, false);
});
