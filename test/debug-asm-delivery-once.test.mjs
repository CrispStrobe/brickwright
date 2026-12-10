// An assembled ROM delivered twice must boot once (the intermittent
// verify-debug-run-to-inspection timeout). circuit-tab re-dispatches the
// stashed bw-asm-rom-ready detail a frame after the first delivery; the panel
// wrapped every delivery in a fresh media detail, so the media-load identity
// guard never matched and each Run booted two runners, the first torn down
// mid-attach. The failing CI screenshots all read "not running  assembled image
// on the Searle map — no designer board": the first runner's pre-start `ready`
// snapshot, published after the second runner's `running`.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';

const panel = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx', import.meta.url), 'utf8');
const circuit = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');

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
    globalThis.requestAnimationFrame ??= fn => setTimeout(() => fn(Date.now()), 16);
    globalThis.cancelAnimationFrame ??= clearTimeout;
    return () => {
        globalThis.window = saved.window;
        globalThis.requestAnimationFrame = saved.raf;
        globalThis.cancelAnimationFrame = saved.caf;
        if (saved.document === undefined) delete globalThis.document;
    };
}

test('the screenshot state is the gate ROM runner\'s own pre-start ready snapshot', async () => {
    const restore = browserShims();
    const seen = [];
    const vm = {runtime: {stc: {device: 'z80', pins: []}, targets: [], on () {}, off () {}, emit () {}}};
    // The gate's ROM, through the same detail the panel builds for it.
    const runner = createDebugRunner({vm, targetKind: 'z80',
        bootMedia: {slot: 'rom', bytes: Uint8Array.of(0x3e, 0, 0x32, 0, 0x80, 0x3c, 0xc3, 2, 0), name: 'assembled image'},
        onChange: ui => seen.push(`${ui.phase}|${ui.message}`)});
    try {
        await runner.start();
        const ready = seen.indexOf('idle|assembled image on the Searle map — no designer board');
        assert.ok(ready >= 0, seen.join('\n'));
        assert.ok(seen.indexOf('running|', ready) > ready, 'the same runner goes on to run');
        assert.equal(runner.state().phase, 'running');
    } finally {
        runner.destroy();
        restore();
    }
});

test('a repeated ASM delivery is dropped while the runner it booted lives', () => {
    const start = panel.indexOf('    _onAsmRomReady (e) {');
    assert.ok(start > 0);
    const body = panel.slice(start, panel.indexOf('\n    }\n', start));
    const guard = body.search(/if \(e\.detail && e\.detail === this\._lastAsmDetail &&\s+\(this\._lastAsmDetailStopped \|\| this\._mediaBoot \|\| this\._runnerPromise \|\| this\.state\.runner\)\) return false;/);
    assert.ok(guard > 0, 'identity guard present');
    assert.ok(guard < body.indexOf('this._onMediaLoad('), 'guard precedes every boot route');
    assert.ok(guard < body.indexOf('this._runSketch('), 'guard precedes the sketch route');
    // The re-dispatch hands back the very same stashed object, so identity matches.
    assert.match(circuit, /window\.__bwPendingMedia = \{type: 'asm', detail\};/);
    const replay = circuit.slice(circuit.indexOf('    replayPendingMedia (pending) {'), circuit.indexOf('    _findHistoryButton'));
    assert.match(replay, /if \(window\.__bwPendingMedia !== pending\) return;/);
    assert.match(replay, /new CustomEvent\(type, \{detail: pending\.detail\}\)/);
    assert.equal((circuit.match(/this\.replayPendingMedia\(pending\)/g) || []).length, 2);
    // The mount replay passes the stashed detail itself too.
    assert.match(panel, /this\._onAsmRomReady\(\{detail: pending\.detail\}\)/);
});

function deliveryFixture () {
    const window = new EventTarget();
    const frames = [];
    const deliveries = [];
    const host = {state: {runToken: 2, runMachineOnFlag: true}, props: {},
        _markReactUpdate() {},
        setState(patch) { Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch); }};
    const stop = new Function('event', 'window', 'releaseCircuitProgramPins',
        scopeAfter(circuit, 'handleProjectStop (event) {').slice(1, -1)).bind(host);
    const stash = new Function('e', 'window',
        scopeAfter(circuit, 'this._asmStashHandler = e => {').slice(1, -1)).bind(host);
    const stashMedia = new Function('e', 'window', 'showCircuitDebugger', 'setCircuitView',
        scopeAfter(circuit, 'this._mediaStashHandler = e => {').slice(1, -1)).bind(host);
    const replay = new Function('pending', 'window', 'requestAnimationFrame',
        scopeAfter(circuit, 'replayPendingMedia (pending) {').slice(1, -1));
    const receive = new Function('e', 'window',
        scopeAfter(panel, '_onAsmRomReady (e) {').slice(1, -1));
    const debuggerPanel = {state: {}, _ownsCodeMedia: detail => detail?.codeRoute !== 'expired',
        _onMediaLoad: ({detail}) => deliveries.push(detail), _runSketch: detail => deliveries.push(detail)};
    window.addEventListener('bw-asm-rom-ready', event => stash(event, window));
    window.addEventListener('bw-machine-media-load', event => stashMedia(event, window, () => {}, () => {}));
    return {window, host, debuggerPanel, deliveries, stop: type => stop(type && {type}, window, () => {}),
        deliver: detail => receive.call(debuggerPanel, {detail}, window),
        queueReplay: () => replay(window.__bwPendingMedia, window, fn => frames.push(fn)),
        flush: () => frames.splice(0).forEach(fn => fn())};
}

for (const [label, launch] of [
    ['Z80 ROM', {target: 'z80', rom: Uint8Array.of(42)}],
    ['RISC-V image', {target: 'riscv32', format: 'riscv', image: {entry: 0}}]
]) {
    test(`Stop cancels a queued ${label} before the debugger mounts`, () => {
        const f = deliveryFixture();
        let cancelled = 0;
        const detail = {...launch, bootCompletion: {cancel: () => { cancelled++; }}};
        f.window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        f.queueReplay();
        f.window.addEventListener('bw-asm-rom-ready', event => f.deliver(event.detail));
        f.stop('bw-stop-all');
        f.flush();
        assert.equal(f.window.__bwPendingMedia, undefined);
        assert.equal(cancelled, 1);
        assert.deepEqual(f.deliveries, []);
        assert.equal(f.host.state.runMachineOnFlag, false);
    });
}

test('explicit Stop cancels a queued file load before the debugger opens', () => {
    const f = deliveryFixture();
    let cancellations = 0;
    const detail = {bytes: Uint8Array.of(42), bootCompletion: {cancel: () => { cancellations++; }}};
    f.window.dispatchEvent(new CustomEvent('bw-machine-media-load', {detail}));
    f.queueReplay();
    f.stop('bw-stop-all');
    f.flush();
    assert.equal(f.window.__bwPendingMedia, undefined);
    assert.equal(cancellations, 1);
});

test('powering off retains the accepted media and its stop marker through event replay', () => {
    const f = deliveryFixture();
    const detail = {bytes: Uint8Array.of(42)};
    f.window.dispatchEvent(new CustomEvent('bw-machine-media-load', {detail}));
    const pending = f.window.__bwPendingMedia;
    pending.claimed = true;
    f.queueReplay();
    f.stop('bw-power-off');
    f.flush();
    assert.equal(f.window.__bwPendingMedia, pending);
    assert.equal(pending.stoppedAtRunToken, 2);
    const replacement = {bytes: Uint8Array.of(43)};
    f.window.dispatchEvent(new CustomEvent('bw-machine-media-load', {detail: replacement}));
    assert.deepEqual(f.window.__bwPendingMedia, {type: 'media', detail: replacement});
});

test('Stop preserves the image already accepted by the debugger when the host replays its event', () => {
    const f = deliveryFixture();
    let cancelled = 0;
    const detail = {target: 'z80', rom: Uint8Array.of(42), bootCompletion: {cancel: () => { cancelled++; }}};
    f.window.__bwPendingMedia = {type: 'asm', detail};
    const pending = f.window.__bwPendingMedia;
    f.deliver(detail);
    f.window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
    assert.equal(f.window.__bwPendingMedia, pending);
    assert.equal(pending.claimed, true);
    f.stop('bw-stop-all');
    assert.equal(f.window.__bwPendingMedia, pending);
    assert.equal(cancelled, 0);
    assert.equal(f.deliveries.length, 1);
    assert.equal(f.host.state.runMachineOnFlag, false);
});

test('a later ASM delivery gets its own claim and survives the earlier Stop', () => {
    const f = deliveryFixture();
    const old = {target: 'z80', rom: Uint8Array.of(42)};
    f.window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail: old}));
    f.deliver(old);
    f.queueReplay();
    f.stop('bw-stop-all');
    const next = {target: 'z80', rom: Uint8Array.of(43)};
    f.window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail: next}));
    assert.equal(f.window.__bwPendingMedia.claimed, undefined);
    f.window.addEventListener('bw-asm-rom-ready', event => f.deliver(event.detail));
    f.queueReplay();
    f.flush();
    assert.deepEqual(f.deliveries.map(detail => detail.bytes[0]), [42, 43]);
    assert.equal(f.window.__bwPendingMedia.claimed, true);
});

test('a stale Code delivery cannot claim pending media and a power cut clears it', () => {
    const f = deliveryFixture();
    const detail = {target: 'z80', rom: Uint8Array.of(42), codeRoute: 'expired'};
    f.window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
    assert.equal(f.deliver(detail), false);
    assert.equal(f.window.__bwPendingMedia.claimed, undefined);
    f.stop('bw-power-off');
    assert.equal(f.window.__bwPendingMedia, undefined);
});

test('a VM lifecycle stop leaves staged media for the explicit Stop action', () => {
    const f = deliveryFixture();
    const pending = f.window.__bwPendingMedia = {type: 'asm', detail: {target: 'z80'}};
    f.stop();
    assert.equal(f.window.__bwPendingMedia, pending);
    f.stop('bw-stop-all');
    assert.equal(f.window.__bwPendingMedia, undefined);
});

for (const [label, image] of [
    ['Z80 ROM', {target: 'z80', rom: Uint8Array.of(42)}],
    ['RISC-V image', {target: 'riscv32', format: 'riscv', image: {entry: 0}}],
    ['firmware', {format: 'firmware', firmware: {text: ':00000001FF'}}]
]) {
    test(`reopening the debugger attaches a stopped ${label} paused`, () => {
        const f = deliveryFixture();
        const bootCompletion = {cancel: () => assert.fail('an accepted image was discarded')};
        const detail = {...image, bootCompletion};
        f.window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        f.deliver(detail);
        f.stop('bw-stop-all');
        assert.equal(f.window.__bwPendingMedia.stoppedAtRunToken, 2);
        // Model the new panel instance's empty delivery history.
        f.debuggerPanel._lastAsmDetail = null;
        f.deliver(detail);
        assert.equal(f.deliveries.length, 2);
        // The RISC-V route spells "not paused" as false; every reader tests truthiness.
        assert.ok(!f.deliveries[0].startPaused, 'the first delivery starts running');
        assert.equal(f.deliveries[1].startPaused, true);
        assert.equal(f.deliveries[1].bootCompletion, undefined);
    });
}

function initialReplayFixture (pending = {type: 'asm', detail: {}, stoppedAtRunToken: 2}, runToken = 2) {
    const start = panel.indexOf('        const pending = window.__bwPendingMedia;', panel.indexOf('    componentDidMount () {'));
    const end = panel.indexOf('        // The menu comes from bw-board', start);
    const mount = new Function('window', panel.slice(start, end));
    const sync = new Function('prevProps', 'initial',
        scopeAfter(panel, 'syncProjectTokens (prevProps, initial) {').slice(1, -1));
    let finish;
    const replay = new Promise(resolve => { finish = resolve; });
    const flags = [];
    const stops = [];
    const host = {
        props: {runToken},
        _onAsmRomReady: () => replay,
        _onMediaLoad: () => replay,
        syncProjectTokens: sync,
        onGreenFlag: () => flags.push(host.props.runToken),
        onStop: () => {
            host._stoppedRunToken = host.props.runToken;
            stops.push(host.props.stopToken);
        }
    };
    const browser = {__bwPendingMedia: pending};
    mount.call(host, browser);
    return {
        flags, stops,
        replaceMedia (next) { browser.__bwPendingMedia = next; },
        update (props) {
            const previous = host.props;
            host.props = {...previous, ...props};
            sync.call(host, previous, false);
        },
        unmount () { host._initialMediaReplay = null; },
        async finish () {
            finish();
            await replay;
        }
    };
}

test('the initial debugger replay ignores the stopped flag', async () => {
    const f = initialReplayFixture();
    await f.finish();
    assert.deepEqual(f.flags, []);
});

test('the initial debugger replay skips the flag already handled by running media', async () => {
    const f = initialReplayFixture({type: 'media', detail: {}, attached: true, lastRunToken: 2});
    await f.finish();
    assert.deepEqual(f.flags, []);
    f.update({runToken: 3});
    assert.deepEqual(f.flags, [3]);
});

test('the initial debugger replay dispatches a newer flag already present when it mounts', async () => {
    const f = initialReplayFixture({type: 'media', detail: {}, attached: true, lastRunToken: 2}, 3);
    await f.finish();
    assert.deepEqual(f.flags, [3]);
});

test('a replaced image cannot suppress the initial debugger run', async () => {
    const f = initialReplayFixture({type: 'media', detail: {}, attached: true, lastRunToken: 2});
    f.replaceMedia({type: 'media', detail: {}});
    await f.finish();
    assert.deepEqual(f.flags, [2]);
});

test('flags clicked during initial media replay wait and only the latest starts the runner', async () => {
    const f = initialReplayFixture();
    f.update({runToken: 3});
    f.update({runToken: 4});
    assert.deepEqual(f.flags, []);
    await f.finish();
    assert.deepEqual(f.flags, [4]);
    f.update({runToken: 5});
    assert.deepEqual(f.flags, [4, 5]);
});

test('Stop reaches the debugger during initial media replay and cancels that flag', async () => {
    const f = initialReplayFixture({type: 'media', detail: {}});
    f.update({runToken: 3});
    f.update({stopToken: 1});
    assert.deepEqual(f.stops, [1]);
    await f.finish();
    assert.deepEqual(f.flags, []);
});

test('a fresh flag after Stop can still start once initial media replay finishes', async () => {
    const f = initialReplayFixture();
    f.update({runToken: 3, stopToken: 1});
    f.update({runToken: 4});
    assert.deepEqual(f.flags, []);
    await f.finish();
    assert.deepEqual(f.flags, [4]);
});

test('an unmounted debugger cannot replay a queued flag', async () => {
    const f = initialReplayFixture();
    f.update({runToken: 3});
    assert.match(scopeAfter(panel, 'componentWillUnmount () {'), /this\._initialMediaReplay = null;/);
    f.unmount();
    await f.finish();
    assert.deepEqual(f.flags, []);
});

test('the initial flag starts immediately when there is no media to replay', () => {
    const f = initialReplayFixture(null);
    assert.deepEqual(f.flags, [2]);
});

test('Stop in the debugger remembers the current image until explicit Run resumes it', async () => {
    const f = deliveryFixture();
    const detail = {format: 'firmware', firmware: {text: ':00000001FF'}};
    f.window.__bwPendingMedia = {type: 'asm', detail, claimed: true};
    const stop = new Function('window', 'MICROBIT_V2_LABWIRED_BOARD', scopeAfter(panel, '    onStop () {').slice(1, -1));
    const signature = panel.indexOf('    async onStart (');
    const brace = panel.indexOf(') {', signature) + 2;
    const run = new Function('window', `return async function ${panel.slice(signature + '    async onStart '.length, brace)}${balancedFrom(panel, brace, '{', '}')}`)(f.window);
    const calls = [];
    const runner = {stop: () => calls.push('stop'), resume: () => calls.push('resume'), state: () => ({})};
    const host = {
        _lastAsmDetail: detail, _runnerPromise: Promise.resolve(runner), props: {runToken: 4},
        state: {runner, ui: {phase: 'running'}}, _invalidateHddDownload() {}, _cancelSessionImport() {},
        releaseSamdButtons() {}, runner: () => host._runnerPromise,
        _startRunner: async (_runner, options) => { calls.push(options); return {accepted: true}; },
        _mountGuestTerminal() {}
    };
    stop.call(host, f.window, 'board:microbit-v2');
    assert.equal(f.window.__bwPendingMedia.stoppedAtRunToken, 4);
    await run.call(host, {paused: true});
    assert.equal(f.window.__bwPendingMedia.stoppedAtRunToken, 4);
    host.state.ui.phase = 'paused';
    await run.call(host);
    assert.deepEqual(calls, ['stop', {paused: true}, 'resume']);
    assert.equal(f.window.__bwPendingMedia.stoppedAtRunToken, undefined);
    assert.equal(f.window.__bwPendingMedia.lastRunToken, 4);
});

test('a late ASM event cannot restash an explicitly cancelled Blink boot', () => {
    const f = deliveryFixture();
    const detail = {target: 'z80', rom: Uint8Array.of(42), bootCompletion: {isCurrent: () => false}};
    f.window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
    assert.equal(f.window.__bwPendingMedia, undefined);
    assert.equal(f.host.state.machineBooted, undefined);
    assert.equal(f.deliver(detail), false);
    assert.deepEqual(f.deliveries, []);
});
