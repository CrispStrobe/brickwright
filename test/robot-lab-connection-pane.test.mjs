// SPDX-License-Identifier: BSD-3-Clause
// Actual pane methods and production coordinator at controlled provider/React
// boundaries. Real protocol/VM/Jolt guests qualify the same coordinator separately.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createLabConnectionCoordinator, labConnectionRoutes} from '../overlay/scratch-gui/src/lib/bw-sim/transports/lab-connection-coordinator.js';
import {connectVirtualHub} from '../overlay/scratch-gui/src/lib/virtual-hub/connect-virtual-hub.js';
import {serializeLabLegacyConnection, createLabExtensionConnection, labProviderRetirementFailure} from '../overlay/scratch-gui/src/lib/bw-sim/transports/lab-extension-connection.js';
import {Ev3VirtualHub} from '../overlay/scratch-gui/src/lib/bw-sim/hubs/ev3/ev3-virtual-hub.js';
import {ev3ClassicPeripheral} from '../overlay/scratch-gui/src/lib/bw-sim/hubs/ev3/ev3-peripheral.js';
import {nxtClassicPeripheral} from '../overlay/scratch-gui/src/lib/bw-sim/hubs/nxt/nxt-peripheral.js';
import {parseModel, serializeModel} from '../overlay/scratch-gui/src/lib/bw-sim/model/ldraw-model.js';
import {measurementModelContext} from '../overlay/scratch-gui/src/lib/bw-sim/measurements/model-context.js';
import {createMeasurementRecorder} from '../overlay/scratch-gui/src/lib/bw-sim/measurements/recording.js';
import {measurementDefinitions} from '../overlay/scratch-gui/src/lib/bw-sim/measurements/schema.js';
const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx', import.meta.url), 'utf8');
const method = (name, end, host, navigatorHost) => {
    const start = source.indexOf(`    ${name} (`);
    const finish = source.indexOf(end, start);
    assert.ok(start >= 0 && finish > start);
    return new Function('window', 'navigator', `return ({${source.slice(start, finish)}}).${name}`)(host, navigatorHost);
};
const deferred = () => {let resolve, reject; const promise = new Promise((a, b) => {resolve = a; reject = b;}); return {promise, resolve, reject};};
const fixture = () => {
    const events = [];
    const host = {fetch: async () => {throw new Error('physical network fallback');}, WebSocket: class {}};
    const navigatorHost = {};
    let connected = false;
    const hub = {s: {outputs: []}, motorPortIds: () => ['A', 'B'], directCommand: (port, command) => {
        events.push(['motor', port, command.stop]); return {ok: true};
    }};
    const scene = {hubs: [{id: 'brick', profile: 'ev3', hub}]};
    const vm = {runtime: {_primitives: {
        ev3comprehensive_disconnect: () => { connected = false; }, ev3comprehensive_setMode () {},
        ev3comprehensive_connect: () => { connected = true; }, ev3comprehensive_isConnected: () => connected
    }}, stopAll: () => events.push('stop'), greenFlag: () => events.push('flag')};
    const pane = {manualJogs: new Map(), manualPolicy: null, state: {status: 'ready'}, session: scene, props: {vm}, lib: {createLabConnectionCoordinator, labConnectionRoutes, serializeLabLegacyConnection, labProviderRetirementFailure},
        stopClock: () => events.push('clock-stop'), startClock: () => events.push('clock-start'),
        setState (value, done) {Object.assign(this.state, typeof value === 'function' ? value(this.state) : value); done?.();},
        t: (_key, {error}) => error};
    for (const [name, end] of [
        ['installConnections', '    observeConnection ('], ['observeConnection', '    releaseRadioConnection ('],
        ['releaseRadioConnection', '    connectLegacy ('], ['releaseView', '    teardown ('], ['connectLegacy', '    connectConnection ('], ['connectConnection', '    selectConnection ('],
        ['selectConnection', '    disconnectConnection ('], ['disconnectConnection', '    /** loadModel'],
        ['apiStop', '    /** A motor was told'], ['stopDrive', '    releaseDriveInput ('], ['releaseDriveInput', '    /** Hold-to-drive']
    ]) pane[name] = method(name, end, host, navigatorHost);
    pane.installConnections();
    return {pane, events, scene, vm, hub};
};

test('pane wiring retires old model motors, Connect leaves execution idle and Run starts through the coordinator', async t => {
    const {pane, events, scene} = fixture();
    t.after(() => pane.connections.dispose());
    await pane.connections.setScene(scene);
    pane.selectConnection({route: 'bridge'});
    await pane.connectConnection();
    assert.equal(events.includes('flag'), false);
    assert.equal(events.includes('clock-start'), false);
    assert.ok(events.some(event => Array.isArray(event) && event[1] === 'B' && event[2] === 'brake'));
    await pane.connections.run();
    assert.equal(pane.state.status, 'running');
    assert.deepEqual(events.slice(-2), ['clock-start', 'flag']);
    pane.disconnectConnection();
    assert.equal(pane.state.status, 'paused');
    assert.equal(pane.state.connection.status, 'idle');
});

test('a stale same-scene provider failure cannot replace feedback from a newer action', async () => {
    const {pane} = fixture();
    const first = deferred();
    const old = pane.observeConnection(() => first.promise);
    await pane.observeConnection(() => Promise.reject(new Error('current refusal')));
    first.reject(new Error('old refusal')); await old;
    assert.equal(pane.state.message, 'current refusal');
    assert.equal(pane.lastConnectionError.message, 'old refusal', 'original failures remain available');
    await pane.connections.dispose();
});

test('one throwing motor-list producer does not prevent retirement of another old brick', async () => {
    const {pane, scene, events} = fixture();
    scene.hubs.unshift({id: 'broken', profile: 'nxt', hub: {directCommand () {}, motorPortIds () {throw new Error('motor list failure');}}});
    await pane.connections.setScene(scene);
    await assert.rejects(pane.connections.disconnect(), /Could not stop the old Lab program/);
    assert.ok(events.some(event => Array.isArray(event) && event[1] === 'B'));
    await assert.rejects(pane.connections.dispose());
});

 test('API Stop cancels a pending green flag without stopping the running script', async t => {
    const {pane, events, scene} = fixture();
    t.after(() => pane.connections.dispose());
    await pane.connections.setScene(scene);
    await pane.connections.select({route: 'bridge'});
    const commit = deferred(); const entered = deferred();
    pane.setState = (value, done) => {
        Object.assign(pane.state, value);
        if (value.status === 'running') {entered.resolve(); commit.promise.then(done);} else done?.();
    };
    const run = pane.connections.run(); const refused = assert.rejects(run, {name: 'AbortError'});
    await entered.promise;
    const stops = events.filter(event => event === 'stop').length;
    pane.apiStop(); commit.resolve(); await refused;
    assert.equal(pane.state.status, 'paused');
    assert.equal(events.filter(event => event === 'stop').length, stops);
    assert.equal(events.includes('flag'), false);
});


test('explicit SPIKE Connect enables only its selected native hub and leaves execution paused', async () => {
    const {pane, events, scene} = fixture();
    const selected = {data: {simulationEnabled: false}, setSimulationEnabled (value) {this.data.simulationEnabled = value;}};
    scene.hubs[0].profile = 'spike-prime'; scene.hubs[0].hub.hubState = selected;
    pane.connections = {snapshot: () => ({hubId: 'brick'}), connect: () => {
        assert.equal(selected.data.simulationEnabled, true); events.push('connect');
    }};
    await pane.connectConnection();
    assert.deepEqual(events, ['connect']);
    assert.equal(pane.state.status, 'ready');
});


test('the transport coordinator does not claim firmware or RCX program ownership', async () => {
    for (const firmware of [false, true]) {
        const {pane, events, scene} = fixture();
        if (firmware) scene.lockstep = {};
        else scene.hubs = [{id: 'rcx', profile: 'rcx', hub: {motorPortIds () {throw new Error('owned by RCX');}}}];
        await pane.connections.setScene(scene);
        await pane.connections.disconnect();
        assert.equal(events.includes('stop'), false);
        assert.equal(events.some(event => Array.isArray(event)), false);
        await pane.connections.dispose();
    }
});

test('pane feedback preserves the operation and clock-cleanup errors without an unhandled rejection', async () => {
    const {pane} = fixture();
    const failure = new Error('run installation failed');
    const cleanup = new Error('clock uninstall failed');
    pane.stopClock = () => {throw cleanup;};
    await pane.observeConnection(() => Promise.reject(failure));
    assert.ok(pane.lastConnectionError instanceof AggregateError);
    assert.ok(pane.lastConnectionError.errors.includes(failure));
    assert.ok(pane.lastConnectionError.errors.includes(cleanup));
    assert.equal(pane.state.status, 'paused');
    assert.match(pane.state.message, /run installation failed/);
    assert.match(pane.state.message, /clock uninstall failed/);
    pane.stopClock = () => {};
    await pane.connections.dispose();
});

test('pane feedback publication failures retain the original operation error', async () => {
    const {pane} = fixture();
    const failure = new Error('run failed');
    const publication = new Error('feedback publication failed');
    pane.setState = () => {throw publication;};
    await pane.observeConnection(() => Promise.reject(failure));
    assert.ok(pane.lastConnectionError instanceof AggregateError);
    assert.deepEqual(pane.lastConnectionError.errors, [failure, publication]);
    await pane.connections.dispose();
});

test('a failed Run reports the paused world before a delayed provider finishes cleanup', async () => {
    const {pane, scene, vm} = fixture();
    const gate = deferred(); const entered = deferred();
    const failure = new Error('world clock refused installation');
    let armed = false; let run;
    await pane.connections.setScene(scene);
    await pane.connections.select({route: 'bridge'});
    const original = vm.runtime._primitives.ev3comprehensive_disconnect;
    vm.runtime._primitives.ev3comprehensive_disconnect = async () => {
        if (armed) {entered.resolve(); await gate.promise;}
        return original();
    };
    pane.startClock = () => {armed = true; throw failure;};
    try {
        run = pane.connectConnection({run: true});
        await entered.promise;
        assert.equal(pane.state.connection.status, 'failed');
        assert.equal(pane.state.status, 'paused', 'displayed execution must retire before slow provider cleanup');
        assert.match(pane.state.message, /world clock refused installation/);
    } finally {
        gate.resolve(); await run; await pane.connections.dispose();
    }
});


test('switching from a delayed Bluetooth provider to the bridge waits for the old producer before admission', async () => {
    const {pane, scene, vm, events} = fixture();
    const gate = deferred(); const entered = deferred();
    let mode = null; let provider = null; let nextReady = false; let next;
    vm.extensionManager = {isExtensionLoaded: id => id === 'ev3comprehensive'};
    vm.runtime._primitives.ev3comprehensive_disconnect = () => {provider = null;};
    vm.runtime._primitives.ev3comprehensive_setMode = args => {mode = args.MODE;};
    vm.runtime._primitives.ev3comprehensive_connect = async () => {
        const admittedMode = mode;
        if (admittedMode === 'scratchlink') {entered.resolve(); await gate.promise;}
        provider = admittedMode;
    };
    vm.runtime._primitives.ev3comprehensive_isConnected = () => provider !== null;
    pane.btProfile = () => 'ev3';
    pane.lib.connectVirtualHub = connectVirtualHub;
    pane.lib.EV3_PERIPHERAL_ID = 'virtual-ev3';
    const start = source.indexOf('    async runBt (');
    const end = source.indexOf('    /** A blocks example', start);
    pane.runBt = new Function(`return ({${source.slice(start, end)}}).runBt`)();
    await pane.connections.setScene(scene);
    const old = pane.runBt();
    try {
        await entered.promise;
        pane.selectConnection({route: 'bridge'});
        next = pane.connectConnection().then(() => {nextReady = true;});
        await new Promise(resolve => setImmediate(resolve));
        assert.equal(nextReady, false, 'a new connection cannot be admitted while an older provider can still mutate its backend');
        gate.resolve(); await old; await next;
        assert.equal(provider, 'bridge');
        assert.equal(pane.state.connection.status, 'connected');
        assert.equal(events.includes('flag'), false);
    } finally {
        gate.resolve(); await old; await next; await pane.connections.dispose();
    }
});


const registeredFixture = () => {
    const f = fixture(); const registrations = []; const released = [];
    f.scene.hubs[0].hub = new Ev3VirtualHub();
    f.scene.dispose = () => {f.scene._disposed = true;};
    Object.assign(f.pane.lib, {ev3ClassicPeripheral, nxtClassicPeripheral,
        registerVirtualClassicPeripheral: peripheral => {registrations.push(peripheral); return () => released.push(peripheral.id);}});
    f.pane.registerBtBricks = method('registerBtBricks', '    /**\n     * Run with an EV3', {}, {});
    f.pane.teardown = method('teardown', '    /** Opens a MODELS', {}, {});
    f.pane.registerBtBricks();
    return {...f, registrations, released};
};
const pressEnterPacket = Uint8Array.from([8, 0, 1, 0, 0x80, 0, 0, 0x83, 0x05, 2]);

test('an old Bluetooth session cannot send its real direct command into a replacement scene', async () => {
    const f = registeredFixture(); const old = f.registrations[0]; let closed = 0;
    const peer = old.open({send () {}, close () {closed++;}});
    const replacement = {hubs: [{id: 'brick', profile: 'ev3', hub: new Ev3VirtualHub()}]};
    f.pane.session = replacement;
    let refusal = null;
    try {peer.receive(pressEnterPacket);} catch (error) {refusal = error;}
    try {
        assert.equal(replacement.hubs[0].hub.button(2), false, 'the old peer must not press Enter on the new brick');
        assert.equal(refusal?.name, 'NetworkError');
        assert.equal(closed, 1);
        assert.equal(old.available(), false);
        assert.throws(() => old.open({send () {}, close () {}}), {name: 'NetworkError'});
    } finally {peer.close(); f.pane.unregisterBt?.(); await f.pane.connections.dispose();}
});


test('model teardown closes every owned Bluetooth link even when one link callback throws', async () => {
    const f = registeredFixture(); const closed = []; const failure = new Error('link close callback failed');
    const old = f.registrations[0];
    const first = old.open({send () {}, close () {closed.push(1); throw failure;}});
    const second = old.open({send () {}, close () {closed.push(2);}});
    f.pane.teardown();
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(closed, [1, 2]);
    assert.equal(f.released.length, f.registrations.length);
    assert.equal(f.pane.session, null);
    assert.equal(old.available(), false);
    assert.throws(() => first.receive(pressEnterPacket), {name: 'NetworkError'});
    assert.throws(() => second.receive(pressEnterPacket), {name: 'NetworkError'});
    assert.ok(f.pane.lastConnectionError instanceof AggregateError);
    assert.equal(f.scene.hubs[0].hub.button(2), false);
    await f.pane.connections.dispose();
});

test('a closed Bluetooth peer cannot close a later peer sharing the same link', async () => {
    const f = registeredFixture(); let closes = 0;
    const link = {send () {}, close () {closes++;}};
    const old = f.registrations[0].open(link); old.close();
    const next = f.registrations[0].open(link);
    assert.throws(() => old.receive(pressEnterPacket), {name: 'NetworkError'});
    assert.equal(closes, 0, 'the old closed session leaves the newer link owner alone');
    next.receive(pressEnterPacket);
    assert.equal(f.scene.hubs[0].hub.button(2), true);
    f.pane.unregisterBt(); assert.equal(closes, 1);
    await f.pane.connections.dispose();
});

test('failed second-family Bluetooth registration rolls back its own first registration', async () => {
    const {pane, scene} = fixture();
    const failure = new Error('NXT registration refused'); const released = [];
    scene.hubs.push({id: 'nxt', profile: 'nxt', hub: {}});
    Object.assign(pane.lib, {ev3ClassicPeripheral, nxtClassicPeripheral, registerVirtualClassicPeripheral: peripheral => {
        if (peripheral.id.includes('nxt')) throw failure;
        return () => released.push(peripheral.id);
    }});
    pane.registerBtBricks = method('registerBtBricks', '    /**\n     * Run with an EV3', {}, {});
    assert.throws(() => pane.registerBtBricks(), error => error === failure);
    assert.equal(released.length, 1);
    assert.equal(pane.unregisterBt, undefined);
    await pane.connections.dispose();
});


test('Bluetooth open rolls back its returned handle when opening retires the scene registration', async () => {
    const {pane, scene} = fixture(); let closes = 0; const registrations = [];
    scene.hubs[0].hub = new Ev3VirtualHub();
    Object.assign(pane.lib, {nxtClassicPeripheral, ev3ClassicPeripheral: getHub => {
        const real = ev3ClassicPeripheral(getHub);
        return {...real, open: link => {
            const peer = real.open(link);
            pane.unregisterBt();
            return peer;
        }};
    }, registerVirtualClassicPeripheral: peripheral => {registrations.push(peripheral); return () => {};}});
    pane.registerBtBricks = method('registerBtBricks', '    /**\n     * Run with an EV3', {}, {});
    pane.registerBtBricks();
    assert.throws(() => registrations[0].open({send () {}, close () {closes++;}}), {name: 'NetworkError'});
    assert.equal(closes, 1);
    assert.equal(registrations[0].available(), false);
    await pane.connections.dispose();
});


test('a Bluetooth Run refused by uncertain provider cleanup cannot fall through to a green flag', async () => {
    const {pane, vm, events} = fixture(); let fail = false;
    const failure = new Error('the old virtual provider did not retire');
    const original = vm.runtime._primitives.ev3comprehensive_disconnect;
    vm.runtime._primitives.ev3comprehensive_disconnect = () => {if (fail) throw failure; return original();};
    const old = createLabExtensionConnection({vm, extensionId: 'ev3comprehensive', route: 'bridge'});
    await old.ready; fail = true;
    await assert.rejects(old.cancel(), error => error === failure);
    vm.extensionManager = {isExtensionLoaded: () => true}; pane.btProfile = () => 'ev3';
    pane.lib.connectVirtualHub = connectVirtualHub;
    const start = source.indexOf('    async runBt ('); const end = source.indexOf('    /** A blocks example', start);
    pane.runBt = new Function(`return ({${source.slice(start, end)}}).runBt`)();
    await pane.runBt();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(events.includes('flag'), false, 'failed retirement refuses execution as well as another connection');
    assert.equal(events.includes('clock-start'), false);
    assert.equal(pane.state.status, 'paused');
    assert.match(pane.state.message, /the old virtual provider did not retire/);
    await pane.connections.dispose();
});

test('API model replacement preserves its caller while retiring old routes, clock and motors', async t => {
    const {pane, events, scene} = fixture();
    t.after(() => pane.connections.dispose());
    await pane.connections.setScene(scene);
    pane.selectConnection({route: 'bridge'});
    await pane.connectConnection();
    events.length = 0;
    await pane.connections.setScene(null, {preserveProgram: true});
    assert.equal(events.includes('stop'), false);
    assert.ok(events.includes('clock-stop'));
    assert.deepEqual(events.filter(Array.isArray), [['motor', 'A', 'brake'], ['motor', 'B', 'brake']]);
    assert.equal(pane.connections.snapshot().status, 'idle');
    assert.equal(events.includes('flag'), false);
    await pane.connections.setScene(scene, {preserveProgram: true});
    assert.equal(events.includes('stop'), false);
    events.length = 0;
    await pane.connections.setScene(null);
    assert.equal(events.includes('stop'), true, 'ordinary UI replacement still stops the program');
});

test('model preservation refuses non-boolean options before retiring the current scene', async t => {
    const {pane, events, scene} = fixture();
    t.after(() => pane.connections.dispose());
    await pane.connections.setScene(scene);
    events.length = 0;
    assert.throws(() => pane.connections.setScene(null, {preserveProgram: 'true'}), /must be boolean/);
    assert.deepEqual(events, []);
    assert.equal(pane.connections.snapshot().hubId, 'brick');
});

test('the actual API loader carries caller preservation through shipped and inline model paths', async () => {
    const begin = source.indexOf('    async apiLoadModel (');
    const end = source.indexOf('    /** start from a block:', begin);
    const load = new Function('modelKey', `return ({${source.slice(begin, end)}}).apiLoadModel`)(entry => entry.id);
    const calls = [];
    const pane = {lib: {MODELS: [{id: 'motorbench'}]}, state: {status: 'ready', issues: []},
        session: {}, async openShipped (...args) {calls.push(args);}, async openText (...args) {calls.push(args);}};
    await load.call(pane, 'motorbench');
    await load.call(pane, '0 inline model');
    assert.deepEqual(calls, [['motorbench', {preserveProgram: true}],
        ['0 inline model', 'my-model.ldr', null, {preserveProgram: true}]]);
});

test('a replaced Robot Lab API load cannot report the replacement model as its own success', async () => {
    const begin = source.indexOf('    async apiLoadModel (');
    const end = source.indexOf('    /** start from a block:', begin);
    const load = new Function('modelKey', `return ({${source.slice(begin, end)}}).apiLoadModel`)(entry => entry.id);
    const pending = deferred();
    const pane = {
        lib: {MODELS: [{id: 'original'}]}, state: {status: 'ready', issues: []}, session: {},
        openShipped() { this.shippedRequest = new AbortController(); return pending.promise; }
    };
    const opening = load.call(pane, 'original');
    pane.shippedRequest = new AbortController();
    pending.resolve();
    assert.deepEqual(await opening, {ok: false, code: 'superseded'});
});

test('actual pane teardown forwards caller preservation and still disposes old world resources', () => {
    const {pane, events} = fixture();
    pane.teardown = method('teardown', '    /** Opens a MODELS entry', {}, {});
    pane.connections = {setScene: (...args) => {events.push(args);}};
    pane.observeConnection = callback => callback();
    pane.unregisterBt = () => events.push('unregister');
    pane.view = {dispose: () => events.push('view-dispose')};
    pane.session = {dispose: () => events.push('scene-dispose')};
    pane.api = {sessionChanged: () => events.push('api-changed')};
    pane.manualJogs.set('A', 20);
    pane.manualPolicy = {session: pane.session, available: true};
    pane.driveHold = {owner: {id: 3}, ports: ['A', 'B'], hub: {motors: {stop: port => events.push(['release', port])}}};
    pane.teardown({preserveProgram: true});
    assert.equal(pane.manualJogs.size, 0);
    assert.equal(pane.driveHold, null);
    assert.equal(pane.manualPolicy, null);
    assert.equal(pane.runConnection, null);
    assert.deepEqual(events, [['release', 'A'], ['release', 'B'], [null, {preserveProgram: true}], 'unregister', 'clock-stop',
        'view-dispose', 'scene-dispose', 'api-changed']);
    assert.equal(pane.session, null);
    events.length = 0;
    pane.teardown();
    assert.deepEqual(events[0], [null, {preserveProgram: false}]);
});

test('actual shipped loader forwards caller preservation without importing a replacement program', async () => {
    const start = source.indexOf('    async openShipped (');
    const end = source.indexOf('    /** The gallery', start);
    const calls = [];
    const shipped = new Function('fetch', 'modelKey', `return ({${source.slice(start, end)}}).openShipped`)(
        async () => ({ok: true, text: async () => '0 model'}), entry => entry.id);
    const pane = {lib: {MODELS: [{id: 'motorbench', file: 'motorbench.ldr'}], MODELS_BASE: '/models/'},
        state: {}, async openText (...args) {calls.push(args);}, setState () {}, shippedModel: () => null};
    await shipped.call(pane, 'motorbench', {preserveProgram: true});
    assert.deepEqual(calls, [['0 model', 'motorbench.ldr', 'motorbench', {programLoading: false, preserveProgram: true, shippedRequest: pane.shippedRequest}]]);
});

const modelLoaderFixture = () => {
    const start = source.indexOf('    async openText (');
    const end = source.indexOf('    /**\n     * One physics worker', start);
    const openText = new Function('measurementModelContext', 'createMeasurementRecorder', 'measurementDefinitions',
        `return ({${source.slice(start, end)}}).openText`)(measurementModelContext, createMeasurementRecorder, measurementDefinitions);
    const calls = [];
    const session = {time: 0};
    const manualPolicy = {available: false, manualJog: null};
    const model = parseModel('0 Source control model\n').model;
    const pane = {measurementModels: new Map(), measurementExperiments: new Map(), measurementContext: null, measurementRevision: 0, state: {},
        releaseView: method('releaseView', '    teardown (', {}, {}),
        rememberMeasurementHistory: method('rememberMeasurementHistory', '    /** Current project model', {}, {}),
        configureMeasurementObservations: method('configureMeasurementObservations', '    changeMeasurements (', {}, {}),
        resolveManualControlPolicy: () => manualPolicy,
        lib: {CATALOG: {}, serializeModel, catalogFor: async () => {}, SimSession: {fromText: async () =>
            ({session, issues: [], model, runModel: model})}, insightOf: () => ({blockers: []}),
            createMeasurementReader: () => ({read: () => []}), measurementPresets: () => [],
            fetchModelDrawing: async () => {throw new Error('no drawing context in source control');}},
        clearReplay () {}, teardown (options) {calls.push(['teardown', options]);},
        setState (value) {Object.assign(this.state, value);}, physicsClient: () => null,
        registerBtBricks () {assert.equal(this.manualPolicy.session, this.session);}, observeConnection: callback => callback(),
        connections: {setScene: (...args) => calls.push(['scene', ...args])}, rcxHub: () => null,
        t: (_key, {error}) => error};
    return {pane, calls, session, openText};
};

test('the Robot Lab API rejects an unadmitted replacement without losing the Build editor or Reset source', async () => {
    const begin = source.indexOf('    async apiLoadModel (');
    const end = source.indexOf('    /** start from a block:', begin);
    const load = new Function('modelKey', `return ({${source.slice(begin, end)}}).apiLoadModel`)(entry => entry.id);
    const {pane, openText, session} = modelLoaderFixture();
    const editor = {model: 'unsaved build'};
    Object.assign(pane, {
        openText, editor, session, lastText: 'previous model',
        state: {status: 'ready', mode: 'build', issues: []},
        teardownEditor () { this.editor = null; },
        rememberMeasurementHistory () { throw new Error('Export a history first'); }
    });
    pane.lib.MODELS = [];
    assert.deepEqual(await load.call(pane, '0 replacement'), {ok: false, status: 'ready', issues: 0});
    assert.equal(pane.editor, editor);
    assert.equal(pane.state.mode, 'build');
    assert.equal(pane.lastText, 'previous model');
    assert.equal(pane.session, session);
});

for (const preserveProgram of [true, false]) test(`actual model loader preserves caller=${preserveProgram} through async scene installation`, async () => {
    const {pane, calls, session, openText} = modelLoaderFixture();
    await openText.call(pane, '0 model', 'model.ldr', null, {preserveProgram});
    assert.deepEqual(calls, [['teardown', {keepRenderer: true, preserveProgram}], ['scene', session, {preserveProgram}]]);
    assert.equal(pane.state.status, 'ready');
    assert.equal(pane.measurementRowsTime, 0, 'plots timestamp is preserved');
});

test('the model loader opens the supplied gallery mat as part of the new scene', async () => {
    const {pane, openText} = modelLoaderFixture();
    pane.state.mat = 'line-oval';
    const build = pane.lib.SimSession.fromText;
    const mats = [];
    pane.lib.SimSession.fromText = async (text, options) => {
        mats.push(options.mat);
        return build(text, options);
    };
    await openText.call(pane, '0 model', 'model.ldr', null, {mat: 'wall'});
    assert.deepEqual(mats, ['wall']);
    assert.equal(pane.state.mat, 'wall');
    await openText.call(pane, '0 model', 'model.ldr', null, {mat: null});
    assert.deepEqual(mats, ['wall', null]);
    assert.equal(pane.state.mat, null);
});

test('a mat closes an incompatible challenge after the new scene is admitted', async () => {
    const {pane, openText} = modelLoaderFixture();
    pane.state.mat = 'sumo';
    pane.state.challenge = 'sumo-stay';
    pane.lib.CHALLENGES = [{id: 'sumo-stay', mat: 'sumo'}];
    pane.endChallenge = () => { pane.state.challenge = null; };
    const build = pane.lib.SimSession.fromText;
    pane.lib.SimSession.fromText = (...args) => {
        assert.equal(pane.state.challenge, 'sumo-stay');
        return build(...args);
    };
    await openText.call(pane, '0 model', 'model.ldr', null, {mat: 'wall'});
    assert.equal(pane.state.mat, 'wall');
    assert.equal(pane.state.challenge, null);
});

test('an admitted gallery model leaves Build when the simulation is ready to install', async () => {
    const {pane, openText, calls} = modelLoaderFixture();
    pane.state.mode = 'build';
    pane.state.placing = 'brick.dat';
    pane.state.selection = ['selected part'];
    const editor = pane.editor = {model: 'unsaved build'};
    pane.teardownEditor = () => { calls.push('editor'); pane.editor = null; };
    const built = deferred();
    const build = pane.lib.SimSession.fromText;
    pane.lib.SimSession.fromText = async (...args) => {
        await built.promise;
        return build(...args);
    };
    const opening = openText.call(pane, '0 model', 'model.ldr', null, {openInSimulate: true});
    assert.equal(pane.state.mode, 'build');
    assert.equal(pane.editor, editor);
    assert.deepEqual(pane.state.selection, ['selected part']);
    built.resolve();
    await opening;
    assert.equal(pane.state.status, 'ready');
    assert.equal(pane.state.mode, 'simulate');
    assert.equal(pane.state.placing, null);
    assert.deepEqual(pane.state.selection, []);
    assert.equal(pane.editor, null);
    assert.equal(calls.filter(call => call === 'editor').length, 1);
});

test('model replacement dismisses instructions before the new model finishes loading', async () => {
    const {pane, openText} = modelLoaderFixture();
    const pending = deferred();
    pane.state.instructions = {parts: [{}]};
    pane.lib.catalogFor = () => pending.promise;
    const opening = openText.call(pane, '0 replacement model', 'replacement.ldr');
    assert.equal(pane.state.status, 'loading');
    assert.equal(pane.state.instructions, null);
    pending.resolve();
    await opening;
    assert.equal(pane.state.status, 'ready');
});

test('API caller preservation still cancels a pending toolbar Run without starting it later', async t => {
    const {pane, scene, events} = fixture();
    t.after(() => pane.connections.dispose());
    await pane.connections.setScene(scene);
    pane.selectConnection({route: 'bridge'});
    const running = pane.connections.run();
    const rejected = assert.rejects(running, error => error.name === 'AbortError');
    await pane.connections.setScene(null, {preserveProgram: true});
    await rejected;
    assert.equal(events.includes('flag'), false);
    assert.equal(events.includes('clock-start'), false);
});


test('a replaced asynchronous API load cannot install its scene or leak preservation into the UI successor', async () => {
    const {pane, calls, session, openText} = modelLoaderFixture();
    const pending = deferred();
    const old = {dispose: () => calls.push('old-disposed')};
    const model = parseModel('0 UI model\n').model;
    pane.lib.SimSession.fromText = text => text === 'API model' ? pending.promise :
        Promise.resolve({session, issues: [], model, runModel: model});
    const first = openText.call(pane, 'API model', 'api.ldr', null, {preserveProgram: true});
    await Promise.resolve();
    await openText.call(pane, 'UI model', 'ui.ldr');
    pending.resolve({session: old});
    await first;
    assert.equal(pane.session, session);
    assert.deepEqual(calls, [['teardown', {keepRenderer: true, preserveProgram: true}], ['teardown', {keepRenderer: true, preserveProgram: false}],
        ['scene', session, {preserveProgram: false}], 'old-disposed']);
});

test('a pending model build cannot install after a new gallery selection starts', async () => {
    const {pane, calls, openText} = modelLoaderFixture();
    const pending = deferred();
    const built = deferred();
    pane.lib.SimSession.fromText = () => {
        built.resolve();
        return pending.promise;
    };
    const opening = openText.call(pane, 'Stored model', 'old.ldr');
    await built.promise;
    pane.shippedRequest = new AbortController();
    const model = parseModel('0 Old model\n').model;
    const session = {time: 0, dispose: () => { calls.push('old-disposed'); }};
    pending.resolve({session, issues: [], model, runModel: model});
    await opening;
    assert.deepEqual(calls, [['teardown', {keepRenderer: true, preserveProgram: false}], 'old-disposed']);
    assert.equal(pane.session, undefined);
});

test('a late drawing failure leaves the replacement Robot Lab view and status alone', async () => {
    const {pane, openText} = modelLoaderFixture();
    const reading = deferred();
    let rejectOld;
    let downloads = 0;
    pane.lib.fetchModelDrawing = () => {
        if (downloads++ > 0) return Promise.reject(new Error('Current drawing unavailable'));
        return new Promise((_resolve, reject) => {
            rejectOld = reject;
            reading.resolve();
        });
    };
    const opening = openText.call(pane, 'Old model', 'old.ldr');
    await reading.promise;
    await openText.call(pane, 'New model', 'new.ldr');
    assert.equal(pane.state.message, 'Current drawing unavailable');
    assert.equal(pane.state.view3d, 'fallback');
    const currentState = {...pane.state};
    rejectOld(new Error('Old drawing unavailable'));
    await opening;
    assert.deepEqual(pane.state, currentState);
});

const shippedLoader = fetch => {
    const start = source.indexOf('    async openShipped (');
    const end = source.indexOf('    /** The gallery', start);
    return new Function('fetch', 'modelKey', `return ({${source.slice(start, end)}}).openShipped`)(fetch, entry => entry.id);
};
for (const ok of [true, false]) test(`a pending shipped API fetch cannot replace a newer UI model or feedback (HTTP success=${ok})`, async () => {
    const {pane, calls, session, openText} = modelLoaderFixture();
    const pending = deferred();
    pane.lib.MODELS = [{id: 'old', file: 'old.ldr'}];
    pane.openText = openText;
    pane.shippedModel = () => null;
    let signal;
    const first = shippedLoader((_url, options) => {
        signal = options?.signal;
        return pending.promise;
    }).call(pane, 'old', {preserveProgram: true});
    await openText.call(pane, 'new UI model', 'new.ldr');
    const feedback = pane.state.message;
    pending.resolve({ok, status: 500, text: async () => 'old shipped model'});
    await first;
    assert.equal(signal?.aborted, true);
    assert.deepEqual(pane.opened, {text: 'new UI model', name: 'new.ldr'});
    assert.equal(pane.session, session);
    assert.equal(pane.state.status, 'ready');
    assert.equal(pane.state.message, feedback);
    assert.deepEqual(calls, [['teardown', {keepRenderer: true, preserveProgram: false}], ['scene', session, {preserveProgram: false}]]);
});

test('a current shipped request retains its identity through model installation and project-title publication', async () => {
    const {pane, calls, openText} = modelLoaderFixture();
    pane.lib.MODELS = [{id: 'current', file: 'current.ldr', title: {en: 'Current model'}}];
    pane.openText = openText;
    pane.shippedModel = () => null;
    pane.locale = 'en';
    pane.props = {onSetProjectTitle: value => calls.push(['title', value])};
    await shippedLoader(async () => ({ok: true, text: async () => 'current model'})).call(pane, 'current', {updateTitle: true});
    assert.deepEqual(pane.opened, {text: 'current model', name: 'current.ldr'});
    assert.equal(pane.state.status, 'ready');
    assert.deepEqual(calls.at(-1), ['title', 'Current model']);
});

test('project-title callback reentrancy cannot publish old lesson or help text over a successor model', async () => {
    const {pane, openText} = modelLoaderFixture();
    pane.lib.MODELS = [{id: 'old', file: 'old.ldr', title: {en: 'Old model'}}];
    pane.openText = openText;
    pane.shippedModel = () => null;
    pane.locale = 'en';
    pane.state.lessonKey = 'initial lesson';
    let successor;
    pane.props = {onSetProjectTitle: () => {
        successor = pane.openText('new UI model', 'new.ldr');
        pane.setState({lessonKey: 'new UI lesson', info: 'new UI hint'});
    }};
    await shippedLoader(async () => ({ok: true, text: async () => 'old model'})).call(pane, 'old', {updateTitle: true});
    await successor;
    assert.equal(pane.opened.name, 'new.ldr');
    assert.equal(pane.state.lessonKey, 'new UI lesson');
    assert.equal(pane.state.info, 'new UI hint');
});

test('a stale shipped handoff is refused before any model or teardown effect', async () => {
    const {pane, calls, openText} = modelLoaderFixture();
    const newer = pane.shippedRequest = {};
    await openText.call(pane, 'old model', 'old.ldr', null, {shippedRequest: {}, preserveProgram: true});
    assert.equal(pane.shippedRequest, newer);
    assert.equal(pane.opened, undefined);
    assert.equal(pane.session, undefined);
    assert.deepEqual(calls, []);
    assert.deepEqual(pane.state, {});
});

for (const superseded of [false, true]) {
    test(`a Robot Lab example's mat rebuild ${superseded ? 'leaves a newer download alone' : 'retains its own download'}`, async () => {
        const {pane, session: rebuilt, openText} = modelLoaderFixture();
        const matStart = source.indexOf('    async setMat (');
        const matMethod = source.slice(matStart, source.indexOf('    // ---- Challenges:', matStart));
        const loadStart = source.indexOf('    async loadExample (');
        const loadMethod = source.slice(loadStart, source.indexOf('\n    /**', loadStart));
        const methods = new Function('fetch', `return ({${matMethod}, ${loadMethod}})`)(
            async () => ({ok: true, text: async () => '{}'}));
        const entry = {example: 'bot.blocks.json', mat: 'wall'};
        const original = {model: parseModel('0 Original model\n').model};
        const matQueued = deferred();
        const ready = [];
        Object.assign(pane, methods, {
            openText, session: original, props: {vm: {editingTarget: {}}},
            shippedModel: () => entry, pause () {}, loadBlocksExample: async () => true,
            text: {exampleGoal: {}, exampleLoaded: 'Loaded'}, withIntro: text => text,
            state: {status: 'ready', mat: 'plain', shipped: 'bot', modelFile: 'bot.ldr'},
            setState (value, done) {
                Object.assign(this.state, value);
                if (Object.keys(value).length) done?.();
                else matQueued.resolve(done);
            }
        });
        const pending = pane.loadExample({onReady: context => ready.push(context)});
        const releaseMat = await matQueued.promise;
        const originalProgram = pane.programRequest;
        if (superseded) {
            originalProgram.abort();
            pane.programRequest = new AbortController();
            pane.state.programLoading = true;
        }
        releaseMat();
        assert.equal(await pending, !superseded);
        assert.equal(pane.state.mat, superseded ? 'plain' : 'wall');
        assert.equal(pane.session, superseded ? original : rebuilt);
        assert.equal(pane.programRequest.signal.aborted, false);
        assert.equal(pane.state.programLoading, superseded);
        assert.deepEqual(ready, superseded ? [] : [{session: rebuilt, loadToken: pane.loadToken,
            shippedRequest: pane.shippedRequest, programRequest: originalProgram}]);
    });
}


test('pausing Robot Lab stops its RCX task and floats the motor until Run', async () => {
    const pause = method('pause', '    async reset (', {}, {});
    const {RcxVirtualHub} = await import('../overlay/scratch-gui/src/lib/bw-sim/hubs/rcx/rcx-virtual-hub.js');
    const {loadToolchain, compileWithToolchain} = await import('../overlay/scratch-gui/src/lib/nqc-wasm/compiler.js');
    const compiled = await compileWithToolchain('task main() { while (true) { OnFwd(OUT_A); Wait(1000); } }', 'RCX2', await loadToolchain());
    assert.equal(compiled.ok, true, compiled.log);
    const rcx = new RcxVirtualHub({id: 'rcx'});
    rcx.plug([{port: 'A', class: 'motor', ids: {}, device: 'technic-minimotor-71427'}]);
    assert.equal(rcx.loadProgram(compiled.bytes).ok, true);
    rcx.run();
    rcx.advanceTo(10);
    assert.equal(rcx.status, 'running');
    assert.ok(rcx.readDrives()[0].duty > 0);
    const pane = {
        session: {}, state: {status: 'running'}, rcxHub: () => rcx,
        spikeLoaded: () => false, robotLabLoaded: () => false, hubExtension: () => null, btProfile: () => null,
        hub: {backend: {cancel () {}}}, stopClock () {}, setState: update => Object.assign(pane.state, update)
    };
    pause.call(pane);
    assert.equal(pane.state.status, 'paused');
    assert.equal(rcx.status, 'idle');
    assert.equal(rcx.readDrives()[0].duty, 0);
    rcx.advanceTo(20);
    assert.equal(rcx.readDrives()[0].duty, 0);
    assert.equal(rcx.run(), true, 'the downloaded task is still available');
    rcx.advanceTo(30);
    assert.ok(rcx.readDrives()[0].duty > 0);
});

for (const action of ['open a replacement model', 'reset the current model', 'move the current model to another mat']) {
    test(`Robot Lab preserves the RCX program only when needed to ${action}`, async () => {
        const {pane, session: rebuilt, openText} = modelLoaderFixture();
        const original = {model: parseModel('0 Original RCX model\n').model};
        const image = [0x12, 0x34];
        const previousHub = {image};
        const loaded = [];
        const nextHub = {loadProgram: bytes => loaded.push([...bytes])};
        Object.assign(pane, {
            session: original, openText, hub: {}, rcxImage: Uint8Array.from(image),
            lastText: '0 Original RCX model\n',
            state: {status: 'ready', mat: 'plain', shipped: null, modelFile: 'original.ldr'},
            rcxHub () { return this.session === original ? previousHub : nextHub; },
            pause () {}, armChallenge () {},
            setState(value, done) { Object.assign(this.state, value); done?.(); }
        });
        const start = source.indexOf(action.startsWith('reset') ? '    async reset (' : '    async setMat (');
        const end = source.indexOf(action.startsWith('reset') ? '    setManualOverride (' : '    // ---- Challenges:', start);
        const methods = new Function(`return ({${source.slice(start, end)}})`)();
        if (action.startsWith('open')) await pane.openText('0 Replacement RCX model\n', 'replacement.ldr', 'replacement');
        else if (action.startsWith('reset')) await methods.reset.call(pane);
        else await methods.setMat.call(pane, 'wall');
        assert.equal(pane.session, rebuilt);
        assert.deepEqual(loaded, action.startsWith('open') ? [] : [image]);
    });
}

test('an admitted Robot Lab challenge arms on the new mat after retiring the previous judge', async () => {
    const {pane, session: rebuilt, openText} = modelLoaderFixture();
    const matStart = source.indexOf('    async setMat (');
    const matMethod = source.slice(matStart, source.indexOf('    // ---- Challenges:', matStart));
    const challengeStart = source.indexOf('    async startChallenge (');
    const challengeMethod = source.slice(challengeStart, source.indexOf('\n    /**', challengeStart));
    const methods = new Function(`return ({${matMethod}, ${challengeMethod}})`)();
    const originalRun = {id: 'original'};
    const original = {model: parseModel('0 Original model\n').model};
    const judges = [];
    Object.assign(pane, methods, {
        openText, session: original, challengeRun: originalRun,
        state: {status: 'ready', mat: 'sumo', challenge: 'original', challengeResult: {status: 'done'}},
        endChallenge: method('endChallenge', '    /** What the judge sees', {}, {}),
        lib: {...pane.lib, prepareModel: () => ({mechanism: {}}), CHALLENGES: [{id: 'original', mat: 'sumo'}, {id: 'replacement', mat: 'wall'}]},
        pause () {}, armChallenge () { judges.push([this.state.challenge, this.session]); },
        setState(value, done) { Object.assign(this.state, typeof value === 'function' ? value(this.state) : value); done?.(); }
    });
    const open = pane.lib.SimSession.fromText;
    pane.lib.SimSession.fromText = (...args) => {
        assert.equal(pane.state.challenge, 'original', 'the original challenge stays pending scene admission');
        assert.equal(pane.challengeRun, originalRun);
        assert.deepEqual(judges, []);
        return open(...args);
    };
    await pane.startChallenge('replacement');
    assert.equal(pane.state.mat, 'wall');
    assert.equal(pane.state.challengeResult, null);
    assert.deepEqual(judges, [['replacement', rebuilt]]);
});

test('a failed physical rebuild leaves the previous challenge selection and score intact', async () => {
    const {pane, openText} = modelLoaderFixture();
    const previous = {status: 'done', value: 0, stars: 3};
    pane.state = {mat: 'sumo', challenge: 'sumo-stay', challengeResult: previous};
    pane.lib.CHALLENGES = [{id: 'sumo-stay', mat: 'sumo'}];
    pane.lib.SimSession.fromText = async () => ({session: null, model: {}, issues: [{message: 'Build failed'}]});
    pane.lib.runBlockers = () => [];
    pane.endChallenge = () => assert.fail('refused scene retired the previous challenge');
    assert.equal(await openText.call(pane, '0 replacement', 'model.ldr', null, {mat: 'wall'}), false);
    assert.equal(pane.state.challenge, 'sumo-stay');
    assert.equal(pane.state.challengeResult, previous);
});

test('a different model clears the old challenge result even when staying on the same mat', async () => {
    const {pane, openText} = modelLoaderFixture();
    pane.opened = {text: '0 prior', name: 'prior.ldr'};
    pane.state = {mat: 'sumo', challenge: 'sumo-stay', challengeResult: {status: 'done'}};
    pane.endChallenge = method('endChallenge', '    /** What the judge sees', {}, {});
    await openText.call(pane, '0 replacement', 'replacement.ldr', null, {mat: 'sumo'});
    assert.equal(pane.state.mat, 'sumo');
    assert.equal(pane.state.challenge, null);
    assert.equal(pane.state.challengeResult, null);
});

test('the pane gives model loading an ownership check that expires on a newer selection', async () => {
    const {pane, openText} = modelLoaderFixture();
    let handedOff;
    pane.lib.SimSession.fromText = async (_text, {isCurrent}) => {
        handedOff = isCurrent;
        assert.equal(typeof isCurrent, 'function');
        assert.equal(isCurrent(), true);
        pane.loadToken = {};
        return {session: null, model: {}, issues: []};
    };
    await openText.call(pane, '0 model', 'model.ldr', null);
    assert.equal(handedOff(), false);
});

for (const stage of ['policy', 'insight']) {
    test(`an exception preparing ${stage} retires the uninstalled physics scene`, async () => {
        const {pane, openText, session, calls} = modelLoaderFixture();
        const error = new Error(`${stage} failed`);
        session.dispose = () => calls.push(['dispose']);
        const fail = () => { throw error; };
        if (stage === 'policy') pane.resolveManualControlPolicy = fail;
        else pane.lib.insightOf = fail;
        assert.equal(await openText.call(pane, '0 model', 'model.ldr', null), false);
        assert.equal(pane.state.status, 'failed');
        assert.equal(pane.state.message, error.message);
        assert.equal(pane.session, undefined);
        assert.deepEqual(calls.map(([name]) => name), ['teardown', 'dispose']);
    });
}

test('reentrant editor teardown cannot admit its superseded physics scene', async () => {
    const {pane, openText, session, calls} = modelLoaderFixture();
    const winner = {time: 99};
    pane.editor = {};
    pane.teardownEditor = () => { pane.loadToken = {}; pane.session = winner; };
    session.dispose = () => calls.push(['dispose']);
    await openText.call(pane, '0 model', 'model.ldr', null, {openInSimulate: true});
    assert.equal(pane.session, winner);
    assert.deepEqual(calls.map(([name]) => name), ['teardown', 'dispose']);
});

test('falling back for one scene preserves a healthy worker for the next model', async () => {
    const {pane, openText, session} = modelLoaderFixture();
    const worker = {failed: null, terminate: () => assert.fail('scene refusal terminated the worker')};
    pane.physics = worker;
    pane.physicsClient = () => pane.physics;
    session.workerError = 'scene omitted a physics capability';
    await openText.call(pane, '0 model', 'model.ldr', null);
    assert.equal(pane.physics, worker);
    assert.equal(pane.state.status, 'ready');
});

test('falling back after a terminal worker error retires the dead worker', async () => {
    const {pane, openText, session} = modelLoaderFixture();
    let terminated = 0;
    pane.physics = {failed: new Error('transport failed'), terminate: () => { terminated++; }};
    pane.physicsClient = () => pane.physics;
    session.workerError = 'transport failed';
    await openText.call(pane, '0 model', 'model.ldr', null);
    assert.equal(terminated, 1);
    assert.equal(pane.physics, false);
});

test('model teardown still retires routes, drawings and physics when several callbacks fail', () => {
    const {pane, events} = fixture();
    pane.teardown = method('teardown', '    /** Opens a MODELS entry', {}, {});
    const faults = ['drive', 'clock', 'drawing'].map(label => new Error(label));
    pane.stopDrive = () => { throw faults[0]; };
    pane.stopClock = () => { throw faults[1]; };
    pane.unsubscribeDrawing = () => { throw faults[2]; };
    pane.connections = {setScene: () => events.push('routes')};
    pane.observeConnection = callback => callback();
    pane.unregisterBt = () => events.push('bluetooth');
    pane.releaseView = () => events.push('view');
    pane.session = {dispose: () => events.push('physics')};
    pane.api = {sessionChanged: () => events.push('api')};
    assert.throws(() => pane.teardown(), error => error instanceof AggregateError &&
        faults.every(fault => error.errors.includes(fault)));
    assert.deepEqual(events, ['routes', 'bluetooth', 'view', 'physics', 'api']);
    assert.equal(pane.session, null);
    assert.equal(pane.unsubscribeDrawing, null);
    assert.equal(pane.unregisterBt, null);
});

test('retiring a scene cannot erase a reentrant successor or its drawing subscription', () => {
    const {pane} = fixture();
    pane.teardown = method('teardown', '    /** Opens a MODELS entry', {}, {});
    const successor = {};
    const onDrawing = () => {};
    pane.connections = null;
    pane.api = {sessionChanged: () => assert.fail('retired scene touched successor API state')};
    pane.session = {dispose: () => {
        pane.session = successor;
        pane.unsubscribeDrawing = onDrawing;
    }};
    pane.teardown();
    assert.equal(pane.session, successor);
    assert.equal(pane.unsubscribeDrawing, onDrawing);
});

for (const stage of ['detach', 'probe', 'dispose']) {
    test(`renderer failure during ${stage} cannot prevent releasing the view and its GPU context`, () => {
        const {pane, events} = fixture();
        const fault = new Error(stage);
        const run = name => {
            events.push(name);
            if (name === stage) throw fault;
        };
        pane.view = {dispose: () => events.push('view')};
        pane.viewRenderer = {
            domElement: {remove: () => run('detach')},
            getContext: () => { run('probe'); return {isContextLost: () => false}; },
            dispose: () => run('dispose'),
            forceContextLoss: () => run('release')
        };
        assert.throws(() => pane.releaseView(), error => error instanceof AggregateError && error.errors.includes(fault));
        assert.deepEqual(events, ['view', 'detach', 'probe', 'dispose', 'release']);
        assert.equal(pane.view, null);
        assert.equal(pane.viewRenderer, null);
    });
}

test('editor listener failures cannot keep its renderer, thumbnails or pending preview alive', () => {
    const teardownEditor = method('teardownEditor', '    /** Build mode:', {}, {});
    const faults = [new Error('undo'), new Error('insight')];
    const events = [];
    const pane = {
        disposed: true, unregisterUndo () { throw faults[0]; }, unsubscribeInsight () { throw faults[1]; },
        editView: {dispose: () => events.push('editor')}, thumbs: {dispose: () => events.push('thumbs')},
        cancelCataloguePreviews () { events.push('previews'); }, thumbQueue: new Map([['thumb', 1]])
    };
    assert.throws(() => teardownEditor.call(pane), error => error instanceof AggregateError &&
        faults.every(fault => error.errors.includes(fault)));
    assert.deepEqual(events, ['editor', 'thumbs', 'previews']);
    assert.equal(pane.thumbQueue.size, 0);
    for (const key of ['unregisterUndo', 'unsubscribeInsight', 'editView', 'thumbs']) assert.equal(pane[key], null);
});

test('unmount releases independent registrations and runtime resources after earlier retirement faults', () => {
    const start = source.indexOf('    componentWillUnmount () {');
    const end = source.indexOf('    teardownEditor ()', start);
    const events = [];
    const fault = name => { throw new Error(name); };
    const host = {removeEventListener () {}, dispatchEvent: event => events.push(event.type)};
    const unmount = new Function('window', 'document', 'CAMERA_PREFERENCES_EVENT', 'ROBOT_LAB_EVENTS', 'cancelAnimationFrame',
        `return ({${source.slice(start, end)}}).componentWillUnmount`)(host,
        {removeEventListener () {}}, 'camera', {open: 'open', owner: 'retired'}, () => events.push('frame'));
    const api = {dispose: () => events.push('API')};
    const runtime = {robotLab: api, removeListener: () => events.push('VM listener')};
    const pane = {
        props: {vm: {runtime}}, state: {status: 'ready'},
        unregisterMenu: () => fault('menu'), onBundleCollect: () => fault('bundle'),
        teardown: () => fault('scene'), teardownEditor: () => fault('editor'),
        connections: {dispose: () => events.push('connections')}, observeConnection: fn => fn(),
        unregisterBle: () => events.push('BLE'), unregisterBt: () => events.push('Classic'),
        physics: {terminate: () => events.push('worker')}, api,
        runtimeBinding: {runtime, api, onProgramStart: () => {}, unregisterRcx: () => fault('RCX')},
        releaseRuntime: method('releaseRuntime', '    changeRuntime (', {}, {})
    };
    host.__bwSimLab = {_pane: pane};
    assert.throws(() => unmount.call(pane), error => error instanceof AggregateError &&
        error.errors.slice(0, 4).map(cause => cause.message).join(',') === 'menu,bundle,scene,editor' &&
        error.errors[4]?.errors[0]?.message === 'RCX');
    assert.deepEqual(events, ['frame', 'connections', 'BLE', 'Classic', 'worker', 'VM listener', 'API', 'retired']);
    assert.equal(pane.disposed, true);
    assert.equal(pane.physics, null);
    assert.equal(runtime.robotLab, undefined);
    assert.equal(host.__bwSimLab, undefined);
    unmount.call(pane);
    assert.equal(events.at(-1), 'retired');
});

test('a failed old-scene retirement reports the failure and refuses to admit a replacement', async () => {
    const {pane, openText} = modelLoaderFixture();
    pane.firmware = {};
    pane.teardown = () => { pane.firmware = null; throw new Error('old scene retirement failed'); };
    pane.lib.SimSession.fromText = () => assert.fail('replacement should not be loaded');
    const result = await openText.call(pane, '0 next', 'next.ldr');
    assert.equal(result, false);
    assert.equal(pane.state.status, 'failed');
    assert.equal(pane.state.message, 'old scene retirement failed');
    assert.equal(pane.firmware, null);
});

test('an error closing the Build editor retires the newly prepared scene', async () => {
    const {pane, openText, session, calls} = modelLoaderFixture();
    pane.editor = {};
    pane.teardownEditor = () => { throw new Error('editor retirement failed'); };
    session.dispose = () => calls.push('discarded');
    const result = await openText.call(pane, '0 next', 'next.ldr', null, {openInSimulate: true});
    assert.equal(result, false);
    assert.equal(pane.session, undefined);
    assert.equal(pane.state.message, 'editor retirement failed');
    assert.equal(calls.at(-1), 'discarded');
});

test('a reentrant scene retirement leaves the newer model loading state untouched', async () => {
    const {pane, openText} = modelLoaderFixture();
    pane.teardown = () => { pane.loadToken = {}; pane.state.status = 'new owner'; };
    let catalogCalls = 0;
    pane.lib.catalogFor = () => { catalogCalls++; };
    assert.equal(await openText.call(pane, '0 next', 'next.ldr'), false);
    assert.equal(pane.state.status, 'new owner');
    assert.equal(catalogCalls, 0);
});

test('a renderer cleanup fault still permits the fallback view to open', async () => {
    const {pane, openText, session} = modelLoaderFixture();
    pane.viewRenderer = {
        domElement: {remove () { throw new Error('could not detach'); }},
        getContext: () => ({isContextLost: () => false}), dispose () {}, forceContextLoss () {}
    };
    await openText.call(pane, '0 next', 'next.ldr');
    assert.equal(pane.session, session);
    assert.equal(pane.state.status, 'ready');
    assert.equal(pane.state.view3d, 'fallback');
    assert.match(pane.state.message, /no drawing context.*renderer cleanup failed/);
});

const firmwareLoaderFixture = () => {
    const {pane, openText} = modelLoaderFixture();
    Object.assign(pane, {
        hub: {}, manualJogs: new Map(), stopDrive () {}, stopClock () {}, releaseRadioConnection () {},
        renodeCapabilities: () => ({}), teardown: method('teardown', '    /** Opens a MODELS entry', {}, {})
    });
    return {pane, openText};
};

test('rebuilding a firmware scene waits for its previous driver to release the hub', async () => {
    const {pane, openText} = firmwareLoaderFixture();
    const stopping = deferred();
    const events = [];
    pane.firmware = {driver: {end () { events.push('old driver closing'); return stopping.promise; }}};
    pane.lib.openFirmwareRoute = async () => {
        events.push('replacement opened');
        return {driver: {end: async () => {}}, createHub () {}};
    };
    const opening = openText.call(pane, '0 next', 'next.ldr', null, {route: 'firmware'});
    await new Promise(resolve => setImmediate(resolve));
    const beforeClose = [...events];
    stopping.resolve();
    await opening;
    assert.deepEqual(beforeClose, ['old driver closing']);
    assert.deepEqual(events, ['old driver closing', 'replacement opened']);
    assert.equal(pane.state.modelFile, 'next.ldr');
});

for (const failed of [false, true]) {
    test(`replacing a firmware scene during ${failed ? 'failed' : 'in-flight'} startup waits without reusing its driver`, async () => {
        const {pane, openText} = firmwareLoaderFixture();
        const starting = deferred();
        const events = [];
        const old = {driver: {end: async () => {
            if (!events.includes('old driver closed')) events.push('old driver closed');
        }}, createHub () {}};
        pane.lib.openFirmwareRoute = () => {
            events.push('opening');
            return events.filter(event => event === 'opening').length === 1 ? starting.promise :
                Promise.resolve({driver: {end: async () => {}}, createHub () {}});
        };
        const first = openText.call(pane, '0 first', 'first.ldr', null, {route: 'firmware'});
        await new Promise(resolve => setImmediate(resolve));
        const latest = openText.call(pane, '0 latest', 'latest.ldr', null, {route: 'firmware'});
        await new Promise(resolve => setImmediate(resolve));
        const beforeClose = [...events];
        if (failed) starting.reject(new Error('old emulator unavailable'));
        else starting.resolve(old);
        await Promise.all([first, latest]);
        assert.deepEqual(beforeClose, ['opening']);
        assert.deepEqual(events, failed ? ['opening', 'opening'] : ['opening', 'old driver closed', 'opening']);
        assert.equal(pane.state.modelFile, 'latest.ldr');
    });
}

test('a cancelled challenge does not replace the retained mat while its catalogue request is outstanding', async () => {
    const {pane, openText, calls, session: prior} = modelLoaderFixture();
    const preparing = deferred();
    const challenge = {};
    pane.session = prior;
    pane.challengeStart = challenge;
    pane.state = {mat: 'wall', status: 'ready', challenge: 'wall-stop'};
    pane.lib.catalogFor = () => preparing.promise;
    pane.lib.prepareModel = () => ({mechanism: {}});
    pane.lib.SimSession.fromText = () => { calls.push(['built']); return {session: null, issues: [], model: {}}; };
    pane.lib.runBlockers = () => [];
    const opening = openText.call(pane, '0 next', 'next.ldr', null, {mat: 'sumo', challengeRequest: challenge});
    pane.challengeStart = null;
    preparing.resolve();
    await opening;
    assert.deepEqual(calls, []);
    assert.equal(pane.session, prior);
    assert.equal(pane.state.mat, 'wall');
    assert.equal(pane.state.status, 'ready');
});

test('a late shipped download from a closed challenge never enters the scene builder', async () => {
    const downloading = deferred();
    const challenge = {};
    const methodSource = source.slice(source.indexOf('    async openShipped ('),
        source.indexOf('    /** The gallery uses'));
    const open = new Function('fetch', 'modelKey', `return ({${methodSource}}).openShipped;`)(
        () => downloading.promise, entry => entry.file);
    const effects = [];
    const pane = {challengeStart: challenge, state: {status: 'ready'}, lib: {MODELS: [{file: 'wall.ldr'}], MODELS_BASE: ''},
        setState () {}, openText: async () => { effects.push('opened'); return false; }};
    const opening = open.call(pane, 'wall.ldr', {challengeRequest: challenge});
    pane.challengeStart = null;
    downloading.resolve({ok: true, text: async () => 'model'});
    await opening;
    assert.deepEqual(effects, []);
});
