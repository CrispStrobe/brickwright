// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const gui = read('overlay/scratch-gui/src/components/gui/gui.jsx');
const panel = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx');

test('machine mirror preserves default focus and permits a live background widget', () => {
    assert.equal(read('packages/scratch-gui/src/components/gui/gui.jsx'), gui);
    const anchor = gui.indexOf('// Mirror a running MACHINE');
    const start = gui.indexOf('        const start = payload => {', anchor);
    const end = gui.indexOf('        const onStart = e => start', start);
    assert.ok(anchor >= 0 && start > anchor && end > start, 'actual machine mirror start exists');
    const calls = [];
    const widget = {name: 'display', type: 'simplevga'};
    const mirror = {widget, start() { calls.push('start'); }};
    const win = {dispatchEvent(event) { calls.push(['dock', event.detail.value]); }};
    class Event { constructor(type, options) { this.type = type; this.detail = options.detail; } }
    const activateCodeTab = () => calls.push('Code');
    const captures = [];
    // setCodeDisplay is the component's React state setter (2abdae1c2: a machine mirror replaces a
    // CrispBASIC Code display); recording its argument is all a setter does in this scope.
    const factory = new Function('stop', 'createMachineVideoMirror', 'controllerPanel', 'setMachineConsole',
        'window', 'CustomEvent', 'activateCodeTab', 'setCodeDisplay',
        `let mirror; ${gui.slice(start, end)} return start;`);
    const run = factory(() => calls.push('stop'), ({videoFn}) => { assert.equal(videoFn(), 'frame'); return mirror; },
        {setMode(mode) { calls.push(['mode', mode]); }}, state => {
            assert.equal(state.widget, widget);
            calls.push(['console', state.widget.name]);
            captures.push(state.captureDisk);
        }, win, Event, activateCodeTab,
        value => calls.push(['code-display', value]));
    const payload = {widget: {name: 'display'}, videoFn: () => 'frame'};
    run(payload);
    assert.deepEqual(calls, ['stop', ['code-display', null], 'start', ['console', 'display'], ['mode', 'play'], ['dock', 'controller'], 'Code']);
    calls.length = 0;
    const captureDisk = () => Uint8Array.of(42);
    run({...payload, captureDisk, focusController: false});
    assert.deepEqual(calls, ['stop', ['code-display', null], 'start', ['console', 'display'], ['mode', 'play']],
        'the display still starts and remains available without changing the visible dock');
    assert.deepEqual(captures, [null, captureDisk]);
});

test('the interactive Controller console stays on its renamed display', () => {
    const view = read('overlay/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx');
    assert.equal(read('packages/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx'), view);
    const start = view.indexOf('        const consoleWidget =');
    // The screen is chosen by identity; serial terminals are Controller widgets now.
    const end = view.indexOf('        const hasOtherWidgets =', start);
    assert.ok(start >= 0 && end > start);
    const findScreen = new Function('mode', 'widgets', 'hasSimulator', `${view.slice(start, end)} return screen;`);
    const original = {name: 'display', type: 'simplevga'};
    const controller = {props: {machineConsole: {widget: original}}};
    assert.equal(findScreen.call(controller, 'play', [original], false), original);
    original.name = 'Renamed display';
    const replacement = {name: 'display', type: 'simplevga'};
    assert.equal(findScreen.call(controller, 'play', [replacement, original], false), original);
    assert.equal(findScreen.call(controller, 'play', [replacement], false), null);
    assert.equal(findScreen.call(controller, 'play', [original], true), null);
});

test('microbit mirror keeps debugger visible while other LabWired defaults remain', () => {
    assert.equal(read('packages/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx'), panel);
    const body = scopeAfter(panel, 'mirrorRunnerDisplay (runner, keyboardSet) {');
    const calls = [];
    const Panel = new Function('window', `return class { mirrorRunnerDisplay (runner, keyboardSet) ${body} };`)({
        bwMirrorMachineVideo: payload => calls.push(payload)
    });
    const p = new Panel();
    const runner = {video: () => ({width: 5, height: 5})};
    p.state = {kind: 'labwired', labwiredChip: 'board:microbit-v2'};
    p.mirrorRunnerDisplay(runner);
    assert.equal(calls[0].focusController, false);
    assert.deepEqual(calls[0].videoFn(), {width: 5, height: 5});
    p.state.labwiredChip = 'board:other';
    p.mirrorRunnerDisplay(runner);
    assert.equal(calls[1].focusController, undefined, 'other callers retain default focus');
    p.state.labwiredChip = 'firmware:esp32-4848s040-merged-flash';
    p.mirrorRunnerDisplay({...runner, esp32S040PartId: 'panel-a'});
    assert.equal(calls.length, 2, 'a placed S040 retains its circuit face');
});
