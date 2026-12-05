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
    return new Function('React', 'bindAll', 'PHASES', 'analytics', 'peripheralEventMatches', `
        return ${source.slice(start, end).trimStart()} };
    `)({Component}, (target, methods) => methods.forEach(method => {
        target[method] = target[method].bind(target);
    }), PHASES, {event () {}}, peripheralEventMatches);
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
    vm.on('PERIPHERAL_REQUEST_ERROR', (...args) => received.push(args));
    const complete = {...scope, count: 1};
    vm.on('PERIPHERAL_SCAN_COMPLETE', (...args) => received.push(args));
    vm.runtime.emit('PERIPHERAL_SCAN_COMPLETE', complete);
    vm.runtime.emit('PERIPHERAL_LIST_UPDATE', devices, scope);
    vm.runtime.emit('PERIPHERAL_REQUEST_ERROR', error);
    assert.deepEqual(received, [[complete], [devices, scope], [error]]);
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

test('a synchronous connect failure appears in the dialog and changing extensions retires the old scan', t => {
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
    const scanner = new ScanningStep({vm, extensionId: 'boost'});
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
    const scanner = new AutoScanningStep({vm, extensionId: 'boost', onConnecting: id => selected.push(id)});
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
    const scanner = new ScanningStep(props);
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
