import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {test} from 'node:test';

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
    [BLE, 'startNotifications', device => device.startNotifications('service', 'characteristic')],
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
        const first = operation(device);
        const firstRequest = socket.sent.at(-1);
        assert.equal(firstRequest.method, method);
        const second = operation(device);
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

test('a late BLE stop reply cannot erase a subsequent subscription on the same endpoint', async t => {
    const {device, socket, acknowledge, notify} = await connectedBle(t);
    const received = [];
    const start = device.startNotifications(0x1800, 0x2a00, message => received.push(['old', message]));
    acknowledge(null);
    await start;

    const stopped = device.stopNotifications(0x1800, 0x2a00);
    const stopRequest = socket.sent.at(-1);
    const restarted = device.startNotifications(0x1800, 0x2a00, message => received.push(['new', message]));
    assert.equal(socket.sent.at(-1).method, 'startNotifications');
    acknowledge(null);
    await restarted;
    socket.receive({id: stopRequest.id, result: null});
    await stopped;
    notify({characteristicId: 0x2a00, message: 'AQ=='});
    assert.deepEqual(received, [['new', 'AQ==']]);
});

test('a combined read can restart a stopped BLE subscription without supplying a callback', async t => {
    const {device, socket, acknowledge} = await connectedBle(t);
    const started = device.startNotifications(0x1800, 0x2a00);
    acknowledge(null);
    await started;

    const firstStop = device.stopNotifications(0x1800, 0x2a00);
    const stopRequest = socket.sent.at(-1);
    const read = device.read(0x1800, 0x2a00, true);
    acknowledge({message: 'AQ=='});
    await read;
    socket.receive({id: stopRequest.id, result: null});
    await firstStop;
    const secondStop = device.stopNotifications(0x1800, 0x2a00);
    const secondStopRequest = socket.sent.at(-1);
    assert.equal(secondStopRequest.method, 'stopNotifications');
    assert.notEqual(secondStopRequest.id, stopRequest.id);
    acknowledge(null);
    await secondStop;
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
