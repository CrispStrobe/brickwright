// SPDX-License-Identifier: BSD-3-Clause
import {afterEach, beforeEach, test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const MODULE = resolve(here, '../overlay/scratch-gui/src/lib/virtual-hub/web-bluetooth-shim.js');
const SERVICE = '0000fd02-0000-1000-8000-00805f9b34fb';
const RX = '0000fd02-0001-1000-8000-00805f9b34fb';
const TX = '0000fd02-0002-1000-8000-00805f9b34fb';

let delegated;
const real = {
    requestDevice: async options => {
        delegated = options;
        return {id: 'real'};
    },
    getAvailability: async () => true,
    getDevices: async () => [{id: 'remembered'}]
};

Object.defineProperty(globalThis, 'navigator', {
    value: {bluetooth: real}, configurable: true, writable: true
});

const {default: install, registerVirtualPeripheral, clearVirtualPeripheralsForTest} = await import(MODULE);

beforeEach(() => {
    clearVirtualPeripheralsForTest();
    delegated = null;
    Object.defineProperty(navigator, 'bluetooth', {value: real, configurable: true});
    delete globalThis.__brickwrightChooseVirtualBluetooth;
});

afterEach(() => delete globalThis.__brickwrightChooseVirtualBluetooth);

test('an empty registry delegates byte-for-byte to the existing implementation', async () => {
    install();
    const options = {filters: [{services: [SERVICE]}], optionalServices: [SERVICE]};
    assert.equal((await navigator.bluetooth.requestDevice(options)).id, 'real');
    assert.equal(delegated, options);
    assert.deepEqual(await navigator.bluetooth.getDevices(), [{id: 'remembered'}]);
});

test('discovers, connects, writes and receives a notification', async () => {
    let sink = null;
    let closeTransport = null;
    let connected = 0;
    let disconnected = 0;
    const writes = [];
    registerVirtualPeripheral(() => ({
        id: 'virtual-spike-1',
        name: 'Virtual SPIKE Prime',
        services: [{
            uuid: SERVICE,
            characteristics: [{uuid: RX}, {uuid: TX}]
        }],
        connect: () => { connected++; },
        disconnect: () => { disconnected++; },
        setTransportClose: close => { closeTransport = close; },
        onWrite: (uuid, bytes, withResponse) => writes.push({uuid, bytes: [...bytes], withResponse}),
        setNotificationSink: value => { sink = value; }
    }));
    globalThis.__brickwrightChooseVirtualBluetooth = candidates => candidates[0];
    install();

    const device = await navigator.bluetooth.requestDevice({
        filters: [{namePrefix: 'Virtual SPIKE', services: [SERVICE]}]
    });
    assert.equal(device.id, 'virtual-spike-1');
    const server = await device.gatt.connect();
    assert.equal(connected, 1);
    const service = await server.getPrimaryService(SERVICE.toUpperCase());
    const rx = await service.getCharacteristic(RX);
    await rx.writeValueWithoutResponse(Uint8Array.of(1, 2, 3));
    assert.deepEqual(writes, [{uuid: RX, bytes: [1, 2, 3], withResponse: false}]);

    const tx = await service.getCharacteristic(TX);
    await tx.startNotifications();
    let notification = null;
    tx.addEventListener('characteristicvaluechanged', event => {
        notification = [...new Uint8Array(event.target.value.buffer)];
    });
    sink(TX, Uint8Array.of(4, 5));
    assert.deepEqual(notification, [4, 5]);

    let closed = false;
    device.addEventListener('gattserverdisconnected', () => { closed = true; });
    assert.equal(typeof closeTransport, 'function');
    closeTransport();
    assert.equal(closeTransport, null);
    assert.equal(disconnected, 1);
    assert.equal(closed, true);
});

test('nonmatching virtual devices still delegate to real Bluetooth', async () => {
    registerVirtualPeripheral(() => ({id: 'other', name: 'Other', services: []}));
    install();
    assert.equal((await navigator.bluetooth.requestDevice({filters: [{services: [SERVICE]}]})).id, 'real');
});


test('virtual-only requests never invoke physical Bluetooth for missing, unsupported or cancelled selections', async () => {
    const chooser = () => null;
    chooser.virtualOnly = true;
    globalThis.__brickwrightChooseVirtualBluetooth = chooser;
    install();
    await assert.rejects(navigator.bluetooth.requestDevice({acceptAllDevices: true}), {name: 'NotFoundError'});
    await assert.rejects(navigator.bluetooth.requestDevice({filters: [{manufacturerData: []}]}), {name: 'NotFoundError'});
    registerVirtualPeripheral(() => ({id: 'virtual', name: 'Virtual', services: []}));
    await assert.rejects(navigator.bluetooth.requestDevice({acceptAllDevices: true}), {name: 'NotFoundError'});
    assert.equal(delegated, null, 'no physical request was made');
});

const virtual = (fields = {}) => ({
    id: 'brick', name: 'Virtual brick',
    services: [{uuid: SERVICE, characteristics: [{uuid: RX}, {uuid: TX}]}],
    ...fields
});
const options = {filters: [{services: [SERVICE]}]};
const chooseFirst = candidates => candidates[0];
async function offer (peripheral) {
    registerVirtualPeripheral(() => peripheral);
    globalThis.__brickwrightChooseVirtualBluetooth = chooseFirst;
    install();
    return navigator.bluetooth.requestDevice(options);
}

test('disconnected services and characteristics cannot access the hub or become valid again after reconnect', async () => {
    let writes = 0;
    const device = await offer(virtual({onWrite () { writes++; }, read: () => Uint8Array.of(7)}));
    await assert.rejects(device.gatt.getPrimaryServices(), {name: 'NetworkError'});
    const gatt = await device.gatt.connect();
    const before = await gatt.getPrimaryService(SERVICE);
    const old = await before.getCharacteristic(RX);
    gatt.disconnect();
    await assert.rejects(old.writeValue(Uint8Array.of(1)), {name: 'NetworkError'});
    await assert.rejects(old.readValue(), {name: 'NetworkError'});
    await assert.rejects(before.getCharacteristics(), {name: 'NetworkError'});
    await gatt.connect();
    await assert.rejects(old.startNotifications(), {name: 'NetworkError'});
    const fresh = await (await gatt.getPrimaryService(SERVICE)).getCharacteristic(RX);
    await fresh.writeValue(Uint8Array.of(2));
    assert.equal(writes, 1);
    gatt.disconnect();
});

test('a late read or write acknowledgement from an old GATT connection is rejected', async () => {
    const read = Promise.withResolvers(), write = Promise.withResolvers();
    const device = await offer(virtual({read: () => read.promise, onWrite: () => write.promise}));
    const gatt = await device.gatt.connect();
    const characteristic = await (await gatt.getPrimaryService(SERVICE)).getCharacteristic(RX);
    const reading = assert.rejects(characteristic.readValue(), {name: 'NetworkError'});
    const writing = assert.rejects(characteristic.writeValue(Uint8Array.of(7)), {name: 'NetworkError'});
    gatt.disconnect();
    await gatt.connect();
    read.resolve(Uint8Array.of(42));
    write.resolve();
    await Promise.all([reading, writing]);
    assert.equal(characteristic.value, null);
    gatt.disconnect();
});

test('concurrent GATT connects share one opening and an established connection is reused', async () => {
    const gate = Promise.withResolvers();
    let opens = 0;
    const device = await offer(virtual({connect () { opens++; return gate.promise; }}));
    const first = device.gatt.connect();
    const second = device.gatt.connect();
    await Promise.resolve();
    assert.equal(opens, 1);
    gate.resolve();
    await Promise.all([first, second]);
    await device.gatt.connect();
    assert.equal(opens, 1);
    device.gatt.disconnect();
});

test('disconnecting during GATT open retires the first attempt before a reconnect starts', async () => {
    const gate = Promise.withResolvers();
    const history = [];
    const device = await offer(virtual({
        connect () { history.push('connect'); return gate.promise; },
        disconnect () { history.push('disconnect'); }
    }));
    const first = assert.rejects(device.gatt.connect(), {name: 'NetworkError'});
    await Promise.resolve();
    device.gatt.disconnect();
    const next = device.gatt.connect();
    await Promise.resolve();
    assert.deepEqual(history, ['connect']);
    gate.resolve();
    await first;
    await next;
    assert.deepEqual(history, ['connect', 'disconnect', 'connect']);
    assert.equal(device.gatt.connected, true);
    device.gatt.disconnect();
});

test('a failed notification setup rolls back a partially opened GATT session and allows retry', async () => {
    let closes = 0, closeTransport;
    let fail = true;
    const device = await offer(virtual({
        disconnect () { closes++; },
        setTransportClose: close => { closeTransport = close; },
        setNotificationSink (sink) {
            if (sink && fail) { fail = false; throw new Error('sink rejected'); }
        }
    }));
    await assert.rejects(device.gatt.connect(), /sink rejected/);
    assert.equal(device.gatt.connected, false);
    assert.equal(closeTransport, null);
    assert.equal(closes, 1);
    await device.gatt.connect();
    device.gatt.disconnect();
});

test('a disconnect event and hardware cleanup still happen if removing a sink throws', async () => {
    let closes = 0, events = 0;
    const device = await offer(virtual({
        disconnect () { closes++; },
        setNotificationSink (sink) { if (!sink) throw new Error('could not remove sink'); }
    }));
    device.addEventListener('gattserverdisconnected', () => events++);
    await device.gatt.connect();
    assert.throws(() => device.gatt.disconnect(), /could not remove sink/);
    assert.equal(device.gatt.connected, false);
    assert.equal(closes, 1);
    assert.equal(events, 1);
});

test('notification setup is idempotent and a failed subscription does not dispatch values', async () => {
    let sink, starts = 0, notifications = 0;
    const device = await offer(virtual({
        setNotificationSink: handler => { sink = handler; },
        onStartNotifications () {
            if (++starts === 1) throw new Error('subscription refused');
        }
    }));
    const gatt = await device.gatt.connect();
    const tx = await (await gatt.getPrimaryService(SERVICE)).getCharacteristic(TX);
    tx.addEventListener('characteristicvaluechanged', () => notifications++);
    await assert.rejects(tx.startNotifications(), /subscription refused/);
    sink(TX, Uint8Array.of(1));
    assert.equal(notifications, 0);
    await Promise.all([tx.startNotifications(), tx.startNotifications()]);
    sink(TX, Uint8Array.of(2));
    assert.equal(starts, 2);
    assert.equal(notifications, 1);
    await tx.stopNotifications();
    sink(TX, Uint8Array.of(3));
    assert.equal(notifications, 1);
    gatt.disconnect();
});

test('late notification and transport-close callbacks belong only to their original GATT connection', async () => {
    let sink, close, oldNotices = 0, newNotices = 0;
    const device = await offer(virtual({
        setNotificationSink: cb => { sink = cb; },
        setTransportClose: cb => { close = cb; }
    }));
    const gatt = await device.gatt.connect();
    const old = await (await gatt.getPrimaryService(SERVICE)).getCharacteristic(TX);
    await old.startNotifications();
    old.addEventListener('characteristicvaluechanged', () => oldNotices++);
    const oldSink = sink, oldClose = close;
    gatt.disconnect();
    await gatt.connect();
    const current = await (await gatt.getPrimaryService(SERVICE)).getCharacteristic(TX);
    current.addEventListener('characteristicvaluechanged', () => newNotices++);
    await current.startNotifications();
    oldSink(TX, Uint8Array.of(1));
    oldClose();
    sink(TX, Uint8Array.of(2));
    assert.equal(gatt.connected, true);
    assert.deepEqual([oldNotices, newNotices], [0, 1]);
    gatt.disconnect();
});

test('re-registering the same factory does not revive an offer from before removal', async () => {
    const gate = Promise.withResolvers();
    let disposed = 0;
    const factory = () => virtual({dispose () { disposed++; }});
    const unregister = registerVirtualPeripheral(factory);
    globalThis.__brickwrightChooseVirtualBluetooth = candidates => gate.promise.then(() => candidates[0]);
    install();
    const stale = assert.rejects(navigator.bluetooth.requestDevice(options), {name: 'NotFoundError'});
    unregister();
    registerVirtualPeripheral(factory);
    gate.resolve();
    await stale;
    assert.equal(disposed, 1);
    assert.equal(delegated, null);
});

test('a selected device cannot connect after its virtual provider has stopped offering it', async () => {
    let present = true, connects = 0;
    const device = await offer(virtual({isAvailable: () => present, connect () { connects++; }}));
    present = false;
    await assert.rejects(device.gatt.connect(), {name: 'NotFoundError'});
    assert.equal(connects, 0);
});

test('a replaced virtual chooser does not send its cancelled selection to the physical chooser', async () => {
    const gate = Promise.withResolvers();
    registerVirtualPeripheral(() => virtual());
    globalThis.__brickwrightChooseVirtualBluetooth = () => gate.promise;
    install();
    const stale = assert.rejects(navigator.bluetooth.requestDevice(options), {name: 'NotFoundError'});
    globalThis.__brickwrightChooseVirtualBluetooth = Object.assign(candidates => candidates[0], {virtualOnly: true});
    gate.resolve(null);
    await stale;
    assert.equal(delegated, null);
});

test('discovery disposes earlier virtual candidates if a later factory throws', async () => {
    let disposed = 0;
    registerVirtualPeripheral(() => virtual({dispose () { disposed++; }}));
    registerVirtualPeripheral(() => { throw new Error('bad virtual provider'); });
    install();
    await assert.rejects(navigator.bluetooth.requestDevice(options), /bad virtual provider/);
    assert.equal(disposed, 1);
});

test('Robot Lab offers both hubs of the same type and retires a selection from the old scene', async () => {
    const {registerRobotLabBlePeripherals} = await import('../overlay/scratch-gui/src/lib/virtual-hub/lab-ble-peripherals.js');
    const {LWP3_SERVICE} = await import('../overlay/scratch-gui/src/lib/bw-sim/hubs/lwp3/lwp3-protocol.js');
    const make = id => ({protocol: 'lwp3', id, profile: {id: 'boost'},
        type: {advertisedName: `Hub ${id}`, systemType: 0x40}});
    let hubs = [make(1), make(2)];
    const unregister = registerRobotLabBlePeripherals(() => hubs);
    globalThis.__brickwrightChooseVirtualBluetooth = entries => {
        assert.deepEqual(entries.map(entry => entry.hubState), hubs);
        return entries[1];
    };
    install();
    try {
        const device = await navigator.bluetooth.requestDevice({filters: [{services: [LWP3_SERVICE]}]});
        assert.equal(device.name, 'Hub 2');
        hubs = [make(1), make(2)];
        await assert.rejects(device.gatt.connect(), {name: 'NotFoundError'});
    } finally {
        unregister();
    }
});
