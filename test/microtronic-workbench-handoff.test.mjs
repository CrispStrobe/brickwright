// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {balancedFrom} from './helpers/js-scope.mjs';
import {isMicrotronicFaceBound} from '../overlay/scratch-gui/src/lib/controller-machine-faces.js';

const read = file => readFileSync(new URL(
    `../overlay/scratch-gui/src/components/tw-pseudocode/${file}.jsx`, import.meta.url), 'utf8');
const importer = read('pseudocode-importer');
const obtain = (source, signature) => {
    const start = source.indexOf(signature);
    assert.ok(start >= 0, signature);
    const body = start + signature.length - 1;
    return source.slice(start, body) + balancedFrom(source, body, '{', '}', signature);
};

function workbench() {
    const window = new EventTarget();
    const [createCircuit, Code] = new Function('window', `return [
        ({${obtain(read('circuit-tab'), 'loadMicrotronicExampleCircuit (partId, nextState, isCurrent, signal) {')}})
            .loadMicrotronicExampleCircuit,
        class {
            ${obtain(importer, 'selectMicrotronic = event => {')};
            ${obtain(importer, 'selectKim1 = event => {')};
            ${obtain(importer, 'updateMicrotronicPart = () => {')};
            ${obtain(importer, 'microtronicCodeControl (action) {')}
        }
    ];`)(window);
    const partId = 'microtronic';
    const oldPart = {id: partId, kind: 'busch-microtronic'};
    const board = part => ({
        getDeviceState: id => part.id === id ? {pc: 0} : null,
        getParts: () => [part]
    });
    const runtime = {};
    const install = part => {
        runtime.circuitBoard = board(part);
        runtime.circuitModel = {board: runtime.circuitBoard, getPart: id => part.id === id ? part : null};
    };
    install(oldPart);
    const state = {};
    const code = Object.assign(new Code(), {props: {vm: {runtime}}, state: {},
        setState(patch) { Object.assign(this.state, patch); }});
    const circuit = {props: code.props, state, load: createCircuit, setState(next, ready) {
        Object.assign(state, next);
        this.ready = ready;
    }};
    const selections = [];
    window.addEventListener('bw-microtronic-selected', event => selections.push(event.detail));
    return {window, circuit, code, runtime, partId, oldPart, install, selections};
}

test('first gallery open waits for the replacement board and hands off exactly once', async () => {
    const {window, circuit, code, runtime, partId, oldPart, install, selections} = workbench();
    const result = circuit.load(partId, {circuitData: {parts: [oldPart]}}, () => true);
    window.dispatchEvent(new Event('bw-board-ready'));
    await Promise.resolve();
    assert.equal(selections.length, 0, 'a previous board can still contain the same part ID');
    const replacement = {...oldPart};
    const previousModel = runtime.circuitModel;
    install(replacement);
    const replacementModel = runtime.circuitModel;
    runtime.circuitModel = previousModel;
    window.dispatchEvent(new Event('bw-board-ready'));
    runtime.circuitModel = replacementModel;
    assert.equal(await result, true);
    circuit.ready();
    assert.deepEqual(selections, [{board: runtime.circuitBoard, part: replacement, partId}]);

    // Code can mount after the board-ready event.
    code.updateMicrotronicPart();
    assert.equal(code.state.microtronicPartId, partId);
    assert.equal(code.state.microtronicActive, true);
    assert.equal(runtime.bwMicrotronicSelection, undefined);
});

test('superseded loads and parked selections cannot activate a new machine', async () => {
    const {window, circuit, code, runtime, partId, oldPart, install, selections} = workbench();
    const result = circuit.load(partId, {circuitData: {}}, () => true);
    circuit._cancelMicrotronicExample();
    const replacement = {...oldPart};
    install(replacement);
    circuit.ready();
    window.dispatchEvent(new Event('bw-board-ready'));
    assert.equal(await result, false);
    assert.equal(selections.length, 0);

    const widget = {type: 'machine', config: {face: 'microtronic', partId}};
    assert.equal(isMicrotronicFaceBound(widget, runtime.circuitBoard.getParts()), true);
    runtime.bwMicrotronicSelection = {board: runtime.circuitBoard, part: replacement, partId};
    code.updateMicrotronicPart();
    assert.equal(code.state.microtronicActive, true);
    runtime.bwMicrotronicSelection = {board: runtime.circuitBoard, part: replacement, partId};
    install({id: partId, kind: 'atmega328p'});
    code.updateMicrotronicPart();
    assert.equal(code.state.microtronicActive, false);
    assert.equal(code.state.microtronicPartId, null);
    assert.equal(isMicrotronicFaceBound(widget, runtime.circuitBoard.getParts()), false);
});

test('aborting the launch releases a pending Microtronic board before its ready event', async () => {
    const {window, circuit, runtime, partId, oldPart, install, selections} = workbench();
    const request = new AbortController();
    const result = circuit.load(partId, {circuitData: {}}, () => !request.signal.aborted, request.signal);
    request.abort();
    assert.equal(circuit._cancelMicrotronicExample, null);
    assert.equal(await result, false);
    install({...oldPart});
    circuit.ready();
    window.dispatchEvent(new Event('bw-board-ready'));
    await Promise.resolve();
    assert.deepEqual(selections, []);
    assert.equal(runtime.bwMicrotronicSelection, undefined);
});

test('common Code actions use the current Microtronic program editor', () => {
    const {code} = workbench();
    const clicks = [];
    code.machineCodeRoot = {querySelector(selector) {
        assert.match(selector, /^\[data-microtronic-view="code"\] /);
        return {click: () => clicks.push(selector.split(' ')[1])};
    }};
    for (const action of ['open', 'load', 'run']) code.microtronicCodeControl(action);
    assert.deepEqual(clicks, ['input[type="file"]', '[data-microtronic-load]', '[data-microtronic-run-source]']);
    code.machineCodeRoot = {querySelector: () => ({disabled: true, click: () => assert.fail('disabled action ran')})};
    code.microtronicCodeControl('load');
});

test('green flag keeps Microtronic Code and wired CrispLib Circuit runs with their owners', () => {
    const Code = new Function(`return class {${obtain(importer, 'runActiveCode = event => {')};};`)();
    const calls = [];
    const host = Object.assign(new Code(), {
        props: {isVisible: true, vm: {runtime: {circuitBoard: {}}}},
        state: {microtronicActive: true, lang: 'basic', codeDocument: {runtime: 'crisplib-circuit', lang: 'basic'}},
        selectedBasicProfile: () => null,
        _ownsCrispLibCircuit: () => false,
        runCrispLibCircuit: () => calls.push('CrispLib'),
        microtronicCodeControl: action => calls.push(action)
    });
    const flag = editor => ({detail: {editor}, preventDefault: () => calls.push('claimed')});
    host.runActiveCode(flag('code'));
    assert.deepEqual(calls.splice(0), ['claimed', 'run']);

    host.props.isVisible = false;
    host.state.microtronicActive = false;
    host.runActiveCode(flag('circuit'));
    assert.deepEqual(calls, [], 'an unrelated Circuit leaves the previous CrispLib source idle');
    host._ownsCrispLibCircuit = () => true;
    host.runActiveCode(flag('circuit'));
    assert.deepEqual(calls, ['claimed', 'CrispLib']);
});

test('board refresh keeps the selected Microtronic until that part disappears', () => {
    const {code, runtime} = workbench();
    const first = {id: 'first', kind: 'busch-microtronic'};
    const selected = {id: 'selected', kind: 'busch-microtronic'};
    code.setState({microtronicActive: true, microtronicPartId: selected.id});
    runtime.circuitBoard.getParts = () => [first, selected];
    code.updateMicrotronicPart();
    assert.equal(code.state.microtronicPartId, selected.id);
    assert.equal(code.state.microtronicActive, true);

    runtime.circuitBoard.getParts = () => [first];
    code.updateMicrotronicPart();
    assert.equal(code.state.microtronicPartId, first.id);
    assert.equal(code.state.microtronicActive, false);
});

test('a board without the selected KIM-1 retires its Code tab; other boards keep it', () => {
    const {code, install} = workbench();
    code.state = {kim1PartId: 'kim', kim1Active: true};
    install({id: 'kim', kind: 'kim-1'});
    code.updateMicrotronicPart();
    assert.deepEqual([code.state.kim1PartId, code.state.kim1Active], ['kim', true], 'the KIM-1 is still wired');
    // Switching Code to an Arduino Nano replaces the trainer with the Nano.
    install({id: 'nano', kind: 'atmega328p'});
    code.updateMicrotronicPart();
    assert.deepEqual([code.state.kim1PartId, code.state.kim1Active], [null, false]);
});
