// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import * as recording from '../overlay/scratch-gui/src/lib/bw-sim/measurements/recording.js';
import * as experiments from '../overlay/scratch-gui/src/lib/bw-sim/measurements/experiments.js';
import * as inspection from '../overlay/scratch-gui/src/lib/bw-sim/measurements/inspection.js';
import * as history from '../overlay/scratch-gui/src/lib/bw-sim/measurements/history.js';
import {sha256Text} from '../overlay/scratch-gui/src/lib/bw-sim/measurements/binding-digest.js';
const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = requireGui('react'), {renderToStaticMarkup} = requireGui('react-dom/server'), babel = requireGui('@babel/core');
const load = name => {
    const source = readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${name}`, import.meta.url), 'utf8');
    const code = babel.transformSync(source, {filename: name, configFile: false, babelrc: false,
        presets: [requireGui.resolve('@babel/preset-react')], plugins: [requireGui.resolve('@babel/plugin-transform-modules-commonjs')]}).code;
    const module = {exports: {}};
    Function('require', 'module', 'exports', code)(id => id.endsWith('/measurements/recording.js') ? recording :
        id.endsWith('/measurements/experiments.js') ? experiments : id.endsWith('/measurements/history.js') ? history : id.endsWith('/measurements/inspection.js') ? inspection : requireGui(id), module, module.exports);
    return module.exports.default;
};
const Recorder = load('sim-lab-measurement-recorder.jsx'), Inspector = load('sim-lab-physics-inspector.jsx');
const synchronous = component => {
    component.setState = (update, callback) => { Object.assign(component.state, typeof update === 'function' ? update(component.state) : update); callback?.(); };
    return component;
};
const find = (element, id) => {
    if (!element || typeof element !== 'object') return null;
    if (element.props?.['data-testid'] === id) return element;
    for (const child of [element.props?.children].flat(Infinity)) { const match = find(child, id); if (match) return match; }
    return null;
};
const modelKey = '0 Current original model bytes\n';
const definition = {id: 'mass', kind: 'mass', label: 'Mass', targets: ['brick'], visible: true};
const context = {modelSha256: 'a'.repeat(64), rawModelSha256: sha256Text(modelKey)};
const make = () => synchronous(new Recorder({locale: 'en', recorder: recording.createMeasurementRecorder(), session: {}, modelKey,
    modelContext: context, recorderRevision: 0, definitions: [definition], selected: ['mass'], sampleTime: 0,
    rows: [{id: 'mass', unit: 'g', value: 3, source: 'configured-mass', available: true}], paused: true, replaying: false}));
const csv = () => {
    const r = recording.createMeasurementRecorder(), c = make();
    r.start(c.recordingProps()); r.update(c.recordingProps());
    r.update({...c.recordingProps(), sampleTime: 100, rows: [{...c.props.rows[0], value: 4}]}); r.stop();
    return recording.measurementRunsToCsv(r.snapshot().runs);
};
const event = text => ({target: {value: 'old-selection', files: [{size: Buffer.byteLength(text), text: async () => text}]}});
test('real recorder UI imports CSV atomically, restores plot selection and reports malformed input visibly', async () => {
    const c = make(); let selected, saved = 0;
    c.props = {...c.props, onRestoredSelection: ids => { selected = ids; }, onHistoryChanged: () => { saved++; }};
    const input = event(csv()); await c.importCsv(input);
    assert.equal(input.target.value, ''); assert.equal(c.state.snapshot.runs.length, 1);
    assert.equal(c.state.snapshot.runs[0].samples[1].readings[0].value, 4); assert.equal(c.state.snapshot.runs[0].origin, 'csv'); assert.deepEqual(selected, ['mass']); assert.equal(saved, 1);
    const before = c.recorder.snapshot(); await c.importCsv(event('wrong,header\r\n'));
    assert.deepEqual(c.recorder.snapshot(), before); assert.match(c.state.importStatus, /CSV import refused/);
});
test('pending file reads cannot attach to another session, model, definitions, replay or disposed panel', async () => {
    for (const change of ['session', 'model', 'definitions', 'replay', 'dispose', 'clear']) {
        const c = make(); let release;
        const pending = c.importCsv({target: {value: 'file', files: [{size: 200, text: () => new Promise(resolve => { release = resolve; })}]}});
        if (change === 'session') c.props = {...c.props, session: {}};
        if (change === 'model') c.props = {...c.props, modelContext: {...context, modelSha256: 'b'.repeat(64)}};
        if (change === 'definitions') c.props = {...c.props, definitions: [{...definition, targets: ['other']}]};
        if (change === 'replay') c.props = {...c.props, replaying: true};
        if (change === 'dispose') c.componentWillUnmount();
        if (change === 'clear') c.clear();
        release(csv()); await pending;
        assert.deepEqual(c.recorder.snapshot().runs, [], change); assert.equal(c.state.importStatus, '', change);
    }
});
test('capacity and file byte bounds refuse before reading or changing captured runs', async () => {
    for (const capacity of [true, false]) {
        const c = make(); c.props = {...c.props, recordingAllowed: capacity}; let reads = 0;
        await c.importCsv({target: {value: 'file', files: [{size: experiments.CSV_BYTE_LIMIT + 1, text: async () => { reads++; return csv(); }}]}});
        assert.equal(reads, 0); assert.deepEqual(c.recorder.snapshot().runs, []); assert.match(c.state.importStatus, /refused/);
    }
});
test('a synchronous project save stop becomes visible in recorder controls even at the same sample time', () => {
    const c = make(); c.start(); assert.equal(c.state.snapshot.active, true);
    c.recorder.stop('project-save'); const previous = c.props; c.props = {...c.props, recorderRevision: 1}; c.componentDidUpdate(previous);
    assert.equal(c.state.snapshot.active, false); assert.equal(c.state.snapshot.runs.length, 1);
    assert.equal(find(c.render(), 'bw-sim-measurement-record-stop'), null);
    assert.ok(find(c.render(), 'bw-sim-measurement-record-start'));
});
test('manually stopping a measurement announces that the recording stopped', () => {
    const c = make();
    c.start();
    c.stop();
    const status = find(c.render(), 'bw-sim-measurement-recorder-status');
    assert.equal(status?.props.children, 'Recording stopped');
});
test('actual inspector renders separate configured/solver masses, local tensor and static/replay availability', () => {
    let reads = 0;
    const d = {configuredMassKg: 0.003, solverMassKg: 0.02, centerOfMassWorld: [1, 2, 3], inertiaKgM2: [[0.1, 0, 0], [0, 0.2, 0], [0, 0, 0.3]],
        motion: 'dynamic', gravityFactor: 0.15, massAdjusted: true, inertiaAdjusted: true};
    const session = {model: {parts: [{id: 'brick'}]}, mechanism: {bodies: [{id: 'b', massKg: 0.003, parts: ['brick']}]},
        core: {bodyDynamics: () => { reads++; return d; }}};
    const html = renderToStaticMarkup(React.createElement(Inspector, {locale: 'en', session}));
    assert.match(html, /Configured mass/); assert.match(html, /3 g/); assert.match(html, /20 g/); assert.match(html, /local body axes/); assert.match(html, /Solver mass is adjusted/);
    const before = reads;
    const replay = renderToStaticMarkup(React.createElement(Inspector, {locale: 'en', session, replaying: true}));
    assert.equal(reads, before); assert.match(replay, /unavailable/);
    session.core.bodyDynamics = () => ({...d, motion: 'static', solverMassKg: null, inertiaKgM2: null, massAdjusted: false, inertiaAdjusted: false});
    const fixed = renderToStaticMarkup(React.createElement(Inspector, {locale: 'en', session}));
    assert.match(fixed, /Static \/ clamped/); assert.doesNotMatch(fixed, /NaN|Infinity/);
});

test('recording and window arming wait for a live scene and valid simulation time', () => {
    for (const props of [{session: null}, {sampleTime: undefined}, {modelKey: ''}, {replaying: true}]) {
        const c = make();
        c.props = {...c.props, ...props};
        assert.equal(find(c.render(), 'bw-sim-measurement-record-start').props.disabled, true);
        assert.equal(find(c.render(), 'bw-sim-window-arm').props.disabled, true);
        c.start();
        c.startWindow();
        assert.equal(c.recorder.snapshot().active, false);
        assert.equal(c.state.importStatus, '');
    }
});

test('a replay-blocked import reports the reason without reading the file', async () => {
    const c = make();
    c.props = {...c.props, replaying: true};
    const input = event(csv());
    input.target.files[0].text = () => assert.fail('blocked CSV was read');
    await c.importCsv(input);
    assert.match(c.state.importStatus, /Unavailable during pose replay/);
});

test('active and full recorders refuse CSV imports before reading file contents', async () => {
    const c = make();
    const input = () => {
        const e = event(csv());
        e.target.files[0].text = () => assert.fail('blocked CSV was read');
        return e;
    };
    c.start();
    await c.importCsv(input());
    assert.match(c.state.importStatus, /Stop the recording/);
    c.stop();
    c.start();
    c.stop();
    assert.equal(c.recorder.snapshot().runs.length, 2);
    await c.importCsv(input());
    assert.match(c.state.importStatus, /Clear recordings/);
});

test('comparison reports shared times with gaps and keeps the available observation visible', () => {
    const c = make();
    c.props = {...c.props, rows: [{...c.props.rows[0], value: 73.55}]};
    c.start();
    c.stop();
    c.props = {...c.props, rows: [{...c.props.rows[0], available: false, value: null, reason: 'missing-target'}]};
    c.start();
    c.stop();
    const markup = renderToStaticMarkup(find(c.render(), 'bw-sim-measurement-record-comparison'));
    assert.match(markup, /share simulation times, but none/);
    assert.doesNotMatch(markup, /No exact shared simulation times/);
    assert.match(markup, /<td>73\.55<\/td><td>Unavailable<\/td><td>—<\/td>/);
});

test('recorder names a completed window and a missed window accurately', () => {
    for (const missed of [false, true]) {
        const c = make();
        const props = c.props;
        c.state.windowStart = '1';
        c.state.windowDuration = '1';
        c.startWindow();
        if (!missed) {
            c.props = {...props, sampleTime: 1000, rows: [...props.rows]};
            c.componentDidUpdate(props);
        }
        const previous = c.props;
        c.props = {...previous, sampleTime: 2000, rows: [...props.rows]};
        c.componentDidUpdate(previous);
        const status = find(c.render(), 'bw-sim-measurement-recorder-status');
        assert.equal(status.props.children, missed ? 'The recording window contained no samples.' : 'Recording window completed.');
    }
});

test('extreme finite readings stay finite in rendered charts and recording summaries', () => {
    const Plot = load('sim-lab-measurement-plot.jsx');
    const plot = renderToStaticMarkup(React.createElement(Plot, {points: [{time: 100, value: Number.MAX_VALUE}], name: 'Mass', unit: 'g', locale: 'en'}));
    assert.match(plot, /1\.7976931348623157e\+308/);
    assert.doesNotMatch(plot, /NaN|Infinity/);
    const c = make();
    for (const value of [-Number.MAX_VALUE, Number.MAX_VALUE]) {
        c.props = {...c.props, rows: [{...c.props.rows[0], value}]};
        c.start();
        c.stop();
    }
    const markup = renderToStaticMarkup(find(c.render(), 'bw-sim-measurement-record-comparison'));
    assert.doesNotMatch(markup, /NaN|Infinity/);
});

test('recording start reports an identity failure and a corrected retry clears it', () => {
    const c = make();
    c.props = {...c.props, modelContext: {...context, rawModelSha256: 'b'.repeat(64)}};
    c.start();
    assert.equal(c.recorder.snapshot().active, false);
    assert.match(c.state.importStatus, /does not match current model text/);
    c.props = {...c.props, modelContext: context};
    c.start();
    assert.equal(c.recorder.snapshot().active, true);
    assert.equal(c.state.importStatus, '');
});
