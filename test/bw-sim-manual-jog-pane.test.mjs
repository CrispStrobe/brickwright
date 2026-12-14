// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
// Execute the production pane methods and API at their hub/clock boundary; no physics is stepped here.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {MODELS, catalogFrom, prepareModel} from '../overlay/scratch-gui/src/lib/bw-sim/sim-session.js';
import {createRobotLabApi} from '../overlay/scratch-gui/src/lib/bw-sim/api/robot-lab-api.js';
import {manualDriveAllowed, setMixerMotorJog, setMixerMotorPower, stopMixerMotors} from '../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-motor-control.js';
import {buildManualPolicyIndex} from '../overlay/scratch-gui/manual-policy-index.mjs';
import {createManualPolicyResolver} from '../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-manual-policy.js';
import {parseModel, serializeModel} from '../overlay/scratch-gui/src/lib/bw-sim/model/ldraw-model.js';

const guiRequire = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = guiRequire('react');
const babel = guiRequire('@babel/core');
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const source = read('overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx');
const ast = babel.parseSync(source, {babelrc: false, configFile: false, parserOpts: {plugins: ['jsx']}});
const paneClass = ast.program.body.find(node => node.type === 'ClassDeclaration' && node.id.name === 'SimLabPane');
const names = ['apiEnsureRunning', 'drive', 'drivePorts', 'matchesDrive', 'releaseDriveInput', 'stopDrive', 'onDriveKey', 'setDriveSpeed', 'onDriveBlur', 'onDriveVisibility', 'onDrivePointerEnd',
    'renderDrive', 'renderMixer', 'renderConnections', 'manualControlPolicy', 'resolveManualControlPolicy',
    'setManualOverride', 'manualControlsActive', 'closeManualControls', 'componentDidUpdate', 'bindRuntime', 'releaseRuntime', 'changeRuntime'];
const methods = names.map(name => {
    const method = paneClass.body.body.find(node => node.key?.name === name);
    assert.ok(method, `production ${name} method`);
    return source.slice(method.start, method.end);
});
const code = babel.transformSync(`class PaneMethods {${methods.join('\n')}}\nmodule.exports = PaneMethods;`, {
    babelrc: false, configFile: false, presets: [[guiRequire.resolve('@babel/preset-react'), {runtime: 'classic'}]]
}).code;
const loaded = {exports: {}};
const testDocument = {hidden: false};
new Function('React', 'SimLabMotorMixer', 'manualDriveAllowed', 'setMixerMotorJog', 'setMixerMotorPower', 'stopMixerMotors', 'createManualPolicyResolver', 'MIXER_OPEN_KEY', 'notifyEditorMenuActions', 'document', 'takeRobotLabExample', 'module', code)(
    React, () => null, manualDriveAllowed, setMixerMotorJog, setMixerMotorPower, stopMixerMotors, createManualPolicyResolver, 'mixer-test', () => {}, testDocument, () => null, loaded);
const PaneMethods = loaded.exports;
const limits = MODELS.find(model => model.file === 'resonance-lab.ldr').manualJog;

const pane = ({manualJog = limits, pair = ['A', 'B'], status = 'ready'} = {}) => {
    const calls = [];
    const context = new PaneMethods();
    context.session = {bridge: true, lockstep: false, mechanism: {joints: []}};
    context.state = {status, mode: 'simulate', controlsOpen: true, manualOverride: false, driveSpeed: 50, mixerOpen: true,
        mixer: {session: context.session, power: {}}};
    context.manualPolicy = {session: context.session, available: true, manualJog};
    context.hub = {movementPair: pair,
        data: {motors: [], sensors: []},
        setSimulationEnabled: enabled => calls.push(['simulation', enabled]),
        motors: {
            percentToDps: (port, pct) => pct * 10,
            runAtSpeed: (port, dps) => calls.push(['speed', port, dps]),
            stop: port => calls.push(['stop', port])
        }};
    context.shippedModel = () => ({manualJog});
    context.spikeScene = () => true;
    context.startClock = () => calls.push(['clock']);
    context.stopClock = () => {};
    context.openRequestedCodeExample = () => {};
    context.setState = update => {
        const value = typeof update === 'function' ? update(context.state) : update;
        if (value) Object.assign(context.state, value);
        if (value?.status) calls.push(['status', value.status]);
    };
    context.pause = () => calls.push(['pause']);
    context.props = {vm: {stopAll: () => calls.push(['vm-stop'])}};
    context.api = {
        motors: () => [{id: 'a0', port: 'A', hub: 'hub', direct: true}],
        encoder: () => ({ok: true, angleDeg: 0}),
        stopMotor: (id, action) => { calls.push(['motor-stop', id, action]); return {ok: true}; }
    };
    context.manualJogs = new Map();
    context.locale = 'en';
    context.compact = () => false;
    context.text = {};
    context.renderDrive = () => { calls.push(['drive-pad']); return 'drive-pad'; };
    return {context, calls};
};

test('production drive handler refuses every continuous direction before override, clock or motor dispatch', () => {
    for (const port of ['A', 'B']) for (const direction of ['forward', 'back', 'left', 'right']) {
        const {context, calls} = pane({manualJog: {[port]: limits.A}});
        context.drive(direction);
        assert.deepEqual(calls, [], `${port}: ${direction}`);
        assert.equal(context.state.status, 'ready');
        assert.equal(context.state.manualOverride, false);
    }
    const {context, calls} = pane();
    context.stopDrive();
    assert.deepEqual(calls, [], 'releasing without a manual hold does not stop program motors');
    assert.equal(context.driveHold, null);
});

test('production pane resolves unchanged saved/imported assembly policy without restoring gallery, program or title identity', async () => {
    const {context} = pane();
    const source = read('overlay/scratch-gui/static/sim-lab/models/resonance-lab.ldr');
    const savedText = serializeModel(parseModel(source).model, {name: 'my-model.ldr', title: 'My saved machine'});
    const saved = parseModel(savedText).model;
    context.lib = {parseModel};
    context.state.shipped = null;
    context.state.modelFile = 'my-model.ldr';
    context.shippedModel = () => null;
    context.manualPolicyResolver = createManualPolicyResolver({models: MODELS, referenceDigests: buildManualPolicyIndex(MODELS)});
    const result = await context.resolveManualControlPolicy(saved, savedText);
    assert.deepEqual(result, {available: true, manualJog: limits});
    context.manualPolicy = {session: context.session, ...result};
    const controls = context.renderMixer({});
    assert.equal(controls.props.drive, null);
    assert.equal(controls.props.motors[0].manualJog, limits.A);
    assert.equal(context.state.shipped, null);
    assert.equal(context.state.modelFile, 'my-model.ldr');
    const changed = structuredClone(saved);
    changed.parts[0].position[0] += 1;
    assert.deepEqual(await context.resolveManualControlPolicy(changed, serializeModel(changed)), {available: true, manualJog: null});
    assert.deepEqual(await context.resolveManualControlPolicy(saved, `${savedText}\n2 16 0 0 0 1 1 1\n`), {available: true, manualJog: null});
});

test('failed or obsolete policy resolution blocks continuous controls and override while Stop all remains real hold', async () => {
    const {context, calls} = pane();
    const source = read('overlay/scratch-gui/static/sim-lab/models/resonance-lab.ldr');
    context.lib = {parseModel};
    context.manualPolicyResolver = () => { throw new Error('reference unavailable'); };
    context.manualPolicy = {session: context.session, ...await context.resolveManualControlPolicy(parseModel(source).model, source)};
    assert.equal(context.manualControlPolicy().available, false);
    context.setManualOverride(true);
    context.drive('forward');
    assert.deepEqual(calls, []);
    assert.equal(context.state.manualOverride, false);
    context.state.manualOverride = true; // stale UI state must also be guarded at dispatch.
    const controls = context.renderMixer({});
    assert.equal(controls.props.available, false);
    assert.equal(controls.props.drive, null);
    controls.props.onPower('a0', 5);
    controls.props.onJog('a0', 1);
    assert.deepEqual(calls, []);
    controls.props.onStopAll();
    assert.deepEqual(calls, [['vm-stop'], ['motor-stop', 'a0', 'hold']]);
    context.manualPolicy = {session: {}, available: true, manualJog: null};
    assert.equal(context.manualControlPolicy().available, false, 'an old scene cannot enable the new scene');
});

test('production drive handler respects a changed movement pair and retains all other shipped models', () => {
    const changed = pane({manualJog: {D: limits.A}, pair: ['C', 'D']});
    changed.context.drive('forward');
    assert.deepEqual(changed.calls, []);
    for (const model of MODELS.filter(model => model.manualJog === undefined)) {
        const {context, calls} = pane({manualJog: model.manualJog || {}});
        context.drive('forward');
        assert.deepEqual(calls.filter(call => call[0] === 'speed'), [['speed', 'A', -500], ['speed', 'B', 500]], model.file);
    }
});

test('production mixer omits the drive pad for either bounded pair port and preserves unrelated ports', () => {
    for (const port of ['A', 'B']) {
        const {context, calls} = pane({manualJog: {[port]: limits.A}});
        const element = context.renderMixer({});
        assert.equal(element.props.drive, null);
        assert.deepEqual(calls, []);
    }
    for (const manualJog of [{}, {C: limits.A}]) {
        const {context, calls} = pane({manualJog});
        assert.equal(context.renderMixer({}).props.drive, 'drive-pad');
        assert.deepEqual(calls, [['drive-pad']]);
    }
});

test('finite jog and slider commands use the real API callback to start the pane clock before hub dispatch from ready or paused', async () => {
    const catalog = catalogFrom(JSON.parse(read('overlay/scratch-gui/src/lib/bw-sim/part-meta/parts.json')));
    const {model, mechanism} = prepareModel(read('overlay/scratch-gui/static/sim-lab/models/resonance-lab.ldr'), catalog);
    for (const status of ['ready', 'paused']) for (const kind of ['jog', 'slider']) {
        const {context, calls} = pane({status});
        const hub = {
            readPort: () => ({kind: 'motor', angleDeg: 0, speedDps: 0}),
            directCommand: (port, command) => {
                calls.push(['command', port, command]);
                return {ok: true, done: Promise.resolve('completed')};
            }
        };
        context.session = {model, mechanism, catalog, hubs: [{id: 'hub', profile: 'spike-prime', hub}]};
        const api = createRobotLabApi({getSession: () => context.session, getStatus: () => context.state.status,
            ensureRunning: () => context.apiEnsureRunning()});
        try {
            const result = kind === 'jog' ? setMixerMotorJog(api, 'a0', limits.A, 1, {enabled: true}) : setMixerMotorPower(api, 'a0', 5);
            assert.equal(result.ok, true);
            assert.equal(context.state.status, 'running');
            assert.deepEqual(calls.slice(0, 3), [['simulation', true], ['clock'], ['status', 'running']], `${status}: ${kind}`);
            assert.deepEqual(calls[3], ['command', 'A', kind === 'jog' ? {degrees: 0.5, speedDps: 5, then: 'hold'} : {power: 5}]);
            assert.equal(await result.done, 'completed');
            calls.length = 0;
            assert.equal(setMixerMotorPower(api, 'a0', 0).ok, true);
            assert.deepEqual(calls, [['command', 'A', {stop: 'hold'}]], 'Stop does not restart the clock');
        } finally { api.dispose(); }
    }
});

const drivePad = context => PaneMethods.prototype.renderDrive.call(context, {});
const control = (pad, id) => React.Children.toArray(pad.props.children)
    .find(child => child.props['data-testid'] === `bw-sim-lab-drive-${id}`);
const keyEvent = (key, {repeat = false, editable = false, direction} = {}) => ({
    key, repeat, prevented: false,
    target: {closest: () => editable, dataset: {driveDirection: direction}},
    preventDefault () { this.prevented = true; }
});
const pointerEvent = (pointerId, button = 0, target = {}) => ({pointerId, button, currentTarget: target});
const driveCalls = calls => calls.filter(([kind]) => kind === 'speed' || kind === 'stop');

test('arrow shortcuts leave the speed slider and other editable controls to the browser', () => {
    const {context, calls} = pane({manualJog: {}});
    const event = keyEvent('ArrowRight', {editable: true});
    drivePad(context).props.onKeyDown(event);
    assert.equal(event.prevented, false);
    assert.deepEqual(calls, []);
});

test('Space and Enter hold a focused arrow until release, even if focus moves within the pad', () => {
    for (const key of [' ', 'Enter']) {
        const {context, calls} = pane({manualJog: {}});
        const pad = drivePad(context);
        const down = keyEvent(key, {direction: control(pad, 'back').props['data-drive-direction']});
        const up = keyEvent(key, {editable: true});
        pad.props.onKeyDown(down);
        pad.props.onKeyUp(up);
        assert.equal(down.prevented && up.prevented, true);
        assert.equal(context.driveHold, null);
        assert.deepEqual(driveCalls(calls), [['speed', 'A', 500], ['speed', 'B', -500], ['stop', 'A'], ['stop', 'B']]);
    }
});

test('repeating a previous arrow and releasing it do not steal or end the newer hold', () => {
    const {context, calls} = pane({manualJog: {}});
    const pad = drivePad(context);
    pad.props.onKeyDown(keyEvent('ArrowUp'));
    pad.props.onKeyDown(keyEvent('ArrowRight'));
    calls.length = 0;
    pad.props.onKeyDown(keyEvent('ArrowUp', {repeat: true}));
    pad.props.onKeyUp(keyEvent('ArrowUp'));
    assert.equal(context.driveHold.direction, 'right');
    assert.deepEqual(calls, []);
});

test('key releases do not cancel a pointer hold on the same direction', () => {
    const {context, calls} = pane({manualJog: {}});
    const pad = drivePad(context);
    const down = pointerEvent(1);
    pad.props.onKeyDown(keyEvent('ArrowUp'));
    control(pad, 'forward').props.onPointerDown(down);
    calls.length = 0;
    pad.props.onKeyUp(keyEvent('ArrowUp'));
    assert.equal(context.driveHold.owner.id, 1);
    assert.deepEqual(calls, []);
    control(pad, 'forward').props.onPointerUp(down);
    assert.deepEqual(driveCalls(calls), [['stop', 'A'], ['stop', 'B']]);
});

test('right clicks and pointers whose capture has ended never start the drive pad', () => {
    const {context, calls} = pane({manualJog: {}});
    const {onPointerDown} = control(drivePad(context), 'forward').props;
    onPointerDown(pointerEvent(1, 2));
    onPointerDown(pointerEvent(2, 0, {setPointerCapture () { throw new Error('pointer ended'); }}));
    assert.deepEqual(calls, []);
});

test('a replaced pointer cannot stop an active pointer, while cancellation and capture loss release it once', () => {
    for (const end of ['onPointerCancel', 'onLostPointerCapture']) {
        const {context, calls} = pane({manualJog: {}});
        const forward = control(drivePad(context), 'forward').props;
        const back = control(drivePad(context), 'back').props;
        const previous = pointerEvent(1);
        const active = pointerEvent(2);
        forward.onPointerDown(previous);
        back.onPointerDown(active);
        calls.length = 0;
        forward.onLostPointerCapture(previous);
        assert.deepEqual(calls, []);
        back[end](active);
        back.onPointerUp(active);
        assert.deepEqual(driveCalls(calls), [['stop', 'A'], ['stop', 'B']]);
    }
});

test('focus leaving the pad, window blur and page hiding release held drive input', () => {
    for (const loss of ['focus', 'window', 'page']) {
        const {context, calls} = pane({manualJog: {}});
        const pad = drivePad(context);
        pad.props.onKeyDown(keyEvent('ArrowUp'));
        pad.props.onBlur({currentTarget: {contains: () => true}});
        assert.equal(context.driveHold.direction, 'forward');
        calls.length = 0;
        if (loss === 'focus') pad.props.onBlur({currentTarget: {contains: () => false}});
        if (loss === 'window') context.onDriveBlur();
        if (loss === 'page') {
            testDocument.hidden = true;
            try { context.onDriveVisibility(); } finally { testDocument.hidden = false; }
        }
        assert.equal(context.driveHold, null);
        assert.deepEqual(driveCalls(calls), [['stop', 'A'], ['stop', 'B']]);
    }
});

test('closing or hiding manual controls revokes the override and stops held input', () => {
    for (const action of ['close', 'hide', 'build', 'loading']) {
        const {context} = pane({manualJog: {}});
        drivePad(context).props.onKeyDown(keyEvent('ArrowUp'));
        const previousProps = {...context.props};
        const previousState = {...context.state};
        if (action === 'close') context.closeManualControls();
        else {
            if (action === 'hide') context.props.isVisible = false;
            if (action === 'build') context.state.mode = 'build';
            if (action === 'loading') context.state.programLoading = true;
            context.componentDidUpdate(previousProps, previousState);
        }
        assert.equal(context.driveHold, null, action);
        assert.equal(context.state.manualOverride, false, action);
    }
});

test('the release stops the originally driven ports after a movement-pair change', () => {
    const {context, calls} = pane({manualJog: {}});
    const pad = drivePad(context);
    pad.props.onKeyDown(keyEvent('ArrowUp'));
    context.hub.movementPair = ['C', 'D'];
    calls.length = 0;
    pad.props.onKeyUp(keyEvent('ArrowUp'));
    assert.deepEqual(driveCalls(calls), [['stop', 'A'], ['stop', 'B']]);
});

test('changing drive speed updates the held command immediately', () => {
    const {context, calls} = pane({manualJog: {}});
    const pad = drivePad(context);
    pad.props.onKeyDown(keyEvent('ArrowUp'));
    calls.length = 0;
    const label = React.Children.toArray(pad.props.children).find(child => child.type === 'label');
    const slider = React.Children.toArray(label.props.children).find(child => child.type === 'input');
    slider.props.onChange({target: {value: '20'}});
    assert.equal(context.state.driveSpeed, 20);
    assert.deepEqual(driveCalls(calls), [['speed', 'A', -200], ['speed', 'B', 200]]);
});

test('a malformed or duplicate movement pair cannot admit continuous motor commands', () => {
    for (const pair of [[], ['A'], ['A', 'A'], ['A', 'OUT9'], ['A', 'B', 'C'], 'AB']) {
        const {context, calls} = pane({manualJog: {}, pair});
        context.drive('forward');
        assert.equal(context.renderMixer({}).props.drive, null);
        assert.deepEqual(calls, []);
    }
});

test('pending old-scene pad and mixer handlers cannot run or stop the replacement scene', () => {
    const {context, calls} = pane({manualJog: {}});
    const pad = drivePad(context);
    const mixer = context.renderMixer({}).props;
    context.session = {...context.session};
    context.manualPolicy = {...context.manualPolicy, session: context.session};
    context.setManualOverride(true);
    calls.length = 0;
    const active = pointerEvent(1);
    control(drivePad(context), 'forward').props.onPointerDown(active);
    calls.length = 0;
    pad.props.onKeyDown(keyEvent('ArrowLeft'));
    control(pad, 'back').props.onPointerDown(pointerEvent(2));
    mixer.onPower('a0', 100);
    mixer.onStopAll();
    mixer.onOverride(false);
    mixer.onClose();
    assert.equal(context.driveHold.owner.id, 1);
    assert.deepEqual(calls, []);
});

test('a motor mixer command takes ownership of a driven port without a later release undoing it', () => {
    const {context, calls} = pane({manualJog: {}});
    context.session.hubs = [{id: 'hub', hub: {hubState: context.hub}}];
    context.api.setMotor = (id, command) => { calls.push(['slider', id, command]); return {ok: true}; };
    const pad = drivePad(context);
    pad.props.onKeyDown(keyEvent('ArrowUp'));
    calls.length = 0;
    context.renderMixer({}).props.onPower('a0', 30);
    pad.props.onKeyUp(keyEvent('ArrowUp'));
    assert.deepEqual(calls, [['drive-pad'], ['stop', 'A'], ['stop', 'B'], ['slider', 'a0', {power: 30}]]);
});

test('a throwing jog releases the busy token so the same motor can jog again', async () => {
    const {context} = pane();
    context.setManualOverride(true);
    context.api.setMotor = () => { throw new Error('motor rejected'); };
    const {onJog} = context.renderMixer({}).props;
    onJog('a0', 1);
    assert.equal(context.state.message, 'motor rejected');
    assert.equal(context.manualJogs.size, 0);
    let resolve;
    context.api.setMotor = () => ({ok: true, done: new Promise(done => { resolve = done; })});
    onJog('a0', 1);
    assert.equal(context.manualJogs.size, 1);
    resolve();
    await Promise.resolve();
    assert.equal(context.manualJogs.size, 0);
});

test('Stop all still retires motor commands when the VM is in the middle of changing projects', () => {
    const {context, calls} = pane({manualJog: {}});
    context.props.vm.stopAll = () => { throw new Error('VM reloading'); };
    drivePad(context).props.onKeyDown(keyEvent('ArrowUp'));
    context.manualJogs.set('a0', {session: context.session});
    calls.length = 0;
    context.renderMixer({}).props.onStopAll();
    assert.equal(context.driveHold, null);
    assert.equal(context.manualJogs.size, 0);
    assert.equal(context.state.message, 'VM reloading');
    assert.deepEqual(calls, [['drive-pad'], ['stop', 'A'], ['stop', 'B'], ['motor-stop', 'a0', 'hold']]);
});

test('the drive readout survives an unbound or non-SPIKE motor port in the model', () => {
    const {context} = pane({manualJog: {}});
    context.session.mechanism.joints = [{motor: {port: 'OUT1'}}, {motor: {port: 'A'}}];
    context.hub.data.motors[0] = {position: 25.3};
    const readout = React.Children.toArray(drivePad(context).props.children).find(child => child.props['data-testid'] === 'bw-sim-lab-readout');
    assert.ok(readout.props.children.includes('A 25° · OUT1 –'));
});

test('changing speed after a remap releases the old ports without driving the new ones', () => {
    const {context, calls} = pane({manualJog: {}});
    drivePad(context).props.onKeyDown(keyEvent('ArrowUp'));
    context.hub.movementPair = ['C', 'D'];
    calls.length = 0;
    context.setDriveSpeed(10);
    assert.deepEqual(driveCalls(calls), [['stop', 'A'], ['stop', 'B']]);
    assert.equal(context.driveHold, null);
});

test('changing VMs retires manual motion and moves the program-start listener to the new VM', () => {
    const {context, calls} = pane({manualJog: {}});
    drivePad(context).props.onKeyDown(keyEvent('ArrowUp'));
    context.releaseRadioConnection = () => {};
    const previousState = {...context.state};
    const previousProps = {vm: {runtime: {on () {}, removeListener: (...args) => calls.push(['remove', ...args])}}};
    context.props = previousProps;
    context.bindRuntime();
    const previousListener = context.runtimeBinding.onProgramStart;
    context.props = {vm: {runtime: {on: (...args) => calls.push(['add', ...args])}}};
    calls.length = 0;
    context.componentDidUpdate(previousProps, previousState);
    const nextListener = context.runtimeBinding.onProgramStart;
    assert.notEqual(previousListener, nextListener);
    assert.deepEqual(calls, [
        ['remove', 'PROJECT_RUN_START', previousListener], ['add', 'PROJECT_RUN_START', nextListener],
        ['stop', 'A'], ['stop', 'B'], ['motor-stop', 'a0', 'hold'], ['status', 'paused']
    ]);
    assert.equal(context.state.manualOverride, false);
    assert.equal(context.state.status, 'paused');
});

test('manual sliders discard non-finite power, values outside their range and missing motors', () => {
    const {context, calls} = pane({manualJog: {}});
    context.setManualOverride(true);
    context.api.setMotor = (id, command) => { calls.push(['slider', id, command]); return {ok: true}; };
    const {onPower} = context.renderMixer({}).props;
    calls.length = 0;
    for (const power of [NaN, Infinity, -105, 105, '10']) onPower('a0', power);
    onPower('missing', 10);
    assert.deepEqual(calls, []);
    assert.deepEqual(context.state.mixer.power, {});
});

test('a pointer released outside the pad still stops motion without pointer capture', () => {
    const {context, calls} = pane({manualJog: {}});
    control(drivePad(context), 'forward').props.onPointerDown(pointerEvent(3));
    calls.length = 0;
    context.onDrivePointerEnd(pointerEvent(4));
    assert.deepEqual(calls, []);
    context.onDrivePointerEnd(pointerEvent(3));
    assert.deepEqual(driveCalls(calls), [['stop', 'A'], ['stop', 'B']]);
});

test('invalid drive speed never arms the pad or powers the motors', () => {
    for (const speed of [NaN, Infinity, -10, 101]) {
        const {context, calls} = pane({manualJog: {}});
        context.drive('forward', 'ArrowUp', speed);
        assert.deepEqual(calls, []);
        assert.equal(context.driveHold, undefined);
    }
});

test('both speeds must be finite before continuous drive takes ownership', () => {
    const {context, calls} = pane({manualJog: {}});
    context.hub.motors.percentToDps = port => port === 'B' ? NaN : 80;
    context.drive('forward', 'ArrowUp');
    assert.deepEqual(calls, []);
    assert.equal(context.driveHold, undefined);
});

test('switching scenes during manual override never drives the old hub or starts the new clock', () => {
    const {context, calls} = pane({manualJog: {}});
    context.pause = () => {
        context.session = {...context.session};
        context.manualPolicy = {...context.manualPolicy, session: context.session};
    };
    context.drive('forward', 'ArrowUp');
    assert.deepEqual(calls, []);
    assert.equal(context.state.manualOverride, false);
    assert.equal(context.driveHold, undefined);
});

test('a movement-pair remap during speed calculation cannot apply either old motor command', () => {
    const {context, calls} = pane({manualJog: {}});
    context.hub.motors.percentToDps = () => {
        context.hub.movementPair = ['C', 'D'];
        return 80;
    };
    context.drive('forward', 'ArrowUp');
    assert.deepEqual(calls, []);
    assert.equal(context.driveHold, undefined);
});

test('canceling a held drive from the first motor callback prevents the second write', () => {
    const {context, calls} = pane({manualJog: {}});
    context.hub.motors.runAtSpeed = port => {
        calls.push(['speed', port]);
        context.stopDrive();
    };
    context.drive('forward', 'ArrowUp');
    assert.deepEqual(calls.filter(([kind]) => kind === 'speed' || kind === 'stop'),
        [['speed', 'A'], ['stop', 'A'], ['stop', 'B']]);
    assert.equal(context.driveHold, null);
});

test('if the second motor throws, Drive releases the partially applied movement pair', () => {
    const {context, calls} = pane({manualJog: {}});
    context.hub.motors.runAtSpeed = port => {
        calls.push(['speed', port]);
        if (port === 'B') throw new Error('B refused speed');
    };
    context.drive('forward', 'ArrowUp');
    assert.equal(context.state.message, 'B refused speed');
    assert.equal(context.driveHold, null);
    assert.deepEqual(calls.filter(([kind]) => kind === 'speed' || kind === 'stop'),
        [['speed', 'A'], ['speed', 'B'], ['stop', 'A'], ['stop', 'B']]);
});

test('a release during clock startup cancels the drive before either motor is written', () => {
    const {context, calls} = pane({manualJog: {}});
    context.startClock = () => { context.onDriveBlur(); };
    context.drive('forward', 'ArrowUp');
    assert.equal(context.driveHold, null);
    assert.deepEqual(calls.filter(([kind]) => kind === 'speed' || kind === 'stop'),
        [['stop', 'A'], ['stop', 'B']]);
});

test('speed publication cannot retune a newer input that took over during the update', () => {
    const {context, calls} = pane({manualJog: {}});
    context.drive('forward', 'ArrowUp');
    calls.length = 0;
    const setState = context.setState;
    const replacement = {...context.driveHold, direction: 'back', owner: 'ArrowDown'};
    context.setState = update => {
        setState(update);
        if ('driveSpeed' in update) context.driveHold = replacement;
    };
    context.setDriveSpeed(80);
    assert.equal(context.driveHold, replacement);
    assert.deepEqual(calls, []);
});

test('a policy change in the current scene releases an incompatible continuous hold', () => {
    const {context, calls} = pane({manualJog: {}});
    context.drive('forward', 'ArrowUp');
    calls.length = 0;
    const previousState = {...context.state};
    context.manualPolicy = {...context.manualPolicy, manualJog: {A: limits.A}};
    context.componentDidUpdate(context.props, previousState);
    assert.deepEqual(calls, [['stop', 'A'], ['stop', 'B']]);
    assert.equal(context.driveHold, null);
});

test('a window blur reports a motor release failure and still stops both ports', () => {
    const {context, calls} = pane({manualJog: {}});
    context.drive('forward', 'ArrowUp');
    calls.length = 0;
    context.hub.motors.stop = port => {
        calls.push(['stop', port]);
        if (port === 'A') throw new Error('stop A failed');
    };
    assert.doesNotThrow(() => context.onDriveBlur());
    assert.match(context.state.message, /drive cleanup failed/);
    assert.deepEqual(calls, [['stop', 'A'], ['stop', 'B']]);
    assert.equal(context.driveHold, null);
});

test('Stop all reports the first direct motor failure and still attempts later motors', () => {
    const {context, calls} = pane({manualJog: {}});
    context.api.motors = () => [{id: 'a0', port: 'A', direct: true}, {id: 'b0', port: 'B', direct: true}];
    context.api.stopMotor = id => {
        calls.push(['stop motor', id]);
        if (id === 'a0') throw new Error('motor A refused');
        return {ok: true};
    };
    context.renderMixer({}).props.onStopAll();
    assert.deepEqual(calls.filter(([kind]) => kind === 'stop motor'), [['stop motor', 'a0'], ['stop motor', 'b0']]);
    assert.equal(context.state.message, 'motor A refused');
});

test('a motor refusing Stop all supplies its error while the remaining motor is stopped', () => {
    const {context, calls} = pane({manualJog: {}});
    context.api.motors = () => [{id: 'a0', port: 'A', direct: true}, {id: 'b0', port: 'B', direct: true}];
    context.api.stopMotor = id => {
        calls.push(['stop motor', id]);
        return id === 'a0' ? {ok: false, code: 'offline', message: 'A offline'} : {ok: true};
    };
    context.renderMixer({}).props.onStopAll();
    assert.deepEqual(calls.filter(([kind]) => kind === 'stop motor'), [['stop motor', 'a0'], ['stop motor', 'b0']]);
    assert.equal(context.state.message, 'A offline');
});

test('an old Stop all cannot stop new motors if the VM callback replaced the scene', () => {
    const {context, calls} = pane({manualJog: {}});
    context.props.vm.stopAll = () => { context.session = {...context.session}; };
    context.renderMixer({}).props.onStopAll();
    assert.deepEqual(calls.filter(([kind]) => kind === 'motor-stop'), []);
});

test('a mixer slider cannot send power if stopping the pad changed scenes', () => {
    const {context, calls} = pane({manualJog: {}});
    context.session.hubs = [{id: 'hub', hub: {hubState: context.hub}}];
    context.api.setMotor = (id, command) => { calls.push(['power', id, command]); return {ok: true}; };
    context.drive('forward', 'ArrowUp');
    const before = context.session;
    context.hub.motors.stop = () => { context.session = {...context.session}; };
    context.renderMixer({}).props.onPower('a0', 50);
    assert.notEqual(context.session, before);
    assert.deepEqual(calls.filter(([kind]) => kind === 'power'), []);
});

test('a jog whose encoder callback replaced the scene cannot issue its bounded motor command', () => {
    const {context, calls} = pane();
    context.setManualOverride(true);
    const mixer = context.renderMixer({}).props;
    context.api.encoder = () => {
        context.session = {...context.session};
        return {ok: true, angleDeg: 0};
    };
    context.api.setMotor = (...args) => { calls.push(['jog', ...args]); return {ok: true}; };
    mixer.onJog('a0', 1);
    assert.deepEqual(calls.filter(([kind]) => kind === 'jog'), []);
    assert.equal(context.manualJogs.size, 0);
});

test('turning off manual override still clears the mixer after a drive stop error', () => {
    const {context, calls} = pane({manualJog: {}});
    context.drive('forward', 'ArrowUp');
    context.hub.motors.stop = () => { throw new Error('pad stop failed'); };
    context.manualJogs.set('a0', {session: context.session});
    calls.length = 0;
    context.setManualOverride(false);
    assert.equal(context.state.manualOverride, false);
    assert.equal(context.manualJogs.size, 0);
    assert.deepEqual(calls, [['motor-stop', 'a0', 'hold']]);
});

test('closing the manual controls still hides them after a pad release error', () => {
    const {context} = pane({manualJog: {}});
    context.drive('forward', 'ArrowUp');
    context.hub.motors.stop = () => { throw new Error('release failed'); };
    context.closeManualControls();
    assert.equal(context.state.controlsOpen, false);
    assert.equal(context.state.manualOverride, false);
});

test('late release of an old hold cannot brake the shared hub used by the successor scene', () => {
    const {context, calls} = pane({manualJog: {}});
    context.drive('forward', 'ArrowUp');
    context.session = {...context.session};
    calls.length = 0;
    context.onDriveBlur();
    assert.equal(context.driveHold, null);
    assert.deepEqual(calls, []);
});
