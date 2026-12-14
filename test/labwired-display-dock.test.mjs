// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
import {controllerFixture} from './helpers/controller-gui-effect.mjs';
import {createRunnerOwnership} from '../overlay/scratch-gui/src/lib/bw-debug/runner-ownership.js';
import {createCodeDebugAdapter} from '../overlay/scratch-gui/src/lib/code-ide-debug-adapter.js';
import {codeIdeSessionFor} from '../overlay/scratch-gui/src/lib/code-ide-session.js';
import {PYBADGE_UART_SIM} from '../overlay/scratch-gui/src/lib/bw-debug/pybadge-compile.js';
const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const gui = read('overlay/scratch-gui/src/components/gui/gui.jsx');
const panel = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx');

test('machine mirror preserves default focus and permits a live background widget', t => {
    assert.equal(read('packages/scratch-gui/src/components/gui/gui.jsx'), gui);
    const calls = [];
    const widget = {name: 'display', type: 'simplevga'};
    const captures = [];
    const attachments = [];
    const placed = [];
    const f = controllerFixture(t, {
        createMachineVideoMirror: ({videoFn}) => {
            assert.equal(videoFn(), 'frame');
            return {widget, start () { calls.push('start'); }, stop () { calls.push('stop'); }};
        },
        placeMachineScreen: (_panel, placedWidget) => placed.push(placedWidget),
        activateCodeTab: () => calls.push('Code')
    });
    const observe = (key, record) => {
        let value = f.state[key];
        Object.defineProperty(f.state, key, {
            configurable: true, enumerable: true, get: () => value,
            set (next) { value = next; record(next); }
        });
    };
    observe('display', value => calls.push(['code-display', value]));
    observe('screen', value => calls.push(['screen-session', value]));
    observe('video', state => {
        calls.push(['console', state?.widget.name ?? null]);
        if (!state) return;
        assert.equal(state.widget, widget);
        captures.push(state.captureDisk);
        attachments.push(state);
    });
    f.panel.setMode = mode => calls.push(['mode', mode]);
    f.window.addEventListener('bw-settings-change', event => calls.push(['dock', event.detail.value]));
    const run = f.window.bwMirrorMachineVideo;
    const payload = {widget: {name: 'display'}, videoFn: () => 'frame'};
    run(payload);
    assert.deepEqual(calls, [['console', null], ['code-display', null], ['screen-session', null], 'start', ['console', 'display'],
        ['mode', 'play'], ['dock', 'controller'], 'Code']);
    assert.deepEqual(f.settings, ['controller']);
    assert.deepEqual(placed, [widget], 'a screen the mirror creates goes into the screen slot');
    calls.length = 0;
    const captureDisk = () => Uint8Array.of(42);
    run({...payload, captureDisk, focusController: false});
    assert.deepEqual(calls, [['console', null], 'stop', ['code-display', null], ['screen-session', null], 'start',
        ['console', 'display'], ['mode', 'play']],
        'the display still starts and remains available without changing the visible dock');
    assert.deepEqual(f.settings, ['controller'], 'background attachment does not emit another focus change');
    assert.deepEqual(placed, [widget, widget]);
    assert.deepEqual(captures, [null, captureDisk]);
    assert.equal(f.state.video, attachments[1]);
    attachments[0].detach();
    assert.equal(calls.at(-1)?.[0], 'mode', 'closing an old monitor does not stop the replacement');
    assert.equal(f.state.video, attachments[1]);
    attachments[1].detach();
    assert.equal(calls.at(-1), 'stop');
    assert.equal(f.state.video, null);

    run({...payload, focusController: false});
    const active = f.state.video;
    const runtime = f.vm.runtime;
    f.vm.runtime = {};
    const retiredCalls = calls.slice();
    run(payload);
    assert.deepEqual(calls, retiredCalls, 'a retired runtime callback cannot mount another display');
    assert.equal(f.state.video, active);
    f.unmount();
    assert.equal(f.state.video, null);
    assert.equal(calls.at(-1), 'stop');
    f.vm.runtime = runtime;
    const unmountedCalls = calls.slice();
    run(payload);
    assert.deepEqual(calls, unmountedCalls, 'an unmounted effect stays retired even if its runtime returns');
    assert.equal(f.state.video, null);
});

test('the interactive Controller console stays on its renamed display', () => {
    const view = read('overlay/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx');
    assert.equal(read('packages/scratch-gui/src/components/tw-pseudocode/controller-panel-view.jsx'), view);
    const start = view.indexOf('        const consoleWidget =');
    // The screen is chosen by identity; serial terminals are Controller widgets now.
    const end = view.indexOf('        const serialFullScreen =', start);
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
    const Panel = new Function('window', 'PYBADGE_UART_SIM',
        `return class { mirrorRunnerDisplay (runner, keyboardSet) ${body} };`)({
        bwMirrorMachineVideo: payload => calls.push(payload)
    }, PYBADGE_UART_SIM);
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
    p.state.labwiredChip = PYBADGE_UART_SIM;
    p.mirrorRunnerDisplay(runner);
    assert.equal(calls[2].focusController, false);
    assert.equal(calls[2].transient, true);
    assert.equal(calls[2].widget.name, 'PyBadge TFT');
});

function firmwareFocusFixture (firstStart = null) {
    const displays = [];
    const terminals = [];
    const starts = [];
    const completions = [];
    const starting = Promise.withResolvers();
    const browser = {
        bwMirrorMachineVideo: payload => displays.push(payload.focusController),
        bwMirrorMachineTerminal: (_session, focus) => {
            terminals.push(focus);
            return () => {};
        }
    };
    const createRunner = async () => ({createDebugRunner: ({onChange}) => {
        let phase;
        return {
            terminal: {},
            video: () => ({width: 128, height: 64}),
            state: () => ({phase}),
            async start (options) {
                starts.push(Boolean(options?.paused));
                if (firstStart && starts.length === 1) {
                    starting.resolve();
                    await firstStart;
                }
                phase = options?.paused ? 'paused' : 'running';
                onChange({phase});
            },
            destroy () {}
        };
    }});
    const createBody = scopeAfter(panel, 'async _createRunner (claim) {').replace(
        /await import\([\s\S]*?debug-runner\.js'\)/, 'await createRunner()');
    const startSignature = 'async onStart ({restart = false, isCurrent = () => true, mediaBoot = null, paused = false} = {})';
    const startBody = balancedFrom(panel, panel.indexOf(startSignature) + startSignature.length, '{', '}');
    const terminalSignature = '_mountGuestTerminal (runner, ui, preferController = true, focusOnOpen = false, {userRequested = false} = {})';
    const terminalBody = balancedFrom(panel, panel.indexOf(terminalSignature) + terminalSignature.length, '{', '}');
    const greenFlag = scopeAfter(panel, 'async onGreenFlag () {').replace(
        /await import\([\s\S]*?debug-runner\.js'\)/, 'await loadPolicy()');
    const Panel = new Function('window', 'ReactDOM', 'createRunner', 'loadPolicy', 'codeIdeSessionFor',
        'createCodeDebugAdapter', 'PYBADGE_UART_SIM', `return class {
        _ownsCodeMedia(detail) ${scopeAfter(panel, '_ownsCodeMedia (detail) {')}
        _onAsmRomReady(e) ${scopeAfter(panel, '_onAsmRomReady (e) {')}
        async _runSketch(detail) ${scopeAfter(panel, '_runSketch (detail) {')}
        async _createRunner(claim) ${createBody}
        async runner() ${scopeAfter(panel, 'async runner () {')}
        ${startSignature} ${startBody}
        async onGreenFlag() ${greenFlag}
        syncProjectTokens(prevProps, initial) ${scopeAfter(panel, 'syncProjectTokens (prevProps, initial) {')}
        ${terminalSignature} ${terminalBody}
        async _startRunner(runner, options) ${scopeAfter(panel, '_startRunner (runner, options) {')}
        mirrorRunnerDisplay(runner, keyboardSet) ${scopeAfter(panel, 'mirrorRunnerDisplay (runner, keyboardSet) {')}
    }`)(browser, {unstable_batchedUpdates: callback => callback()}, createRunner,
        async () => ({runnerCompilesProjectBlocks: () => false, selectDebugTargetKind: () => 'labwired'}),
        codeIdeSessionFor, createCodeDebugAdapter, PYBADGE_UART_SIM);
    const open = () => {
        const host = new Panel();
        host.props = {vm: {runtime: {}}};
        host.state = {kind: 'labwired', labwiredChip: 'board:test', ui: {phase: 'idle'}};
        host._runnerOwnership = createRunnerOwnership();
        host._invalidateHddDownload = host._updateHddDownloadSession = () => {};
        host._teardownRunner = () => {
            host._runnerOwnership.release();
            host._runnerPromise = null;
            host._guestTerminal?.close();
            host._guestTerminal = null;
        };
        host.setState = (patch, done) => {
            Object.assign(host.state, typeof patch === 'function' ? patch(host.state) : patch);
            done?.();
        };
        host.tx = key => key;
        return host;
    };
    const load = (host, format = 'firmware', extra = {}) => {
        const detail = {format, kind: 'labwired', firmware: {name: 'compiled', text: ':00000001FF'},
            bootCompletion: {
                resolve: () => completions.push('resolve'),
                reject: error => { throw error; }
            }, ...extra};
        browser.__bwPendingMedia = {type: 'asm', detail};
        return host._onAsmRomReady({detail});
    };
    const reopen = async () => {
        const host = open();
        await host._onAsmRomReady({detail: browser.__bwPendingMedia.detail});
        return host;
    };
    return {browser, open, load, reopen, displays, terminals, starts, completions, starting: starting.promise};
}

for (const format of ['firmware', 'avr-sketch']) {
    test(`reopening compiled ${format} mounts video and serial without switching panes`, async () => {
        const f = firmwareFocusFixture();
        await f.load(f.open(), format);
        await f.reopen();
        assert.deepEqual(f.displays, [undefined, false]);
        assert.deepEqual(f.terminals, [true, false]);
        assert.deepEqual(f.starts, [false, false]);
        assert.deepEqual(f.completions, ['resolve']);
    });
}

test('firmware attachment preserves its original run token across an active replay', async () => {
    const f = firmwareFocusFixture();
    const host = f.open();
    host.props.runToken = 6;
    const load = f.load(host);
    host.props.runToken = 7;
    await load;
    assert.equal(f.browser.__bwPendingMedia.lastRunToken, 6);
    await f.reopen();
    assert.equal(f.browser.__bwPendingMedia.lastRunToken, 6);
});

test('reopening stopped firmware preserves the pane and attaches paused', async () => {
    const f = firmwareFocusFixture();
    await f.load(f.open());
    f.browser.__bwPendingMedia.stoppedAtRunToken = 3;
    await f.reopen();
    assert.deepEqual(f.displays, [undefined, false]);
    assert.deepEqual(f.terminals, [true, false]);
    assert.deepEqual(f.starts, [false, true]);
    assert.deepEqual(f.completions, ['resolve']);
});

test('a fresh firmware launch respects its own Circuit focus preference', async () => {
    const f = firmwareFocusFixture();
    const host = f.open();
    await f.load(host, 'firmware', {keepCircuitView: true});
    await f.load(host);
    assert.deepEqual(f.displays, [false, undefined]);
    assert.deepEqual(f.terminals, [false, true]);
});

test('the explicit serial widget action can focus the pane after firmware replay', async () => {
    const f = firmwareFocusFixture();
    await f.load(f.open());
    const host = await f.reopen();
    host._mountGuestTerminal(host.state.runner, host.state.ui, true, true);
    assert.deepEqual(f.terminals, [true, false]);
    host._mountGuestTerminal(host.state.runner, host.state.ui, true, true, {userRequested: true});
    assert.deepEqual(f.terminals, [true, false, true]);
});

test('a green flag during compiled firmware attachment starts once the load settles', async () => {
    const gate = Promise.withResolvers();
    const f = firmwareFocusFixture(gate.promise);
    const host = f.open();
    host.props.runToken = 1;
    const queued = Promise.withResolvers();
    const start = host.onStart.bind(host);
    host.onStart = options => {
        const run = start(options);
        if (!options) queued.resolve(run);
        return run;
    };
    const load = f.load(host);
    await f.starting;
    host.props.runToken = 2;
    await host.onGreenFlag();
    assert.deepEqual(f.starts, [false]);
    gate.resolve();
    await load;
    await queued.promise;
    assert.deepEqual(f.starts, [false, false]);
    assert.deepEqual(f.completions, ['resolve']);
});
