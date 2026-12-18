// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {controllerRouteRetiresSession} from '../../overlay/scratch-gui/src/lib/controller-machine-faces.js';
import {createDisplayStore} from '../../overlay/scratch-gui/src/lib/screen-session.js';
import {MACHINE_CHANGE_EVENT} from '../../overlay/scratch-gui/src/lib/project-stop.js';

const source = readFileSync(new URL('../../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');

export const useProduction = (first, last, bindings, result = '') => {
    const start = source.indexOf(first);
    const end = source.indexOf(last, start);
    assert.ok(start >= 0 && end > start);
    return new Function(...Object.keys(bindings), source.slice(start, end) + result)(...Object.values(bindings));
};

// Run the entire production Controller effect so callbacks retain its live/runtime ownership closure.
export function controllerFixture (context, {
    createMachineVideoMirror: makeVideoMirror,
    placeMachineScreen = () => {},
    activateCodeTab = () => {},
    panel: providedPanel,
    setInterval: fakeSetInterval,
    clearInterval: fakeClearInterval
} = {}) {
    const vm = Object.assign(new EventEmitter(), {runtime: {bwCodeDebuggerTarget: {device: 'z80'}}});
    const props = {vm};
    const window = new EventTarget();
    const settings = [];
    window.addEventListener('bw-settings-change', event => settings.push(event.detail.value));
    const state = {};
    const update = key => value => { state[key] = typeof value === 'function' ? value(state[key]) : value; };
    const stops = [];
    const panel = providedPanel || {setMode () {}, getWidget () {}};
    const stop = tag => () => { stops.push(tag); };
    const unbind = useProduction('        let mirror = null;', '    }, [controllerPanel, props.vm, controllerRuntime]);', {
        props, window, controllerRuntime: vm.runtime, controllerPanel: panel, MACHINE_CHANGE_EVENT, controllerRouteRetiresSession,
        setInterval: fakeSetInterval, clearInterval: fakeClearInterval,
        createDisplayStore, CODE_SCREEN_FACE: 'code-screen',
        setCodeDisplay: update('display'), setScreenSession: update('screen'),
        setMachineConsole: update('video'), setMachineTerminal: update('terminal'),
        setWiredCOM1Selected: update('wiredCOM1'),
        createMachineVideoMirror: makeVideoMirror ?? (({widget}) => ({widget, start () {}, stop: stop('video')})),
        createMachineAudioSpeaker: () => ({start () {}, dispose: stop('audio')}),
        createKeyboardSteer: () => ({widget: {}, start () {}, stop: stop('keyboard')}),
        addScreenFace () {}, machineScreenFace: () => 'pc', activateCodeTab,
        serializeControllerPanel () {}, placeMachineScreen, placeClear () {}
    });
    let disposed = false;
    const unmount = () => { if (!disposed) { disposed = true; unbind(); } };
    context.after(unmount);
    const startVideo = () => window.bwMirrorMachineVideo({name: 'CRT', videoFn: () => null, focusController: false});
    const startKeyboard = () => window.bwSteerMachineKeyboard({name: 'Keys', keyInFn () {}});
    const startAudio = payload => window.bwPlayMachineAudio({audioFn: () => [], ...payload});
    const startStatus = payload => window.bwMirrorMachineStatus({linesFn: () => ({lines: []}), ...payload});
    return {vm, props, window, state, settings, panel, stops, update, unmount, startVideo, startKeyboard, startAudio, startStatus};
}
