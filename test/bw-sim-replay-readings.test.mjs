// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import * as telemetry from '../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-telemetry.js';

const {READINGS_STEP_MS, deviceReadingRows, readDistance, sparkPath, updateReadings} = telemetry;
const paneSource = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx', import.meta.url), 'utf8');
const range = (start, end) => {
    const begin = paneSource.indexOf(start);
    const stop = paneSource.indexOf(end, begin + start.length);
    assert.ok(begin >= 0 && stop > begin, start);
    return paneSource.slice(begin, stop);
};
const historyMethods = range('    record (', '    applyMeasurementControlPair (');
const frameMethods = range('    frame (now) {', '    // ---- Simulate:');
const clockMethods = range('    startClock () {', '    releaseView (');
const firmwareMethod = range('    async runFirmware () {', '    /** Pause on the firmware route:');
const rowsAndRays = range('    readingsRows () {', '    /** Paused with a recorded run:');
const RuntimePane = new Function('READINGS_STEP_MS', 'deviceReadingRows', 'readDistance', 'updateReadings',
    'requestAnimationFrame', 'fillText', 'MAX_FRAME_MS', `${range('const REPLAY_MS =', '/** A challenge is judged')}
    return class {${frameMethods}${historyMethods}${rowsAndRays}${clockMethods}${firmwareMethod}};
`)(READINGS_STEP_MS, deviceReadingRows, readDistance, updateReadings, () => 1,
    (text, args) => text.replace(/\{(\w+)\}/g, (_, key) => args[key]), 50);

const pane = ({status = 'ready'} = {}) => {
    const p = new RuntimePane();
    const seen = [];
    let snapshotReads = 0;
    p.state = {simMs: 0, status, replayAt: null, replayFrames: 0, readings: false, readingsTick: 0};
    p.setState = update => Object.assign(p.state, typeof update === 'function' ? update(p.state) : update);
    p.session = {
        time: 0,
        viewSnapshot () {
            snapshotReads++;
            return {bodyIds: ['body'], bodies: new Float32Array([this.time, 0, 0, 0, 0, 0, 1])};
        },
        tick (ms) { this.time += ms; }
    };
    p.view = {render: (...args) => seen.push(args)};
    p.text = {readingsMotor: 'Motor {port}', readingsSensor: '{kind} {port}', kinds: {distance: 'Distance'}};
    return {p, seen, snapshotReads: () => snapshotReads};
};
const times = p => p.replay?.frames.map(frame => frame.t) || [];
const deviceApi = (motorReadings = {}, sensorReadings = {}) => ({
    motors: () => Object.keys(motorReadings).map(id => ({id, port: 'A', hub: `Hub ${id}`})),
    sensors: () => Object.entries(sensorReadings).map(([id, value]) => ({id, part: id, port: '1', hub: `Hub ${id}`, kind: value.kind})),
    encoder: id => motorReadings[id],
    readSensor: id => sensorReadings[id],
    motorAngle: port => (motorReadings[port] || Object.values(motorReadings)[0])?.angleDeg ?? 0,
    motorSpeed: port => (motorReadings[port] || Object.values(motorReadings)[0])?.speedDps ?? 0,
    sensorValue: port => (sensorReadings[port] || Object.values(sensorReadings)[0])?.value ?? 0
});
const motor = (angleDeg, speedDps) => ({ok: true, angleDeg, speedDps});
const distance = (value, rawDistance = value * 10) => ({ok: true, kind: 'distance', value, raw: {kind: 'distance', distance: rawDistance}});

test('a clocked run that starts and pauses between frames still has a starting pose', () => {
    const {p} = pane();
    p.props = {vm: {runtime: {}}};
    p.clock = {
        install (_runtime, session) { session.tick(8); },
        uninstall () {}
    };
    p.startClock();
    p.stopClock();
    p.state.status = 'paused';
    p.frame(10);
    assert.deepEqual(times(p), [0, 8]);
    assert.equal(p.replay.frames[0].snapshot.bodies[0], 0);
});

test('resuming a clocked run clears the replay cursor without duplicating its last frame', () => {
    const {p} = pane({status: 'paused'});
    p.record(true);
    p.session.tick(12);
    p.record(false);
    p.state.replayAt = 0;
    p.props = {vm: {runtime: {}}};
    p.clock = {install () {}};
    p.startClock();
    assert.equal(p.state.replayAt, null);
    assert.deepEqual(times(p), [0, 12]);
});

test('firmware replay captures the starting pose even if START advances before rendering', async () => {
    const {p} = pane();
    p.session.lockstep = true;
    p.state.route = 'firmware';
    p.compileFirmware = () => ({program: {instructions: ['start']}});
    p.firmware = {program: {key: '["start"]', start: async () => p.session.tick(12)}};
    await p.runFirmware();
    p.state.status = 'paused';
    p.frame(20);
    assert.deepEqual(times(p), [0, 12]);
    assert.equal(p.replay.frames[0].snapshot.bodies[0], 0);
});

test('replay records the initial pose before the first tick and exposes a short run at Pause', () => {
    const {p} = pane({status: 'running'});
    p.last = 0;
    p.frame(10);
    assert.deepEqual(times(p), [0], 'only the first pose is within the normal sample interval');
    p.state.status = 'paused';
    p.frame(20);
    assert.deepEqual(times(p), [0, 10]);
    assert.equal(p.state.replayFrames, 2);
    assert.deepEqual([...p.replay.frames[0].snapshot.bodies], [0, 0, 0, 0, 0, 0, 1]);
});

test('a late paused worker pose is retained without replay ticks creating duplicate frames', () => {
    const {p, snapshotReads} = pane({status: 'running'});
    p.record(true);
    p.session.time = 35;
    p.record(true);
    p.state.status = 'paused';
    p.session.time = 41;
    p.record(false);
    p.record(false);
    assert.deepEqual(times(p), [0, 35, 41]);
    assert.equal(p.state.replayFrames, 3);
    assert.equal(snapshotReads(), 3);
});

test('the replay timeline includes firmware stopping advances and displays live immediately on resume', () => {
    const {p, seen} = pane({status: 'running'});
    p.record(true);
    p.session.time = 35;
    p.record(true);
    p.state.status = 'paused';
    p.state.replayAt = 0;
    p.renderScene();
    assert.equal(seen.at(-1)[0].bodies[0], 0);
    p.state.status = 'stopping';
    p.session.time = 60;
    // Before the React update that clears replay, Stop still displays the real pose.
    p.renderScene();
    assert.deepEqual(seen.at(-1)[1], {force: false, replaying: false, sampleInk: true});
    assert.equal(seen.at(-1)[0].bodies[0], 60);
    p.session.time = 70;
    p.record(true);
    assert.deepEqual(times(p), [0, 35, 70]);
    assert.equal(p.state.replayAt, null);
});

test('trimming replay keeps a selected frame aligned to its original pose', () => {
    const {p} = pane({status: 'running'});
    for (const t of [0, 100, 500, 700]) {
        p.session.time = t;
        p.record(true);
    }
    const selected = p.replay.frames[2];
    p.state.replayAt = 2;
    p.session.time = 20110;
    p.record(false);
    assert.deepEqual(times(p), [500, 700, 20110]);
    assert.equal(p.state.replayAt, 0);
    assert.equal(p.replay.frames[p.state.replayAt], selected);
});

test('replay restarts after a rewind even if the previous clock value had been throttled', () => {
    const {p} = pane({status: 'running'});
    p.record(true);
    p.session.time = 25;
    p.record(true);
    p.session.time = 10;
    p.state.replayAt = 0;
    p.record(true);
    assert.deepEqual(times(p), [10]);
    assert.equal(p.state.replayAt, null);
});

test('replay refuses invalid time and cannot carry old body IDs into a replacement session', () => {
    const {p, snapshotReads} = pane({status: 'running'});
    p.record(true);
    for (const t of [NaN, Infinity, -1]) {
        p.session.time = t;
        p.record(true);
    }
    assert.equal(snapshotReads(), 1);
    p.session = {time: 40, viewSnapshot: () => ({bodyIds: ['new'], bodies: new Float32Array(7)})};
    p.record(true);
    assert.deepEqual(times(p), [40]);
    assert.deepEqual(p.replay.frames[0].snapshot.bodyIds, ['new']);
});

test('frequent paused tail replies cannot grow the buffer beyond its normal replay capacity', () => {
    const {p} = pane({status: 'running'});
    p.record(true);
    for (let t = 1; t <= 900; t++) {
        p.session.time = t;
        p.record(false);
    }
    assert.equal(times(p).length, Math.ceil(20000 / 33) + 1);
    assert.equal(times(p).at(-1), 900);
});

test('motors and sensors sharing ports on different hubs have unique rows and the correct values', () => {
    const api = deviceApi({left: motor(13, 30), right: motor(51, -12)}, {
        first: distance(4), second: distance(9)
    });
    const data = updateReadings(new Map(), api, 0, true);
    const rows = deviceReadingRows(api.motors(), 'motor', data, (_, port) => port);
    assert.deepEqual(rows.map(({key, testId, label, now}) => ({key, testId, label, now})), [
        {key: 'motor-left', testId: 'motor-left', label: 'Hub left · A', now: '13° · 30 °/s'},
        {key: 'motor-right', testId: 'motor-right', label: 'Hub right · A', now: '51° · -12 °/s'}
    ]);
    assert.deepEqual(deviceReadingRows(api.sensors(), 'sensor', data, (_, port) => port).map(row => row.now), ['4 cm', '9 cm']);
    assert.equal(deviceReadingRows([api.motors()[0]], 'motor', data, (_, port) => port)[0].testId, 'motor-A');
});

test('missing motor readings stay missing and each encoder is queried only once per sample', () => {
    const refs = [];
    const api = deviceApi({missing: {ok: false}, partial: motor(0, NaN)});
    const read = api.encoder;
    api.encoder = id => { refs.push(id); return read(id); };
    const data = updateReadings(new Map(), api, 0, true);
    assert.deepEqual(refs, ['missing', 'partial']);
    assert.deepEqual(data.get('motor-missing'), {now: '–', values: [null], at: 0});
    assert.deepEqual(data.get('motor-partial'), {now: '0° · –', values: [0], at: 0});
});

test('zero distance, a no-hit sentinel and an unavailable distance reading stay distinct', () => {
    const api = deviceApi({}, {zero: distance(0), absent: distance(0, NaN), noHit: distance(-1, -1)});
    const hist = updateReadings(new Map(), api, 0, true);
    assert.deepEqual(['zero', 'absent', 'noHit'].map(id => hist.get(`sensor-${id}`).now), ['0 cm', '–', '–']);
    assert.equal(readDistance(api, {id: 'zero', port: '1'}), 0);
    assert.equal(readDistance(api, {id: 'absent', port: '1'}), null);
});

test('signed sensors chart negative readings and an unbound sensor does not invent a zero', () => {
    const api = deviceApi({}, {
        rotation: {ok: true, kind: 'rotation', value: -7, raw: {kind: 'rotation', value: -7}},
        missing: {ok: true, kind: 'rotation', value: 0, raw: {kind: 'rotation'}}
    });
    const hist = updateReadings(new Map(), api, 0, true);
    assert.deepEqual(hist.get('sensor-rotation').values, [-7]);
    assert.deepEqual(hist.get('sensor-missing').values, [null]);
});

test('the sparkline leaves gaps for missed samples and fits flat and extreme finite values', () => {
    assert.equal(sparkPath([5, 6, null, -2, 4], 96, 22).match(/M/g).length, 2);
    assert.equal(sparkPath([4, 4], 96, 22), 'M0.0 11.0L96.0 11.0');
    assert.equal(sparkPath([-Number.MAX_VALUE, Number.MAX_VALUE], 96, 22), 'M0.0 20.0L96.0 2.0');
    assert.equal(sparkPath([NaN, Infinity], 96, 22), '');
});

test('a long readings gap breaks the trend without mutating earlier rows or accumulating history', () => {
    const api = deviceApi({beam: motor(1, 0)});
    const earlier = updateReadings(new Map(), api, 0, true);
    const resumed = updateReadings(earlier, api, 300, true);
    assert.deepEqual(earlier.get('motor-beam').values, [1]);
    assert.deepEqual(resumed.get('motor-beam').values, [1, null, null, 1]);
    const later = updateReadings(resumed, api, 20000, true);
    assert.equal(later.get('motor-beam').values.length, 100);
    assert.equal(later.get('motor-beam').values.filter(x => x !== null).length, 1);
});

test('paused sensor changes refresh the label without appending duplicate simulated-time samples', () => {
    const {p} = pane({status: 'paused'});
    const readings = {sensor: distance(3)};
    p.api = deviceApi({}, readings);
    p.sample(0, false);
    assert.equal(p.readingsRows().sensors[0].now, '3 cm');
    readings.sensor = distance(0);
    p.sample(100, false);
    const updated = p.readingsRows().sensors[0];
    assert.equal(updated.now, '0 cm');
    assert.deepEqual(updated.values, [3]);
    const tick = p.state.readingsTick;
    p.sample(200, false);
    assert.equal(p.state.readingsTick, tick);
});

test('readings history clears on rewind or scene replacement and stays hidden during replay', () => {
    const {p} = pane({status: 'running'});
    const readings = {sensor: distance(3)};
    p.api = deviceApi({}, readings);
    p.sample(0, true);
    p.session.time = 60;
    p.sample(60, true);
    p.session.time = 30;
    readings.sensor = distance(9);
    p.sample(80, true);
    assert.deepEqual(p.readingsRows().sensors[0].values, [9]);
    p.state.status = 'paused';
    p.state.replayAt = 0;
    assert.deepEqual(p.readingsRows(), {motors: [], sensors: []});
    p.state.replayAt = null;
    p.session = {time: 0};
    assert.equal(p.readingsRows().sensors[0].now, '…');
    p.sample(90, true);
    assert.deepEqual(p.readingsRows().sensors[0].values, [9]);
});

test('distance beams use their own sensor ID and stop at zero distance', () => {
    const {p} = pane();
    p.session.model = {parts: [{id: 'near', part: 'a'}, {id: 'far', part: 'a'}]};
    p.lib = {CATALOG: new Map([['a', {probe: {origin: [0, 0, 0], direction: [0, 0, -1]}}]])};
    p.api = deviceApi({}, {near: distance(0), far: distance(12)});
    const results = p.sensorRays().map(ray => [ray.id, ray.lengthOf()]);
    assert.deepEqual(results, [['near', 0], ['far', 300]]);
});

test('the readings panel displays its replay status in the place of live sensor values', () => {
    const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
    const babel = requireGui('@babel/core');
    const React = requireGui('react');
    const {renderToStaticMarkup} = requireGui('react-dom/server');
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-readings.jsx', import.meta.url), 'utf8');
    const {code} = babel.transformSync(source, {babelrc: false, configFile: false,
        presets: [requireGui.resolve('@babel/preset-react')],
        plugins: [requireGui.resolve('@babel/plugin-transform-modules-commonjs')]});
    const mod = {exports: {}};
    new Function('require', 'module', 'exports', code)(
        name => name === './sim-lab-telemetry.js' ? telemetry : requireGui(name), mod, mod.exports);
    const props = {text: {readingsTitle: 'Readings', readingsSensors: 'Sensors', readingsReplay: 'Select Now to see live readings.'},
        motors: [], sensors: [{key: 'sensor-s0', testId: 'sensor-1', label: 'Distance 1', now: '16 cm', values: [15, 16]}], onClose () {}};
    assert.match(renderToStaticMarkup(React.createElement(mod.exports.default, props)), /reading-sensor-1-now[^>]*>16 cm/);
    const replay = renderToStaticMarkup(React.createElement(mod.exports.default, {...props, replaying: true}));
    assert.match(replay, /role="status"[^>]*>Select Now to see live readings/);
    assert.doesNotMatch(replay, /16 cm/);
});

test('a short archived frame shows its age in milliseconds and announces it on the slider', () => {
    const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
    const {transformSync} = requireGui('@babel/core');
    const React = requireGui('react');
    const {renderToStaticMarkup} = requireGui('react-dom/server');
    const {code} = transformSync(`class ReplayPane {${range('    renderReplay () {', '    /** Slow motion:')}}`, {
        babelrc: false, configFile: false, presets: [requireGui.resolve('@babel/preset-react')]
    });
    const ReplayPane = new Function('React', `${code}\nreturn ReplayPane;`)(React);
    const p = new ReplayPane();
    p.state = {status: 'paused', mode: 'simulate', replayAt: 0, replayFrames: 2};
    p.session = {};
    p.replay = {session: p.session, frames: [{t: 0}, {t: 12}]};
    p.text = {replay: 'Replay', replayNow: 'now'};
    const archived = renderToStaticMarkup(p.renderReplay());
    assert.match(archived, /aria-valuetext="−12 ms"/);
    assert.match(archived, /replay-time[^>]*>−12 ms/);
    p.state.replayAt = null;
    assert.match(renderToStaticMarkup(p.renderReplay()), /aria-valuetext="now"/);
});

test('an invalid session time cannot replace the last valid simulation time shown by the pane', () => {
    const {p} = pane({status: 'paused'});
    p.state.simMs = 100;
    p.session.time = NaN;
    p.frame(10);
    assert.equal(p.state.simMs, 100);
    assert.deepEqual(times(p), []);
});

for (const replacement of ['closed scene', 'new scene', 'new runtime']) {
    test(`an in-thread physics callback can move to a ${replacement} without publishing the old frame`, () => {
        const {p, seen} = pane({status: 'running'});
        p.props = {vm: {runtime: {}}};
        p.last = 0;
        p.session.tick = () => {
            if (replacement === 'closed scene') p.session = null;
            else if (replacement === 'new scene') p.session = {time: 500, viewSnapshot: () => ({bodyIds: []})};
            else { p.props.vm.runtime = {}; p.session.time = 500; }
        };
        assert.doesNotThrow(() => p.frame(10));
        assert.equal(p.state.simMs, 0);
        assert.deepEqual(seen, []);
    });
}

test('a Pause during first-pose collection prevents the animation frame from advancing the paused world', () => {
    const {p} = pane({status: 'running'});
    p.last = 0;
    p.session.viewSnapshot = () => {
        p.state.status = 'paused';
        return {bodyIds: [], bodies: new Float32Array()};
    };
    p.frame(12);
    assert.equal(p.session.time, 0);
    assert.deepEqual(times(p), [0]);
});

test('a disposed Robot Lab frame does not schedule another callback', () => {
    const {p, seen} = pane({status: 'running'});
    p.raf = 42;
    p.disposed = true;
    p.frame(12);
    assert.equal(p.raf, 42);
    assert.deepEqual(times(p), []);
    assert.deepEqual(seen, []);
});

test('an inert clock callback that replaces the active clock leaves the replacement installed', () => {
    const {p} = pane({status: 'running'});
    let stopped = 0;
    const latest = {installed: true, noteFrame () {}, uninstall () { stopped++; }};
    p.clock = {installed: true, noteFrame () { p.clock = latest; }};
    p.frame(12);
    assert.equal(p.clock, latest);
    assert.equal(stopped, 0);
    assert.deepEqual(times(p), []);
});

test('a queued frame failure does not mark a later scene as failed', () => {
    const {p} = pane({status: 'running'});
    const pending = [];
    p.t = (_key, {error}) => error;
    p.session.failed = new Error('Obsolete physics');
    const apply = p.setState;
    p.setState = update => pending.push(update);
    p.frame(12);
    p.session = {time: 0};
    p.state.status = 'ready';
    pending.forEach(apply);
    assert.equal(p.state.status, 'ready');
    assert.equal(p.state.message, undefined);
});

test('rendering with a replay cursor from an earlier scene cannot draw that scene’s pose', () => {
    const {p, seen} = pane({status: 'paused'});
    p.record(true);
    p.record(false);
    p.state.replayAt = 0;
    const livePose = {bodyIds: ['replacement'], bodies: new Float32Array(7)};
    p.session = {viewSnapshot: () => livePose};
    p.renderScene();
    assert.equal(seen.at(-1)[0], livePose);
    assert.equal(seen.at(-1)[1].sampleInk, false);
});

test('a scene retired while obtaining a pose never renders into the retired view', () => {
    const {p, seen} = pane();
    p.session.viewSnapshot = () => {
        p.session = {};
        return {bodyIds: ['retired']};
    };
    p.renderScene();
    assert.deepEqual(seen, []);
});

test('a paused replacement does not acquire a replay timeline until it runs', () => {
    const {p} = pane({status: 'paused'});
    p.record(true);
    p.state.replayAt = 0;
    p.session = {time: 0, viewSnapshot: () => ({bodyIds: ['new'], bodies: new Float32Array(7)})};
    p.record(false);
    assert.equal(p.replay, null);
    assert.equal(p.state.replayAt, null);
    assert.equal(p.state.replayFrames, 0);
});

test('two replay trims within a batched React update preserve the same selected pose', () => {
    const {p} = pane({status: 'paused'});
    for (const t of [0, 100, 200, 300]) {
        p.session.time = t;
        p.record(true);
    }
    const selected = p.replay.frames[2];
    p.state.replayAt = 2;
    const pending = [];
    const apply = p.setState;
    p.setState = update => pending.push(update);
    p.session.time = 20050;
    p.record(false);
    p.session.time = 20150;
    p.record(false);
    pending.forEach(apply);
    assert.equal(p.state.replayAt, 0);
    assert.equal(p.replay.frames[p.state.replayAt], selected);
});

test('an archived-state update queued before Reset cannot advertise the old timeline', () => {
    const {p} = pane({status: 'paused'});
    const pending = [];
    const apply = p.setState;
    p.setState = update => pending.push(update);
    p.record(true);
    p.session.time = 30;
    p.record(false);
    p.session = {};
    p.clearReplay();
    pending.forEach(apply);
    assert.equal(p.state.replayAt, null);
    assert.equal(p.state.replayFrames, 0);
});

test('Pause exposes an unannounced replay frame even when its pose has not advanced', () => {
    const {p} = pane({status: 'running'});
    for (const t of [0, 50, 100]) {
        p.session.time = t;
        p.record(true);
    }
    assert.equal(p.state.replayFrames, 2);
    p.state.status = 'paused';
    p.record(false);
    assert.equal(p.state.replayFrames, 3);
});

test('switching APIs in the same scene clears the old sensors without feeding them into new trends', () => {
    const {p} = pane({status: 'running'});
    p.api = deviceApi({}, {sensor: distance(3)});
    p.sample(0, true);
    p.api = deviceApi({}, {sensor: distance(8)});
    assert.equal(p.readingsRows().sensors[0].now, '…');
    p.sample(1, true);
    assert.deepEqual(p.readingsRows().sensors[0].values, [8]);
});

test('a reading fetched while the API is replaced cannot publish into its replacement', () => {
    const {p} = pane({status: 'running'});
    const old = deviceApi({}, {sensor: distance(3)});
    const latest = deviceApi({}, {sensor: distance(8)});
    old.readSensor = () => {
        p.api = latest;
        return distance(3);
    };
    p.api = old;
    p.sample(0, true);
    assert.equal(p.readingsRows().sensors[0].now, '…');
    p.sample(1, true);
    assert.deepEqual(p.readingsRows().sensors[0].values, [8]);
});

test('removed sensors do not retain chart histories if later reattached to the same port', () => {
    const initial = updateReadings(new Map(), deviceApi({}, {sensor: distance(3)}), 0, true);
    const disconnected = updateReadings(initial, deviceApi(), 100, true);
    assert.equal(disconnected.size, 0);
    assert.equal(initial.get('sensor-sensor').values[0], 3);
    const reattached = updateReadings(disconnected, deviceApi({}, {sensor: distance(8)}), 200, true);
    assert.deepEqual(reattached.get('sensor-sensor').values, [8]);
});

test('an old sensor ray does not query the replacement API, even when the new sensor shares an ID', () => {
    const {p} = pane();
    p.session.model = {parts: [{id: 'sensor', part: 'a'}]};
    p.lib = {CATALOG: new Map([['a', {probe: {origin: [0, 0, 0], direction: [0, 0, -1]}}]])};
    p.api = deviceApi({}, {sensor: distance(3)});
    const [ray] = p.sensorRays();
    p.api = deviceApi({}, {sensor: distance(8)});
    const reads = [];
    p.api.readSensor = id => { reads.push(id); return distance(8); };
    assert.equal(ray.lengthOf(), 0);
    assert.deepEqual(reads, []);
});

test('the replay slider ignores a replaced scene and preserves the frame shown before the archive trimmed', () => {
    const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
    const {transformSync} = requireGui('@babel/core');
    const React = requireGui('react');
    const {code} = transformSync(`class ReplayPane {${range('    renderReplay () {', '    /** Slow motion:')}}`, {
        babelrc: false, configFile: false, presets: [requireGui.resolve('@babel/preset-react')]
    });
    const ReplayPane = new Function('React', `${code}\nreturn ReplayPane;`)(React);
    const p = new ReplayPane();
    p.state = {status: 'paused', mode: 'simulate', replayAt: null, replayFrames: 4};
    p.session = {};
    p.replay = {session: p.session, frames: [0, 15, 20, 35].map(t => ({t}))};
    p.text = {replay: 'Replay', replayNow: 'now'};
    p.setState = update => Object.assign(p.state, typeof update === 'function' ? update(p.state) : update);
    const slider = p.renderReplay().props.children.find(child => child.type === 'input');
    p.replay.frames.shift();
    slider.props.onChange({target: {value: '1'}});
    assert.equal(p.replay.frames[p.state.replayAt].t, 15);
    slider.props.onChange({target: {value: 'NaN'}});
    assert.equal(p.state.replayAt, 0);
    p.session = {};
    p.state.replayAt = null;
    slider.props.onChange({target: {value: '2'}});
    assert.equal(p.state.replayAt, null);
});
