import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {patchPeripheralEventForwarding, patchPeripheralScanComplete} from '../scripts/lib/peripheral-event-vm-hooks.mjs';
import {peripheralEventMatches} from '../overlay/scratch-gui/src/lib/peripheral-event.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const readGui = path => read(`overlay/scratch-gui/src/${path}`);
const PHASES = Object.fromEntries([
    'scanning', 'connecting', 'connected', 'error', 'unavailable', 'updatePeripheral',
    'prescan', 'pressbutton', 'notfound'
].map(phase => [phase, phase]));

class Component {
    constructor (props) {
        this.props = props;
    }
    setState (change, callback) {
        Object.assign(this.state, change);
        callback?.();
    }
}

function loadContainer (name) {
    const source = readGui(`containers/${name}.jsx`);
    const start = source.indexOf('\nclass ');
    const end = source.indexOf('    render () {', start);
    assert.ok(start >= 0 && end > start);
    return new Function('React', 'bindAll', 'PHASES', 'analytics', 'peripheralEventMatches', 'log', `
        return ${source.slice(start, end).trimStart()} };
    `)({Component}, (target, methods) => methods.forEach(method => {
        target[method] = target[method].bind(target);
    }), PHASES, {event () {}}, peripheralEventMatches, {warn () {}});
}

function vmFixture () {
    const vm = new EventEmitter();
    const connected = new Set();
    const disconnected = [];
    Object.assign(vm, {
        getPeripheralIsConnected: id => connected.has(id),
        disconnectPeripheral: id => disconnected.push(id),
        connectPeripheral () {},
        scanForPeripheral () {}
    });
    return {vm, connected, disconnected};
}

test('the VM overlay forwards event details and keeps the existing peripheral list argument', () => {
    const installed = read('packages/scratch-vm/src/virtual-machine.js');
    assert.equal(patchPeripheralEventForwarding(installed), installed);

    const events = [
        'PERIPHERAL_LIST_UPDATE', 'USER_PICKED_PERIPHERAL', 'PERIPHERAL_CONNECTED',
        'PERIPHERAL_REQUEST_ERROR', 'PERIPHERAL_DISCONNECTED', 'PERIPHERAL_SCAN_TIMEOUT'
    ];
    const upstream = events.map(name => {
        const event = `Runtime.${name}`;
        return ['PERIPHERAL_LIST_UPDATE', 'USER_PICKED_PERIPHERAL'].includes(name) ?
            `        this.runtime.on(${event}, info => {\n            this.emit(${event}, info);\n        });` :
            `        this.runtime.on(${event}, () =>\n            this.emit(${event})\n        );`;
    }).join('\n');
    const patched = patchPeripheralEventForwarding(upstream);
    assert.equal(patchPeripheralEventForwarding(patched), patched);
    const vm = new EventEmitter();
    vm.runtime = new EventEmitter();
    const runtimeEvents = [...events, 'PERIPHERAL_SCAN_COMPLETE'];
    new Function('Runtime', patched).call(vm, Object.fromEntries(runtimeEvents.map(event => [event, event])));
    const devices = {hub: {peripheralId: 'hub'}};
    const scope = {extensionId: 'boost'};
    const error = {...scope, reason: 'Bluetooth adapter unavailable'};
    const received = [];
    vm.on('PERIPHERAL_LIST_UPDATE', (...args) => received.push(args));
    vm.on('USER_PICKED_PERIPHERAL', (...args) => received.push(args));
    vm.on('PERIPHERAL_REQUEST_ERROR', (...args) => received.push(args));
    const complete = {...scope, count: 1};
    vm.on('PERIPHERAL_SCAN_COMPLETE', (...args) => received.push(args));
    vm.runtime.emit('PERIPHERAL_SCAN_COMPLETE', complete);
    vm.runtime.emit('PERIPHERAL_LIST_UPDATE', devices, scope);
    const selection = {...scope, peripheralId: 'hub'};
    vm.runtime.emit('USER_PICKED_PERIPHERAL', devices, selection);
    vm.runtime.emit('PERIPHERAL_REQUEST_ERROR', error);
    assert.deepEqual(received, [[complete], [devices, scope], [devices, selection], [error]]);
});

test('the VM overlay adds the completed-scan event alongside timeout', () => {
    const installed = read('packages/scratch-vm/src/engine/runtime.js');
    assert.equal(patchPeripheralScanComplete(installed), installed);
    const upstream = `    static get PERIPHERAL_SCAN_TIMEOUT () {
        return 'PERIPHERAL_SCAN_TIMEOUT';
    }`;
    const patched = patchPeripheralScanComplete(upstream);
    const Runtime = new Function(`return class Runtime {\n${patched}\n};`)();
    assert.equal(Runtime.PERIPHERAL_SCAN_COMPLETE, 'PERIPHERAL_SCAN_COMPLETE');
    assert.equal(Runtime.PERIPHERAL_SCAN_TIMEOUT, 'PERIPHERAL_SCAN_TIMEOUT');
    assert.equal(patchPeripheralScanComplete(patched), patched);
});

test('the dialog tracks only its extension and keeps the Bluetooth failure reason across duplicate events', t => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm, connected} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'boost'});
    modal.componentDidMount();
    t.after(() => modal.componentWillUnmount());
    vm.emit('PERIPHERAL_REQUEST_ERROR', {extensionId: 'wedo2', reason: 'some other hub'});
    assert.equal(modal.state.phase, PHASES.scanning);
    vm.emit('PERIPHERAL_CONNECTED', {extensionId: 'boost'});
    assert.equal(modal.state.phase, PHASES.scanning, 'a stale notification cannot mark the hub connected');
    connected.add('boost');
    vm.emit('PERIPHERAL_CONNECTED', {extensionId: 'wedo2'});
    assert.equal(modal.state.phase, PHASES.scanning);
    vm.emit('PERIPHERAL_CONNECTED');
    assert.equal(modal.state.phase, PHASES.connected, 'legacy untagged events still work when the hub is connected');
    vm.emit('PERIPHERAL_REQUEST_ERROR');
    assert.equal(modal.state.phase, PHASES.connected);
    connected.delete('boost');
    vm.emit('PERIPHERAL_CONNECTION_LOST_ERROR', {extensionId: 'boost', reason: '  Bluetooth request timed out  '});
    vm.emit('PERIPHERAL_REQUEST_ERROR');
    assert.equal(modal.state.phase, PHASES.error);
    assert.equal(modal.state.failureReason, 'Bluetooth request timed out');
    modal.handleScanning();
    assert.equal(modal.state.phase, PHASES.scanning);
    assert.equal(modal.state.failureReason, null);
    vm.emit('PERIPHERAL_REQUEST_ERROR');
    assert.equal(modal.state.phase, PHASES.unavailable);
    assert.match(readGui('components/connection-modal/error-step.jsx'), /\{props\.failureReason \|\| <FormattedMessage/);
});

test('a synchronous connect failure retires the attempt and switching extensions clears the error', t => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm, disconnected} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'boost'});
    modal.componentDidMount();
    t.after(() => modal.componentWillUnmount());
    vm.connectPeripheral = (extensionId, id) => {
        assert.equal(id, 'hub');
        assert.equal(modal.state.phase, PHASES.connecting);
        vm.emit('PERIPHERAL_REQUEST_ERROR', {extensionId, reason: 'Hub refused pairing'});
    };
    modal.handleConnecting('hub');
    assert.equal(modal.state.phase, PHASES.error);
    assert.equal(modal.state.failureReason, 'Hub refused pairing');
    assert.deepEqual(disconnected, ['boost']);
    const previous = modal.props;
    modal.props = {...previous, extensionId: 'wedo2'};
    modal.componentDidUpdate(previous);
    assert.deepEqual(disconnected, ['boost']);
    assert.equal(modal.state.phase, PHASES.scanning);
    assert.equal(modal.state.failureReason, null);
    modal.handleUpdatePeripheral();
    vm.emit('PERIPHERAL_REQUEST_ERROR', {extensionId: 'wedo2', reason: 'background failure'});
    assert.equal(modal.state.phase, PHASES.updatePeripheral);
});

test('the manual scanner subscribes before discovery and ignores another extension’s scan events', async t => {
    const ScanningStep = loadContainer('scanning-step');
    const {vm} = vmFixture();
    const scanner = new ScanningStep({
        vm,
        extensionId: 'boost',
        onStartScan: () => vm.scanForPeripheral('boost'),
        onStopScan: () => vm.disconnectPeripheral('boost')
    });
    let scans = 0;
    vm.scanForPeripheral = extensionId => {
        scans++;
        vm.emit('PERIPHERAL_LIST_UPDATE', {hub: {peripheralId: 'hub'}}, {extensionId});
    };
    scanner.componentDidMount();
    t.after(() => scanner.componentWillUnmount());
    assert.equal(scans, 0);
    await Promise.resolve();
    assert.equal(scans, 1);
    assert.deepEqual(scanner.state.peripheralList, [{peripheralId: 'hub'}]);
    vm.emit('PERIPHERAL_LIST_UPDATE', {other: {peripheralId: 'other'}}, {extensionId: 'wedo2'});
    vm.emit('PERIPHERAL_SCAN_TIMEOUT', {extensionId: 'wedo2'});
    assert.equal(scanner.state.scanning, true);
    assert.deepEqual(scanner.state.peripheralList, [{peripheralId: 'hub'}]);
    vm.emit('PERIPHERAL_SCAN_COMPLETE', {extensionId: 'wedo2', count: 1});
    assert.equal(scanner.state.scanning, true);
    vm.emit('PERIPHERAL_SCAN_COMPLETE', {extensionId: 'boost', count: 1});
    assert.equal(scanner.state.scanning, false);
    assert.deepEqual(scanner.state.peripheralList, [{peripheralId: 'hub'}]);
    const view = readGui('components/connection-modal/scanning-step.jsx');
    // gate-shapes-allow: the lazy part ends at the distinctive `) : props.scanning ? (`, which a nested ) cannot imitate.
    assert.match(view, /\{props\.peripheralList\.length > 0 \? \(\s*<div[^>]*peripheralTilePane[^>]*>[\s\S]*?\) : props\.scanning \? \(/);
    scanner.handleRefresh();
    assert.equal(scanner.state.scanning, true);
    assert.equal(scans, 2);
    assert.deepEqual(scanner.state.peripheralList, [{peripheralId: 'hub'}]);
    vm.emit('PERIPHERAL_SCAN_TIMEOUT', {extensionId: 'boost'});
    assert.equal(scanner.state.scanning, false);
    assert.deepEqual(scanner.state.peripheralList, []);
});

test('the auto scanner ignores unrelated devices and connects only once per scan', t => {
    const AutoScanningStep = loadContainer('auto-scanning-step');
    const {vm} = vmFixture();
    const selected = [];
    const scanner = new AutoScanningStep({
        vm,
        extensionId: 'boost',
        onConnecting: id => selected.push(id),
        onStartScan () {},
        onStopScan () {}
    });
    scanner.handleStartScan();
    t.after(() => scanner.componentWillUnmount());
    const list = id => ({[id]: {peripheralId: id}});
    vm.emit('PERIPHERAL_LIST_UPDATE', list('other'), {extensionId: 'wedo2'});
    vm.emit('PERIPHERAL_SCAN_TIMEOUT', {extensionId: 'wedo2'});
    assert.equal(scanner.state.phase, PHASES.pressbutton);
    vm.emit('PERIPHERAL_LIST_UPDATE', list('hub'), {extensionId: 'boost'});
    vm.emit('PERIPHERAL_LIST_UPDATE', list('another'), {extensionId: 'boost'});
    assert.deepEqual(selected, ['hub']);
});

test('the first synchronous scan failure reaches the mounted parent dialog', async t => {
    const ConnectionModal = loadContainer('connection-modal');
    const ScanningStep = loadContainer('scanning-step');
    const {vm} = vmFixture();
    const props = {vm, extensionId: 'boost'};
    const modal = new ConnectionModal(props);
    const scanner = new ScanningStep({
        ...props, onStartScan: modal.handleStartScan, onStopScan: modal.stopPendingAttempt
    });
    vm.scanForPeripheral = extensionId => {
        vm.emit('PERIPHERAL_REQUEST_ERROR', {extensionId, reason: 'Bluetooth permission denied'});
    };
    scanner.componentDidMount();
    modal.componentDidMount();
    t.after(() => scanner.componentWillUnmount());
    t.after(() => modal.componentWillUnmount());
    await Promise.resolve();
    assert.equal(modal.state.phase, PHASES.error);
    assert.equal(modal.state.failureReason, 'Bluetooth permission denied');
});

test('cancelling an auto scan closes its transport and permits a fresh attempt', t => {
    const ConnectionModal = loadContainer('connection-modal');
    const AutoScanningStep = loadContainer('auto-scanning-step');
    const {vm, disconnected} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'boost'});
    const scanner = new AutoScanningStep({
        ...modal.props,
        onStartScan: modal.handleStartScan,
        onStopScan: modal.stopPendingAttempt,
        onConnecting: modal.handleConnecting
    });
    let started = 0;
    vm.scanForPeripheral = () => { started++; };
    vm.connectPeripheral = () => assert.fail('an aborted scan cannot connect');
    modal.componentDidMount();
    t.after(() => scanner.componentWillUnmount());
    t.after(() => modal.componentWillUnmount());

    scanner.handleStartScan();
    scanner.handleStartScan();
    assert.equal(started, 1);
    scanner.handleRefresh();
    assert.equal(scanner.state.phase, PHASES.prescan);
    assert.deepEqual(disconnected, ['boost']);
    vm.emit('PERIPHERAL_LIST_UPDATE', {old: {peripheralId: 'old'}}, {extensionId: 'boost'});
    scanner.handleStartScan();
    assert.equal(started, 2);
    vm.emit('PERIPHERAL_SCAN_TIMEOUT', {extensionId: 'boost'});
    assert.equal(scanner.state.phase, PHASES.notfound);
    assert.deepEqual(disconnected, ['boost', 'boost']);
    scanner.handleRefresh();
    assert.deepEqual(disconnected, ['boost', 'boost']);
});

test('queued scan and connect callbacks cannot reopen a closed dialog', async () => {
    const ConnectionModal = loadContainer('connection-modal');
    const ScanningStep = loadContainer('scanning-step');
    const {vm, disconnected} = vmFixture();
    let closed = 0;
    vm.scanForPeripheral = () => assert.fail('a deferred scan cannot start after close');
    vm.connectPeripheral = () => assert.fail('a deferred connect cannot start after close');
    const modal = new ConnectionModal({vm, extensionId: 'boost', onCancel: () => closed++});
    const scanner = new ScanningStep({...modal.props, onStartScan: modal.handleStartScan});
    let connect;
    scanner.componentDidMount();
    modal.componentDidMount();
    modal.setState = (state, callback) => {
        Object.assign(modal.state, state);
        connect = callback;
    };
    modal.handleConnecting('hub');
    modal.handleCancel();
    connect();
    await Promise.resolve();
    scanner.componentWillUnmount();
    modal.componentWillUnmount();
    assert.equal(closed, 1);
    assert.deepEqual(disconnected, ['boost']);
});

test('a queued auto scan is retired on cancel or unmount before it starts', () => {
    const AutoScanningStep = loadContainer('auto-scanning-step');
    const {vm} = vmFixture();
    for (const retire of ['handleRefresh', 'componentWillUnmount']) {
        const scanner = new AutoScanningStep({
            vm,
            extensionId: 'boost',
            onStartScan: () => assert.fail('a retired scan cannot start'),
            onStopScan () {}
        });
        let start;
        scanner.setState = (state, callback) => {
            Object.assign(scanner.state, state);
            if (callback) start = callback;
        };
        scanner.handleStartScan();
        scanner[retire]();
        start();
        assert.equal(vm.listenerCount('PERIPHERAL_LIST_UPDATE'), 0);
    }
});

test('update, extension replacement, and modal unmount release the scan they own', () => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm, disconnected} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'microbit'});
    modal.componentDidMount();
    modal.handleStartScan();
    modal.handleUpdatePeripheral();
    assert.deepEqual(disconnected, ['microbit']);
    modal.handleScanning();
    modal.handleStartScan();
    const previous = modal.props;
    modal.props = {...previous, extensionId: 'boost'};
    modal.componentDidUpdate(previous);
    assert.deepEqual(disconnected, ['microbit', 'microbit']);
    modal.handleStartScan();
    modal.componentWillUnmount();
    assert.deepEqual(disconnected, ['microbit', 'microbit', 'boost']);
});

test('closing the modal preserves a connected hub and a scan failure is shown once', () => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm, connected, disconnected} = vmFixture();
    const props = {vm, extensionId: 'boost', onCancel () {}};
    const modal = new ConnectionModal(props);
    modal.componentDidMount();
    vm.scanForPeripheral = () => { throw new Error('Bluetooth permission denied'); };
    modal.handleStartScan();
    assert.equal(modal.state.phase, PHASES.error);
    assert.equal(modal.state.failureReason, 'Bluetooth permission denied');
    assert.deepEqual(disconnected, ['boost']);

    vm.scanForPeripheral = () => {};
    modal.handleScanning();
    modal.handleStartScan();
    modal.handleConnecting('hub');
    connected.add('boost');
    vm.emit('PERIPHERAL_CONNECTED', {extensionId: 'boost'});
    assert.equal(modal.state.phase, PHASES.connected);
    modal.handleCancel();
    modal.componentWillUnmount();
    assert.deepEqual(disconnected, ['boost']);
});

test('the dialog connects to the exact chooser selection from a list of candidates', t => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'boost'});
    const connections = [];
    vm.connectPeripheral = (...args) => connections.push(args);
    modal.componentDidMount();
    t.after(() => modal.componentWillUnmount());
    modal.handleStartScan();
    const devices = {first: {peripheralId: 'first'}, chosen: {peripheralId: 'chosen'}};
    vm.emit('USER_PICKED_PERIPHERAL', devices, {extensionId: 'boost', peripheralId: 'chosen'});
    assert.deepEqual(connections, [['boost', 'chosen']]);
    assert.equal(modal.state.phase, PHASES.connecting);
});

test('the chooser can return numeric zero and legacy single-device payloads', t => {
    const ConnectionModal = loadContainer('connection-modal');
    for (const [id, scope] of [[0, {extensionId: 'ev3', peripheralId: 0}], ['legacy', undefined]]) {
        const {vm} = vmFixture();
        const modal = new ConnectionModal({vm, extensionId: 'ev3'});
        const connections = [];
        vm.connectPeripheral = (...args) => connections.push(args);
        modal.componentDidMount();
        t.after(() => modal.componentWillUnmount());
        modal.handleStartScan();
        vm.emit('USER_PICKED_PERIPHERAL', {[id]: {peripheralId: id}}, scope);
        assert.deepEqual(connections, [['ev3', id]]);
    }
});

test('unrelated, ambiguous, and invalid chooser replies cannot start pairing', t => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'boost'});
    vm.connectPeripheral = () => assert.fail('invalid chooser result started pairing');
    modal.componentDidMount();
    t.after(() => modal.componentWillUnmount());
    modal.handleStartScan();
    const devices = {first: {peripheralId: 'first'}, second: {peripheralId: 'second'}};
    vm.emit('USER_PICKED_PERIPHERAL', devices, {extensionId: 'wedo2', peripheralId: 'second'});
    vm.emit('USER_PICKED_PERIPHERAL', devices);
    vm.emit('USER_PICKED_PERIPHERAL', devices, {extensionId: 'boost', peripheralId: 'missing'});
    vm.emit('USER_PICKED_PERIPHERAL', {empty: {}});
    assert.equal(modal.state.phase, PHASES.scanning);
});

test('late chooser replies are ignored before a scan, after cancel, and after unmount', () => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm, disconnected} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'boost', onCancel () {}});
    const pick = () => vm.emit('USER_PICKED_PERIPHERAL',
        {hub: {peripheralId: 'hub'}}, {extensionId: 'boost', peripheralId: 'hub'});
    vm.connectPeripheral = () => assert.fail('late chooser result started pairing');
    modal.componentDidMount();
    pick();
    modal.handleStartScan();
    modal.handleCancel();
    pick();
    modal.componentWillUnmount();
    pick();
    assert.equal(vm.listenerCount('USER_PICKED_PERIPHERAL'), 0);
    assert.deepEqual(disconnected, ['boost']);
});

test('a chooser reply and a tile click before React commits start only one connection', t => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'boost'});
    const connections = [];
    const queued = [];
    vm.connectPeripheral = (...args) => connections.push(args);
    modal.setState = (state, callback) => queued.push({state, callback});
    modal.componentDidMount();
    t.after(() => modal.componentWillUnmount());
    modal.handleStartScan();
    vm.emit('USER_PICKED_PERIPHERAL', {hub: {peripheralId: 'hub'}}, {extensionId: 'boost', peripheralId: 'hub'});
    modal.handleConnecting('other');
    assert.equal(queued.length, 1);
    Object.assign(modal.state, queued[0].state);
    queued[0].callback();
    assert.deepEqual(connections, [['boost', 'hub']]);
});

test('the dialog recovers when its connected hub disconnects and shows a later loss reason', t => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm, connected} = vmFixture();
    connected.add('boost');
    const modal = new ConnectionModal({vm, extensionId: 'boost'});
    modal.componentDidMount();
    t.after(() => modal.componentWillUnmount());
    vm.emit('PERIPHERAL_DISCONNECTED', {extensionId: 'boost'});
    assert.equal(modal.state.phase, PHASES.connected);
    connected.delete('boost');
    vm.emit('PERIPHERAL_DISCONNECTED', {extensionId: 'wedo2'});
    assert.equal(modal.state.phase, PHASES.connected);
    vm.emit('PERIPHERAL_DISCONNECTED', {extensionId: 'boost'});
    assert.equal(modal.state.phase, PHASES.error);
    vm.emit('PERIPHERAL_CONNECTION_LOST_ERROR', {extensionId: 'boost', reason: 'Hub moved out of range'});
    assert.equal(modal.state.failureReason, 'Hub moved out of range');
    modal.handleScanning();
    assert.equal(modal.state.phase, PHASES.scanning);
    assert.equal(modal.state.failureReason, null);
});

test('a disconnect while pairing can retire the active attempt for its own extension', t => {
    const ConnectionModal = loadContainer('connection-modal');
    const {vm, disconnected} = vmFixture();
    const modal = new ConnectionModal({vm, extensionId: 'boost'});
    modal.componentDidMount();
    t.after(() => modal.componentWillUnmount());
    vm.emit('PERIPHERAL_DISCONNECTED', {extensionId: 'boost'});
    assert.equal(modal.state.phase, PHASES.scanning);
    modal.handleConnecting('hub');
    vm.emit('PERIPHERAL_DISCONNECTED');
    vm.emit('PERIPHERAL_DISCONNECTED', {extensionId: 'wedo2'});
    assert.equal(modal.state.phase, PHASES.connecting);
    vm.emit('PERIPHERAL_DISCONNECTED', {extensionId: 'boost'});
    assert.equal(modal.state.phase, PHASES.error);
    modal.handleScanning();
    assert.deepEqual(disconnected, []);
});
