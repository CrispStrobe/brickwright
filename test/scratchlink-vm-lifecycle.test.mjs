import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {quietConsole} from './helpers/quiet-console.mjs';

// The stock BOOST extension logs its old-firmware port mapping with console.log;
// raw stdout corrupts the test runner's transport (see the helper).
quietConsole();
const require = createRequire(import.meta.url);
const BLE = require('../overlay/scratch-vm/src/io/ble.js');
const BT = require('../overlay/scratch-vm/src/io/bt.js');
const JSONRPC = require('../overlay/scratch-vm/src/util/jsonrpc.js');
const ScratchLinkWebSocket = require('../overlay/scratch-vm/src/util/scratch-link-websocket.js');

const flush = () => new Promise(resolve => setImmediate(resolve));

function transportFixture (t) {
    const sockets = [];
    const oldWebSocket = globalThis.WebSocket;
    const oldWindow = globalThis.window;
    class Socket {
        readyState = 0;
        sent = [];
        closeCount = 0;

        constructor (url) {
            this.url = url;
            sockets.push(this);
        }

        open () {
            this.readyState = 1;
            this.onopen?.({type: 'open'});
        }

        send (text) {
            if (this.readyState !== 1) throw new Error('test WebSocket is closed');
            this.sent.push(JSON.parse(text));
        }

        receive (message) {
            this.onmessage?.({data: JSON.stringify({jsonrpc: '2.0', ...message})});
        }

        drop (reason) {
            this.readyState = 3;
            this.onerror?.({type: 'error'});
            this.onclose?.({code: 1011, reason});
        }

        close () {
            if (this.readyState === 3) return;
            this.readyState = 3;
            this.closeCount++;
            this.onclose?.({code: 1000, reason: 'closed'});
        }
    }

    globalThis.WebSocket = Socket;
    globalThis.window = {setTimeout, clearTimeout};
    t.after(() => {
        globalThis.WebSocket = oldWebSocket;
        globalThis.window = oldWindow;
    });
    return {sockets, Socket};
}

function deviceFixture (t, Device) {
    const {sockets} = transportFixture(t);
    const events = [];
    let connected = 0;
    let resets = 0;
    let transport;
    const runtime = {
        constructor: {
            PERIPHERAL_CONNECTED: 'connected',
            PERIPHERAL_DISCONNECTED: 'disconnected',
            PERIPHERAL_CONNECTION_LOST_ERROR: 'lost',
            PERIPHERAL_REQUEST_ERROR: 'error',
            PERIPHERAL_SCAN_TIMEOUT: 'scan timeout',
            PERIPHERAL_SCAN_COMPLETE: 'scan complete',
            PERIPHERAL_LIST_UPDATE: 'list',
            USER_PICKED_PERIPHERAL: 'picked'
        },
        getScratchLinkSocket: type => {
            transport = new ScratchLinkWebSocket(type);
            return transport;
        },
        emit: (name, data, scope) => events.push(scope ? {name, data, scope} : {name, data})
    };
    const device = new Device(runtime, 'test-extension', {filters: []}, () => connected++, () => resets++);
    const clock = globalThis.window;
    t.after(() => {
        const previous = globalThis.window;
        globalThis.window = clock;
        try {
            device.disconnect();
        } finally {
            globalThis.window = previous;
        }
    });
    return {device, transport, sockets, events, counts: () => ({connected, resets})};
}

function deviceTimers (t, clock = window) {
    const timers = new Map();
    let nextId = 0;
    t.mock.method(clock, 'setTimeout', (callback, delay) => {
        const id = ++nextId;
        timers.set(id, {
            delay,
            callback: () => {
                timers.delete(id);
                callback();
            }
        });
        return id;
    });
    t.mock.method(clock, 'clearTimeout', id => timers.delete(id));
    return timers;
}

test('a synchronous RPC send failure rejects and clears its request and deadline', async t => {
    const timers = deviceTimers(t, globalThis);
    const rpc = new JSONRPC();
    rpc._sendMessage = () => { throw new Error('send failed'); };
    await assert.rejects(rpc.sendRemoteRequest('first', {}, 30000), /send failed/);
    assert.equal(rpc._openRequests.size, 0);
    assert.equal(timers.size, 0);
    rpc._handleMessage({jsonrpc: '2.0', id: 0, result: 'late'});
    rpc._sendMessage = request => rpc._handleMessage({jsonrpc: '2.0', id: request.id, result: 42});
    assert.equal(await rpc.sendRemoteRequest('second', {}, 30000), 42);
    assert.equal(timers.size, 0);
});

test('RPC replies clear their own deadlines and keep the peer error details', async t => {
    const timers = deviceTimers(t, globalThis);
    const rpc = new JSONRPC();
    rpc._sendMessage = () => {};
    const sent = rpc.sendRemoteRequest('write', {}, 30000);
    const refused = assert.rejects(rpc.sendRemoteRequest('read', {}, 30000), error => error.data === 'Link is busy');
    const [{callback: oldDeadline}] = timers.values();
    rpc._handleMessage({jsonrpc: '2.0', id: 0, result: 42});
    assert.equal(await sent, 42);
    assert.equal(timers.size, 1);
    oldDeadline();
    rpc._handleMessage({jsonrpc: '2.0', id: 1, error: {code: -32000, message: 'busy', data: 'Link is busy'}});
    await refused;
    assert.equal(timers.size, 0);
    assert.equal(rpc._openRequests.size, 0);
});

test('a late peer request result never sends a reply on a different RPC session', async () => {
    const rpc = new JSONRPC();
    let settle;
    rpc.didReceiveCall = () => new Promise(resolve => { settle = resolve; });
    rpc._sendMessage = () => assert.fail('stale peer reply');
    rpc._handleMessage({jsonrpc: '2.0', id: 8, method: 'peer'});
    rpc._rejectOpenRequests(new Error('closed'));
    settle(42);
    await flush();
});

test('closing an opening Scratch Link socket cancels both candidates and ignores old events', t => {
    const {sockets} = transportFixture(t);
    const transport = new ScratchLinkWebSocket('BLE');
    let opens = 0;
    let failures = 0;
    transport.setOnOpen(() => opens++);
    transport.setOnClose(() => failures++);
    transport.setOnError(() => failures++);
    transport.setHandleMessage(() => assert.fail('stale message'));
    t.after(() => transport.close());
    transport.open();
    const [old, legacy] = sockets;
    const staleOpen = old.onopen;
    const staleClose = legacy.onclose;
    transport.close();
    transport.close();
    assert.equal(old.closeCount, 1);
    assert.equal(legacy.closeCount, 1);
    transport.open();
    staleOpen();
    staleClose({reason: 'old failure'});
    sockets[3].open();
    assert.equal(opens, 1);
    assert.equal(failures, 0);
    assert.equal(sockets[2].closeCount, 1);
    assert.equal(transport.isOpen(), true);
});

test('a timeout closes both candidates and reports one error', async t => {
    const {sockets} = transportFixture(t);
    const transport = new ScratchLinkWebSocket('BT');
    const errors = [];
    transport.setOnOpen(() => assert.fail('unexpected open'));
    transport.setOnClose(() => assert.fail('unexpected close'));
    transport.setOnError(error => errors.push(error));
    transport.setHandleMessage(() => assert.fail('unexpected message'));
    t.after(() => transport.close());
    const schedule = globalThis.setTimeout;
    let timeout;
    t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
        if (delay === 15000) timeout = callback;
        return schedule(callback, delay, ...args);
    });
    transport.open();
    timeout();
    await flush();
    assert.equal(errors.length, 1);
    assert.match(errors[0].reason, /did not connect/);
    assert.deepEqual(sockets.map(socket => socket.closeCount), [1, 1]);
    assert.throws(() => transport.sendMessage({}), /connection is closed/);
});

test('the legacy endpoint can still win when the local constructor fails', t => {
    const {sockets, Socket} = transportFixture(t);
    globalThis.WebSocket = class extends Socket {
        constructor (url) {
            if (url.startsWith('ws:')) throw new Error('local socket blocked');
            super(url);
        }
    };
    const transport = new ScratchLinkWebSocket('BLE');
    let opened = false;
    transport.setOnOpen(() => { opened = true; });
    transport.setOnError(() => assert.fail('legacy socket is available'));
    transport.setOnClose(() => {});
    transport.setHandleMessage(() => {});
    t.after(() => transport.close());
    transport.open();
    sockets[0].open();
    assert.equal(opened, true);
    assert.equal(transport.isOpen(), true);
});

for (const Device of [BLE, BT]) {
    test(`${Device.name} settles pending RPCs once and preserves the close reason`, async t => {
        const {device, sockets, events, counts} = deviceFixture(t, Device);
        const socket = sockets[0];
        socket.open();
        socket.receive({id: 0, result: null});
        device.connectPeripheral('hub');
        socket.receive({id: 1, result: null});
        await flush();
        const method = Device === BLE ? 'write' : 'send';
        const requests = [
            assert.rejects(device.sendRemoteRequest(method, {}), /hub went away/),
            assert.rejects(device.sendRemoteRequest(method, {}), /hub went away/)
        ];
        socket.drop('hub went away');
        await Promise.all(requests);
        assert.equal(device.isConnected(), false);
        assert.equal(device._openRequests.size, 0);
        assert.deepEqual(counts(), {connected: 1, resets: 1});
        assert.deepEqual(events.map(event => event.name), ['connected', 'disconnected', 'lost']);
        assert.equal(events.at(-1).data.reason, 'hub went away');
    });

    test(`${Device.name} ignores a connect reply followed immediately by transport close`, async t => {
        const {device, sockets, events, counts} = deviceFixture(t, Device);
        const socket = sockets[0];
        socket.open();
        device.connectPeripheral('hub');
        socket.receive({id: 1, result: null});
        socket.drop('closed while connecting');
        await flush();
        assert.equal(device.isConnected(), false);
        assert.equal(device._openRequests.size, 0);
        assert.deepEqual(counts(), {connected: 0, resets: 0});
        assert.deepEqual(events.map(event => event.name), ['error']);
        assert.equal(events[0].data.reason, 'closed while connecting');
    });

    test(`${Device.name} closes a stalled pairing attempt and rejects its pending requests`, async t => {
        const {device, sockets, events, counts} = deviceFixture(t, Device);
        const timers = deviceTimers(t);
        const socket = sockets[0];
        socket.open();
        socket.receive({id: 0, result: null});
        const receiveLate = socket.onmessage;
        const pin = '1234';
        device.connectPeripheral('hub', pin);
        const request = socket.sent.at(-1);
        assert.equal(request.method, 'connect');
        assert.deepEqual(request.params, Device === BT ? {peripheralId: 'hub', pin} : {peripheralId: 'hub'});
        const pending = assert.rejects(device.sendRemoteRequest('read', {}), /Bluetooth connection timed out/);
        const [{callback, delay}] = timers.values();
        assert.equal(delay, 30_000);
        callback();
        await pending;
        receiveLate({data: JSON.stringify({jsonrpc: '2.0', id: request.id, result: null})});
        await flush();
        assert.equal(device.isConnected(), false);
        assert.deepEqual(counts(), {connected: 0, resets: 0});
        assert.equal(socket.closeCount, 1);
        assert.equal(timers.size, 0);
        assert.equal(device._openRequests.size, 0);
        assert.deepEqual(events, [{
            name: 'error',
            data: {
                message: 'Scratch lost connection to',
                extensionId: 'test-extension',
                reason: 'Bluetooth connection timed out'
            }
        }]);
    });

    test(`${Device.name} keeps a peer refusal and permits retry with a new deadline`, async t => {
        const {device, sockets, events, counts} = deviceFixture(t, Device);
        const timers = deviceTimers(t);
        const socket = sockets[0];
        socket.open();
        socket.receive({id: 0, result: null});
        device.connectPeripheral('unavailable');
        device.connectPeripheral('duplicate');
        assert.equal(socket.sent.length, 2);
        const [{callback: oldDeadline}] = timers.values();
        socket.receive({id: 1, error: {code: -32000, message: 'Connection failed', data: 'Hub is out of range'}});
        await flush();
        assert.deepEqual(events.map(event => event.data.reason), ['Hub is out of range']);
        assert.equal(timers.size, 0);
        device.connectPeripheral('available');
        const [{callback: retryDeadline}] = timers.values();
        oldDeadline();
        assert.equal(socket.closeCount, 0);
        socket.receive({id: 2, result: null});
        await flush();
        retryDeadline();
        device.connectPeripheral('duplicate');
        assert.equal(socket.sent.length, 3);
        assert.equal(device.isConnected(), true);
        assert.deepEqual(counts(), {connected: 1, resets: 0});
        assert.deepEqual(events.map(event => event.name), ['error', 'connected']);
        assert.equal(timers.size, 0);
    });

    test(`${Device.name} clears a pairing deadline on cancellation`, async t => {
        const {device, sockets, events, counts} = deviceFixture(t, Device);
        const timers = deviceTimers(t);
        const socket = sockets[0];
        socket.open();
        socket.receive({id: 0, result: null});
        device.connectPeripheral('hub');
        const [{callback}] = timers.values();
        device.disconnect();
        callback();
        await flush();
        assert.equal(timers.size, 0);
        assert.equal(device._openRequests.size, 0);
        assert.equal(socket.closeCount, 1);
        assert.deepEqual(counts(), {connected: 0, resets: 0});
        assert.deepEqual(events.map(event => event.name), ['disconnected']);
    });

    test(`${Device.name} keeps selectable hubs after scoped discovery finishes`, async t => {
        const {device, sockets, events} = deviceFixture(t, Device);
        const socket = sockets[0];
        socket.open();
        const {id, params: {scanId}} = socket.sent[0];
        socket.receive({id, result: null});
        const peer = (method, params) => socket.receive({method, params: {scanId, ...params}});
        peer('didDiscoverPeripheral', {scanId: scanId + 1, peripheralId: 'stale'});
        peer('didDiscoverPeripheral', {peripheralId: 'hub', name: 'Hub', rssi: -70});
        peer('didUpdatePeripheral', {peripheralId: 'hub', rssi: -50});
        peer('didUpdatePeripheral', {peripheralId: 'unknown', rssi: -40});
        peer('didDiscoverPeripheral', {peripheralId: 'gone', name: 'Gone'});
        peer('didLosePeripheral', {peripheralId: 'gone'});
        peer('discoverDidFinish', {scanId: scanId + 1});
        assert.deepEqual(events.map(event => event.name), ['list', 'list', 'list', 'list']);
        assert.deepEqual(events[0].data.hub, {peripheralId: 'hub', name: 'Hub', rssi: -70, scanId});
        assert.deepEqual(events.at(-1), {
            name: 'list',
            data: {hub: {peripheralId: 'hub', name: 'Hub', rssi: -50, scanId}},
            scope: {extensionId: 'test-extension'}
        });
        peer('discoverDidFinish');
        peer('discoverDidFinish');
        peer('didLosePeripheral', {peripheralId: 'hub'});
        assert.deepEqual(events.slice(4), [
            {name: 'scan complete', data: {extensionId: 'test-extension', count: 1}}
        ]);
        assert.equal(device._scan, null);

        device.connectPeripheral('hub');
        const connect = socket.sent.at(-1);
        assert.equal(connect.method, 'connect');
        assert.equal(connect.params.peripheralId, 'hub');
        socket.receive({id: connect.id, result: null});
        await flush();
        assert.equal(device.isConnected(), true);
    });

    test(`${Device.name} reports scan failure once and ignores the legacy cancellation that follows`, async t => {
        const {device, sockets, events} = deviceFixture(t, Device);
        const socket = sockets[0];
        socket.open();
        const {params: {scanId}} = socket.sent[0];
        socket.receive({method: 'discoverDidFail', params: {scanId, message: 'Bluetooth permission denied'}});
        socket.receive({method: 'userDidNotPickPeripheral', params: {scanId}});
        await flush();
        assert.equal(device._openRequests.size, 0);
        assert.deepEqual(events, [{
            name: 'error',
            data: {
                message: 'Scratch lost connection to',
                extensionId: 'test-extension',
                reason: 'Bluetooth permission denied'
            }
        }]);
    });

    test(`${Device.name} closes empty and legacy scans and ignores results from an earlier scan`, t => {
        const {device, sockets, events} = deviceFixture(t, Device);
        const socket = sockets[0];
        const timeouts = [];
        t.mock.method(window, 'setTimeout', callback => timeouts.push(callback));
        t.mock.method(window, 'clearTimeout', () => {});
        const openScan = () => {
            const {id, params: {scanId}} = socket.sent.at(-1);
            socket.receive({id, result: null});
            return scanId;
        };
        socket.open();
        const first = openScan();
        device.requestPeripheral();
        const second = openScan();
        assert.notEqual(first, second);
        timeouts[0]();
        socket.receive({method: 'didDiscoverPeripheral', params: {scanId: first, peripheralId: 'old'}});
        assert.deepEqual(events, []);
        socket.receive({method: 'discoverDidFinish', params: {scanId: second}});
        timeouts[1]();
        assert.deepEqual(events, [{name: 'scan timeout', data: {extensionId: 'test-extension'}}]);

        device.requestPeripheral();
        openScan();
        socket.receive({method: 'didDiscoverPeripheral', params: {peripheralId: 'legacy'}});
        timeouts[2]();
        assert.deepEqual(events.at(-1), {name: 'scan complete', data: {extensionId: 'test-extension', count: 1}});

        device.requestPeripheral();
        openScan();
        socket.receive({method: 'didDiscoverPeripheral', params: {peripheralId: 'other'}});
        socket.receive({method: 'userDidPickPeripheral', params: {peripheralId: 0}});
        timeouts[3]();
        assert.deepEqual(events.at(-1), {
            name: 'picked',
            data: {other: {peripheralId: 'other'}, 0: {peripheralId: 0}},
            scope: {extensionId: 'test-extension', peripheralId: 0}
        });
    });

    test(`${Device.name} retires an unanswered scan on refresh without aborting other requests`, async t => {
        const {device, sockets, events} = deviceFixture(t, Device);
        const socket = sockets[0];
        socket.open();
        const old = socket.sent[0];
        const concurrent = device.sendRemoteRequest('getVersion', {});
        const version = socket.sent.at(-1);
        device.requestPeripheral();
        const fresh = socket.sent.at(-1);
        assert.notEqual(fresh.params.scanId, old.params.scanId);
        assert.deepEqual([...device._openRequests.keys()], [version.id, fresh.id]);
        socket.receive({id: old.id, error: {message: 'Late failure'}});
        socket.receive({method: 'discoverDidFinish', params: {scanId: old.params.scanId}});
        await flush();
        assert.deepEqual(events, []);
        socket.receive({id: version.id, result: 42});
        assert.equal(await concurrent, 42);

        socket.receive({id: fresh.id, error: {message: 'Discovery unavailable'}});
        await flush();
        assert.equal(device._openRequests.size, 0);
        assert.deepEqual(events.map(event => [event.name, event.data.reason]), [['error', 'Discovery unavailable']]);
    });

    test(`${Device.name} can still connect after an unanswered discovery falls back to completion`, async t => {
        const {device, sockets, events} = deviceFixture(t, Device);
        const socket = sockets[0];
        const timers = deviceTimers(t);
        socket.open();
        const discover = socket.sent[0];
        socket.receive({method: 'didDiscoverPeripheral', params: {peripheralId: 'hub'}});
        const [{callback: finish, delay}] = timers.values();
        assert.equal(delay, 15_000);
        finish();
        assert.deepEqual(events.at(-1), {name: 'scan complete', data: {extensionId: 'test-extension', count: 1}});
        assert.equal(device._openRequests.size, 0);
        device.connectPeripheral('hub');
        const connect = socket.sent.at(-1);
        socket.receive({id: discover.id, error: {message: 'Late failure'}});
        socket.receive({id: connect.id, result: null});
        await flush();
        assert.equal(device.isConnected(), true);
        assert.deepEqual(events.map(event => event.name), ['list', 'scan complete', 'connected']);
        assert.equal(socket.closeCount, 0);
        assert.equal(device._openRequests.size, 0);
    });

    test(`${Device.name} settles discovery when the transport finishes it during send`, async t => {
        const {device, sockets, events} = deviceFixture(t, Device);
        const socket = sockets[0];
        const send = socket.send.bind(socket);
        socket.send = text => {
            send(text);
            const {method, params} = JSON.parse(text);
            if (method === 'discover') {
                socket.receive({method: 'userDidPickPeripheral', params: {scanId: params.scanId, peripheralId: 'hub'}});
                device.connectPeripheral('hub');
            }
        };
        socket.open();
        const [discover, connect] = socket.sent;
        assert.equal(discover.method, 'discover');
        assert.equal(connect.method, 'connect');
        assert.deepEqual([...device._openRequests.keys()], [connect.id]);
        socket.receive({id: connect.id, result: null});
        await flush();
        assert.deepEqual(events.map(event => event.name), ['picked', 'connected']);
        assert.equal(device._openRequests.size, 0);
    });

    test(`${Device.name} manual cancellation abandons pending discovery without an error event`, async t => {
        const {device, sockets, events} = deviceFixture(t, Device);
        const socket = sockets[0];
        socket.open();
        const lateReply = socket.onmessage;
        const request = assert.rejects(device.sendRemoteRequest('read', {}), /disconnected/);
        device.disconnect();
        lateReply({data: JSON.stringify({jsonrpc: '2.0', id: 1, result: 42})});
        await request;
        await flush();
        assert.equal(device._openRequests.size, 0);
        assert.equal(device._scan, null);
        assert.deepEqual(events.map(event => event.name), ['disconnected']);
    });
}

for (const [Device, method, operation] of [
    [BLE, 'startNotifications', (device, id) => device.startNotifications('service', id)],
    [BLE, 'read', device => device.read('service', 'characteristic')],
    [BLE, 'write', device => device.write('service', 'characteristic', 'payload')],
    [BT, 'send', device => device.sendMessage({message: 'payload'})]
]) {
    test(`${Device.name} ${method} releases a stalled connection and settles concurrent operations`, async t => {
        const {device, sockets, events, counts} = deviceFixture(t, Device);
        const socket = sockets[0];
        socket.open();
        socket.receive({id: 0, result: null});
        device.connectPeripheral('hub');
        socket.receive({id: 1, result: null});
        await flush();
        const timers = deviceTimers(t, globalThis);
        const first = operation(device, 'first');
        const firstRequest = socket.sent.at(-1);
        assert.equal(firstRequest.method, method);
        const second = operation(device, 'second');
        const secondRequest = socket.sent.at(-1);
        assert.notEqual(firstRequest.id, secondRequest.id);
        const [{callback: expire, delay}, {callback: later}] = timers.values();
        assert.equal(delay, 30_000);
        expire();
        assert.deepEqual(await Promise.all([first, second]), [undefined, undefined]);
        later();
        socket.receive({id: firstRequest.id, result: 'late'});
        assert.equal(socket.closeCount, 1);
        assert.equal(device.isConnected(), false);
        assert.deepEqual(counts(), {connected: 1, resets: 1});
        assert.deepEqual(events.map(event => event.name), ['connected', 'disconnected', 'lost']);
        assert.deepEqual(events.at(-1).data, {
            message: 'Scratch lost connection to',
            extensionId: 'test-extension',
            reason: `Scratch Link request "${method}" timed out`
        });
        assert.equal(timers.size, 0);
        assert.equal(device._openRequests.size, 0);
    });
}

test('cancelling an active GATT request clears its deadline without reporting a connection loss', async t => {
    const {device, sockets, events, counts} = deviceFixture(t, BLE);
    const socket = sockets[0];
    socket.open();
    socket.receive({id: 0, result: null});
    device.connectPeripheral('hub');
    socket.receive({id: 1, result: null});
    await flush();
    const timers = deviceTimers(t, globalThis);
    const request = device.read('service', 'characteristic');
    const [{callback}] = timers.values();
    device.disconnect();
    assert.equal(await request, undefined);
    assert.equal(timers.size, 0);
    callback();
    assert.deepEqual(events.map(event => event.name), ['connected', 'disconnected']);
    assert.deepEqual(counts(), {connected: 1, resets: 0});
});

async function connectedBle (t) {
    const {device, sockets} = deviceFixture(t, BLE);
    const socket = sockets[0];
    socket.open();
    socket.receive({id: 0, result: null});
    device.connectPeripheral('hub');
    socket.receive({id: 1, result: null});
    await flush();
    const acknowledge = result => socket.receive({id: socket.sent.at(-1).id, result});
    const notify = params => socket.receive({method: 'characteristicDidChange', params});
    return {device, socket, acknowledge, notify};
}

test('BLE delivers interleaved notifications to the callback for each characteristic', async t => {
    const {device, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const first = device.startNotifications(0x180f, 0x2a19, message => received.push(['battery', message]));
    acknowledge(null);
    const second = device.startNotifications(0x180f, 0x2a1a, message => received.push(['power', message]));
    acknowledge(null);
    await Promise.all([first, second]);

    notify({serviceId: '0000180F-0000-1000-8000-00805F9B34FB', characteristicId: '2A19', message: 'AQ=='});
    notify({serviceId: '0x180f', characteristicId: 0x2a1a, message: 'Ag=='});
    notify({serviceId: 0x180f, characteristicId: 0x2a1b, message: 'Aw=='});
    notify({serviceId: 0x180f, characteristicId: 0x2a19});
    assert.deepEqual(received, [['battery', 'AQ=='], ['power', 'Ag==']]);
});

test('BLE distinguishes the same characteristic UUID on different services', async t => {
    const {device, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const first = device.startNotifications(0x1800, 0x2a00, message => received.push(['first', message]));
    acknowledge(null);
    const second = device.startNotifications(0x1801, 0x2a00, message => received.push(['second', message]));
    acknowledge(null);
    await Promise.all([first, second]);

    notify({characteristicId: 0x2a00, message: 'AQ=='});
    notify({serviceId: 0x1801, characteristicId: 0x2a00, message: 'Ag=='});
    notify({serviceId: 0x1800, characteristicId: 0x2a00, message: 'Aw=='});
    assert.deepEqual(received, [['second', 'Ag=='], ['first', 'Aw==']]);
});

test('BLE still dispatches unqualified notifications when the subscription handler is unambiguous', async t => {
    const {device, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const handler = message => received.push(message);
    const first = device.startNotifications(0x1800, 0x2a00, handler);
    acknowledge(null);
    notify({message: 'AQ=='});
    const second = device.startNotifications(0x1800, 0x2a01, handler);
    acknowledge(null);
    notify({message: 'Ag=='});
    const silent = device.startNotifications(0x1800, 0x2a02);
    acknowledge(null);
    notify({message: 'Aw=='});
    notify({characteristicId: 0x2a01, message: 'BA=='});
    await Promise.all([first, second, silent]);
    assert.deepEqual(received, ['AQ==', 'Ag==', 'BA==']);
});

test('BLE installs a combined read subscription before the reply and preserves it on a plain read', async t => {
    const {device, socket, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const read = device.read(0x1800, 0x2a00, true, message => received.push(message));
    assert.equal(socket.sent.at(-1).params.startNotifications, true);
    notify({serviceId: 0x1800, characteristicId: 0x2a00, message: 'AQ=='});
    acknowledge({message: 'Ag=='});
    assert.deepEqual(await read, {message: 'Ag=='});

    const plainRead = device.read(0x1800, 0x2a00, false, () => assert.fail('plain read replaced the handler'));
    assert.equal(socket.sent.at(-1).params.startNotifications, undefined);
    acknowledge({message: 'Aw=='});
    await plainRead;
    notify({serviceId: 0x1800, characteristicId: 0x2a00, message: 'BA=='});
    assert.deepEqual(received, ['AQ==', 'BA==']);
});

test('BLE replacing one subscription and closing the session clear only the expected callbacks', async t => {
    const {device, socket, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const start = (id, label) => {
        const request = device.startNotifications(0x1800, id, message => received.push([label, message]));
        acknowledge(null);
        return request;
    };
    await start(0x2a00, 'old');
    await start(0x2a01, 'same');
    await start(0x2a00, 'new');
    notify({characteristicId: 0x2a00, message: 'AQ=='});
    notify({characteristicId: 0x2a01, message: 'Ag=='});
    const lateMessage = socket.onmessage;
    device.disconnect();
    lateMessage({data: JSON.stringify({
        jsonrpc: '2.0', method: 'characteristicDidChange', params: {characteristicId: 0x2a00, message: 'Aw=='}
    })});
    assert.deepEqual(received, [['new', 'AQ=='], ['same', 'Ag==']]);
    assert.equal(device._notificationCallbacks.size, 0);
});

test('BLE stops the requested endpoint immediately and keeps other subscriptions active', async t => {
    const {device, socket, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const subscribe = (id, name) => {
        const request = device.startNotifications(0x1800, id, value => received.push([name, value]));
        acknowledge(null);
        return request;
    };
    await subscribe(0x2a00, 'first');
    await subscribe(0x2a01, 'second');

    const stopped = device.stopNotifications('1800', '2A00');
    assert.equal(device.stopNotifications(0x1800, 0x2a00), stopped);
    assert.deepEqual(socket.sent.at(-1).params, {serviceId: '1800', characteristicId: '2A00'});
    assert.equal(socket.sent.at(-1).method, 'stopNotifications');
    notify({serviceId: 0x1800, characteristicId: 0x2a00, message: 'AQ=='});
    notify({serviceId: 0x1800, characteristicId: 0x2a01, message: 'Ag=='});
    acknowledge(null);
    await stopped;
    notify({serviceId: 0x1800, characteristicId: 0x2a00, message: 'Aw=='});
    await device.stopNotifications(0x1800, 0x2a00);
    assert.deepEqual(received, [['second', 'Ag==']]);
    assert.equal(socket.sent.filter(message => message.method === 'stopNotifications').length, 1);
});

test('BLE does not issue a stop request for a characteristic it has never subscribed to', async t => {
    const {device, socket} = await connectedBle(t);
    assert.equal(await device.stopNotifications(0x1800, 0x2a00), null);
    assert.equal(socket.sent.some(frame => frame.method === 'stopNotifications'), false);
});

test('BLE keeps a queued restart muted until the preceding stop is acknowledged', async t => {
    const {device, socket, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const start = device.startNotifications(0x1800, 0x2a00, message => received.push(['old', message]));
    acknowledge(null);
    await start;

    const stopped = device.stopNotifications(0x1800, 0x2a00);
    const stopRequest = socket.sent.at(-1);
    const restarted = device.startNotifications(0x1800, 0x2a00, message => received.push(['new', message]));
    assert.equal(socket.sent.at(-1), stopRequest);
    notify({characteristicId: 0x2a00, message: 'AQ=='});
    assert.deepEqual(received, []);
    acknowledge(null);
    await stopped;
    assert.equal(socket.sent.at(-1).method, 'startNotifications');
    // A value can arrive before the carrier acknowledges the new start.
    notify({characteristicId: 0x2a00, message: 'Ag=='});
    acknowledge(null);
    await restarted;
    assert.deepEqual(received, [['new', 'Ag==']]);
});

test('a restarted combined read and a second stop retain their request order', async t => {
    const {device, socket, acknowledge} = await connectedBle(t);
    const started = device.startNotifications(0x1800, 0x2a00);
    acknowledge(null);
    await started;

    const firstStop = device.stopNotifications(0x1800, 0x2a00);
    const read = device.read(0x1800, 0x2a00, true);
    const secondStop = device.stopNotifications(0x1800, 0x2a00);
    assert.equal(socket.sent.at(-1).method, 'stopNotifications');
    acknowledge(null);
    await firstStop;
    assert.equal(socket.sent.at(-1).method, 'read');
    acknowledge({message: 'AQ=='});
    assert.deepEqual(await read, {message: 'AQ=='});
    assert.equal(socket.sent.at(-1).method, 'stopNotifications');
    acknowledge(null);
    await secondStop;
    assert.deepEqual(socket.sent.slice(2).map(frame => frame.method), [
        'startNotifications', 'stopNotifications', 'read', 'stopNotifications'
    ]);
});

test('a callback that stops during the first BLE value waits for subscription confirmation', async t => {
    const {device, socket, acknowledge, notify} = await connectedBle(t);
    const send = socket.send.bind(socket);
    socket.send = text => {
        send(text);
        if (JSON.parse(text).method === 'startNotifications') {
            notify({characteristicId: 0x2a00, message: 'AQ=='});
        }
    };
    let stopped;
    const starting = device.startNotifications(0x1800, 0x2a00, () => {
        stopped = device.stopNotifications(0x1800, 0x2a00);
    });
    assert.ok(stopped);
    assert.equal(socket.sent.at(-1).method, 'startNotifications');
    acknowledge(null);
    await starting;
    assert.equal(socket.sent.at(-1).method, 'stopNotifications');
    acknowledge(null);
    await stopped;
});

test('a queued BLE restart never sends after disconnect', async t => {
    const {device, socket, acknowledge} = await connectedBle(t);
    const started = device.startNotifications(0x1800, 0x2a00);
    acknowledge(null);
    await started;
    const stopped = device.stopNotifications(0x1800, 0x2a00);
    const restarted = device.startNotifications(0x1800, 0x2a00);
    device.disconnect();
    await Promise.all([stopped, restarted]);
    assert.deepEqual(socket.sent.slice(2).map(frame => frame.method), ['startNotifications', 'stopNotifications']);
    assert.equal(device._notificationCallbacks.size, 0);
});

test('a legacy BLE peer without stop support stays connected and cannot misroute muted updates', async t => {
    const {device, socket, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const handler = message => received.push(message);
    const first = device.startNotifications(0x1800, 0x2a00, handler);
    acknowledge(null);
    const second = device.startNotifications(0x1800, 0x2a01, handler);
    acknowledge(null);
    await Promise.all([first, second]);

    const stopped = device.stopNotifications(0x1800, 0x2a00);
    socket.receive({id: socket.sent.at(-1).id, error: {code: -32601, message: 'Method not found'}});
    await stopped;
    await device.stopNotifications(0x1800, 0x2a00);
    notify({message: 'AQ=='});
    notify({characteristicId: 0x2a00, message: 'Ag=='});
    notify({characteristicId: 0x2a01, message: 'Aw=='});
    assert.deepEqual(received, ['Aw==']);
    assert.equal(device.isConnected(), true);
    assert.equal(socket.sent.filter(frame => frame.method === 'stopNotifications').length, 1);
});

test('an unanswered BLE stop closes the stalled connection and clears the subscriptions', async t => {
    const {device, acknowledge, notify} = await connectedBle(t);
    const started = device.startNotifications(0x1800, 0x2a00, () => assert.fail('stopping must mute delivery'));
    acknowledge(null);
    await started;

    const timers = deviceTimers(t, globalThis);
    const stopped = device.stopNotifications(0x1800, 0x2a00);
    const [{callback: expire, delay}] = timers.values();
    assert.equal(delay, 30_000);
    notify({characteristicId: 0x2a00, message: 'AQ=='});
    expire();
    await stopped;
    assert.equal(device.isConnected(), false);
    assert.equal(device._notificationCallbacks.size, 0);
    assert.equal(device._openRequests.size, 0);
});

function loadStockExtension (directory, goDirect = {}) {
    const load = (path, imports) => {
        const url = new URL(`../packages/scratch-vm/src/${path}`, import.meta.url);
        const relativeRequire = createRequire(url);
        const module = {exports: {}};
        new Function('require', 'module', readFileSync(url, 'utf8'))(name =>
            Object.hasOwn(imports, name) ? imports[name] : relativeRequire(name), module);
        return module.exports;
    };
    const base64 = load('util/base64-util.js', {atob, btoa});
    const sdk = directory === 'gdx_for' ? {
        '@vernier/godirect': goDirect,
        './scratch-link-device-adapter': load('extensions/scratch3_gdx_for/scratch-link-device-adapter.js', {
            '../../util/base64-util': base64
        })
    } : {};
    return load(`extensions/scratch3_${directory}/index.js`, {
        '../../io/ble': BLE,
        '../../io/bt': BT,
        '../../util/base64-util': base64,
        '../../util/log': console,
        'format-message': fields => fields.default,
        ...sdk
    });
}

const stockPeripheralFixture = (t, directory, extensionId, goDirect) => {
    const {sockets} = transportFixture(t);
    const peripherals = new Map();
    const events = [];
    class Runtime extends EventEmitter {
        static PERIPHERAL_CONNECTED = 'connected';
        static PERIPHERAL_DISCONNECTED = 'disconnected';
        static PERIPHERAL_CONNECTION_LOST_ERROR = 'lost';
        static PERIPHERAL_REQUEST_ERROR = 'error';
        static PERIPHERAL_LIST_UPDATE = 'list';
        static PERIPHERAL_SCAN_COMPLETE = 'complete';
        getScratchLinkSocket (type) {
            return new ScratchLinkWebSocket(type);
        }
        registerPeripheralExtension (id, peripheral) {
            peripherals.set(id, peripheral);
        }
    }
    const runtime = new Runtime();
    for (const event of ['connected', 'disconnected', 'lost', 'error', 'list', 'complete']) {
        runtime.on(event, (...args) => events.push([event, ...args]));
    }
    const Extension = loadStockExtension(directory, goDirect);
    new Extension(runtime);
    const peripheral = peripherals.get(extensionId);
    assert.ok(peripheral, `stock ${extensionId} extension must register its driver`);
    return {peripheral, sockets, events};
};

for (const [source, id, type] of [
    ['microbit', 'microbit', 'ble'],
    ['boost', 'boost', 'ble'],
    ['wedo2', 'wedo2', 'ble'],
    ['gdx_for', 'gdxfor', 'ble'],
    ['ev3', 'ev3', 'bt']
]) {
    test(`stock ${id} discovers through the shared ${type} client and scopes its results`, t => {
        const {peripheral, sockets, events} = stockPeripheralFixture(t, source, id);
        try {
            peripheral.scan();
            const socket = sockets[0];
            assert.match(socket.url, new RegExp(`/scratch/${type}$`));
            socket.open();
            const discover = socket.sent[0];
            assert.equal(discover.method, 'discover');
            socket.receive({id: discover.id, result: null});
            const advertisement = {peripheralId: 'hub', scanId: discover.params.scanId};
            socket.receive({method: 'didDiscoverPeripheral', params: advertisement});
            socket.receive({method: 'discoverDidFinish', params: {scanId: discover.params.scanId}});
            assert.deepEqual(events, [
                ['list', {hub: advertisement}, {extensionId: id}],
                ['complete', {extensionId: id, count: 1}]
            ]);
        } finally {
            peripheral.disconnect();
        }
    });
}

async function connectStockMicrobit (peripheral, socket) {
    socket.open();
    socket.receive({id: 0, result: null});
    peripheral.connect('microbit');
    socket.receive({id: 1, result: null});
    await flush();
    const read = socket.sent.at(-1);
    assert.equal(read.method, 'read');
    assert.equal(read.params.startNotifications, true);
    socket.receive({id: read.id, result: {message: ''}});
    return message => socket.receive({method: 'characteristicDidChange', params: {
        serviceId: '0000F005-0000-1000-8000-00805F9B34FB',
        characteristicId: read.params.characteristicId.toUpperCase(),
        message
    }});
}

test('stock micro:bit receives sensor notifications and clears its watchdog on link loss', async t => {
    const {peripheral, sockets, events} = stockPeripheralFixture(t, 'microbit', 'microbit');
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        const socket = sockets[0];
        const notify = await connectStockMicrobit(peripheral, socket);
        notify(Buffer.from([0, 20, 0, 10, 1, 0, 0, 0, 0, 0]).toString('base64'));
        assert.equal(peripheral._sensors.tiltX, 20);
        assert.equal(peripheral._sensors.buttonA, 1);
        assert.equal(timers.size, 1);
        socket.drop('micro:bit unplugged');
        assert.equal(peripheral.isConnected(), false);
        assert.equal(timers.size, 0);
        assert.equal(events.at(-1)[1].reason, 'micro:bit unplugged');
    } finally {
        peripheral.disconnect();
    }
});

test('stock micro:bit ignores malformed packets and decodes the signed tilt boundary', async t => {
    const {peripheral, sockets} = stockPeripheralFixture(t, 'microbit', 'microbit');
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        const notify = await connectStockMicrobit(peripheral, sockets[0]);
        const before = [...timers.keys()];
        notify(Buffer.from([0x80, 0, 0xff, 0xff, 1, 0, 0, 0, 0, 0]).toString('base64'));
        const after = [...timers.keys()];
        assert.notDeepEqual(after, before);
        for (const payload of ['!!!!', '', 'A===', Buffer.from([1, 2, 3]).toString('base64')]) notify(payload);
        assert.deepEqual([...timers.keys()], after);
        assert.equal(peripheral._sensors.tiltX, -32768);
        assert.equal(peripheral._sensors.tiltY, -1);
        assert.equal(peripheral._sensors.buttonA, 1);
    } finally {
        peripheral.disconnect();
    }
});

test('stock micro:bit reports the sensor watchdog reason when no valid update arrives', async t => {
    const {peripheral, sockets, events} = stockPeripheralFixture(t, 'microbit', 'microbit');
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        const notify = await connectStockMicrobit(peripheral, sockets[0]);
        const [{callback: expire, delay}] = timers.values();
        assert.equal(delay, 4500);
        notify('AQ==');
        expire();
        assert.equal(peripheral.isConnected(), false);
        assert.equal(timers.size, 0);
        assert.equal(events.at(-1)[1].reason, 'micro:bit extension stopped receiving data');
    } finally {
        peripheral.disconnect();
    }
});

test('rescanning stock micro:bit retires the previous connection watchdog', async t => {
    const {peripheral, sockets} = stockPeripheralFixture(t, 'microbit', 'microbit');
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        await connectStockMicrobit(peripheral, sockets[0]);
        const [{callback: oldWatchdog}] = timers.values();
        peripheral.scan();
        await connectStockMicrobit(peripheral, sockets[2]);
        oldWatchdog();
        assert.equal(peripheral.isConnected(), true);
        assert.equal(timers.size, 1);
    } finally {
        peripheral.disconnect();
    }
});

test('a late stock micro:bit write reply cannot release a newer write', async t => {
    const {peripheral, sockets} = stockPeripheralFixture(t, 'microbit', 'microbit');
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        const socket = sockets[0];
        await connectStockMicrobit(peripheral, socket);
        peripheral.send(0x81, Uint8Array.of(65));
        const first = socket.sent.at(-1);
        const firstBusyTimer = [...timers.values()].find(timer => timer.delay === 5000);
        assert.equal(first.method, 'write');
        firstBusyTimer.callback();
        peripheral.send(0x81, Uint8Array.of(66));
        const second = socket.sent.at(-1);
        assert.notEqual(first.id, second.id);
        socket.receive({id: first.id, result: null});
        await flush();
        assert.equal(peripheral._busy, true);
        assert.equal(timers.size, 2);
        socket.receive({id: second.id, result: null});
        await flush();
        assert.equal(peripheral._busy, false);
        assert.equal(timers.size, 1);
    } finally {
        peripheral.disconnect();
    }
});

test('stock micro:bit clears the pending write and can send after reconnecting', async t => {
    const {peripheral, sockets} = stockPeripheralFixture(t, 'microbit', 'microbit');
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        await connectStockMicrobit(peripheral, sockets[0]);
        peripheral.send(0x81, Uint8Array.of(65));
        assert.equal(timers.size, 2);
        sockets[0].drop('unplugged');
        assert.equal(timers.size, 0);
        assert.equal(peripheral._busy, false);
        peripheral.scan();
        await connectStockMicrobit(peripheral, sockets[2]);
        peripheral.send(0x81, Uint8Array.of(66));
        const head = sockets[2].sent.at(-1);
        assert.equal(head.method, 'write');
        assert.deepEqual([...Buffer.from(head.params.message, 'base64')], [0x81, 66]);
        sockets[2].receive({id: head.id, result: null});
        await flush();
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 pairs over Classic and sends a base64 poll before cleaning up on loss', async t => {
    const {peripheral, sockets, events} = stockPeripheralFixture(t, 'ev3', 'ev3');
    let poll;
    window.setInterval = callback => {
        poll = callback;
        return 1;
    };
    window.clearInterval = () => { poll = undefined; };
    try {
        peripheral.scan();
        const socket = sockets[0];
        socket.open();
        socket.receive({id: 0, result: null});
        peripheral.connect('ev3');
        assert.deepEqual(socket.sent.at(-1).params, {peripheralId: 'ev3', pin: '1234'});
        socket.receive({id: 1, result: null});
        await flush();
        assert.equal(peripheral.isConnected(), true);
        assert.equal(typeof poll, 'function');
        poll();
        const frame = socket.sent.at(-1);
        assert.equal(frame.method, 'send');
        assert.equal(frame.params.encoding, 'base64');
        assert.equal(Buffer.from(frame.params.message, 'base64')[4], 0);
        socket.receive({id: frame.id, result: null});
        socket.drop('EV3 link lost');
        assert.equal(poll, undefined);
        assert.equal(peripheral.isConnected(), false);
        assert.equal(events.at(-1)[1].reason, 'EV3 link lost');
    } finally {
        peripheral.disconnect();
    }
});

async function connectedStockEv3 (t) {
    const {peripheral, sockets, events} = stockPeripheralFixture(t, 'ev3', 'ev3');
    const timers = deviceTimers(t);
    let poll;
    window.setInterval = callback => {
        poll = callback;
        return 1;
    };
    window.clearInterval = () => { poll = undefined; };
    const connect = async socket => {
        socket.open();
        socket.receive({id: 0, result: null});
        peripheral.connect('ev3');
        socket.receive({id: 1, result: null});
        await flush();
    };
    peripheral.scan();
    await connect(sockets[0]);
    const notify = (socket, chunk) => socket.receive({method: 'didReceiveMessage', params: {
        encoding: 'base64', message: chunk.toString('base64')
    }});
    return {peripheral, sockets, events, timers, connect, notify, poll: () => poll(), isPolling: () => Boolean(poll)};
}

function ev3DirectReply (payload, type = 0x02) {
    const telegram = Buffer.alloc(5 + payload.length);
    telegram.writeUInt16LE(telegram.length - 2);
    telegram[4] = type;
    payload.copy(telegram, 5);
    return telegram;
}

function ev3DeviceList () {
    const devices = Buffer.alloc(33, 126);
    devices[0] = 16; // Touch sensor, port 1.
    devices[16] = 7; // Large motor, port A.
    return ev3DirectReply(devices);
}

function ev3SensorValues (button, position) {
    const values = Buffer.alloc(32);
    values.writeFloatLE(button);
    values.writeInt32LE(position, 16);
    return ev3DirectReply(values);
}

test('stock EV3 waits for a complete device list across a split length field and payload', async t => {
    const {peripheral, sockets, notify} = await connectedStockEv3(t);
    try {
        const list = ev3DeviceList();
        notify(sockets[0], list.subarray(0, 1));
        notify(sockets[0], list.subarray(1, 21));
        assert.deepEqual(peripheral._sensorPorts, []);
        notify(sockets[0], list.subarray(21));
        assert.deepEqual(peripheral._sensorPorts, ['touch', 'none', 'none', 'none']);
        assert.equal(peripheral._motors[0].type, 'largeMotor');
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 decodes a coalesced device list and sensor reply in order', async t => {
    const {peripheral, sockets, notify} = await connectedStockEv3(t);
    try {
        notify(sockets[0], Buffer.concat([ev3DeviceList(), ev3SensorValues(1, 123)]));
        assert.equal(peripheral._sensors.buttons[0], 1);
        assert.equal(peripheral._motors[0].position, 123);
        assert.equal(peripheral._replyBytes.length, 0);
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 retains the tail of a read that contains the start of the next reply', async t => {
    const {peripheral, sockets, notify} = await connectedStockEv3(t);
    try {
        const values = ev3SensorValues(1, 321);
        notify(sockets[0], Buffer.concat([ev3DeviceList(), values.subarray(0, 9)]));
        assert.equal(peripheral._sensorPorts[0], 'touch');
        assert.equal(peripheral._sensors.buttons[0], 0);
        notify(sockets[0], values.subarray(9));
        assert.equal(peripheral._sensors.buttons[0], 1);
        assert.equal(peripheral._motors[0].position, 321);
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 ignores short or error replies without changing the last sensor values', async t => {
    const {peripheral, sockets, notify} = await connectedStockEv3(t);
    try {
        const socket = sockets[0];
        notify(socket, Buffer.concat([ev3DeviceList(), ev3SensorValues(1, 55)]));
        socket.receive({method: 'didReceiveMessage', params: {message: 'not valid base64'}});
        notify(socket, Buffer.concat([
            Buffer.from([0, 0]), ev3DirectReply(Buffer.from([0])), ev3DirectReply(Buffer.alloc(32), 0x04)
        ]));
        assert.equal(peripheral._sensors.buttons[0], 1);
        assert.equal(peripheral._motors[0].position, 55);
        notify(socket, ev3SensorValues(0, 90));
        assert.equal(peripheral._sensors.buttons[0], 0);
        assert.equal(peripheral._motors[0].position, 90);
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 rescanning discards a partial reply and restarts with a device-list poll', async t => {
    const {peripheral, sockets, connect, notify, poll} = await connectedStockEv3(t);
    try {
        poll();
        sockets[0].receive({id: sockets[0].sent.at(-1).id, result: null});
        notify(sockets[0], ev3DeviceList().subarray(0, 11));
        assert.equal(peripheral._replyBytes.length, 11);

        peripheral.scan();
        const replacement = sockets[2];
        await connect(replacement);
        assert.equal(peripheral._replyBytes.length, 0);
        poll();
        const request = replacement.sent.at(-1);
        assert.equal(request.method, 'send');
        assert.equal(Buffer.from(request.params.message, 'base64')[5], 33);
        replacement.receive({id: request.id, result: null});
        notify(replacement, ev3DeviceList());
        assert.equal(peripheral._sensorPorts[0], 'touch');
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 reports a lost brick when sends are acknowledged without a sensor reply', async t => {
    const {peripheral, sockets, events, timers, poll, isPolling} = await connectedStockEv3(t);
    try {
        poll();
        const socket = sockets[0];
        const send = socket.sent.at(-1);
        assert.equal(send.method, 'send');
        socket.receive({id: send.id, result: null});
        const [{callback: expire, delay}] = timers.values();
        assert.equal(delay, 4500);
        expire();
        assert.equal(isPolling(), false);
        assert.equal(peripheral.isConnected(), false);
        assert.equal(socket.closeCount, 1);
        assert.equal(timers.size, 0);
        assert.equal(events.at(-1)[1].reason, 'EV3 stopped replying to sensor polls');
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 keeps the watchdog deadline for partial, short and error replies', async t => {
    const {peripheral, sockets, timers, notify} = await connectedStockEv3(t);
    try {
        const deadline = [...timers.keys()];
        const socket = sockets[0];
        notify(socket, ev3DirectReply(Buffer.alloc(32), 0x04));
        notify(socket, ev3DirectReply(Buffer.from([0])));
        const partial = ev3DeviceList().subarray(0, 10);
        notify(socket, partial);
        assert.deepEqual([...timers.keys()], deadline);
        assert.equal(peripheral.isConnected(), true);
    } finally {
        peripheral.disconnect();
    }
});

test('valid stock EV3 device and sensor replies renew the watchdog', async t => {
    const {peripheral, sockets, timers, notify} = await connectedStockEv3(t);
    try {
        const [first] = timers.values();
        notify(sockets[0], ev3DeviceList());
        const [second] = timers.values();
        notify(sockets[0], ev3SensorValues(1, 21));
        const [third] = timers.values();
        assert.notEqual(first, second);
        assert.notEqual(second, third);
        first.callback();
        second.callback();
        assert.equal(peripheral.isConnected(), true);
        assert.equal(timers.size, 1);
        assert.equal(peripheral._motors[0].position, 21);
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 retries the device-list poll until the first list arrives', async t => {
    const {peripheral, sockets, notify, poll} = await connectedStockEv3(t);
    try {
        const socket = sockets[0];
        const allocation = () => {
            poll();
            const request = socket.sent.at(-1);
            socket.receive({id: request.id, result: null});
            return Buffer.from(request.params.message, 'base64')[5];
        };
        assert.equal(allocation(), 33);
        assert.equal(allocation(), 33);
        notify(socket, ev3DeviceList());
        assert.equal(allocation(), 32);
    } finally {
        peripheral.disconnect();
    }
});

test('stock EV3 reconnect cancels the last connection watchdog', async t => {
    const {peripheral, sockets, timers, connect} = await connectedStockEv3(t);
    try {
        const [{callback: oldDeadline}] = timers.values();
        peripheral.scan();
        assert.equal(timers.size, 0);
        await connect(sockets[2]);
        oldDeadline();
        assert.equal(peripheral.isConnected(), true);
        assert.equal(timers.size, 1);
    } finally {
        peripheral.disconnect();
    }
});

async function connectedStockBoost (t) {
    const {peripheral, sockets} = stockPeripheralFixture(t, 'boost', 'boost');
    const timers = deviceTimers(t, globalThis);
    window.setTimeout = globalThis.setTimeout;
    window.clearTimeout = globalThis.clearTimeout;
    const intervals = new Map();
    let nextInterval = 0;
    window.setInterval = callback => {
        intervals.set(++nextInterval, callback);
        return nextInterval;
    };
    window.clearInterval = id => intervals.delete(id);
    const connect = async socket => {
        socket.open();
        socket.receive({id: 0, result: null});
        peripheral.connect('boost');
        socket.receive({id: 1, result: null});
        await flush();
        const subscription = socket.sent.at(-1);
        assert.equal(subscription.method, 'startNotifications');
        socket.receive({id: subscription.id, result: null});
        await flush();
        return bytes => socket.receive({method: 'characteristicDidChange', params: {
            ...subscription.params, message: Buffer.from(bytes).toString('base64')
        }});
    };
    peripheral.scan();
    const notify = await connect(sockets[0]);
    return {peripheral, sockets, timers, intervals, connect, notify};
}

test('stock BOOST resolves a pending motor rotation when the link drops', async t => {
    const {peripheral, sockets, notify, intervals, timers} = await connectedStockBoost(t);
    try {
        notify([7, 0, 0x04, 0, 1, 0x27, 0]);
        const motor = peripheral.motor(0);
        motor.turnOnForDegrees(90, 1);
        const rotation = Promise.withResolvers();
        motor.pendingRotationPromise = rotation.resolve;
        sockets[0].drop('BOOST switched off');
        await rotation.promise;
        assert.equal(motor.pendingRotationPromise, null);
        assert.equal(peripheral.motor(0), undefined);
        assert.equal(intervals.size, 0);
        assert.equal(timers.size, 0);
    } finally {
        peripheral.disconnect();
    }
});

test('stock BOOST detaching a motor retires its timer and repeated attach keeps the motor', async t => {
    const {peripheral, sockets, notify, timers} = await connectedStockBoost(t);
    try {
        const attach = [7, 0, 0x04, 0, 1, 0x27, 0];
        notify(attach);
        const motor = peripheral.motor(0);
        motor.turnOnFor(800);
        const delayed = [...timers.values()].find(timer => timer.delay === 800);
        notify(attach);
        assert.equal(peripheral.motor(0), motor);
        notify([5, 0, 0x04, 0, 0]);
        assert.equal(peripheral.motor(0), null);
        assert.equal(motor.pendingDurationTimeoutDelay, null);
        notify(attach);
        const replacement = peripheral.motor(0);
        assert.notEqual(replacement, motor);
        const frameCount = sockets[0].sent.length;
        delayed.callback();
        assert.equal(sockets[0].sent.length, frameCount);
    } finally {
        peripheral.disconnect();
    }
});

test('a replaced stock BOOST connection does not run its old firmware query or ping', async t => {
    const {peripheral, sockets, connect, timers, intervals} = await connectedStockBoost(t);
    try {
        const oldQuery = [...timers.values()].find(timer => timer.delay === 500);
        const [oldPing] = intervals.values();
        peripheral.scan();
        const replacement = sockets[2];
        await connect(replacement);
        assert.equal(intervals.size, 1);
        const sent = replacement.sent.length;
        oldQuery.callback();
        oldPing();
        assert.equal(replacement.sent.length, sent);
        const query = [...timers.values()].find(timer => timer.delay === 500);
        query.callback();
        const request = replacement.sent.at(-1);
        assert.equal(request.method, 'write');
        assert.equal(Buffer.from(request.params.message, 'base64')[3], 0x03);
        replacement.receive({id: request.id, result: null});
        await flush();
    } finally {
        peripheral.disconnect();
    }
});

test('stock BOOST coalesces pings until the pending BLE read settles', async t => {
    const {peripheral, sockets, intervals} = await connectedStockBoost(t);
    try {
        const socket = sockets[0];
        const [ping] = intervals.values();
        ping();
        const request = socket.sent.at(-1);
        assert.equal(request.method, 'read');
        ping();
        assert.equal(socket.sent.at(-1), request);
        socket.receive({id: request.id, result: {message: ''}});
        await flush();
        ping();
        assert.notEqual(socket.sent.at(-1), request);
        assert.equal(socket.sent.at(-1).method, 'read');
    } finally {
        peripheral.disconnect();
    }
});

test('stock BOOST restores the default motor port mapping on reconnect', async t => {
    const {peripheral, sockets, connect, notify} = await connectedStockBoost(t);
    try {
        assert.equal(peripheral.portMap.A, 0);
        notify([9, 0, 0x01, 0x03, 0x06, 0x23, 0x02, 0, 0x10]);
        assert.equal(peripheral.portMap.A, 55);
        peripheral.scan();
        const replacementNotify = await connect(sockets[2]);
        assert.equal(peripheral.portMap.A, 0);
        replacementNotify([9, 0, 0x01, 0x03, 0x06, 0x24, 0x02, 0, 0x10]);
        assert.equal(peripheral.portMap.A, 0);
    } finally {
        peripheral.disconnect();
    }
});

const WEDO_DEVICE_SERVICE = '00001523-1212-efde-1523-785feabcd123';
const WEDO_IO_SERVICE = '00004f0e-1212-efde-1523-785feabcd123';
const WEDO_ATTACH = '00001527-1212-efde-1523-785feabcd123';
const WEDO_VALUES = '00001560-1212-efde-1523-785feabcd123';

async function connectedStockWedo2 (t) {
    const {peripheral, sockets} = stockPeripheralFixture(t, 'wedo2', 'wedo2');
    const timers = deviceTimers(t, globalThis);
    window.setTimeout = globalThis.setTimeout;
    window.clearTimeout = globalThis.clearTimeout;
    const intervals = new Map();
    let nextInterval = 0;
    window.setInterval = callback => {
        intervals.set(++nextInterval, callback);
        return nextInterval;
    };
    window.clearInterval = id => intervals.delete(id);
    const acknowledge = socket => {
        for (const request of socket.sent) {
            socket.receive({id: request.id, result: null});
        }
    };
    const connect = async socket => {
        socket.open();
        socket.receive({id: 0, result: null});
        peripheral.connect('wedo2');
        socket.receive({id: 1, result: null});
        await flush();
        const subscription = socket.sent.at(-1);
        assert.equal(subscription.method, 'startNotifications');
        assert.equal(subscription.params.characteristicId, WEDO_ATTACH);
        acknowledge(socket);
        await flush();
        return (characteristicId, bytes) => socket.receive({method: 'characteristicDidChange', params: {
            serviceId: characteristicId === WEDO_ATTACH ? WEDO_DEVICE_SERVICE : WEDO_IO_SERVICE,
            characteristicId,
            message: Buffer.from(bytes).toString('base64')
        }});
    };
    peripheral.scan();
    const notify = await connect(sockets[0]);
    return {peripheral, sockets, timers, intervals, connect, notify, acknowledge};
}

test('stock WeDo 2.0 reconnect retires motor brakes from the old hub', async t => {
    const {peripheral, sockets, timers, intervals, connect, notify} = await connectedStockWedo2(t);
    try {
        notify(WEDO_ATTACH, [1, 1, 0, 1]);
        const oldMotor = peripheral.motor(0);
        oldMotor.turnOnFor(700);
        const oldBrake = [...timers.values()].find(timer => timer.delay === 700);
        peripheral.scan();
        const replacement = sockets[2];
        const newNotify = await connect(replacement);
        newNotify(WEDO_ATTACH, [1, 1, 0, 1]);
        const newMotor = peripheral.motor(0);
        assert.notEqual(newMotor, oldMotor);
        assert.equal(oldMotor.pendingTimeoutDelay, null);
        assert.equal(oldMotor.isOn, false);
        assert.equal(intervals.size, 1);
        const sent = replacement.sent.length;
        oldBrake.callback();
        assert.equal(replacement.sent.length, sent);
    } finally {
        peripheral.disconnect();
    }
});

test('stock WeDo 2.0 detaching a motor clears its pending brake and repeat attach preserves it', async t => {
    const {peripheral, sockets, timers, notify} = await connectedStockWedo2(t);
    try {
        notify(WEDO_ATTACH, [1, 1, 0, 1]);
        const motor = peripheral.motor(0);
        motor.turnOnFor(800);
        const brake = [...timers.values()].find(timer => timer.delay === 800);
        notify(WEDO_ATTACH, [1, 1, 0, 1]);
        assert.equal(peripheral.motor(0), motor);
        notify(WEDO_ATTACH, [1, 0]);
        assert.equal(peripheral.motor(0), null);
        assert.equal(motor.pendingTimeoutDelay, null);
        const sent = sockets[0].sent.length;
        brake.callback();
        assert.equal(sockets[0].sent.length, sent);
    } finally {
        peripheral.disconnect();
    }
});

test('stock WeDo 2.0 manual motor stop prevents a later scheduled brake', async t => {
    const {peripheral, sockets, timers, notify} = await connectedStockWedo2(t);
    try {
        notify(WEDO_ATTACH, [1, 1, 0, 1]);
        const motor = peripheral.motor(0);
        motor.turnOnFor(900);
        const brake = [...timers.values()].find(timer => timer.delay === 900);
        motor.turnOff(false);
        const stop = sockets[0].sent.at(-1);
        assert.deepEqual([...Buffer.from(stop.params.message, 'base64')], [1, 1, 1, 0]);
        assert.equal(motor.isOn, false);
        assert.equal(motor.pendingTimeoutDelay, null);
        brake.callback();
        assert.equal(sockets[0].sent.at(-1), stop);
    } finally {
        peripheral.disconnect();
    }
});

test('stock WeDo 2.0 shares the sensor subscription and ignores truncated values', async t => {
    const {peripheral, sockets, notify, acknowledge} = await connectedStockWedo2(t);
    try {
        const socket = sockets[0];
        notify(WEDO_ATTACH, [1, 1, 0, 34]);
        notify(WEDO_ATTACH, [2, 1, 0, 35]);
        notify(WEDO_ATTACH, [1, 1, 0, 34]);
        acknowledge(socket);
        await flush();
        const subscriptions = socket.sent.filter(frame => frame.method === 'startNotifications');
        assert.deepEqual(subscriptions.map(frame => frame.params), [
            {serviceId: WEDO_DEVICE_SERVICE, characteristicId: WEDO_ATTACH},
            {serviceId: WEDO_IO_SERVICE, characteristicId: WEDO_VALUES}
        ]);
        notify(WEDO_VALUES, [0, 1, 12, 21]);
        notify(WEDO_VALUES, [0, 2, 43]);
        notify(WEDO_VALUES, [0, 1, 14]);
        notify(WEDO_VALUES, [0, 2]);
        notify(WEDO_ATTACH, [1, 1]);
        assert.deepEqual([peripheral.tiltX, peripheral.tiltY, peripheral.distance], [12, 21, 43]);
    } finally {
        peripheral.disconnect();
    }
});

test('stock WeDo 2.0 battery checks skip overlap and ignore a previous connection timer', async t => {
    const {peripheral, sockets, connect, intervals} = await connectedStockWedo2(t);
    try {
        const socket = sockets[0];
        const [check] = intervals.values();
        check();
        const read = socket.sent.at(-1);
        assert.equal(read.method, 'read');
        assert.equal(read.params.serviceId, WEDO_DEVICE_SERVICE);
        check();
        assert.equal(socket.sent.at(-1), read);
        socket.receive({id: read.id, result: {message: 'AA=='}});
        await flush();
        check();
        assert.notEqual(socket.sent.at(-1), read);

        peripheral.scan();
        const replacement = sockets[2];
        await connect(replacement);
        const frames = replacement.sent.length;
        check();
        assert.equal(replacement.sent.length, frames);
        const [newCheck] = intervals.values();
        newCheck();
        assert.equal(replacement.sent.at(-1).method, 'read');
    } finally {
        peripheral.disconnect();
    }
});

function goDirectDevice () {
    const sensor = new EventEmitter();
    Object.assign(sensor, {
        number: 1,
        value: 0,
        setEnabled (enabled) { this.enabled = enabled; },
        clear () { this.value = 0; }
    });
    const device = Object.assign(new EventEmitter(), {
        sensors: [sensor],
        deviceWriteInterval: Symbol('SDK write pump'),
        collecting: false,
        async open () {},
        async _startMeasurements () { this.collecting = true; }
    });
    return {device, sensor};
}

function connectGoDirect (peripheral, socket) {
    socket.open();
    socket.receive({id: 0, result: null});
    peripheral.connect('gdxfor');
    socket.receive({id: 1, result: null});
    return flush();
}

test('Go Direct starts one sensor listener and clears it and the SDK write pump on disconnect', async t => {
    const {device, sensor} = goDirectDevice();
    const cleared = [];
    const clear = globalThis.clearInterval;
    t.mock.method(globalThis, 'clearInterval', id => {
        if (id === device.deviceWriteInterval) cleared.push(id);
        else clear(id);
    });
    let delivered;
    const {peripheral, sockets} = stockPeripheralFixture(t, 'gdx_for', 'gdxfor', {
        async createDevice (adapter, options) {
            assert.deepEqual(options, {open: false});
            device.open = () => adapter.setup({onResponse: value => (delivered = value)});
            return device;
        }
    });
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        const socket = sockets[0];
        await connectGoDirect(peripheral, socket);
        const subscription = socket.sent.at(-1);
        assert.equal(subscription.method, 'startNotifications');
        socket.receive({id: subscription.id, result: null});
        await flush();
        socket.receive({method: 'characteristicDidChange', params: {
            ...subscription.params, message: 'AQI='
        }});
        assert.equal(delivered.getUint16(0), 0x0102);
        assert.equal(sensor.listenerCount('value-changed'), 1);
        assert.equal(sensor.enabled, true);
        assert.equal(device.keepValues, false);
        assert.equal(device.measurementPeriod, 80);
        sensor.value = 12;
        sensor.emit('value-changed', sensor);
        assert.equal(peripheral.getForce(), 24);
        assert.equal(timers.size, 1);
        peripheral.disconnect();
        assert.equal(sensor.listenerCount('value-changed'), 0);
        assert.deepEqual(cleared, [device.deviceWriteInterval]);
        assert.equal(timers.size, 0);
        assert.equal(peripheral.getForce(), 0);
    } finally {
        peripheral.disconnect();
    }
});

test('Go Direct reports a failed SDK open and stops the write pump', async t => {
    const {device} = goDirectDevice();
    device.open = async () => { throw new Error('Go Direct handshake refused'); };
    const cleared = new Set();
    t.mock.method(globalThis, 'clearInterval', id => cleared.add(id));
    const {peripheral, sockets, events} = stockPeripheralFixture(t, 'gdx_for', 'gdxfor', {
        async createDevice () { return device; }
    });
    try {
        peripheral.scan();
        await connectGoDirect(peripheral, sockets[0]);
        assert.equal(peripheral.isConnected(), false);
        assert.equal(sockets[0].closeCount, 1);
        assert.equal(cleared.has(device.deviceWriteInterval), true);
        assert.equal(events.at(-1)[1].reason, 'Go Direct handshake refused');
    } finally {
        peripheral.disconnect();
    }
});

test('Go Direct surfaces an SDK measurement start rejection and removes the attached callbacks', async t => {
    const {device, sensor} = goDirectDevice();
    device._startMeasurements = async () => { throw new Error('Go Direct start command failed'); };
    t.mock.method(globalThis, 'clearInterval', () => {});
    const {peripheral, sockets, events} = stockPeripheralFixture(t, 'gdx_for', 'gdxfor', {
        async createDevice () { return device; }
    });
    try {
        peripheral.scan();
        await connectGoDirect(peripheral, sockets[0]);
        assert.equal(peripheral.isConnected(), false);
        assert.equal(sensor.listenerCount('value-changed'), 0);
        assert.equal(events.at(-1)[1].reason, 'Go Direct start command failed');
    } finally {
        peripheral.disconnect();
    }
});

test('a late Go Direct open from an abandoned scan cannot start measurements on the new connection', async t => {
    const old = goDirectDevice();
    const current = goDirectDevice();
    const opening = Promise.withResolvers();
    old.device.open = () => opening.promise;
    old.device._startMeasurements = () => assert.fail('superseded SDK device started measuring');
    const cleared = new Set();
    t.mock.method(globalThis, 'clearInterval', id => cleared.add(id));
    let opens = 0;
    const {peripheral, sockets, events} = stockPeripheralFixture(t, 'gdx_for', 'gdxfor', {
        async createDevice () { return [old.device, current.device][opens++]; }
    });
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        await connectGoDirect(peripheral, sockets[0]);
        peripheral.scan();
        await connectGoDirect(peripheral, sockets[2]);
        opening.resolve();
        await flush();
        assert.equal(peripheral.isConnected(), true);
        assert.equal(cleared.has(old.device.deviceWriteInterval), true);
        assert.equal(cleared.has(current.device.deviceWriteInterval), false);
        assert.equal(current.sensor.listenerCount('value-changed'), 1);
        assert.equal(timers.size, 1);
        assert.equal(events.some(([event]) => event === 'lost'), false);
    } finally {
        peripheral.disconnect();
    }
});

test('Go Direct retires old watchdog deadlines and reports when measurements stop', async t => {
    const {device, sensor} = goDirectDevice();
    t.mock.method(globalThis, 'clearInterval', () => {});
    const {peripheral, sockets, events} = stockPeripheralFixture(t, 'gdx_for', 'gdxfor', {
        async createDevice () { return device; }
    });
    const timers = deviceTimers(t);
    try {
        peripheral.scan();
        await connectGoDirect(peripheral, sockets[0]);
        const [{callback: oldDeadline, delay}] = timers.values();
        assert.equal(delay, 4500);
        sensor.value = 12;
        sensor.emit('value-changed', sensor);
        const [{callback: newDeadline}] = timers.values();
        oldDeadline();
        assert.equal(peripheral.isConnected(), true);
        newDeadline();
        assert.equal(peripheral.isConnected(), false);
        assert.equal(sensor.listenerCount('value-changed'), 0);
        assert.equal(events.at(-1)[1].reason, 'Force and Acceleration extension stopped receiving data');
    } finally {
        peripheral.disconnect();
    }
});

test('the stock VM socket can reopen after a close from the iOS Swift channel', async t => {
    transportFixture(t);
    const oldStorage = globalThis.localStorage;
    t.after(() => { globalThis.localStorage = oldStorage; });
    globalThis.localStorage = {getItem: () => 'original'};
    window.WebSocket = globalThis.WebSocket;
    window.__BRICKWRIGHT_SCRATCHLINK_ORIGINAL__ = true;
    const calls = [];
    window.__TAURI__ = {
        event: {listen: () => assert.fail('the Swift route should use its channel')},
        core: {
            Channel: class { constructor (receive) { this.receive = receive; } },
            async invoke (name, args) { calls.push({name, args}); }
        }
    };
    const {default: installBridge} = await import('../overlay/scratch-gui/src/lib/native-scratch-link-bridge.js');
    assert.equal(installBridge(), 'installed');
    globalThis.WebSocket = window.WebSocket;

    const closed = [];
    const messages = [];
    let openCount = 0;
    const transport = new ScratchLinkWebSocket('BLE');
    transport.setOnOpen(() => openCount++);
    transport.setOnClose(event => closed.push(event));
    transport.setOnError(error => assert.fail(String(error)));
    transport.setHandleMessage(message => messages.push(message));
    t.after(() => transport.close());

    transport.open();
    await flush();
    assert.equal(openCount, 1);
    assert.equal(transport.isOpen(), true);
    const {channel, sessionId} = calls[0].args;
    transport.sendMessage({jsonrpc: '2.0', id: 8, method: 'discover'});
    await flush();
    assert.equal(calls[1].name, 'plugin:scratchlink-original|send_frame');
    channel.receive({sessionId, code: 1011, reason: 'Bluetooth request timed out: discover'});
    assert.equal(transport.isOpen(), false);
    assert.deepEqual(closed.map(event => event.reason), ['Bluetooth request timed out: discover']);

    transport.open();
    await flush();
    assert.equal(openCount, 2);
    assert.equal(transport.isOpen(), true);
    const replacement = calls.filter(call => call.name.endsWith('|open_session'))[1];
    const frame = JSON.stringify({jsonrpc: '2.0', id: 8, result: 42});
    channel.receive({sessionId, frame});
    channel.receive({sessionId: replacement.args.sessionId, frame});
    assert.deepEqual(messages, [{jsonrpc: '2.0', id: 8, result: 42}]);
    transport.close();
    await flush();
});
