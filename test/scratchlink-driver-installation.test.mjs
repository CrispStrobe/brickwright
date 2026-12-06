import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import test from 'node:test';
import {setImmediate as settle} from 'node:timers/promises';
import {quietConsole} from './helpers/quiet-console.mjs';

const repo = path.resolve(import.meta.dirname, '..');
const gui = process.env.BW_INTEGRATED_ROOT || path.join(repo, 'packages/scratch-gui');
const installedVm = path.join(gui, 'node_modules/scratch-vm');
const checkedInVm = path.join(repo, 'packages/scratch-vm');
const read = (root, file) => readFileSync(path.join(root, file), 'utf8');

test('Scratch Link driver installation uses the GUI-pinned Scratch VM', () => {
    const guiPackage = JSON.parse(read(repo, 'packages/scratch-gui/package.json'));
    const installedPackage = JSON.parse(read(installedVm, 'package.json'));
    assert.equal(installedPackage.name, 'scratch-vm');
    assert.equal(installedPackage.version, guiPackage.dependencies['scratch-vm']);
});

for (const [device, file] of [
    ['micro:bit driver', 'extensions/scratch3_microbit/index.js'],
    ['EV3 driver', 'extensions/scratch3_ev3/index.js'],
    ['BOOST driver', 'extensions/scratch3_boost/index.js'],
    ['WeDo 2.0 driver', 'extensions/scratch3_wedo2/index.js'],
    ['Go Direct driver', 'extensions/scratch3_gdx_for/index.js'],
    ['shared BLE client', 'io/ble.js'],
    ['shared Classic client', 'io/bt.js'],
    ['shared JSON-RPC client', 'util/jsonrpc.js'],
    ['shared WebSocket transport', 'util/scratch-link-websocket.js'],
    ['shared device lifecycle', 'util/scratch-link-device.js']
]) {
    test(`the integrated Scratch VM ships the checked-in ${device}`, () => {
        const source = `src/${file}`;
        // Report the driver path without dumping a full vendored source diff.
        const sameSource = read(installedVm, source) === read(checkedInVm, source);
        assert.ok(sameSource, `${source} differs after VM integration. Run scripts/apply-vm-overlay.mjs.`);
    });
}

class ScratchLinkPeer {
    sent = [];
    opened = false;

    setOnOpen(handler) { this.ready = handler; }
    setOnClose(handler) { this.onClose = handler; }
    setOnError() {}
    setHandleMessage(handler) { this.onMessage = handler; }
    open() { this.opened = true; }
    close() { this.opened = false; }

    sendMessage(frame) {
        assert.ok(this.opened, 'Scratch Link transport must be open before sending');
        this.sent.push(frame);
    }

    receive(frame) {
        this.onMessage({jsonrpc: '2.0', ...frame});
    }
}

const require = createRequire(import.meta.url);
const events = [
    'PERIPHERAL_LIST_UPDATE',
    'PERIPHERAL_SCAN_COMPLETE',
    'PERIPHERAL_SCAN_TIMEOUT',
    'USER_PICKED_PERIPHERAL',
    'PERIPHERAL_REQUEST_ERROR',
    'PERIPHERAL_CONNECTED',
    'PERIPHERAL_DISCONNECTED',
    'PERIPHERAL_CONNECTION_LOST_ERROR'
];

async function loadPeripheralFixture(t, extensionId) {
    t.after(quietConsole().restore);
    const VM = require(path.join(installedVm, 'src/index.js'));
    const hadWindow = 'window' in globalThis;
    if (!hadWindow) globalThis.window = globalThis;
    const vm = new VM();
    t.after(() => {
        vm.disconnectPeripheral(extensionId);
        vm.quit();
        if (!hadWindow) delete globalThis.window;
    });

    const peers = [];
    const observed = [];
    vm.configureScratchLinkSocketFactory(type => {
        const peer = new ScratchLinkPeer();
        peers.push({type, peer});
        return peer;
    });
    for (const event of events) vm.on(event, (...args) => observed.push([event, ...args]));

    await vm.extensionManager.loadExtensionURL(extensionId);
    assert.ok(vm.extensionManager.isExtensionLoaded(extensionId));
    return {vm, peers, observed};
}

for (const [extensionId, kind, discoveryFilter, startupMethods] of [
    ['microbit', 'BLE', {services: [0xf005]}, ['read']],
    ['boost', 'BLE', {services: ['00001623-1212-efde-1623-785feabcd123']}, ['startNotifications']],
    ['wedo2', 'BLE', {services: ['00001523-1212-efde-1523-785feabcd123']}, ['write', 'write', 'startNotifications']],
    ['gdxfor', 'BLE', {namePrefix: 'GDX-FOR'}, ['startNotifications']],
    ['ev3', 'BT', {majorDeviceClass: 8, minorDeviceClass: 1}, []]
]) {
    test(`the installed VM routes ${extensionId} discovery and pairing through Scratch Link`, async t => {
        const {vm, peers, observed} = await loadPeripheralFixture(t, extensionId);
        assert.equal(peers.length, 0, 'loading should wait for a scan before opening a transport');
        assert.equal(vm.getPeripheralIsConnected(extensionId), false);

        vm.scanForPeripheral(extensionId);
        assert.equal(peers.length, 1);
        const [{type, peer}] = peers;
        assert.equal(type, kind);
        assert.equal(peer.opened, true);
        peer.ready();

        const [discover] = peer.sent;
        assert.equal(discover.method, 'discover');
        const {scanId, filters, ...classicFilter} = discover.params;
        assert.ok(Number.isInteger(scanId));
        if (kind === 'BLE') {
            assert.partialDeepStrictEqual(filters, [discoveryFilter]);
        } else {
            assert.deepEqual(classicFilter, discoveryFilter);
        }
        peer.receive({id: discover.id, result: null});

        const advertisement = {peripheralId: 'device-1', name: 'Test device', scanId};
        peer.receive({method: 'didDiscoverPeripheral', params: {...advertisement, scanId: scanId + 1}});
        assert.deepEqual(observed, []);
        peer.receive({method: 'didDiscoverPeripheral', params: advertisement});
        peer.receive({method: 'discoverDidFinish', params: {scanId}});
        assert.deepEqual(observed.splice(0), [
            ['PERIPHERAL_LIST_UPDATE', {'device-1': advertisement}, {extensionId}],
            ['PERIPHERAL_SCAN_COMPLETE', {extensionId, count: 1}]
        ]);

        vm.connectPeripheral(extensionId, advertisement.peripheralId);
        const connect = peer.sent.at(-1);
        assert.equal(connect.method, 'connect');
        const connectionParams = {peripheralId: advertisement.peripheralId};
        if (kind === 'BT') connectionParams.pin = '1234';
        assert.deepEqual(connect.params, connectionParams);
        peer.receive({id: connect.id, error: {code: -32500, message: 'Pairing declined'}});
        await settle();
        assert.equal(peer.opened, true);
        assert.equal(vm.getPeripheralIsConnected(extensionId), false);
        assert.deepEqual(observed.splice(0), [
            ['PERIPHERAL_REQUEST_ERROR', {extensionId, message: 'Scratch lost connection to', reason: 'Pairing declined'}]
        ]);

        vm.disconnectPeripheral(extensionId);
        assert.equal(peer.opened, false);
        peer.receive({method: 'didDiscoverPeripheral', params: advertisement});
        assert.deepEqual(observed, [['PERIPHERAL_DISCONNECTED', {extensionId}]]);
    });

    test(`the installed VM reconnects ${extensionId} after losing its Scratch Link connection`, async t => {
        t.mock.timers.enable({apis: ['setTimeout', 'setInterval']});
        const {vm, peers, observed} = await loadPeripheralFixture(t, extensionId);
        const pair = async peripheralId => {
            vm.scanForPeripheral(extensionId);
            const {peer} = peers.at(-1);
            peer.ready();
            const [discover] = peer.sent;
            assert.equal(discover.method, 'discover');
            peer.receive({id: discover.id, result: null});
            peer.receive({method: 'didDiscoverPeripheral', params: {peripheralId, scanId: discover.params.scanId}});
            vm.connectPeripheral(extensionId, peripheralId);
            const connect = peer.sent.at(-1);
            assert.equal(connect.method, 'connect');
            assert.equal(connect.params.peripheralId, peripheralId);
            assert.equal(vm.getPeripheralIsConnected(extensionId), false);
            peer.receive({id: connect.id, result: null});
            await settle();
            assert.equal(vm.getPeripheralIsConnected(extensionId), true);
            assert.deepEqual(observed.splice(0), [
                ['PERIPHERAL_LIST_UPDATE', {[peripheralId]: {peripheralId, scanId: discover.params.scanId}}, {extensionId}],
                ['PERIPHERAL_CONNECTED', {extensionId}]
            ]);
            assert.deepEqual(peer.sent.slice(2).map(frame => frame.method), startupMethods);
            return peer;
        };

        // Hold startup replies in flight so transport loss also exercises their cancellation.
        const first = await pair('first-device');
        first.onClose({reason: 'Peer went offline'});
        await settle();
        assert.equal(first.opened, false);
        assert.equal(vm.getPeripheralIsConnected(extensionId), false);
        assert.deepEqual(observed.splice(0), [
            ['PERIPHERAL_DISCONNECTED', {extensionId}],
            ['PERIPHERAL_CONNECTION_LOST_ERROR', {
                extensionId, message: 'Scratch lost connection to', reason: 'Peer went offline'
            }]
        ]);

        const replacement = await pair('replacement-device');
        assert.notEqual(first, replacement);
        for (const frame of first.sent) first.receive({id: frame.id, result: null});
        first.onClose({reason: 'Duplicate close from the old peer'});
        await settle();
        assert.equal(vm.getPeripheralIsConnected(extensionId), true);
        assert.deepEqual(observed, []);

        vm.disconnectPeripheral(extensionId);
        await settle();
        assert.equal(replacement.opened, false);
        assert.equal(vm.getPeripheralIsConnected(extensionId), false);
        assert.deepEqual(observed, [['PERIPHERAL_DISCONNECTED', {extensionId}]]);
    });
}

async function loadScanFixture(t, extensionId = 'microbit') {
    t.mock.timers.enable({apis: ['setTimeout', 'setInterval']});
    const {vm, peers, observed} = await loadPeripheralFixture(t, extensionId);
    const startScan = () => {
        vm.scanForPeripheral(extensionId);
        const {peer} = peers.at(-1);
        peer.ready();
        const [request] = peer.sent;
        assert.equal(request.method, 'discover');
        const {scanId} = request.params;
        const notify = (method, params) => peer.receive({method, params: {...params, scanId}});
        return {peer, request, notify, scanId};
    };
    return {vm, observed, startScan, scope: {extensionId}};
}

test('the installed VM times out a silent BLE scan and ignores a late discovery reply', async t => {
    const {observed, startScan, scope} = await loadScanFixture(t);
    const {peer, request, notify} = startScan();
    t.mock.timers.tick(14999);
    assert.deepEqual(observed, []);
    t.mock.timers.tick(1);
    assert.deepEqual(observed.splice(0), [['PERIPHERAL_SCAN_TIMEOUT', scope]]);

    peer.receive({id: request.id, error: {code: -32000, message: 'Late failure'}});
    notify('didDiscoverPeripheral', {peripheralId: 'late'});
    notify('discoverDidFinish');
    await settle();
    assert.deepEqual(observed, []);
});

test('the installed VM immediately reports an empty completed Classic scan', async t => {
    const {observed, startScan, scope} = await loadScanFixture(t, 'ev3');
    const {peer, request, notify} = startScan();
    peer.receive({id: request.id, result: null});
    notify('discoverDidFinish');
    assert.deepEqual(observed.splice(0), [['PERIPHERAL_SCAN_TIMEOUT', scope]]);
    t.mock.timers.tick(15000);
    assert.deepEqual(observed, []);
});

test('the installed VM scopes a native chooser cancellation even after showing a candidate', async t => {
    const {observed, startScan, scope} = await loadScanFixture(t, 'wedo2');
    const {peer, request, notify, scanId} = startScan();
    peer.receive({id: request.id, result: null});
    notify('didDiscoverPeripheral', {peripheralId: 'candidate'});
    assert.deepEqual(observed.splice(0), [
        ['PERIPHERAL_LIST_UPDATE', {candidate: {peripheralId: 'candidate', scanId}}, scope]
    ]);

    notify('userDidNotPickPeripheral');
    assert.deepEqual(observed.splice(0), [['PERIPHERAL_SCAN_TIMEOUT', scope]]);
    notify('userDidPickPeripheral', {peripheralId: 'candidate'});
    t.mock.timers.tick(15000);
    assert.deepEqual(observed, []);
});

test('the installed VM forwards the native chooser selection alongside competing devices', async t => {
    const {observed, startScan, scope} = await loadScanFixture(t, 'boost');
    const {peer, request, notify, scanId} = startScan();
    peer.receive({id: request.id, result: null});
    notify('didDiscoverPeripheral', {peripheralId: 'other'});
    assert.deepEqual(observed.splice(0), [
        ['PERIPHERAL_LIST_UPDATE', {other: {peripheralId: 'other', scanId}}, scope]
    ]);

    notify('userDidPickPeripheral', {peripheralId: 'chosen', name: 'Selected hub'});
    assert.deepEqual(observed.splice(0), [
        ['USER_PICKED_PERIPHERAL', {
            other: {peripheralId: 'other', scanId},
            chosen: {peripheralId: 'chosen', name: 'Selected hub', scanId}
        }, {...scope, peripheralId: 'chosen'}]
    ]);
    notify('discoverDidFinish');
    t.mock.timers.tick(15000);
    assert.deepEqual(observed, []);
});

test('the installed VM ignores a cancelled scan while a fresh scan is active', async t => {
    const {vm, observed, startScan, scope} = await loadScanFixture(t, 'gdxfor');
    const abandoned = startScan();
    vm.disconnectPeripheral(scope.extensionId);
    assert.equal(abandoned.peer.opened, false);
    assert.deepEqual(observed.splice(0), [['PERIPHERAL_DISCONNECTED', scope]]);

    const replacement = startScan();
    assert.notEqual(abandoned.peer, replacement.peer);
    abandoned.notify('userDidPickPeripheral', {peripheralId: 'outdated'});
    abandoned.peer.receive({id: abandoned.request.id, error: {code: -32000, message: 'Old request'}});
    replacement.peer.receive({id: replacement.request.id, result: null});
    replacement.notify('didDiscoverPeripheral', {peripheralId: 'current'});
    replacement.notify('discoverDidFinish');
    await settle();
    assert.deepEqual(observed, [
        ['PERIPHERAL_LIST_UPDATE', {current: {peripheralId: 'current', scanId: replacement.scanId}}, scope],
        ['PERIPHERAL_SCAN_COMPLETE', {...scope, count: 1}]
    ]);
});

test('the installed VM reports a discovery failure once and allows a fresh scan', async t => {
    const {observed, startScan, scope} = await loadScanFixture(t);
    const failed = startScan();
    failed.notify('discoverDidFail', {message: 'Adapter is powered off'});
    assert.deepEqual(observed.splice(0), [
        ['PERIPHERAL_REQUEST_ERROR', {...scope, message: 'Scratch lost connection to', reason: 'Adapter is powered off'}]
    ]);
    failed.peer.receive({id: failed.request.id, error: {code: -32000, message: 'Duplicate failure'}});
    failed.notify('discoverDidFinish');
    t.mock.timers.tick(15000);
    await settle();
    assert.deepEqual(observed, []);

    const replacement = startScan();
    assert.deepEqual(observed.splice(0), [['PERIPHERAL_DISCONNECTED', scope]]);
    replacement.peer.receive({id: replacement.request.id, result: null});
    replacement.notify('discoverDidFinish');
    assert.deepEqual(observed, [['PERIPHERAL_SCAN_TIMEOUT', scope]]);
});

for (const extensionId of ['microbit', 'ev3']) {
    for (const phase of ['scanning', 'pairing', 'connected']) {
        test(`the installed VM reports a carrier error for ${extensionId} while ${phase}`, async t => {
            const {vm, observed, startScan, scope} = await loadScanFixture(t, extensionId);
            const {peer, request, notify} = startScan();
            let pending = request;
            if (phase !== 'scanning') {
                peer.receive({id: request.id, result: null});
                vm.connectPeripheral(extensionId, 'hub');
                pending = peer.sent.at(-1);
                assert.equal(pending.method, 'connect');
            }
            if (phase === 'connected') {
                peer.receive({id: pending.id, result: null});
                await settle();
                assert.deepEqual(observed.splice(0), [['PERIPHERAL_CONNECTED', scope]]);
            }

            // Only a valid, uncorrelated Application Error is scoped to the whole carrier.
            peer.receive({id: null, error: {code: -32700, message: 'Parse error'}});
            peer.receive({id: -1, error: {code: -32500, message: 'Unmatched request'}});
            peer.receive({id: null, result: null, error: {code: -32500, message: 'Malformed reply'}});
            assert.equal(peer.opened, true);
            assert.equal(vm.getPeripheralIsConnected(extensionId), phase === 'connected');
            assert.deepEqual(observed, []);

            const reason = 'Bluetooth adapter stopped';
            const error = phase === 'pairing' ?
                {code: -32500, message: reason, data: {state: 'poweredOff'}} :
                {code: -32500, message: 'Application Error', data: reason};
            peer.receive({id: null, error});
            assert.equal(peer.opened, false);
            peer.receive({id: pending.id, result: null});
            notify('didDiscoverPeripheral', {peripheralId: 'stale'});
            peer.onClose({reason: 'Duplicate close from carrier'});
            t.mock.timers.tick(30000);
            await settle();

            assert.equal(peer.opened, false);
            assert.equal(vm.getPeripheralIsConnected(extensionId), false);
            const details = {...scope, message: 'Scratch lost connection to', reason};
            assert.deepEqual(observed, phase === 'connected' ? [
                ['PERIPHERAL_DISCONNECTED', scope],
                ['PERIPHERAL_CONNECTION_LOST_ERROR', details]
            ] : [['PERIPHERAL_REQUEST_ERROR', details]]);
        });
    }
}
