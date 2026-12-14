// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {controllerDockForDevice, controllerRouteRetiresSession}
    from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';
import {createDisplayStore} from '../overlay/scratch-gui/src/lib/screen-session.js';
import {MACHINE_CHANGE_EVENT} from '../overlay/scratch-gui/src/lib/project-stop.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');
const useProduction = (first, last, bindings, result = '') => {
    const start = source.indexOf(first);
    const end = source.indexOf(last, start);
    assert.ok(start >= 0 && end > start);
    return new Function(...Object.keys(bindings), source.slice(start, end) + result)(...Object.values(bindings));
};
const send = (target, type, detail) => target.dispatchEvent(new CustomEvent(type, {detail}));
const routeChange = (fixture, patch = {}) =>
    send(fixture.window, 'bw-code-run-route-change', {vm: fixture.vm, deviceChanged: true, ...patch});

function controllerFixture (context) {
    const vm = Object.assign(new EventEmitter(), {runtime: {bwCodeDebuggerTarget: {device: 'z80'}}});
    const props = {vm};
    const window = new EventTarget();
    const settings = [];
    window.addEventListener('bw-settings-change', event => settings.push(event.detail.value));
    const state = {};
    const update = key => value => { state[key] = typeof value === 'function' ? value(state[key]) : value; };
    const stops = [];
    const panel = {setMode () {}, getWidget () {}};
    const stop = tag => () => { stops.push(tag); };
    const unbind = useProduction('        let mirror = null;', '    }, [controllerPanel, props.vm, controllerRuntime, wiredCOM1.retire]);', {
        props, window, controllerRuntime: vm.runtime, controllerPanel: panel, MACHINE_CHANGE_EVENT, controllerRouteRetiresSession,
        wiredLaunch: {current: null}, wiredCOM1: {retire () { state.wiredCOM1 = null; }},
        createDisplayStore, CODE_SCREEN_FACE: 'code-screen',
        setCodeDisplay: update('display'), setScreenSession: update('screen'),
        setMachineConsole: update('video'), setMachineTerminal: update('terminal'),
        createMachineVideoMirror: ({widget}) => ({widget, start () {}, stop: stop('video')}),
        createMachineAudioSpeaker: () => ({start () {}, dispose: stop('audio')}),
        createKeyboardSteer: () => ({widget: {}, start () {}, stop: stop('keyboard')}),
        addScreenFace () {}, machineScreenFace: () => 'pc', activateCodeTab () {},
        serializeControllerPanel () {}, placeMachineScreen () {}, placeClear () {}
    });
    let disposed = false;
    const unmount = () => { if (!disposed) { disposed = true; unbind(); } };
    context.after(unmount);
    const startVideo = () => window.bwMirrorMachineVideo({name: 'CRT', videoFn: () => null, focusController: false});
    const startKeyboard = () => window.bwSteerMachineKeyboard({name: 'Keys', keyInFn () {}});
    const startAudio = () => window.bwPlayMachineAudio({audioFn: () => []});
    return {vm, props, window, state, settings, panel, stops, update, unmount, startVideo, startKeyboard, startAudio};
}

for (const change of ['machine switch', 'trainer extraction', 'project load', 'project accepted', 'Code device switch']) {
    test(`${change} detaches video, keyboard, audio and serial for the retired machine`, context => {
        const f = controllerFixture(context);
        f.startVideo();
        f.startKeyboard();
        f.startAudio();
        f.window.bwMirrorMachineTerminal({title: 'Old machine'});
        if (change === 'machine switch') send(f.window, MACHINE_CHANGE_EVENT);
        else if (change === 'trainer extraction') send(f.window, 'bw-machine-extracted', {kind: 'cardiac'});
        else if (change === 'project load') f.vm.emit('PROJECT_LOADED');
        else if (change === 'project accepted') send(f.window, 'bw-project-vm-accepted', {vm: f.vm});
        else routeChange(f);
        assert.equal(f.state.video, null);
        assert.equal(f.state.terminal, null);
        assert.deepEqual(f.stops, ['video', 'keyboard', 'audio']);
    });
}

test('Controller keeps an unrelated VM event and a same-device profile switch from stopping its guest', context => {
    const f = controllerFixture(context);
    f.startVideo();
    const liveVideo = f.state.video;
    routeChange(f, {vm: {runtime: {}}});
    routeChange(f, {deviceChanged: false});
    send(f.window, 'bw-project-vm-accepted', {vm: {}});
    send(f.window, 'bw-machine-extracted', {kind: 'cp1', vm: {}});
    send(f.window, 'bw-machine-extracted', {kind: 'i8086'});
    assert.equal(f.state.video, liveVideo);
    assert.deepEqual(f.stops, []);
});

for (const [device, kind] of [['z80', 'z80'], ['pico', 'rp2040js']]) {
    test(`the ${kind} Machines boot keeps its Controller when Code echoes the selected target`, context => {
        const f = controllerFixture(context);
        f.vm.runtime.bwCodeDebuggerTarget.device = device;
        f.startVideo();
        f.window.__bwPendingMedia = {detail: {kind}};
        routeChange(f);
        assert.ok(f.state.video);
        f.window.__bwPendingMedia.detail.codeRoute = {};
        routeChange(f);
        assert.equal(f.state.video, null);
    });
}

test('retired Controller callbacks cannot mount resources on a replacement runtime', context => {
    const f = controllerFixture(context);
    const {bwMirrorMachineTerminal, bwMountCodeDisplay, bwMountScreenSession} = f.window;
    f.vm.runtime = {};
    f.startVideo();
    f.startAudio();
    f.startKeyboard();
    bwMirrorMachineTerminal({title: 'Old terminal'}, true)();
    assert.equal(bwMountCodeDisplay({console: true}), null);
    assert.equal(bwMountScreenSession({face: 'cpc'}), null);
    assert.deepEqual(f.state, {});
    assert.deepEqual(f.settings, []);
});

for (const [method, key, session] of [
    ['bwMirrorMachineTerminal', 'terminal', {title: 'Serial'}],
    ['bwMountScreenSession', 'screen', {face: 'cpc'}]
]) {
    test(`an old ${key} release cannot detach a second mount of the same session`, context => {
        const f = controllerFixture(context);
        const first = f.window[method](session);
        const current = f.window[method](session);
        first();
        assert.equal(f.state[key].session, session);
        current();
        assert.equal(f.state[key], null);
    });
}

test('machine retirement leaves the mounted simulator serial available', context => {
    const f = controllerFixture(context);
    const register = useProduction('    const mountSimulatorTerminal =', '    const wiredCOM1 = useWired386DXTerminal', {
        React: {useCallback: callback => callback},
        controllerPanel: f.panel, setSimulatorTerminal: f.update('simulator')
    }, '\nreturn mountSimulatorTerminal;');
    const serial = {title: 'Serial'};
    const earlier = register(serial);
    const current = register(serial);
    earlier();
    f.window.bwMirrorMachineTerminal({title: 'Guest'});
    send(f.window, MACHINE_CHANGE_EVENT);
    assert.equal(f.state.terminal, null);
    assert.equal(f.state.simulator.session, serial);
    current();
    assert.equal(f.state.simulator, null);
});

test('Controller keeps generic docks and retires only an incompatible dedicated device face', () => {
    assert.equal(controllerDockForDevice('microbit', 'calliopemini'), 'microbit');
    assert.equal(controllerDockForDevice('arcade', 'pybadge'), 'arcade');
    for (const dock of ['microbit', 'arcade', 'cpx', 'arduboy']) {
        assert.equal(controllerDockForDevice(dock, 'stm32f030'), 'controller');
    }
    for (const dock of ['controller', 'right', 'robots', 'cad']) {
        assert.equal(controllerDockForDevice(dock, 'stm32f030'), dock);
    }
});

test('Code detaches a trainer from the Controller without waiting for a legacy detach event', context => {
    const f = controllerFixture(context);
    f.update('trainer')({runtime: f.vm.runtime, kind: 'cardiac'});
    f.update('dock')('microbit');
    const unbind = useProduction('        const current = () => props.vm?.runtime === controllerRuntime;',
        '    }, [props.vm, controllerRuntime]);', {
            props: f.props, controllerRuntime: f.vm.runtime, window: f.window, controllerDockForDevice,
            setControllerTrainer: f.update('trainer'), setDockMode: f.update('dock')
        });
    context.after(unbind);
    send(f.window, 'bw-cp1-circuit-detached');
    assert.equal(f.state.trainer.kind, 'cardiac');
    routeChange(f, {trainer: 'cp1', vm: {}});
    assert.equal(f.state.trainer.kind, 'cardiac');
    routeChange(f, {trainer: null});
    assert.equal(f.state.trainer.kind, null);
    assert.equal(f.state.dock, 'controller');
    send(f.window, 'bw-machine-extracted', {kind: 'cp1'});
    assert.equal(f.state.trainer.kind, 'cp1');
    f.vm.emit('PROJECT_LOADED');
    assert.equal(f.state.trainer.kind, null);
});

test('standalone terminal startup retires a session when its captured runtime has been replaced', context => {
    const f = controllerFixture(context);
    const start = useProduction('    const startStandaloneTerminal =', '    const machineManagerModal', {
        props: f.props, controllerRuntime: f.vm.runtime, window: f.window, ownedControllerSession: {current: null}
    }, '\nreturn startStandaloneTerminal;');
    f.vm.runtime = {};
    let disposed = 0;
    start({dispose () { disposed++; }, start () { assert.fail('Retired terminal started'); }})();
    assert.equal(disposed, 1);
    assert.deepEqual(f.state, {});
});

test('GUI removes its old runtime panel binding without removing a replacement binding', () => {
    const runtime = {};
    const props = {vm: {runtime}};
    const controllerPanel = {};
    let disposed = 0;
    const unbind = () => useProduction('        if (!controllerRuntime) return undefined;',
        '    }, [props.vm, controllerRuntime, controllerPanel]);', {
            controllerPanel, controllerRuntime: runtime, props,
            bindPanelToVariables: () => ({dispose () { disposed++; }})
        });
    const first = unbind();
    assert.equal(runtime.controllerPanel, controllerPanel);
    first();
    assert.equal(runtime.controllerPanel, undefined);
    const second = unbind();
    const replacement = runtime.controllerPanel = {};
    second();
    assert.equal(runtime.controllerPanel, replacement);
    assert.equal(disposed, 2);
});

test('foreign machine events leave a standalone Controller session running', context => {
    const f = controllerFixture(context);
    const stops = [];
    const Ref = {current: () => stops.push('local terminal')};
    const unbind = useProduction('        const releaseOwnedSession =',
        '    }, [props.vm, controllerRuntime]);', {
            ownedControllerSession: Ref, props: f.props, controllerRuntime: f.vm.runtime, window: f.window,
            MACHINE_CHANGE_EVENT, subscribeProjectStop: () => () => {}
        });
    context.after(unbind);
    send(f.window, 'bw-machine-extracted', {vm: {}});
    send(f.window, 'bw-machine-media-load', {vm: {}});
    assert.deepEqual(stops, []);
    send(f.window, 'bw-machine-extracted', {vm: f.vm});
    assert.deepEqual(stops, ['local terminal']);
    assert.equal(Ref.current, null);
});

test('a newly mounted guest releases wired COM1, while an old terminal close preserves it', context => {
    const f = controllerFixture(context);
    const old = f.window.bwMirrorMachineTerminal({title: 'Previous guest'});
    f.state.wiredCOM1 = {title: 'COM1'};
    old();
    f.window.bwMirrorMachineTerminal(null);
    assert.ok(f.state.wiredCOM1);
    f.window.bwMirrorMachineTerminal({title: 'New guest'});
    assert.equal(f.state.wiredCOM1, null);
});
