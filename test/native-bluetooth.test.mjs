/**
 * The native Bluetooth path, exercised end to end against a fake native server.
 *
 * THE DEFECT THIS GATES
 * ---------------------
 * The LEGO extensions default to a connection type called "ble", which is
 * `navigator.bluetooth`. No webview Brickwright ships on has Web Bluetooth —
 * WKWebView (iOS and macOS) has never implemented it — so in the app the
 * default path threw inside the extension's own try/catch, logged to a console
 * that does not exist on a phone, and the block silently did nothing. The
 * second connection type, "scratchlink", dialled only the LEGACY Scratch Link
 * host, which nothing in the app listens on, AND read `.peripheralId` off
 * `discover`'s reply — which is `null`, because Scratch Link streams what it
 * finds as notifications. Both paths were dead, and neither said so.
 *
 * So this file asserts behaviour, not shape: it stands up a fake Scratch-Link
 * server and drives the whole chain a hub connection actually makes
 * (requestDevice → connect → service → characteristic → notify → write). A
 * regression in any link fails here rather than on a child's iPad.
 */
import {test, describe, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {balancedAfter} from './helpers/js-scope.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const LIB = resolve(here, '../overlay/scratch-gui/src/lib');
const EXT = resolve(here, '../overlay/scratch-vm/src/extensions/crispstrobe');

const BOOST_SERVICE = '00001623-1212-efde-1623-785feabcd123';
const BOOST_CHAR = '00001624-1212-efde-1623-785feabcd123';

/* ------------------------------------------------------------- DOM double */

class El {
    constructor (tag) {
        this.tagName = tag;
        this.children = [];
        this.listeners = {};
        this.parentNode = null;
        this.attributes = new Map();
        this._text = '';
    }
    setAttribute (name, value) { this.attributes.set(name, value); }
    getAttribute (name) { return this.attributes.get(name) ?? null; }
    hasAttribute (name) { return this.attributes.has(name); }
    removeAttribute (name) { this.attributes.delete(name); }
    contains (node) {
        for (let parent = node; parent; parent = parent.parentNode) {
            if (parent === this) return true;
        }
        return false;
    }
    get isConnected () { return body.contains(this); }
    focus () {
        for (let parent = this; parent; parent = parent.parentNode) {
            if (parent.hasAttribute('inert')) return;
        }
        if (this.isConnected) document.activeElement = this;
    }
    appendChild (child) {
        this.children.push(child);
        child.parentNode = this;
        return child;
    }
    removeChild (child) {
        if (child.contains(document.activeElement)) document.activeElement = body;
        this.children = this.children.filter(c => c !== child);
        child.parentNode = null;
    }
    addEventListener (type, fn) {
        (this.listeners[type] = this.listeners[type] || []).push(fn);
    }
    click () {
        (this.listeners.click || []).forEach(fn => fn({}));
    }
    select () {}
    get textContent () {
        return this._text;
    }
    set textContent (value) {
        this._text = value;
        this.children = [];
    }
    /** Own text plus every descendant's, which is how a row is identified. */
    get deepText () {
        return this._text + this.children.map(c => c.deepText).join(' ');
    }
}

const walk = node => [node, ...node.children.flatMap(walk)];

/**
 * Bound anything that could otherwise wait for a user. Without this, a
 * regression that lets the chooser open when it should have refused does not
 * fail the run — it hangs it, and a hung run reads as a stuck machine rather
 * than as a bug.
 */
const within = (promise, ms, what) => Promise.race([
    promise,
    new Promise((_, reject) =>
        setTimeout(() => reject(new Error(`${what} did not settle within ${ms}ms`)), ms))
]);

/** The chooser row for a named device, as a user would find it. */
const rowFor = (body, name) => walk(body).find(n =>
    n.tagName === 'button' && n.deepText.includes(name));

/* ---------------------------------------------------- fake Scratch Link */

/** What the native side is told to do, and what it answers. */
class FakeNative {
    constructor () {
        this.reset();
    }
    reset () {
        this.sent = [];
        this.status = {
            platform: 'ios',
            authorization: 'allowed',
            powerState: 'poweredOn',
            usable: true,
            scanning: false,
            connected: false,
            advice: null,
            handler: true,
            scanFilters: {serviceData: true, exclusionFilters: true}
        };
        this.peripherals = [{peripheralId: 'A1B2', name: 'LEGO Move Hub', rssi: -55}];
        this.characteristicProperties = {read: true, write: true, writeWithoutResponse: true, notify: true};
        this.plainServices = false;
        this.sockets = [];
        this.refuse = new Set();
    }
    handle (socket, msg) {
        this.sent.push(msg);
        const reply = result =>
            socket.deliver({jsonrpc: '2.0', id: msg.id, result});
        switch (msg.method) {
        case 'ping':
            return reply(42);
        case 'getStatus':
            if (this.refuse.has('getStatus')) {
                // How the REAL Scratch Link answers a method it does not have:
                // the spec's code, the category in `message`, detail in `data`.
                return socket.deliver({
                    jsonrpc: '2.0',
                    id: msg.id,
                    error: {code: -32601, message: 'Method Not Found', data: 'getStatus'}
                });
            }
            return reply(this.status);
        case 'discover':
            if (this.refuse.has('discover')) {
                return socket.deliver({
                    jsonrpc: '2.0',
                    id: msg.id,
                    error: {code: -32000, message: 'the radio refused the scan'}
                });
            }
            reply(null);
            this.peripherals.forEach(p => socket.deliver(
                {jsonrpc: '2.0', method: 'didDiscoverPeripheral', params: p}));
            return socket.deliver({
                jsonrpc: '2.0',
                method: 'discoverDidFinish',
                params: {count: this.peripherals.length}
            });
        case 'stopDiscovery':
            return reply(null);
        case 'connect':
            this.status.connected = true;
            return reply(null);
        case 'disconnect':
        case 'forgetDevice':
            this.status.connected = false;
            return reply(null);
        case 'getServices':
            if (this.refuse.has('getServices')) {
                return socket.deliver({
                    jsonrpc: '2.0',
                    id: msg.id,
                    error: {code: -32000, message: 'unknown method: getServices'}
                });
            }
            if (this.plainServices) {
                // How the REAL Scratch Link answers: canonical UUID strings,
                // not objects (BLESession maps through getCanonicalUUIDString).
                return reply([BOOST_SERVICE]);
            }
            return reply([{
                uuid: BOOST_SERVICE,
                characteristics: [{
                    uuid: BOOST_CHAR,
                    properties: this.characteristicProperties,
                    descriptors: []
                }]
            }]);
        case 'startNotifications':
            return reply(null);
        case 'stopNotifications':
            if (this.refuse.has('stopNotifications')) {
                return socket.deliver({
                    id: msg.id,
                    error: {code: -32601, message: 'Method Not Found', data: 'stopNotifications'}
                });
            }
            return reply(null);
        case 'write':
            return reply(msg.params.message.length);
        case 'read':
            return reply({message: 'AQID', encoding: 'base64'});
        default:
            return socket.deliver({
                jsonrpc: '2.0',
                id: msg.id,
                error: {code: -32000, message: `unknown method: ${msg.method}`}
            });
        }
    }
    /** Push an unsolicited notification, as a hub sending sensor data does. */
    notify (method, params) {
        this.sockets.forEach(s => s.deliver({jsonrpc: '2.0', method, params}));
    }
}

const native = new FakeNative();

class FakeWebSocket {
    constructor (url) {
        this.url = url;
        this.readyState = 0;
        native.sockets.push(this);
        // Opening is asynchronous in every real implementation; making it
        // synchronous here would hide ordering bugs rather than catch them.
        setTimeout(() => {
            this.readyState = 1;
            if (this.onopen) this.onopen({});
        }, 0);
    }
    send (text) {
        native.handle(this, JSON.parse(text));
    }
    deliver (message) {
        setTimeout(() => {
            if (this.readyState === 1 && this.onmessage) {
                this.onmessage({data: JSON.stringify(message)});
            }
        }, 0);
    }
    close () {
        this.finishClose(1000);
    }
    finishClose (code, reason = '') {
        if (this.readyState === 3) return;
        this.readyState = 3;
        native.sockets = native.sockets.filter(s => s !== this);
        this.onclose?.({code, reason});
    }
}
FakeWebSocket.OPEN = 1;

/* ------------------------------------------------------------------ setup */

const body = new El('body');
const define = (name, value) =>
    Object.defineProperty(globalThis, name, {value, configurable: true, writable: true});

define('window', {
    __TAURI__: {},
    isSecureContext: false,
    location: {origin: 'tauri://localhost', hash: ''},
    addEventListener: () => {}
});
define('navigator', {userAgent: 'test-harness'});
const documentEvents = new EventTarget();
define('document', {
    body,
    activeElement: body,
    addEventListener: documentEvents.addEventListener.bind(documentEvents),
    removeEventListener: documentEvents.removeEventListener.bind(documentEvents),
    createElement: tag => new El(tag),
    createTextNode: text => {
        const n = new El('#text');
        n._text = text;
        return n;
    }
});
define('WebSocket', FakeWebSocket);

const {default: installNativeWebBluetooth, canonicalUuid} =
    await import(`${LIB}/native-web-bluetooth.js`);
const {selfTestReport, getSession, scratchLinkRouteReport} = await import(`${LIB}/native-ble.js`);

/* ------------------------------------------------------------------ tests */

const useControlledSockets = t => {
    const session = getSession();
    session.close();
    const sockets = [];
    class ControlledSocket {
        static OPEN = 1;
        readyState = 0;
        constructor () { sockets.push(this); }
        open () { this.readyState = 1; this.onopen?.(); }
        close () { this.readyState = 2; }
        finishClose () { this.readyState = 3; this.onclose?.({code: 1006}); }
        send (body) { this.sent = JSON.parse(body); }
        receive (message) { this.onmessage?.({data: JSON.stringify(message)}); }
    }
    define('WebSocket', ControlledSocket);
    t.after(() => {
        for (const socket of sockets) socket.finishClose();
        define('WebSocket', FakeWebSocket);
    });
    return sockets;
};

test('a late close from a timed-out socket cannot interrupt a Bluetooth retry', async t => {
    const session = getSession();
    const sockets = useControlledSockets(t);
    const schedule = globalThis.setTimeout;
    let expireOpen;
    t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
        if (delay === 8000) expireOpen = callback;
        return schedule(callback, delay, ...args);
    });
    let oldNotifications = 0;
    const unsubscribe = session.on('test-notification', () => { oldNotifications++; });
    t.after(unsubscribe);

    const first = session.open();
    const timedOut = assert.rejects(first, {name: 'NetworkError', message: /built-in Bluetooth service did not answer/});
    expireOpen();
    await timedOut;

    const pending = session.request('ping', {});
    // Observe rejection immediately so a broken implementation cannot leak an unhandled promise.
    const outcome = pending.then(value => ({value}), error => ({error}));
    const [old, current] = sockets;
    current.open();
    await Promise.resolve();
    old.receive({method: 'test-notification', params: {}});
    old.finishClose();
    assert.equal(oldNotifications, 0);
    assert.equal(session.isOpen, true);
    current.receive({id: current.sent.id, result: 42});
    assert.deepEqual(await outcome, {value: 42});
    current.receive({method: 'test-notification'});
    assert.equal(oldNotifications, 1, 'a current notification can omit optional params');

    const interrupted = assert.rejects(session.request('ping', {}), /Bluetooth connection closed/);
    await Promise.resolve();
    session.close();
    const reconnect = session.open();
    assert.equal(session.open(), reconnect, 'concurrent callers share the replacement attempt');
    current.finishClose();
    const replacement = sockets[2];
    replacement.open();
    await reconnect;
    await interrupted;
    assert.equal(session.isOpen, true);

    session.close();
    replacement.finishClose();
    const cancelled = assert.rejects(session.open(), /Bluetooth connection closed/);
    const opening = sockets[3];
    session.close();
    assert.equal(opening.readyState, 2, 'disconnect closes a socket that is still opening');
    opening.finishClose();
    await cancelled;
    assert.equal(session.isOpen, false);
});

describe('closing the shared native Bluetooth socket', () => {
    test('an opening socket can be cancelled and replaced before its close event', async t => {
        const sockets = useControlledSockets(t);
        const session = getSession();
        const cancelled = assert.rejects(session.open(), /Bluetooth connection closed/);
        cancelled.catch(() => {});
        const old = sockets[0];
        const staleOpen = old.onopen;
        const staleClose = old.onclose;
        session.close();
        const reconnect = session.open();
        reconnect.catch(() => {});

        assert.equal(sockets.length, 2);
        assert.equal(old.readyState, 2);
        await within(cancelled, 1000, 'cancel the opening socket');
        sockets[1].open();
        await reconnect;
        staleOpen();
        staleClose({code: 1006});
        assert.equal(session.isOpen, true);
    });

    test('a socket already closing is replaced even if the handshake never completed', async t => {
        const sockets = useControlledSockets(t);
        const session = getSession();
        const cancelled = assert.rejects(session.open(), /Bluetooth connection closed/);
        cancelled.catch(() => {});
        sockets[0].close();
        const reconnect = session.open();
        reconnect.catch(() => {});

        assert.equal(sockets.length, 2);
        sockets[1].open();
        await reconnect;
        await within(cancelled, 1000, 'retire a socket already closing');
        assert.equal(session.isOpen, true);
    });

    test('closing rejects pending requests and starts teardown before notifying reconnect listeners', async t => {
        const sockets = useControlledSockets(t);
        const session = getSession();
        const opening = session.open();
        const old = sockets[0];
        old.open();
        await opening;

        const request = assert.rejects(session.request('ping', {}), {name: 'NetworkError', message: /Bluetooth connection closed/});
        request.catch(() => {});
        await Promise.resolve();
        let reconnect;
        let callbacks = 0;
        const staleClose = old.onclose;
        const off = session.on('sessionDidClose', () => {
            callbacks++;
            if (callbacks === 1) {
                assert.equal(old.readyState, 2);
                reconnect = session.open();
            }
        });
        t.after(off);
        session.close();
        assert.equal(callbacks, 1);
        assert.equal(session.isOpen, false);
        assert.equal(session._pending.size, 0);
        await within(request, 1000, 'reject a request before the close event');
        sockets[1].open();
        await reconnect;
        staleClose({code: 1006});
        assert.equal(callbacks, 1);
        assert.equal(session.isOpen, true);
    });

    test('a transport close failure releases the session for retry', async t => {
        const sockets = useControlledSockets(t);
        const session = getSession();
        const opening = session.open();
        const old = sockets[0];
        old.open();
        await opening;
        t.mock.method(old, 'close', () => { throw new Error('native close failed'); });

        session.close();
        const retry = session.open();
        assert.equal(sockets.length, 2);
        sockets[1].open();
        await retry;
        assert.equal(session.isOpen, true);
    });

    test('a socket that closes during send rejects with NetworkError and releases its pending request', async t => {
        const sockets = useControlledSockets(t);
        const session = getSession();
        const opening = session.open();
        const socket = sockets[0];
        socket.open();
        await opening;
        t.mock.method(socket, 'send', () => {
            socket.close();
            throw new DOMException('socket is closing', 'InvalidStateError');
        });
        await assert.rejects(session.request('ping', {}), {name: 'NetworkError'});
        assert.equal(session._pending.size, 0);
        socket.finishClose();
    });

    test('a peer that refuses the handshake still reports the refusal', async t => {
        const sockets = useControlledSockets(t);
        const session = getSession();
        const opening = assert.rejects(session.open(), {name: 'NetworkError', message: /refused the connection/});
        sockets[0].finishClose();
        await opening;
        assert.equal(session.isOpen, false);
    });

    test('a peer application error retires the socket and rejects pending requests with its reason', async t => {
        const sockets = useControlledSockets(t);
        const session = getSession();
        const opening = session.open();
        const old = sockets[0];
        old.open();
        await opening;
        const requests = Promise.all(['read', 'write'].map(method =>
            assert.rejects(session.request(method, {}), {
                name: 'NetworkError', message: 'Peripheral disconnected'
            })
        ));
        requests.catch(() => {});
        await Promise.resolve();
        assert.equal(session._pending.size, 2);
        const staleMessage = old.onmessage;
        old.receive({
            id: null,
            error: {code: -32500, message: 'Application Error', data: 'Peripheral disconnected'}
        });
        await within(requests, 1000, 'peer error rejects outstanding requests');
        assert.equal(old.readyState, 2);
        assert.equal(session._pending.size, 0);

        const reopening = session.open();
        sockets[1].open();
        await reopening;
        staleMessage({data: JSON.stringify({id: null, error: {code: -32500, message: 'stale'}})});
        assert.equal(session.isOpen, true);
    });

    test('generic protocol errors and wire notifications cannot retire a live session', async t => {
        const sockets = useControlledSockets(t);
        const session = getSession();
        const opening = session.open();
        const socket = sockets[0];
        socket.open();
        await opening;
        let closed = 0;
        t.after(session.on('sessionDidClose', () => closed++));
        const request = session.request('ping', {});
        await Promise.resolve();
        socket.receive({id: null, error: {code: -32700, message: 'Parse Error'}});
        socket.receive({method: 'sessionDidClose'});
        assert.equal(session.isOpen, true);
        assert.equal(closed, 0);
        socket.receive({id: socket.sent.id, result: 42});
        assert.equal(await within(request, 1000, 'session still accepts replies'), 42);
    });
});

describe('canonicalUuid', () => {
    test('accepts the three forms the Web Bluetooth spec accepts', () => {
        assert.equal(canonicalUuid(BOOST_SERVICE.toUpperCase()), BOOST_SERVICE);
        assert.equal(canonicalUuid(0x1623), '00001623-0000-1000-8000-00805f9b34fb');
        assert.equal(canonicalUuid('1623'), '00001623-0000-1000-8000-00805f9b34fb');
        assert.equal(canonicalUuid('battery_service'), '0000180f-0000-1000-8000-00805f9b34fb');
    });

    test('rejects numeric UUIDs that would truncate or wrap on the native wire', () => {
        assert.equal(canonicalUuid(0xffffffff), 'ffffffff-0000-1000-8000-00805f9b34fb');
        for (const invalid of [-1, 0x100000000, 1.5, NaN, Infinity]) {
            assert.throws(() => canonicalUuid(invalid), TypeError);
        }
    });

    test('refuses a name it does not know rather than inventing a UUID', () => {
        assert.throws(() => canonicalUuid('unknown_service'), /unrecognised/);
    });

    test('the Nordic UART alias keeps its vendor UUID separate from a short Bluetooth UUID', () => {
        assert.equal(canonicalUuid('nordic_uart'), '6e400001-b5a3-f393-e0a9-e50e24dcca9e');
        assert.equal(canonicalUuid(0x0001), '00000001-0000-1000-8000-00805f9b34fb');
    });
});

describe('the shim installs only where it is both needed and possible', () => {
    test('installs in the app when Web Bluetooth is absent', () => {
        assert.equal(installNativeWebBluetooth(), 'installed');
        assert.equal(typeof navigator.bluetooth.requestDevice, 'function');
        assert.equal(navigator.bluetooth.__brickwrightShim, true);
    });
});

describe('a hub connection, end to end', () => {
    beforeEach(() => {
        const sockets = native.sockets.slice();
        native.reset();
        native.sockets = sockets;
    });

    /** Drive the chooser the way a user does, once a row for `name` appears. */
    const pick = async (promise, name) => {
        for (let i = 0; i < 50; i++) {
            const row = rowFor(body, name);
            if (row) {
                row.click();
                break;
            }
            await new Promise(r => setTimeout(r, 5));
        }
        return promise;
    };

    test('requestDevice scans, offers what it found, and returns the choice', async () => {
        const device = await pick(
            navigator.bluetooth.requestDevice({filters: [{services: [BOOST_SERVICE]}]}),
            'LEGO Move Hub'
        );
        assert.equal(device.id, 'A1B2');
        assert.equal(device.name, 'LEGO Move Hub');

        const discover = native.sent.find(m => m.method === 'discover');
        assert.ok(discover, 'no scan was requested');
        assert.deepEqual(discover.params.filters, [{services: [BOOST_SERVICE]}],
            'the service filter must reach the native scan, or every BLE device in the room is offered');
        assert.deepEqual(discover.params.optionalServices, [],
            'the native boundary must receive the complete service declaration');
    });

    test('optionalServices reaches the native session allowance', async () => {
        const battery = '0000180f-0000-1000-8000-00805f9b34fb';
        await pick(navigator.bluetooth.requestDevice({
            filters: [{services: [BOOST_SERVICE]}],
            optionalServices: ['battery_service']
        }), 'LEGO Move Hub');
        const discover = native.sent.find(m => m.method === 'discover');
        assert.deepEqual(discover.params.optionalServices, [battery]);
    });

    test('service aliases become canonical UUIDs in filters, service data, and optional grants', async () => {
        await pick(navigator.bluetooth.requestDevice({
            filters: [{services: ['heart_rate'], serviceData: [{service: 'environmental_sensing'}]}],
            optionalServices: ['nordic_uart', 'health_thermometer']
        }), 'LEGO Move Hub');

        const {params} = native.sent.find(message => message.method === 'discover');
        assert.deepEqual(params.filters, [{
            services: ['0000180d-0000-1000-8000-00805f9b34fb'],
            serviceData: {'0000181a-0000-1000-8000-00805f9b34fb': {dataPrefix: []}}
        }]);
        assert.deepEqual(params.optionalServices, [
            '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
            '00001809-0000-1000-8000-00805f9b34fb'
        ]);
    });

    test('a characteristic name cannot be used to request a service grant', async () => {
        for (const options of [
            {filters: [{services: ['battery_level']}]},
            {filters: [{serviceData: [{service: 'battery_level'}]}]},
            {acceptAllDevices: true, optionalServices: ['battery_level']}
        ]) {
            await assert.rejects(navigator.bluetooth.requestDevice(options), TypeError);
        }
        assert.equal(native.sent.some(message => message.method === 'discover'), false);
    });

    test('connect → service → characteristic → notify → write all reach the radio', async () => {
        const device = await pick(
            navigator.bluetooth.requestDevice({filters: [{services: [BOOST_SERVICE]}]}),
            'LEGO Move Hub'
        );
        const server = await device.gatt.connect();
        assert.equal(server.connected, true);

        const service = await server.getPrimaryService(BOOST_SERVICE);
        const characteristic = await service.getCharacteristic(BOOST_CHAR);
        await characteristic.startNotifications();

        // Sensor data arriving from the hub must surface as the event the
        // extensions listen for, with the bytes on `.value`.
        const seen = new Promise(res =>
            characteristic.addEventListener('characteristicvaluechanged', e =>
                res(new Uint8Array(e.target.value.buffer))));
        native.notify('characteristicDidChange', {
            serviceId: BOOST_SERVICE,
            characteristicId: BOOST_CHAR,
            message: 'BQYH',
            encoding: 'base64'
        });
        assert.deepEqual(Array.from(await seen), [5, 6, 7]);

        await characteristic.writeValue(new Uint8Array([9, 8]));
        const write = native.sent.find(m => m.method === 'write');
        assert.equal(write.params.characteristicId, BOOST_CHAR);
        assert.equal(write.params.message, 'CQg=');
    });

    const pickHub = () => pick(
        navigator.bluetooth.requestDevice({filters: [{services: [BOOST_SERVICE]}]}),
        'LEGO Move Hub'
    );

    test('named, numeric, and full UUID lookups share the discovered GATT objects', async t => {
        const currentTimeService = '00001805-0000-1000-8000-00805f9b34fb';
        const currentTimeCharacteristic = '00002a2b-0000-1000-8000-00805f9b34fb';
        native.status.gattServiceGrants = true;
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'getServices') return handle(socket, message);
            assert.equal(message.params.includeAllowedServices, true);
            socket.deliver({id: message.id, result: {
                allowedServices: [currentTimeService],
                services: [{uuid: currentTimeService, characteristics: [{uuid: currentTimeCharacteristic}]}]
            }});
        });
        const {gatt} = await pick(navigator.bluetooth.requestDevice({
            filters: [{services: ['current_time']}]
        }), 'LEGO Move Hub');
        await gatt.connect();
        t.after(() => gatt.disconnect());

        const service = await gatt.getPrimaryService('current_time');
        const characteristic = await service.getCharacteristic('current_time');
        assert.equal(service.uuid, currentTimeService);
        assert.equal(characteristic.uuid, currentTimeCharacteristic);
        assert.equal(await gatt.getPrimaryService(0x1805), service);
        assert.deepEqual(await gatt.getPrimaryServices('current_time'), [service]);
        assert.equal(await service.getCharacteristic(0x2a2b), characteristic);
        assert.deepEqual(await service.getCharacteristics('current_time'), [characteristic]);
        assert.deepEqual(await service.getCharacteristics(currentTimeCharacteristic), [characteristic]);
        await assert.rejects(service.getCharacteristic('device_information'), TypeError);
        await assert.rejects(gatt.getPrimaryService('heart_rate'), {name: 'SecurityError'});
    });

    test('legacy named characteristic lookup sends the canonical characteristic ID on reads', async t => {
        native.plainServices = true;
        const {gatt} = await pickHub();
        await gatt.connect();
        t.after(() => gatt.disconnect());
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        const characteristic = await service.getCharacteristic('battery_level');
        await characteristic.readValue();
        const read = native.sent.find(message => message.method === 'read');
        assert.equal(read.params.characteristicId, '00002a19-0000-1000-8000-00805f9b34fb');
    });

    test('the disconnect handler property receives the event after GATT closes', async () => {
        const device = await pickHub();
        const {gatt} = device;
        const events = [];
        assert.equal(device.ongattserverdisconnected, null);
        device.ongattserverdisconnected = function (event) {
            events.push([this, event.target, gatt.connected]);
        };
        await gatt.connect();
        gatt.disconnect();
        assert.deepEqual(events, [[device, device, false]]);
        device.ongattserverdisconnected = null;
        await gatt.connect();
        gatt.disconnect();
        assert.equal(events.length, 1);
    });

    test('a stock Scratch Link disconnect error retires an already connected GATT device', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const device = await pickHub();
        await device.gatt.connect();
        const service = await device.gatt.getPrimaryService(BOOST_SERVICE);
        let disconnected = 0;
        device.addEventListener('gattserverdisconnected', () => disconnected++);
        const socket = native.sockets.at(-1);
        socket.onmessage({data: JSON.stringify({
            id: null, error: {code: -32500, message: 'Application Error', data: 'Peripheral disconnected'}
        })});
        assert.equal(device.gatt.connected, false);
        assert.equal(disconnected, 1);
        await assert.rejects(service.getCharacteristic(BOOST_CHAR), {name: 'NetworkError'});
    });

    test('overlapping and repeated connects send one request', async () => {
        const {gatt} = await pickHub();
        assert.deepEqual(await Promise.all([gatt.connect(), gatt.connect()]), [gatt, gatt]);
        assert.equal(await gatt.connect(), gatt);
        assert.equal(native.sent.filter(m => m.method === 'connect').length, 1);
        gatt.disconnect();
    });

    test('a closed socket cannot publish an already acknowledged GATT connection', async t => {
        const {gatt} = await pickHub();
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'connect') return handle(socket, message);
            socket.onmessage({data: JSON.stringify({id: message.id, result: null})});
            socket.finishClose(1006, 'The native bridge closed after pairing');
        });
        await assert.rejects(gatt.connect(), {
            name: 'NetworkError', message: 'The native bridge closed after pairing'
        });
        assert.equal(gatt.connected, false);
    });

    test('transport loss before the connect reply rejects with NetworkError', async t => {
        const {gatt} = await pickHub();
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'connect') return handle(socket, message);
            socket.finishClose(1006, 'The adapter stopped during pairing');
        });
        await assert.rejects(gatt.connect(), {
            name: 'NetworkError', message: 'The adapter stopped during pairing'
        });
        assert.equal(gatt.connected, false);
    });

    test('cancelling a pending native connect keeps the selection and waits to retry until release', async t => {
        t.after(() => getSession().close());
        Object.assign(native.status, {
            stopDiscovery: true, sessionSelections: true, gattDisconnect: true,
            gattDisconnectNotification: true, cancelGattConnect: true
        });
        const handle = native.handle.bind(native);
        let sawConnect;
        const connectSent = new Promise(resolve => {
            sawConnect = resolve;
        });
        let sawRelease;
        const releaseSent = new Promise(resolve => {
            sawRelease = resolve;
        });
        let first = true;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method === 'connect' && first) {
                first = false;
                native.sent.push(message);
                sawConnect(() => socket.deliver({id: message.id, result: null}));
                return;
            }
            if (message.method === 'disconnect') {
                native.sent.push(message);
                sawRelease(() => socket.deliver({id: message.id, result: null}));
                return;
            }
            return handle(socket, message);
        });
        const device = await pickHub();
        const {gatt} = device;
        const aborted = assert.rejects(gatt.connect(), {name: 'AbortError'});
        const lateConnect = await within(connectSent, 1000, 'pending native connect');
        gatt.disconnect();
        const finishRelease = await within(releaseSent, 1000, 'cancelled attempt release');
        const retry = gatt.connect();
        try {
            await within(aborted, 1000, 'cancelled connect promise');
            assert.equal(gatt.connected, false);
            assert.equal(getSession().isOpen, true);
            assert.deepEqual(await navigator.bluetooth.getDevices(), [device]);
            const connects = native.sent.filter(message => message.method === 'connect');
            assert.equal(connects.length, 1);
            const release = native.sent.find(message => message.method === 'disconnect');
            assert.deepEqual(release.params, connects[0].params);
            lateConnect();
        } finally {
            finishRelease();
        }
        await within(retry, 1000, 'retry after native release');
        const connects = native.sent.filter(message => message.method === 'connect');
        assert.equal(connects.length, 2);
        assert.notEqual(connects[1].params.disconnectToken, connects[0].params.disconnectToken);
        assert.equal(gatt.connected, true);
    });

    test('cancelling before a connect frame is sent releases no active device and leaves the session open', async t => {
        t.after(() => getSession().close());
        Object.assign(native.status, {
            stopDiscovery: true, sessionSelections: true, gattDisconnect: true,
            gattDisconnectNotification: true, cancelGattConnect: true
        });
        const {gatt} = await pickHub();
        const aborted = assert.rejects(gatt.connect(), {name: 'AbortError'});
        gatt.disconnect();
        await within(aborted, 1000, 'connect cancelled before sending');
        assert.equal(native.sent.filter(message => message.method === 'connect').length, 0);
        const release = native.sent.find(message => message.method === 'disconnect');
        assert.ok(Number.isInteger(release.params.disconnectToken));
        assert.equal(getSession().isOpen, true);
        await gatt.connect();
        assert.equal(gatt.connected, true);
    });

    test('legacy cancellation before the connect continuation reports AbortError', async t => {
        const {gatt} = await pickHub();
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'connect') return handle(socket, message);
            socket.onmessage({data: JSON.stringify({id: message.id, result: null})});
            gatt.disconnect();
        });
        await assert.rejects(gatt.connect(), {name: 'AbortError'});
        assert.equal(getSession().isOpen, false);
        assert.equal(gatt.connected, false);
        assert.ok(!native.sent.some(message => message.method === 'disconnect'));
    });

    test('reconnecting from the disconnect event fetches fresh service metadata', async () => {
        const device = await pickHub();
        const {gatt} = device;
        await gatt.connect();
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        let reconnect;
        device.addEventListener('gattserverdisconnected', () => {
            reconnect = gatt.connect();
        }, {once: true});
        getSession().close();
        assert.ok(reconnect);
        await reconnect;
        assert.notEqual(await gatt.getPrimaryService(BOOST_SERVICE), service);
        assert.equal(native.sent.filter(m => m.method === 'getServices').length, 2);
        gatt.disconnect();
    });

    test('a radio drop reconnects on the selected socket and ignores delayed notifications', async t => {
        native.status.gattDisconnectNotification = true;
        const handle = native.handle.bind(native);
        let selectedSocket;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method === 'discover') selectedSocket = socket;
            if (message.method === 'connect' || message.method === 'getServices') {
                assert.equal(socket, selectedSocket, 'GATT must use the socket that authorized the device');
            }
            return handle(socket, message);
        });
        const device = await pickHub();
        const {gatt} = device;
        await gatt.connect();
        const oldService = await gatt.getPrimaryService(BOOST_SERVICE);
        const first = native.sent.find(message => message.method === 'connect').params;
        let reconnect;
        let disconnects = 0;
        device.addEventListener('gattserverdisconnected', () => {
            if (++disconnects === 1) reconnect = gatt.connect();
        });
        const drop = (peripheralId, disconnectTokens) => selectedSocket.onmessage({data: JSON.stringify({
            method: 'peripheralDidDisconnect',
            params: {peripheralId, disconnectTokens}
        })});

        drop('another peripheral', [first.disconnectToken]);
        assert.equal(gatt.connected, true);
        drop(device.id, [first.disconnectToken]);
        assert.ok(reconnect);
        await within(reconnect, 1000, 'same-session reconnect after a radio drop');
        await assert.rejects(oldService.getCharacteristic(BOOST_CHAR), {name: 'NetworkError'});
        assert.notEqual(await gatt.getPrimaryService(BOOST_SERVICE), oldService);

        const second = native.sent.filter(message => message.method === 'connect').at(-1).params;
        assert.notEqual(second.disconnectToken, first.disconnectToken);
        drop(device.id, [first.disconnectToken]);
        assert.equal(gatt.connected, true);
        assert.equal(disconnects, 1);
        getSession().close();
    });

    test('a radio drop during connect rejects the pending attempt and ignores its late reply', async t => {
        native.status.gattDisconnectNotification = true;
        const handle = native.handle.bind(native);
        let acknowledge;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'connect') return handle(socket, message);
            const {peripheralId, disconnectToken} = message.params;
            acknowledge = () => socket.deliver({id: message.id, result: null});
            socket.deliver({
                method: 'peripheralDidDisconnect',
                params: {peripheralId, disconnectTokens: [disconnectToken]}
            });
        });
        const device = await pickHub();
        let disconnects = 0;
        device.addEventListener('gattserverdisconnected', () => disconnects++);
        await within(assert.rejects(device.gatt.connect(), {name: 'NetworkError'}), 1000, 'pending connect');
        acknowledge();
        assert.equal(device.gatt.connected, false);
        assert.equal(disconnects, 0);
        assert.equal(getSession().isOpen, true);
        getSession().close();
    });

    test('native disconnect keeps the grant and orders reconnect after radio release', async t => {
        native.status.gattDisconnect = true;
        const handle = native.handle.bind(native);
        let selectionSocket;
        let release;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method === 'discover') selectionSocket = socket;
            if (message.method === 'connect' || message.method === 'getServices') {
                assert.equal(socket, selectionSocket, 'GATT must retain the socket that authorized the device');
            }
            if (message.method !== 'disconnect') return handle(socket, message);
            native.sent.push(message);
            release = () => socket.deliver({id: message.id, result: null});
        });
        const device = await pickHub();
        const {gatt} = device;
        await gatt.connect();
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        let reconnect;
        device.addEventListener('gattserverdisconnected', () => {
            reconnect = gatt.connect();
        }, {once: true});

        gatt.disconnect();
        assert.equal(gatt.connected, false);
        assert.ok(reconnect);
        await assert.rejects(service.getCharacteristic(BOOST_CHAR), {name: 'NetworkError'});
        assert.deepEqual(native.sent.find(m => m.method === 'disconnect').params, {peripheralId: device.id});
        assert.equal(native.sent.filter(m => m.method === 'connect').length, 1);
        release();
        await within(reconnect, 1000, 'reconnect after radio release');
        assert.notEqual(await gatt.getPrimaryService(BOOST_SERVICE), service);
        assert.equal(native.sent.filter(m => m.method === 'connect').length, 2);
        getSession().close();
    });

    test('a refused native disconnect closes the session and lets a queued reconnect proceed', async t => {
        native.status.gattDisconnect = true;
        const handle = native.handle.bind(native);
        let original;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'disconnect') {
                if (message.method === 'connect') original ??= socket;
                return handle(socket, message);
            }
            native.sent.push(message);
            socket.deliver({id: message.id, error: {code: -32000, message: 'radio refused release'}});
        });
        const {gatt} = await pickHub();
        await gatt.connect();
        gatt.disconnect();
        await within(gatt.connect(), 1000, 'reconnect after closing the refused disconnect session');
        assert.notEqual(native.sockets.at(-1), original);
        assert.notEqual(original.readyState, WebSocket.OPEN);
        getSession().close();
    });

    test('transport loss during a native disconnect lets the next socket stay open', async t => {
        native.status.gattDisconnect = true;
        const handle = native.handle.bind(native);
        let releaseSocket;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'disconnect') return handle(socket, message);
            native.sent.push(message);
            releaseSocket = socket;
        });
        const {gatt} = await pickHub();
        await gatt.connect();
        gatt.disconnect();
        for (let i = 0; i < 50 && !releaseSocket; i++) {
            await new Promise(resolve => setTimeout(resolve, 5));
        }
        assert.ok(releaseSocket, 'disconnect should reach the original socket');
        getSession().close();
        await within(gatt.connect(), 1000, 'reconnect after transport loss');
        assert.notEqual(native.sockets.at(-1), releaseSocket);
        assert.equal(getSession().isOpen, true);
        getSession().close();
    });

    const BATTERY_SERVICE = '0000180f-0000-1000-8000-00805f9b34fb';
    const BATTERY_LEVEL = '00002a19-0000-1000-8000-00805f9b34fb';

    const provideServices = (t, first) => {
        const handle = native.handle.bind(native);
        const services = [
            {uuid: BOOST_SERVICE, characteristics: [{uuid: BOOST_CHAR}]},
            {uuid: BATTERY_SERVICE, characteristics: [{uuid: 0x2a19}, {uuid: '2a1a'}]}
        ];
        let count = 0;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'getServices') return handle(socket, message);
            native.sent.push(message);
            const response = count++ === 0 && first !== undefined ? first : {result: services};
            socket.deliver({id: message.id, ...response});
        });
    };

    test('reselecting a connected device refreshes its service list and keeps existing objects', async t => {
        t.after(() => getSession().close());
        native.status.stopDiscovery = true;
        native.status.sessionSelections = true;
        provideServices(t, {result: [{uuid: BOOST_SERVICE, characteristics: [{uuid: BOOST_CHAR}]}]});
        const device = await pickHub();
        const {gatt} = device;
        await gatt.connect();
        const original = await gatt.getPrimaryService(BOOST_SERVICE);
        await assert.rejects(gatt.getPrimaryService(BATTERY_SERVICE), {name: 'NotFoundError'});

        const again = await pick(navigator.bluetooth.requestDevice({
            filters: [{name: device.name}],
            optionalServices: [BATTERY_SERVICE]
        }), device.name);
        assert.equal(again, device);
        assert.ok(gatt.connected);
        assert.equal(await gatt.getPrimaryService(BOOST_SERVICE), original);
        const battery = await gatt.getPrimaryService(BATTERY_SERVICE);
        assert.equal((await battery.getCharacteristic(BATTERY_LEVEL)).uuid, BATTERY_LEVEL);
        assert.deepEqual(await gatt.getPrimaryServices(), [original, battery]);
        assert.equal(native.sent.filter(message => message.method === 'connect').length, 1);
        assert.equal(native.sent.filter(message => message.method === 'getServices').length, 2);
    });

    test('a service reply from before reselection cannot clear the new enumeration', async t => {
        t.after(() => getSession().close());
        native.status.stopDiscovery = true;
        native.status.sessionSelections = true;
        const handle = native.handle.bind(native);
        const replies = [];
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'getServices') return handle(socket, message);
            replies.push(response => socket.deliver({id: message.id, ...response}));
        });
        const waitForReply = async index => {
            for (let i = 0; i < 50 && !replies[index]; i++) {
                await new Promise(resolve => setTimeout(resolve, 5));
            }
            assert.ok(replies[index], 'expected a native service request');
            return replies[index];
        };

        const {gatt} = await pickHub();
        await gatt.connect();
        const stale = assert.rejects(gatt.getPrimaryServices(), /delayed error/);
        const rejectStale = await waitForReply(0);
        await pickHub();
        const fresh = gatt.getPrimaryService(BATTERY_SERVICE);
        const resolveFresh = await waitForReply(1);
        rejectStale({error: {code: -32000, message: 'delayed error'}});
        await stale;

        const parallel = gatt.getPrimaryServices();
        resolveFresh({result: [{uuid: BATTERY_SERVICE, characteristics: []}]});
        const service = await within(fresh, 1000, 'fresh enumeration');
        assert.deepEqual(await within(parallel, 1000, 'shared fresh enumeration'), [service]);
        assert.equal(replies.length, 2);
    });

    test('parallel service lookups share one native discovery and reuse service objects', async t => {
        provideServices(t);
        const {gatt} = await pickHub();
        await gatt.connect();
        t.after(() => gatt.disconnect());
        const [all, battery, boost] = await Promise.all([
            gatt.getPrimaryServices(),
            gatt.getPrimaryService('battery_service'),
            gatt.getPrimaryService(BOOST_SERVICE)
        ]);
        assert.deepEqual(all.map(service => service.uuid), [BOOST_SERVICE, BATTERY_SERVICE]);
        assert.equal(all[0], boost);
        assert.equal(all[1], battery);
        assert.equal(native.sent.filter(message => message.method === 'getServices').length, 1);
    });

    test('plural service and characteristic lookups honor optional UUID filters', async t => {
        provideServices(t);
        const {gatt} = await pickHub();
        await gatt.connect();
        t.after(() => gatt.disconnect());
        const onlyBattery = await gatt.getPrimaryServices(0x180f);
        assert.deepEqual(onlyBattery.map(service => service.uuid), [BATTERY_SERVICE]);
        const [battery] = onlyBattery;
        const levels = await battery.getCharacteristics('2A19');
        assert.deepEqual(levels.map(characteristic => characteristic.uuid), [BATTERY_LEVEL]);
        assert.equal(levels[0], await battery.getCharacteristic(0x2a19));
        assert.equal((await battery.getCharacteristics()).length, 2);
        await assert.rejects(gatt.getPrimaryServices(0x180a), {name: 'NotFoundError'});
        await assert.rejects(battery.getCharacteristics(0x2a1b), {name: 'NotFoundError'});
    });

    test('a failed native service discovery is reported and can be retried', async t => {
        provideServices(t, {error: {code: -32000, message: 'adapter temporarily unavailable'}});
        const {gatt} = await pickHub();
        await gatt.connect();
        t.after(() => gatt.disconnect());
        await Promise.all([
            assert.rejects(gatt.getPrimaryService('battery_service'), /temporarily unavailable/),
            assert.rejects(gatt.getPrimaryServices(), /temporarily unavailable/)
        ]);
        assert.equal(native.sent.filter(message => message.method === 'getServices').length, 1);
        assert.equal((await gatt.getPrimaryService('battery_service')).uuid, BATTERY_SERVICE);
        assert.equal(native.sent.filter(message => message.method === 'getServices').length, 2);
    });

    test('UUID lookups distinguish a missing service from an undeclared service', async t => {
        t.after(() => getSession().close());
        native.status.gattServiceGrants = true;
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'getServices') return handle(socket, message);
            native.sent.push(message);
            socket.deliver({id: message.id, result: {
                services: [{uuid: BOOST_SERVICE, characteristics: [{uuid: BOOST_CHAR}]}],
                allowedServices: [BOOST_SERVICE, 0x180f]
            }});
        });
        const device = await pick(navigator.bluetooth.requestDevice({
            filters: [{services: [BOOST_SERVICE]}],
            optionalServices: [BATTERY_SERVICE]
        }), 'LEGO Move Hub');
        const {gatt} = device;
        await gatt.connect();
        for (const get of [gatt.getPrimaryService.bind(gatt), gatt.getPrimaryServices.bind(gatt)]) {
            await assert.rejects(get('battery_service'), {name: 'NotFoundError'});
            await assert.rejects(get(0x180a), {name: 'SecurityError', message: /was not granted/});
        }

        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        assert.deepEqual(await gatt.getPrimaryServices(), [service]);
        assert.deepEqual(await gatt.getPrimaryServices(BOOST_SERVICE.toUpperCase()), [service]);
        await assert.rejects(service.getCharacteristic(0x2a19), {name: 'NotFoundError'});
        await assert.rejects(service.getCharacteristics(0x2a19), {name: 'NotFoundError'});
        const requests = native.sent.filter(message => message.method === 'getServices');
        assert.equal(requests.length, 1);
        assert.deepEqual(requests[0].params, {peripheralId: device.id, includeAllowedServices: true});
    });

    test('a malformed service grant reply can be retried on the same connection', async t => {
        t.after(() => getSession().close());
        native.status.gattServiceGrants = true;
        const handle = native.handle.bind(native);
        let requests = 0;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'getServices') return handle(socket, message);
            socket.deliver({id: message.id, result: {
                services: [{uuid: BOOST_SERVICE, characteristics: []}],
                allowedServices: requests++ === 0 ? null : [BOOST_SERVICE]
            }});
        });
        const {gatt} = await pickHub();
        await gatt.connect();
        await assert.rejects(gatt.getPrimaryService(BOOST_SERVICE), TypeError);
        assert.equal((await gatt.getPrimaryService(BOOST_SERVICE)).uuid, BOOST_SERVICE);
        assert.equal(requests, 2);
    });

    test('legacy peers retain named characteristic lookup when enumeration is unavailable', async t => {
        t.after(() => {
            getSession().close();
            native.plainServices = false;
        });
        native.plainServices = true;
        const {gatt} = await pickHub();
        await gatt.connect();
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        assert.equal((await service.getCharacteristic(BOOST_CHAR)).uuid, BOOST_CHAR);
        await assert.rejects(service.getCharacteristics(BOOST_CHAR), {name: 'NotSupportedError'});
        const message = native.sent.find(request => request.method === 'getServices');
        assert.equal(message.params.includeAllowedServices, undefined);
    });

    test('a malformed discovery reply cannot become an empty service cache', async t => {
        provideServices(t, {result: null});
        const {gatt} = await pickHub();
        await gatt.connect();
        t.after(() => gatt.disconnect());
        await assert.rejects(gatt.getPrimaryServices(), TypeError);
        assert.equal((await gatt.getPrimaryServices()).length, 2);
    });

    test('an empty discovered service list stays cached and rejects a specific lookup', async t => {
        provideServices(t, {result: []});
        const {gatt} = await pickHub();
        await gatt.connect();
        t.after(() => gatt.disconnect());
        assert.deepEqual(await gatt.getPrimaryServices(), []);
        await assert.rejects(gatt.getPrimaryServices(0x180f), {name: 'NotFoundError'});
        await assert.rejects(gatt.getPrimaryService(0x180f), {name: 'NotFoundError'});
        assert.equal(native.sent.filter(message => message.method === 'getServices').length, 1);
    });

    test('a service reply from a closed connection cannot populate the GATT cache', async t => {
        const {gatt} = await pickHub();
        await gatt.connect();
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'getServices') return handle(socket, message);
            socket.onmessage({data: JSON.stringify({id: message.id, result: []})});
            socket.close();
        });
        await assert.rejects(gatt.getPrimaryService(BOOST_SERVICE), {name: 'NetworkError'});
        native.handle.mock.restore();
        await gatt.connect();
        assert.equal((await gatt.getPrimaryService(BOOST_SERVICE)).uuid, BOOST_SERVICE);
        gatt.disconnect();
    });

    test('pending reads and writes report NetworkError when the transport drops', async t => {
        const {gatt} = await pickHub();
        await gatt.connect();
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        const characteristic = await service.getCharacteristic(BOOST_CHAR);
        const handle = native.handle.bind(native);
        const sent = new Set();
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'read' && message.method !== 'write') return handle(socket, message);
            sent.add(message.method);
            if (sent.size === 2) socket.finishClose(1006, 'Bluetooth radio was turned off');
        });

        const expected = {name: 'NetworkError', message: 'Bluetooth radio was turned off'};
        await Promise.all([
            assert.rejects(characteristic.readValue(), expected),
            assert.rejects(characteristic.writeValueWithResponse(new Uint8Array([9])), expected)
        ]);
        assert.deepEqual(sent, new Set(['read', 'write']));
        assert.equal(gatt.connected, false);
        assert.equal(characteristic.value, null);
    });

    test('a write reply cannot resolve on a connection that has since closed', async t => {
        const {gatt} = await pickHub();
        await gatt.connect();
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        const characteristic = await service.getCharacteristic(BOOST_CHAR);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'write') return handle(socket, message);
            socket.onmessage({data: JSON.stringify({id: message.id, result: 1})});
            socket.finishClose(1006, 'The native bridge closed after writing');
        });
        await assert.rejects(characteristic.writeValueWithoutResponse(new Uint8Array([9])), {
            name: 'NetworkError', message: 'The native bridge closed after writing'
        });
        assert.equal(gatt.connected, false);
        assert.equal(characteristic.value, null);
    });

    test('a write refusal on a live connection keeps the native error detail', async t => {
        const characteristic = await characteristicFixture(t);
        const previousValue = await characteristic.readValue();
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'write') return handle(socket, message);
            socket.deliver({id: message.id, error: {
                code: -32000, message: 'Server Error', data: 'write was refused'
            }});
        });
        await assert.rejects(characteristic.writeValue(new Uint8Array([9])), {
            name: 'Error', code: -32000, message: 'write was refused'
        });
        assert.equal(characteristic.service.device.gatt.connected, true);
        assert.equal(characteristic.value, previousValue);
    });

    test('old characteristics stop receiving notifications and cannot write after reconnect', async () => {
        const {gatt} = await pickHub();
        await gatt.connect();
        const oldService = await gatt.getPrimaryService(BOOST_SERVICE);
        const oldCharacteristic = await oldService.getCharacteristic(BOOST_CHAR);
        let oldNotifications = 0;
        oldCharacteristic.addEventListener('characteristicvaluechanged', () => oldNotifications++);
        await oldCharacteristic.startNotifications();
        gatt.disconnect();
        await gatt.connect();
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        const characteristic = await service.getCharacteristic(BOOST_CHAR);
        await characteristic.startNotifications();
        const currentNotification = new Promise(resolve =>
            characteristic.addEventListener('characteristicvaluechanged', resolve, {once: true}));
        native.notify('characteristicDidChange', {characteristicId: BOOST_CHAR, message: 'BQ=='});
        await within(currentNotification, 1000, 'notification from the new connection');
        assert.equal(oldNotifications, 0);
        await assert.rejects(oldCharacteristic.writeValue(new Uint8Array([9])), {name: 'NetworkError'});
        assert.equal(native.sent.some(m => m.method === 'write'), false);
        gatt.disconnect();
    });

    test('disconnect retires a pending unsubscribe before the next connection', async t => {
        native.status.gattDisconnect = true;
        const {gatt} = await pickHub();
        await gatt.connect();
        t.after(() => gatt.disconnect());
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        const characteristic = await service.getCharacteristic(BOOST_CHAR);
        await characteristic.startNotifications();

        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'stopNotifications') return handle(socket, message);
            native.sent.push(message);
        });
        const stopping = characteristic.stopNotifications();
        stopping.catch(() => {});
        for (let i = 0; i < 100 && !native.sent.some(message => message.method === 'stopNotifications'); i++) {
            await new Promise(resolve => setTimeout(resolve, 5));
        }
        assert.equal(native.sent.filter(message => message.method === 'stopNotifications').length, 1);
        gatt.disconnect();
        await within(stopping, 1000, 'unsubscribe on the disconnected session');
        await gatt.connect();
        const newService = await gatt.getPrimaryService(BOOST_SERVICE);
        const current = await newService.getCharacteristic(BOOST_CHAR);
        await current.startNotifications();

        await characteristic.stopNotifications();
        assert.equal(native.sent.filter(message => message.method === 'stopNotifications').length, 1);
    });

    test('a rejected notification subscription detaches and can be retried', async t => {
        const {gatt} = await pickHub();
        await gatt.connect();
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        const characteristic = await service.getCharacteristic(BOOST_CHAR);
        let notifications = 0;
        characteristic.addEventListener('characteristicvaluechanged', () => notifications++);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'startNotifications') return handle(socket, message);
            socket.deliver({id: message.id, error: {code: -32000, message: 'refused'}});
        });
        await assert.rejects(characteristic.startNotifications(), /refused/);
        const socket = native.sockets.at(-1);
        const payload = JSON.stringify({
            method: 'characteristicDidChange',
            params: {characteristicId: BOOST_CHAR, message: 'BQ=='}
        });
        socket.onmessage({data: payload});
        assert.equal(notifications, 0);
        native.handle.mock.restore();

        await Promise.all([characteristic.startNotifications(), characteristic.startNotifications()]);
        assert.equal(native.sent.filter(m => m.method === 'startNotifications').length, 1);
        socket.onmessage({data: payload});
        assert.equal(notifications, 1);
        await characteristic.stopNotifications();
        socket.onmessage({data: payload});
        assert.equal(notifications, 1);
        gatt.disconnect();
    });

    const characteristicFixture = async t => {
        const {gatt} = await pickHub();
        await gatt.connect();
        t.after(() => gatt.disconnect());
        const service = await gatt.getPrimaryService(BOOST_SERVICE);
        const characteristic = await service.getCharacteristic(BOOST_CHAR);
        return characteristic;
    };

    test('readValue requests base64 and preserves bytes that are invalid UTF-8', async t => {
        const characteristic = await characteristicFixture(t);
        const handle = native.handle.bind(native);
        let read;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'read') return handle(socket, message);
            read = message.params;
            socket.deliver({id: message.id, result: read.encoding === 'base64'
                ? {message: 'AP+Afg==', encoding: 'base64'}
                : {message: 'wrong encoding'}});
        });
        const value = await characteristic.readValue();
        assert.deepEqual(read, {serviceId: BOOST_SERVICE, characteristicId: BOOST_CHAR, encoding: 'base64'});
        assert.ok(value instanceof DataView);
        assert.deepEqual([...new Uint8Array(value.buffer)], [0, 255, 128, 126]);
        assert.equal(characteristic.value, value);
    });

    test('an untagged read reply represents UTF-8 text', async t => {
        const characteristic = await characteristicFixture(t);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'read') return handle(socket, message);
            socket.deliver({id: message.id, result: {message: 'é🙂'}});
        });
        const value = await characteristic.readValue();
        assert.deepEqual([...new Uint8Array(value.buffer)], [195, 169, 240, 159, 153, 130]);
    });

    test('empty reads work and malformed read replies keep the last value', async t => {
        const characteristic = await characteristicFixture(t);
        const handle = native.handle.bind(native);
        const responses = [
            {message: '', encoding: 'base64'},
            {message: 'AA==', encoding: 'hex'},
            null,
            {message: '###', encoding: 'base64'}
        ];
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'read') return handle(socket, message);
            socket.deliver({id: message.id, result: responses.shift()});
        });
        const empty = await characteristic.readValue();
        assert.equal(empty.byteLength, 0);
        await assert.rejects(characteristic.readValue(), /unsupported Bluetooth read encoding: hex/i);
        await assert.rejects(characteristic.readValue(), /missing a message/i);
        await assert.rejects(characteristic.readValue(), {name: 'InvalidCharacterError'});
        assert.equal(characteristic.value, empty);
    });

    test('native capability bits become Web Bluetooth properties', async t => {
        native.characteristicProperties = 0x80 | 0x40 | 0x20 | 0x04 | 0x01;
        const {properties} = await characteristicFixture(t);
        assert.deepEqual(properties, {
            broadcast: true, read: false, writeWithoutResponse: true, write: false,
            notify: false, indicate: true, authenticatedSignedWrites: true,
            reliableWrite: false, writableAuxiliaries: false
        });
    });

    test('a zero capability bitmask is distinct from missing metadata', async t => {
        native.characteristicProperties = 0;
        const {properties} = await characteristicFixture(t);
        assert.equal(properties.read, false);
        assert.equal(properties.writeWithoutResponse, false);
        assert.equal(properties.notify, false);
    });

    test('missing capability metadata preserves the legacy characteristic fallback', async t => {
        native.characteristicProperties = undefined;
        const {properties} = await characteristicFixture(t);
        assert.equal(properties.read, true);
        assert.equal(properties.write, true);
        assert.equal(properties.writeWithoutResponse, true);
        assert.equal(properties.notify, true);
        assert.equal(properties.indicate, false);
    });

    test('object capability metadata supplies booleans and leaves unsupported fields false', async t => {
        native.characteristicProperties = {read: true, reliableWrite: true};
        const {properties} = await characteristicFixture(t);
        assert.equal(properties.read, true);
        assert.equal(properties.reliableWrite, true);
        assert.equal(properties.writeWithoutResponse, false);
        assert.equal(properties.writableAuxiliaries, false);
    });

    test('default writes let the peer choose the mode while explicit writes preserve it', async t => {
        const characteristic = await characteristicFixture(t);
        const bytes = new Uint8Array([0, 0xff, 0x80, 0]);
        const value = new DataView(bytes.buffer, 1, 2);
        await characteristic.writeValue(value);
        await characteristic.writeValueWithoutResponse(value);
        await characteristic.writeValueWithResponse(value);
        const writes = native.sent.filter(message => message.method === 'write').map(message => message.params);
        const payload = {
            serviceId: BOOST_SERVICE, characteristicId: BOOST_CHAR, message: '/4A=', encoding: 'base64'
        };
        assert.deepEqual(writes, [payload, {...payload, withResponse: false}, {...payload, withResponse: true}]);
    });

    test('a characteristic without the read flag rejects before sending a read', async t => {
        native.characteristicProperties = 0x10;
        const characteristic = await characteristicFixture(t);
        await assert.rejects(characteristic.readValue(), {name: 'NotSupportedError'});
        assert.equal(characteristic.value, null);
        assert.equal(native.sent.some(message => message.method === 'read'), false);
    });

    for (const {flag, supported, unsupported} of [
        {flag: 0x08, supported: 'writeValueWithResponse', unsupported: 'writeValueWithoutResponse'},
        {flag: 0x04, supported: 'writeValueWithoutResponse', unsupported: 'writeValueWithResponse'}
    ]) {
        test(`an explicit ${unsupported} call respects the reported write capabilities`, async t => {
            native.characteristicProperties = flag;
            const characteristic = await characteristicFixture(t);
            const bytes = Uint8Array.of(7);
            await assert.rejects(characteristic[unsupported](bytes), {name: 'NotSupportedError'});
            assert.equal(native.sent.some(message => message.method === 'write'), false);
            await characteristic.writeValue(bytes);
            await characteristic[supported](bytes);
            const writes = native.sent.filter(message => message.method === 'write');
            assert.deepEqual(writes.map(message => message.params.withResponse), [undefined, flag === 0x08]);
        });
    }

    test('the 512-byte write limit applies to the view rather than its backing buffer', async t => {
        const characteristic = await characteristicFixture(t);
        const bytes = new Uint8Array(514).fill(7);
        await assert.rejects(characteristic.writeValue(bytes.subarray(0, 513)), {name: 'InvalidModificationError'});
        assert.equal(native.sent.some(message => message.method === 'write'), false);
        await characteristic.writeValue(new DataView(bytes.buffer, 1, 512));
        assert.deepEqual(new Uint8Array(characteristic.value.buffer), bytes.subarray(1, 513));
    });

    test('a successful write caches a copy of the transmitted bytes without firing a value event', async t => {
        native.plainServices = true;
        const characteristic = await characteristicFixture(t);
        let changed = 0;
        characteristic.addEventListener('characteristicvaluechanged', () => changed++);
        const bytes = Uint8Array.of(9, 2, 3, 8);
        const writing = characteristic.writeValueWithoutResponse(bytes.subarray(1, 3));
        assert.equal(characteristic.value, null);
        bytes.fill(0);
        await writing;
        assert.equal(native.sent.find(message => message.method === 'write').params.message, 'AgM=');
        assert.deepEqual([...new Uint8Array(characteristic.value.buffer)], [2, 3]);
        assert.equal(changed, 0);
    });

    const notificationMethods = () => native.sent
        .map(message => message.method)
        .filter(method => method === 'startNotifications' || method === 'stopNotifications');

    const deliverCharacteristicValue = fields => native.sockets.at(-1).onmessage({
        data: JSON.stringify({
            method: 'characteristicDidChange',
            params: {serviceId: BOOST_SERVICE, characteristicId: BOOST_CHAR, message: 'BQ==', ...fields}
        })
    });

    const replyWithEarlyNotifications = (t, values, error) => {
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'startNotifications') return handle(socket, message);
            native.sent.push(message);
            for (const byte of values) {
                deliverCharacteristicValue({message: btoa(String.fromCharCode(byte))});
            }
            const reply = error ? {error} : {result: null};
            socket.onmessage({data: JSON.stringify({id: message.id, ...reply})});
        });
    };

    test('early notifications arrive in order after the caller can attach a listener', async t => {
        const characteristic = await characteristicFixture(t);
        replyWithEarlyNotifications(t, [1, 2]);
        const values = [];
        await characteristic.startNotifications().then(() => Promise.resolve());
        assert.equal(characteristic.value, null);
        characteristic.addEventListener('characteristicvaluechanged', event => {
            values.push(event.target.value.getUint8(0));
        });
        deliverCharacteristicValue({message: 'Aw=='});
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.deepEqual(values, [1, 2, 3]);
    });

    test('early values from a refused subscription never update the characteristic', async t => {
        const characteristic = await characteristicFixture(t);
        replyWithEarlyNotifications(t, [1], {code: -32000, message: 'subscription refused'});
        const values = [];
        characteristic.addEventListener('characteristicvaluechanged', event => values.push(event.target.value));
        await assert.rejects(characteristic.startNotifications(), /subscription refused/);
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.deepEqual(values, []);
        assert.equal(characteristic.value, null);
    });

    test('stopping immediately after acknowledgement discards buffered notifications', async t => {
        const characteristic = await characteristicFixture(t);
        replyWithEarlyNotifications(t, [1]);
        const values = [];
        characteristic.addEventListener('characteristicvaluechanged', event => values.push(event.target.value));
        await characteristic.startNotifications();
        await characteristic.stopNotifications();
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.deepEqual(values, []);
        assert.equal(characteristic.value, null);
    });

    test('disconnecting before the delivery task discards buffered notifications', async t => {
        const characteristic = await characteristicFixture(t);
        replyWithEarlyNotifications(t, [1]);
        const values = [];
        characteristic.addEventListener('characteristicvaluechanged', event => values.push(event.target.value));
        await characteristic.startNotifications();
        characteristic.service.device.gatt.disconnect();
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.deepEqual(values, []);
        assert.equal(characteristic.value, null);
    });

    test('the startup buffer keeps the newest values when a peripheral sends a burst', async t => {
        const characteristic = await characteristicFixture(t);
        const sent = Array.from({length: 40}, (_, index) => index);
        replyWithEarlyNotifications(t, sent);
        const values = [];
        characteristic.addEventListener('characteristicvaluechanged', event => {
            values.push(event.target.value.getUint8(0));
        });
        await characteristic.startNotifications();
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.deepEqual(values, sent.slice(-32));
    });

    const stockCharacteristics = async t => {
        native.refuse.add('getStatus');
        native.plainServices = true;
        const characteristic = await characteristicFixture(t);
        const second = await characteristic.service.getCharacteristic(0x2a19);
        return [characteristic, second];
    };

    test('stock Scratch Link values with no endpoint IDs reach the subscribed characteristic', async t => {
        const [characteristic] = await stockCharacteristics(t);
        const values = [];
        characteristic.addEventListener('characteristicvaluechanged', event => {
            values.push([...new Uint8Array(event.target.value.buffer)]);
        });
        await characteristic.startNotifications();
        deliverCharacteristicValue({
            serviceId: undefined, characteristicId: undefined, message: '/4A=', encoding: 'base64'
        });
        assert.deepEqual(values, [[255, 128]]);
        deliverCharacteristicValue({serviceId: undefined, characteristicId: 0x2a19});
        assert.deepEqual(values, [[255, 128]]);
    });

    test('stock subscriptions reject a second endpoint until the first has stopped', async t => {
        const [first, second] = await stockCharacteristics(t);
        const started = first.startNotifications();
        await assert.rejects(second.startNotifications(), {name: 'NotSupportedError'});
        await started;
        assert.deepEqual(notificationMethods(), ['startNotifications']);
        await first.stopNotifications();
        await second.startNotifications();
        deliverCharacteristicValue({serviceId: undefined, characteristicId: undefined});
        assert.equal(first.value, null);
        assert.equal(second.value.getUint8(0), 5);
        assert.deepEqual(notificationMethods(), ['startNotifications', 'stopNotifications', 'startNotifications']);
    });

    test('a rejected stock subscription frees the endpoint slot', async t => {
        const [first, second] = await stockCharacteristics(t);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'startNotifications' || message.params.characteristicId !== first.uuid) {
                return handle(socket, message);
            }
            socket.deliver({id: message.id, error: {code: -32500, message: 'subscription refused'}});
        });
        await assert.rejects(first.startNotifications(), /subscription refused/);
        await second.startNotifications();
        deliverCharacteristicValue({serviceId: undefined, characteristicId: undefined});
        assert.equal(first.value, null);
        assert.equal(second.value.getUint8(0), 5);
    });

    test('closing a stock connection clears the endpoint held by its subscription', async t => {
        const [old] = await stockCharacteristics(t);
        await old.startNotifications();
        const {gatt: oldGatt} = old.service.device;
        oldGatt.disconnect();
        await assert.rejects(oldGatt.connect(), {name: 'NetworkError', message: /Select the device again/});
        const {gatt} = await pickHub();
        t.after(() => gatt.disconnect());
        const service = await (await gatt.connect()).getPrimaryService(BOOST_SERVICE);
        const current = await service.getCharacteristic(0x2a19);
        await current.startNotifications();
        deliverCharacteristicValue({serviceId: undefined, characteristicId: undefined});
        assert.equal(old.value, null);
        assert.equal(current.value.getUint8(0), 5);
    });

    test('qualified peers still support multiple subscriptions and require characteristic identifiers', async t => {
        native.plainServices = true;
        const first = await characteristicFixture(t);
        const second = await first.service.getCharacteristic(0x2a19);
        await Promise.all([first.startNotifications(), second.startNotifications()]);
        deliverCharacteristicValue({serviceId: undefined, characteristicId: undefined});
        assert.equal(first.value, null);
        assert.equal(second.value, null);
        deliverCharacteristicValue({characteristicId: second.uuid});
        assert.equal(first.value, null);
        assert.equal(second.value.getUint8(0), 5);
    });

    test('a completed characteristic read publishes its value before resolving', async t => {
        const characteristic = await characteristicFixture(t);
        const values = [];
        characteristic.addEventListener('characteristicvaluechanged', event => values.push(event.target.value));
        const value = await characteristic.readValue();
        assert.equal(characteristic.value, value);
        assert.deepEqual(values, [value]);
        assert.deepEqual([...new Uint8Array(value.buffer)], [1, 2, 3]);
        assert.deepEqual(notificationMethods(), []);
    });

    test('the value handler property can be replaced or cleared independently of listeners', async t => {
        const characteristic = await characteristicFixture(t);
        const calls = [];
        const handler = function (event) {
            calls.push(['handler', this, event.target, event.target.value.getUint8(0)]);
        };
        assert.equal(characteristic.oncharacteristicvaluechanged, null);
        characteristic.oncharacteristicvaluechanged = () => calls.push('old');
        characteristic.addEventListener('characteristicvaluechanged', handler);
        characteristic.oncharacteristicvaluechanged = handler;
        assert.equal(characteristic.oncharacteristicvaluechanged, handler);
        await characteristic.startNotifications();
        deliverCharacteristicValue();
        const call = ['handler', characteristic, characteristic, 5];
        assert.deepEqual(calls, [call, call]);
        characteristic.oncharacteristicvaluechanged = null;
        deliverCharacteristicValue();
        assert.deepEqual(calls, [call, call, call]);
    });

    test('malformed or mismatched notifications leave the last GATT value intact', async t => {
        const characteristic = await characteristicFixture(t);
        const values = [];
        characteristic.addEventListener('characteristicvaluechanged', event => values.push(event.target.value));
        await characteristic.startNotifications();
        deliverCharacteristicValue();
        for (const fields of [
            {message: undefined}, {message: 5}, {message: '###'}, {encoding: 'hex'},
            {characteristicId: 'invalid'}, {serviceId: ''}, {serviceId: '180f'}
        ]) {
            deliverCharacteristicValue(fields);
            assert.equal(characteristic.value, values[0]);
            assert.equal(values.length, 1);
        }
        deliverCharacteristicValue({message: '', encoding: 'base64'});
        assert.equal(values.length, 2);
        assert.equal(characteristic.value.byteLength, 0);
    });

    test('notifications require notify or indicate when the peer supplies GATT flags', async t => {
        native.characteristicProperties = 0x02;
        const readOnly = await characteristicFixture(t);
        await assert.rejects(readOnly.startNotifications(), {name: 'NotSupportedError'});
        assert.deepEqual(notificationMethods(), []);

        getSession().close();
        native.characteristicProperties = 0x20;
        const indicateOnly = await characteristicFixture(t);
        await indicateOnly.startNotifications();
        assert.deepEqual(notificationMethods(), ['startNotifications']);
    });

    test('stopping notifications sends a qualified unsubscribe and mutes delivery immediately', async t => {
        const characteristic = await characteristicFixture(t);
        let received = 0;
        characteristic.addEventListener('characteristicvaluechanged', () => received++);
        await characteristic.startNotifications();
        deliverCharacteristicValue();
        assert.equal(received, 1);

        const stopped = characteristic.stopNotifications();
        const repeated = characteristic.stopNotifications();
        deliverCharacteristicValue();
        assert.equal(received, 1);
        assert.deepEqual(await Promise.all([stopped, repeated]), [characteristic, characteristic]);
        const stops = native.sent.filter(message => message.method === 'stopNotifications');
        assert.equal(stops.length, 1);
        assert.deepEqual(stops[0].params, {serviceId: BOOST_SERVICE, characteristicId: BOOST_CHAR});
        await characteristic.stopNotifications();
        assert.deepEqual(notificationMethods(), ['startNotifications', 'stopNotifications']);
    });

    test('stop waits for a pending native start, then a later start subscribes again', async t => {
        const characteristic = await characteristicFixture(t);
        let received = 0;
        characteristic.addEventListener('characteristicvaluechanged', () => received++);
        const handle = native.handle.bind(native);
        let acknowledge;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'startNotifications' || acknowledge) return handle(socket, message);
            native.sent.push(message);
            acknowledge = () => socket.deliver({id: message.id, result: null});
        });

        const starting = characteristic.startNotifications();
        for (let i = 0; i < 100 && !acknowledge; i++) {
            await new Promise(resolve => setTimeout(resolve, 5));
        }
        assert.ok(acknowledge);
        const stopping = characteristic.stopNotifications();
        const restarting = characteristic.startNotifications();
        const transitions = Promise.all([starting, stopping, restarting]);
        transitions.catch(() => {});
        try {
            deliverCharacteristicValue();
            assert.equal(received, 0);
            assert.deepEqual(notificationMethods(), ['startNotifications']);
        } finally {
            acknowledge();
        }
        await within(transitions, 1500, 'notification transitions');
        assert.deepEqual(notificationMethods(), ['startNotifications', 'stopNotifications', 'startNotifications']);
        deliverCharacteristicValue();
        assert.equal(received, 1);
    });

    test('a second stop after a queued restart still reaches the adapter', async t => {
        const characteristic = await characteristicFixture(t);
        await characteristic.startNotifications();
        await Promise.all([
            characteristic.stopNotifications(),
            characteristic.startNotifications(),
            characteristic.stopNotifications()
        ]);
        assert.deepEqual(notificationMethods(), [
            'startNotifications', 'stopNotifications', 'startNotifications', 'stopNotifications'
        ]);
    });

    test('a legacy peer without unsubscribe reuses its native subscription after a local stop', async t => {
        const characteristic = await characteristicFixture(t);
        native.refuse.add('stopNotifications');
        let received = 0;
        characteristic.addEventListener('characteristicvaluechanged', () => received++);
        await characteristic.startNotifications();
        await characteristic.stopNotifications();
        deliverCharacteristicValue();
        assert.equal(received, 0);
        await characteristic.startNotifications();
        deliverCharacteristicValue();
        assert.equal(received, 1);
        await characteristic.stopNotifications();
        assert.deepEqual(notificationMethods(), ['startNotifications', 'stopNotifications']);
    });

    test('a refused unsubscribe reports the error and can be retried', async t => {
        const characteristic = await characteristicFixture(t);
        let received = 0;
        characteristic.addEventListener('characteristicvaluechanged', () => received++);
        await characteristic.startNotifications();
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'stopNotifications') return handle(socket, message);
            native.sent.push(message);
            socket.deliver({id: message.id, error: {code: -32000, message: 'radio refused unsubscribe'}});
        });
        await assert.rejects(characteristic.stopNotifications(), /radio refused unsubscribe/);
        deliverCharacteristicValue();
        assert.equal(received, 0);
        native.handle.mock.restore();
        await characteristic.stopNotifications();
        assert.deepEqual(notificationMethods(), ['startNotifications', 'stopNotifications', 'stopNotifications']);
    });

    const requestWith = filters => navigator.bluetooth.requestDevice({filters});
    const closeTestChoosers = () => {
        walk(body).filter(node => node.tagName === 'button' && node.deepText === 'Cancel')
            .forEach(node => node.click());
    };
    const waitForDiscover = async (count = 1) => {
        for (let i = 0; i < 100; i++) {
            const scans = native.sent.filter(message => message.method === 'discover');
            if (scans.length >= count) return scans.at(-1);
            await new Promise(resolve => setTimeout(resolve, 5));
        }
        throw new Error('device request did not start discovery');
    };

    const pressChooserKey = (key, shiftKey = false) => {
        const event = Object.assign(new Event('keydown', {cancelable: true}), {key, shiftKey});
        documentEvents.dispatchEvent(event);
        return event;
    };

    const focusChooserTrigger = t => {
        const trigger = body.appendChild(new El('button'));
        trigger.focus();
        t.after(() => {
            closeTestChoosers();
            body.removeChild(trigger);
        });
        return trigger;
    };

    test('the chooser labels the modal and Escape cancels it while restoring focus', async t => {
        const trigger = focusChooserTrigger(t);
        const alreadyInert = body.appendChild(new El('div'));
        alreadyInert.setAttribute('inert', '');
        t.after(() => body.removeChild(alreadyInert));

        native.status.stopDiscovery = true;
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
        });
        const outcome = assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), {
            name: 'NotFoundError',
            message: /cancelled/
        });
        const discover = await waitForDiscover();
        const dialog = walk(body).find(node => node.getAttribute('role') === 'dialog');
        assert.equal(dialog.getAttribute('aria-modal'), 'true');
        const title = walk(dialog).find(node => node.id === dialog.getAttribute('aria-labelledby'));
        assert.equal(title.textContent, 'Choose a Bluetooth device');
        const status = walk(dialog).find(node => node.id === dialog.getAttribute('aria-describedby'));
        assert.equal(status.getAttribute('role'), 'status');
        assert.ok(trigger.hasAttribute('inert'));
        const cancel = rowFor(dialog, 'Cancel');
        assert.equal(document.activeElement, cancel);
        assert.equal(pressChooserKey('Tab').defaultPrevented, true);
        assert.equal(document.activeElement, cancel);
        assert.equal(pressChooserKey('Escape').defaultPrevented, true);
        await within(outcome, 500, 'keyboard cancellation');

        assert.equal(document.activeElement, trigger);
        assert.equal(trigger.hasAttribute('inert'), false);
        assert.equal(alreadyInert.hasAttribute('inert'), true);
        assert.equal(pressChooserKey('Escape').defaultPrevented, false);
        assert.deepEqual(native.sent.find(message => message.method === 'stopDiscovery').params, {
            scanId: discover.params.scanId
        });
    });

    test('new top-level controls become inert while the chooser is open', async t => {
        const trigger = focusChooserTrigger(t);
        const saved = Object.getOwnPropertyDescriptor(globalThis, 'MutationObserver');
        let observer;
        define('MutationObserver', class {
            constructor (callback) { observer = this; this.deliver = callback; }
            observe (target, options) { this.target = target; this.options = options; }
            disconnect () { this.disconnected = true; }
        });
        t.after(() => {
            if (saved) Object.defineProperty(globalThis, 'MutationObserver', saved);
            else delete globalThis.MutationObserver;
        });
        const cancelled = assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), /cancelled/);
        await waitForDiscover();
        assert.equal(observer.target, body);
        assert.deepEqual(observer.options, {childList: true});
        const portal = body.appendChild(new El('button'));
        const previouslyDisabled = body.appendChild(new El('button'));
        previouslyDisabled.setAttribute('inert', '');
        t.after(() => [portal, previouslyDisabled].forEach(node => body.removeChild(node)));
        observer.deliver();
        assert.ok(portal.hasAttribute('inert'));
        portal.focus();
        assert.equal(document.activeElement, rowFor(body, 'Cancel'));
        rowFor(body, 'Cancel').click();
        await within(cancelled, 1000, 'cancel with new background elements');
        assert.equal(observer.disconnected, true);
        observer.deliver();
        assert.equal(portal.hasAttribute('inert'), false);
        assert.equal(previouslyDisabled.hasAttribute('inert'), true);
        assert.equal(document.activeElement, trigger);
    });

    test('the chooser redirects escaping focus and removes the guard after selection', async t => {
        const trigger = focusChooserTrigger(t);
        const request = requestWith([{services: [BOOST_SERVICE]}]);
        await waitForDiscover();
        const cancel = rowFor(body, 'Cancel');
        const escapeFocus = () => {
            const event = new Event('focusin');
            Object.defineProperty(event, 'target', {value: trigger});
            document.activeElement = trigger;
            documentEvents.dispatchEvent(event);
        };
        escapeFocus();
        assert.equal(document.activeElement, cancel);
        await within(pick(request, 'LEGO Move Hub'), 1000, 'select after focus was redirected');
        escapeFocus();
        assert.equal(document.activeElement, trigger);
    });

    test('transport loss restores focus and enables the underlying controls', async t => {
        const trigger = focusChooserTrigger(t);
        const result = assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), {name: 'NetworkError'});
        await waitForDiscover();
        assert.equal(document.activeElement, rowFor(body, 'Cancel'));
        getSession().close();
        await within(result, 1000, 'close the chooser with the transport');
        assert.equal(document.activeElement, trigger);
        assert.equal(trigger.hasAttribute('inert'), false);
        assert.equal(pressChooserKey('Tab').defaultPrevented, false);
    });

    test('Tab wraps between available devices and Cancel while Enter keeps its button action', async t => {
        const trigger = focusChooserTrigger(t);
        native.peripherals.push({peripheralId: 'C3D4', name: 'Other hub'});
        const request = requestWith([{services: [BOOST_SERVICE]}]);
        await waitForDiscover();
        for (let i = 0; i < 50 && !rowFor(body, 'Other hub'); i++) {
            await new Promise(resolve => setTimeout(resolve, 5));
        }
        const first = rowFor(body, 'LEGO Move Hub');
        const other = rowFor(body, 'Other hub');
        const cancel = rowFor(body, 'Cancel');
        assert.ok(first && other && cancel);
        assert.equal(document.activeElement, cancel);
        for (const [shiftKey, expected] of [
            [false, first], [false, other], [false, cancel],
            [true, other], [true, first], [true, cancel], [false, first]
        ]) {
            assert.equal(pressChooserKey('Tab', shiftKey).defaultPrevented, true);
            assert.equal(document.activeElement, expected);
        }
        assert.equal(pressChooserKey('Enter').defaultPrevented, false);
        document.activeElement.click();
        assert.equal((await within(request, 1000, 'selected device')).id, 'A1B2');
        assert.equal(document.activeElement, trigger);
        assert.equal(pressChooserKey('Tab').defaultPrevented, false);
    });

    test('scan rejection restores the keyboard and leaves a removed trigger alone', async t => {
        const trigger = focusChooserTrigger(t);
        const handle = native.handle.bind(native);
        let refuse;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
            refuse = () => socket.deliver({id: message.id, error: {code: -32000, message: 'scan unavailable'}});
        });
        const failure = assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), /scan unavailable/);
        await waitForDiscover();
        body.removeChild(trigger);
        refuse();
        await within(failure, 500, 'scan rejection');
        assert.equal(document.activeElement, body);
        assert.equal(pressChooserKey('Tab').defaultPrevented, false);
    });

    test('overlapping device requests cannot open two choosers or replace the first scan', async t => {
        t.after(closeTestChoosers);
        const first = requestWith([{services: [BOOST_SERVICE]}]);
        const second = requestWith([{name: 'Different hub'}]);
        const secondOutcome = second.catch(error => error);
        const device = await within(pick(first, 'LEGO Move Hub'), 1500, 'first chooser');
        assert.equal(device.id, 'A1B2');
        const outcome = await within(secondOutcome, 500, 'second chooser');
        assert.equal(outcome.name, 'InvalidStateError');
        assert.equal(native.sent.filter(message => message.method === 'discover').length, 1);
    });

    test('Cancel settles before a delayed discover reply and lets a new scan start', async t => {
        t.after(closeTestChoosers);
        const handle = native.handle.bind(native);
        let releaseReply;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover' || releaseReply) return handle(socket, message);
            native.sent.push(message);
            releaseReply = () => socket.deliver({id: message.id, result: null});
        });
        const cancelled = assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), /cancelled/);
        const held = await waitForDiscover();
        rowFor(body, 'Cancel').click();
        try {
            await within(cancelled, 500, 'cancel while waiting for the discover reply');
            assert.equal(getSession()._pending.has(held.id), false);
            assert.ok(!native.sent.some(message => message.method === 'stopDiscovery'));
            assert.equal((await within(pickHub(), 1500, 'replacement chooser')).id, 'A1B2');
        } finally {
            releaseReply();
        }
    });

    test('Cancel sends the current scan ID to native even if discover has yet to reply', async t => {
        t.after(closeTestChoosers);
        native.status.stopDiscovery = true;
        const handle = native.handle.bind(native);
        let releaseStop;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method === 'discover' && !releaseStop) {
                native.sent.push(message);
                return;
            }
            if (message.method === 'stopDiscovery' && !releaseStop) {
                native.sent.push(message);
                releaseStop = () => socket.deliver({id: message.id, result: null});
                return;
            }
            return handle(socket, message);
        });
        const cancelled = assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), /cancelled/);
        const first = await waitForDiscover();
        rowFor(body, 'Cancel').click();
        await within(cancelled, 500, 'cancel while waiting for the discover reply');
        try {
            assert.deepEqual(native.sent.find(message => message.method === 'stopDiscovery').params, {
                scanId: first.params.scanId
            });
            assert.equal((await within(pickHub(), 1500, 'replacement chooser')).id, 'A1B2');
        } finally {
            releaseStop?.();
        }
    });

    test('choosing a device tells native to retain its grant before sending connect', async t => {
        t.after(closeTestChoosers);
        native.status.stopDiscovery = true;
        const device = await pickHub();
        await device.gatt.connect();
        const discover = native.sent.find(message => message.method === 'discover');
        const stopIndex = native.sent.findIndex(message => message.method === 'stopDiscovery');
        const connectIndex = native.sent.findIndex(message => message.method === 'connect');
        assert.ok(stopIndex > 0 && connectIndex > stopIndex);
        assert.deepEqual(native.sent[stopIndex].params, {scanId: discover.params.scanId, peripheralId: device.id});
        device.gatt.disconnect();
    });

    test('the chooser waits for native confirmation of the selection before resolving', async t => {
        t.after(closeTestChoosers);
        native.status.stopDiscovery = true;
        const handle = native.handle.bind(native);
        let acknowledge;
        let sawSelection;
        const confirmation = new Promise(resolve => {
            sawSelection = resolve;
        });
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'stopDiscovery') return handle(socket, message);
            native.sent.push(message);
            acknowledge = () => socket.deliver({id: message.id, result: null});
            sawSelection(message.params);
        });
        let resolved = false;
        const request = pickHub().then(device => {
            resolved = true;
            return device;
        });
        try {
            const params = await within(confirmation, 1000, 'selection confirmation request');
            assert.equal(params.peripheralId, 'A1B2');
            assert.equal(resolved, false);
            await assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), {name: 'InvalidStateError'});
        } finally {
            acknowledge?.();
        }
        assert.equal((await within(request, 1000, 'confirmation reply')).id, 'A1B2');
    });

    test('a close after acknowledging native selection keeps its reason and permits retry', async t => {
        t.after(closeTestChoosers);
        native.status.stopDiscovery = true;
        const handle = native.handle.bind(native);
        let dropped = false;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'stopDiscovery' || dropped) return handle(socket, message);
            dropped = true;
            socket.onmessage({data: JSON.stringify({id: message.id, result: null})});
            socket.finishClose(1006, 'The native Bluetooth service stopped after selection');
        });
        await within(assert.rejects(pickHub(), {
            name: 'NetworkError', message: 'The native Bluetooth service stopped after selection'
        }), 1000, 'selection interrupted by transport close');
        assert.equal(body.children.length, 0);
        assert.equal((await within(pickHub(), 1000, 'replacement chooser')).id, 'A1B2');
    });

    test('a rejected selection ends discovery and permits a fresh chooser', async t => {
        t.after(closeTestChoosers);
        t.after(() => getSession().close());
        native.status.stopDiscovery = true;
        native.status.sessionSelections = true;
        const handle = native.handle.bind(native);
        let rejected = false;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'stopDiscovery' || rejected) return handle(socket, message);
            native.sent.push(message);
            rejected = true;
            socket.deliver({id: message.id, error: {code: -32000, message: 'selection was refused'}});
        });
        await within(assert.rejects(pickHub(), /selection was refused/), 1000, 'rejected selection');
        const [selection, cancellation] = native.sent.filter(message => message.method === 'stopDiscovery');
        assert.equal(selection.params.peripheralId, 'A1B2');
        assert.deepEqual(cancellation.params, {scanId: selection.params.scanId});
        assert.deepEqual(await navigator.bluetooth.getDevices(), []);
        assert.equal((await within(pickHub(), 1000, 'replacement chooser')).id, 'A1B2');
    });

    test('an unavailable selection reopens discovery using the original criteria', async t => {
        t.after(closeTestChoosers);
        native.status.stopDiscovery = true;
        const handle = native.handle.bind(native);
        let refused = false;
        const options = {filters: [{namePrefix: 'Hub'}], optionalServices: [BOOST_SERVICE]};
        native.peripherals = [{peripheralId: 'old', name: 'Hub old'}];
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'stopDiscovery' || !message.params.peripheralId || refused) {
                return handle(socket, message);
            }
            native.sent.push(message);
            refused = true;
            options.filters[0].namePrefix = 'Mutated';
            options.optionalServices.length = 0;
            native.peripherals = [{peripheralId: 'new', name: 'Hub replacement'}];
            socket.deliver({id: message.id, error: {
                code: -32001, message: 'Peripheral no longer available', data: 'invalid peripheralId: old'
            }});
        });

        const request = pick(navigator.bluetooth.requestDevice(options), 'Hub old');
        const replacement = await waitForDiscover(2);
        const first = native.sent.find(message => message.method === 'discover');
        const cancellations = native.sent.filter(message => message.method === 'stopDiscovery' &&
            !message.params.peripheralId);
        assert.deepEqual(cancellations.map(message => message.params), [{scanId: first.params.scanId}]);
        assert.notEqual(replacement.params.scanId, first.params.scanId);
        assert.deepEqual(replacement.params.filters, first.params.filters);
        assert.deepEqual(replacement.params.optionalServices, [BOOST_SERVICE]);
        assert.equal((await within(pick(request, 'Hub replacement'), 1000, 'replacement selection')).id, 'new');
    });

    test('a second lost selection reports NotFoundError after a single retry', async t => {
        t.after(closeTestChoosers);
        native.status.stopDiscovery = true;
        const handle = native.handle.bind(native);
        let refused = 0;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'stopDiscovery' || !message.params.peripheralId) return handle(socket, message);
            native.sent.push(message);
            socket.deliver({id: message.id, error: {
                code: ++refused === 1 ? -32000 : -32001,
                message: 'Server Error',
                data: `invalid peripheralId: ${message.params.peripheralId}`
            }});
        });
        const request = pickHub();
        const rejected = assert.rejects(request, {name: 'NotFoundError', message: /no longer available/});
        await waitForDiscover(2);
        await within(pick(rejected, 'LEGO Move Hub'), 1000, 'second lost selection');
        assert.equal(native.sent.filter(message => message.method === 'discover').length, 2);
        assert.equal(body.children.length, 0);
    });

    test('the replacement chooser can cancel while its scan reply is pending', async t => {
        const trigger = focusChooserTrigger(t);
        native.status.stopDiscovery = true;
        const handle = native.handle.bind(native);
        let retrying = false;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method === 'stopDiscovery' && message.params.peripheralId) {
                native.sent.push(message);
                retrying = true;
                socket.deliver({id: message.id, error: {code: -32001, message: 'Peripheral no longer available'}});
                return;
            }
            if (message.method === 'discover' && retrying) {
                native.sent.push(message);
                return;
            }
            return handle(socket, message);
        });
        const result = assert.rejects(pickHub(), {name: 'NotFoundError', message: /cancelled/});
        const replacement = await waitForDiscover(2);
        assert.equal(document.activeElement, rowFor(body, 'Cancel'));
        rowFor(body, 'Cancel').click();
        await within(result, 1000, 'cancel the replacement chooser');
        assert.deepEqual(native.sent.filter(message => message.method === 'stopDiscovery').at(-1).params, {
            scanId: replacement.params.scanId
        });
        assert.equal(document.activeElement, trigger);
        assert.equal(trigger.hasAttribute('inert'), false);
    });

    test('getDevices returns only confirmed selections without opening a socket or scanning', async t => {
        t.after(() => getSession().close());
        getSession().close();
        native.status.stopDiscovery = true;
        native.status.sessionSelections = true;
        const socketCount = native.sockets.length;
        assert.deepEqual(await navigator.bluetooth.getDevices(), []);
        assert.equal(native.sockets.length, socketCount);
        assert.equal(native.sent.length, 0);

        native.peripherals.push({peripheralId: 'C3D4', name: 'Other hub'});
        const first = await pickHub();
        let before = native.sent.length;
        const devices = await navigator.bluetooth.getDevices();
        assert.deepEqual(devices, [first]);
        devices.length = 0;
        assert.deepEqual(await navigator.bluetooth.getDevices(), [first]);
        assert.equal(native.sent.length, before);

        const second = await pick(requestWith([{services: [BOOST_SERVICE]}]), 'Other hub');
        native.status.powerState = 'poweredOff';
        native.status.usable = false;
        before = native.sent.length;
        assert.deepEqual(await navigator.bluetooth.getDevices(), [first, second]);
        assert.equal(native.sent.length, before);
    });

    test('reselecting a device reuses its object and GATT connection after a native release', async t => {
        t.after(() => getSession().close());
        native.status.stopDiscovery = true;
        native.status.sessionSelections = true;
        native.status.gattDisconnect = true;
        const first = await pickHub();
        await first.gatt.connect();
        const again = await pickHub();
        assert.equal(again, first);
        assert.equal(again.gatt.connected, true);
        assert.equal(await again.gatt.connect(), first.gatt);
        assert.equal(native.sent.filter(message => message.method === 'connect').length, 1);
        first.gatt.disconnect();
        assert.equal(first.gatt.connected, false);
        assert.deepEqual(await navigator.bluetooth.getDevices(), [first]);
        await first.gatt.connect();
        assert.equal(native.sent.filter(message => message.method === 'connect').length, 2);
    });

    test('closing the Bluetooth session retires its selections and prevents a stale reconnect', async t => {
        t.after(() => getSession().close());
        native.status.stopDiscovery = true;
        native.status.sessionSelections = true;
        const first = await pickHub();
        getSession().close();
        assert.deepEqual(await navigator.bluetooth.getDevices(), []);
        await assert.rejects(first.gatt.connect(), {name: 'NetworkError', message: /Select the device again/});
        assert.ok(!native.sent.some(message => message.method === 'connect'));

        const again = await pickHub();
        assert.notEqual(again, first);
        assert.deepEqual(await navigator.bluetooth.getDevices(), [again]);
        await assert.rejects(first.gatt.connect(), {name: 'NetworkError'});
        await again.gatt.connect();
        assert.equal(again.gatt.connected, true);
    });

    test('a socket closed immediately after confirming selection cannot leave a remembered device', async t => {
        t.after(() => getSession().close());
        native.status.stopDiscovery = true;
        native.status.sessionSelections = true;
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'stopDiscovery') return handle(socket, message);
            socket.onmessage({data: JSON.stringify({id: message.id, result: null})});
            getSession().close();
        });
        await within(assert.rejects(pickHub(), {name: 'NetworkError'}), 1000, 'selection on a closed socket');
        assert.deepEqual(await navigator.bluetooth.getDevices(), []);
    });

    test('forget retires the device and its connection while preserving other selections', async t => {
        t.after(() => getSession().close());
        Object.assign(native.status, {stopDiscovery: true, sessionSelections: true, forgetDevice: true});
        native.peripherals.push({peripheralId: 'C3D4', name: 'Other hub'});
        const first = await pickHub();
        const second = await pick(requestWith([{services: [BOOST_SERVICE]}]), 'Other hub');
        await first.gatt.connect();
        const service = await first.gatt.getPrimaryService(BOOST_SERVICE);
        let disconnects = 0;
        first.addEventListener('gattserverdisconnected', () => disconnects++);

        await Promise.all([first.forget(), first.forget()]);
        assert.equal(disconnects, 1);
        assert.equal(first.gatt.connected, false);
        assert.equal(getSession().isOpen, true);
        assert.deepEqual(await navigator.bluetooth.getDevices(), [second]);
        await assert.rejects(service.getCharacteristic(BOOST_CHAR), {name: 'NetworkError'});
        await assert.rejects(first.gatt.connect(), {name: 'NetworkError'});
        assert.deepEqual(native.sent.filter(message => message.method === 'forgetDevice')
            .map(message => message.params), [{peripheralId: first.id}]);

        const reselected = await pickHub();
        assert.notEqual(reselected, first);
        assert.deepEqual(await navigator.bluetooth.getDevices(), [second, reselected]);
        await first.forget();
        assert.deepEqual(await navigator.bluetooth.getDevices(), [second, reselected]);
    });

    test('a rejected forget preserves the confirmed device and allows retry', async t => {
        t.after(() => getSession().close());
        Object.assign(native.status, {stopDiscovery: true, sessionSelections: true, forgetDevice: true});
        const handle = native.handle.bind(native);
        let refused = false;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'forgetDevice' || refused) return handle(socket, message);
            refused = true;
            socket.deliver({id: message.id, error: {code: -32000, message: 'release refused'}});
        });
        const device = await pickHub();
        await device.gatt.connect();
        await assert.rejects(device.forget(), /release refused/);
        assert.deepEqual(await navigator.bluetooth.getDevices(), [device]);
        assert.equal(device.gatt.connected, true);
        await device.forget();
        assert.deepEqual(await navigator.bluetooth.getDevices(), []);
    });

    const holdForget = t => {
        t.after(() => getSession().close());
        Object.assign(native.status, {stopDiscovery: true, sessionSelections: true, forgetDevice: true});
        const handle = native.handle.bind(native);
        return new Promise(resolve => {
            t.mock.method(native, 'handle', (socket, message) => {
                if (message.method !== 'forgetDevice') return handle(socket, message);
                native.sent.push(message);
                resolve(error => socket.deliver({id: message.id, ...(error ? {error} : {result: null})}));
            });
        });
    };

    test('a same-turn connect cannot start after forgetting the device has begun', async t => {
        const forgettingSent = holdForget(t);
        const device = await pickHub();
        const forgetting = device.forget();
        forgetting.catch(() => {});
        assert.equal(device.forget(), forgetting);
        await assert.rejects(device.gatt.connect(), {name: 'NetworkError', message: /being forgotten/});
        const acknowledge = await within(forgettingSent, 1000, 'forget request sent');
        assert.equal(native.sent.some(message => message.method === 'connect'), false);
        acknowledge();
        await forgetting;
        await assert.rejects(device.gatt.connect(), {name: 'NetworkError', message: /Select the device again/});
    });

    test('a failed forget lets the device start a new connection', async t => {
        const forgettingSent = holdForget(t);
        const device = await pickHub();
        const forgetting = assert.rejects(device.forget(), /release refused/);
        const acknowledge = await within(forgettingSent, 1000, 'forget request sent');
        await assert.rejects(device.gatt.connect(), {name: 'NetworkError', message: /being forgotten/});
        acknowledge({code: -32000, message: 'release refused'});
        await forgetting;
        assert.equal(await device.gatt.connect(), device.gatt);
        assert.equal(native.sent.filter(message => message.method === 'connect').length, 1);
    });

    test('forgetting an idle selection does not block connecting a different device', async t => {
        const forgettingSent = holdForget(t);
        native.peripherals.push({peripheralId: 'C3D4', name: 'Other hub'});
        const first = await pickHub();
        const second = await pick(requestWith([{services: [BOOST_SERVICE]}]), 'Other hub');
        const forgetting = first.forget();
        forgetting.catch(() => {});
        const acknowledge = await within(forgettingSent, 1000, 'forget first selection');
        assert.equal(await second.gatt.connect(), second.gatt);
        acknowledge();
        await forgetting;
        assert.equal(second.gatt.connected, true);
        assert.deepEqual(await navigator.bluetooth.getDevices(), [second]);
    });

    test('transport loss during forget leaves the replacement selection usable', async t => {
        const forgettingSent = holdForget(t);
        const original = await pickHub();
        const forgetting = original.forget();
        const acknowledge = await within(forgettingSent, 1000, 'forget request on original socket');
        getSession().close();
        await forgetting;
        const replacement = await pickHub();
        acknowledge();
        await assert.rejects(original.gatt.connect(), {name: 'NetworkError'});
        assert.notEqual(replacement, original);
        assert.equal(await replacement.gatt.connect(), replacement.gatt);
    });

    test('forget acknowledgement cancels a connection still awaiting its native reply', async t => {
        t.after(() => getSession().close());
        Object.assign(native.status, {stopDiscovery: true, sessionSelections: true, forgetDevice: true});
        const handle = native.handle.bind(native);
        let connectingSent;
        const connectSent = new Promise(resolve => { connectingSent = resolve; });
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'connect') return handle(socket, message);
            native.sent.push(message);
            connectingSent(() => socket.deliver({id: message.id, result: null}));
        });
        const device = await pickHub();
        let disconnects = 0;
        device.addEventListener('gattserverdisconnected', () => disconnects++);
        const connecting = assert.rejects(device.gatt.connect(), {name: 'NetworkError'});
        const acknowledge = await within(connectSent, 1000, 'pending connect request');
        await device.forget();
        await within(connecting, 1000, 'forget cancels pending connection');
        acknowledge();
        assert.equal(device.gatt.connected, false);
        assert.equal(disconnects, 0);
    });

    test('a chooser confirmation for the same device follows its pending forget', async t => {
        t.after(() => getSession().close());
        Object.assign(native.status, {stopDiscovery: true, sessionSelections: true, forgetDevice: true});
        const handle = native.handle.bind(native);
        let sawForget;
        const forgetSent = new Promise(resolve => {
            sawForget = resolve;
        });
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'forgetDevice') return handle(socket, message);
            native.sent.push(message);
            sawForget(() => socket.deliver({id: message.id, result: null}));
        });
        const device = await pickHub();
        const forgetting = device.forget();
        const acknowledge = await within(forgetSent, 1000, 'forgetDevice request');
        const picking = requestWith([{services: [BOOST_SERVICE]}]);
        try {
            await waitForDiscover(2);
            for (let i = 0; i < 50 && !rowFor(body, device.name); i++) {
                await new Promise(resolve => setTimeout(resolve, 5));
            }
            rowFor(body, device.name).click();
            await new Promise(resolve => setTimeout(resolve, 0));
            assert.equal(native.sent.filter(message => message.method === 'stopDiscovery').length, 1);
        } finally {
            acknowledge();
        }
        await forgetting;
        const again = await within(picking, 1000, 'reselection after forget');
        assert.notEqual(device, again);
        assert.deepEqual(await navigator.bluetooth.getDevices(), [again]);
    });

    test('peers without session selections keep their existing chooser behavior', async () => {
        native.status.stopDiscovery = true;
        const first = await pickHub();
        const again = await pickHub();
        assert.notEqual(again, first);
        assert.equal(typeof again.forget, 'undefined');
        assert.deepEqual(await navigator.bluetooth.getDevices(), []);
    });

    test('late results, failure and completion for a previous scan cannot reach the new chooser', async t => {
        t.after(closeTestChoosers);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
            socket.deliver({id: message.id, result: null});
        });

        const cancelled = assert.rejects(requestWith([{namePrefix: 'Hub'}]), /cancelled/);
        const first = await waitForDiscover();
        rowFor(body, 'Cancel').click();
        await within(cancelled, 1000, 'cancel the first scan');
        const second = requestWith([{namePrefix: 'Hub'}]);
        // Keep the rejection handled even when a regression delivers the first scan's failure.
        second.catch(() => {});
        const current = await waitForDiscover(2);
        const socket = native.sockets.at(-1);
        const notify = (method, params) => socket.onmessage({
            data: JSON.stringify({method, params})
        });
        try {
            assert.notEqual(current.params.scanId, first.params.scanId);
            notify('didDiscoverPeripheral', {scanId: first.params.scanId, peripheralId: 'old', name: 'Hub old'});
            notify('discoverDidFail', {scanId: first.params.scanId, message: 'Previous scan failed'});
            notify('discoverDidFinish', {scanId: first.params.scanId, count: 0});
            assert.equal(rowFor(body, 'Hub old'), undefined);
            notify('didDiscoverPeripheral', {scanId: current.params.scanId, peripheralId: 'new', name: 'Hub new'});
            assert.equal((await within(pick(second, 'Hub new'), 1500, 'new scan result')).id, 'new');
        } finally {
            rowFor(body, 'Cancel')?.click();
        }
    });

    test('advertisement updates refresh the row in place and preserve focus and selection', async t => {
        t.after(closeTestChoosers);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
            socket.deliver({id: message.id, result: null});
        });
        const request = requestWith([{namePrefix: 'Hub'}]);
        const {params: {scanId}} = await waitForDiscover();
        const socket = native.sockets.at(-1);
        const notify = (method, params) => socket.onmessage({
            data: JSON.stringify({method, params: {scanId, ...params}})
        });
        notify('didUpdatePeripheral', {peripheralId: 'B', name: 'Hub unseen', rssi: -30});
        assert.equal(rowFor(body, 'Hub unseen'), undefined);
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A', rssi: -55});
        const row = rowFor(body, 'Hub A');
        assert.ok(row.deepText.includes('-55 dBm'));
        row.focus();

        notify('didUpdatePeripheral', {peripheralId: 'A', name: 'Hub stale', rssi: -20, scanId: scanId - 1});
        assert.equal(rowFor(body, 'Hub stale'), undefined);
        notify('didUpdatePeripheral', {peripheralId: 'A', name: 'Hub renamed', rssi: -72});
        assert.equal(rowFor(body, 'Hub renamed'), row);
        assert.equal(document.activeElement, row);
        assert.ok(row.deepText.includes('-72 dBm'));
        assert.ok(!row.deepText.includes('-55 dBm'));

        for (const rssi of [127, 0, undefined]) {
            notify('didUpdatePeripheral', {peripheralId: 'A', name: 'Hub renamed', rssi});
            assert.ok(!row.deepText.includes('dBm'));
        }
        row.click();
        const selected = await within(request, 1000, 'select updated Bluetooth device');
        assert.equal(selected.id, 'A');
        assert.equal(selected.name, 'Hub renamed');
    });

    test('a withdrawn device leaves the chooser and focus follows an available button', async t => {
        t.after(closeTestChoosers);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
            socket.deliver({id: message.id, result: null});
        });
        const request = navigator.bluetooth.requestDevice({
            filters: [{namePrefix: 'Hub'}],
            exclusionFilters: [{name: 'Hub in development'}]
        });
        const {params: {scanId}} = await waitForDiscover();
        const socket = native.sockets.at(-1);
        const notify = (method, params) => socket.onmessage({
            data: JSON.stringify({method, params: {scanId, ...params}})
        });
        const first = {peripheralId: 'A', name: 'Hub A'};
        const second = {peripheralId: 'B', name: 'Hub B'};
        notify('didDiscoverPeripheral', first);
        notify('didDiscoverPeripheral', second);
        const withdrawn = rowFor(body, 'Hub A');
        withdrawn.focus();

        notify('didLosePeripheral', {peripheralId: first.peripheralId, scanId: scanId - 1});
        assert.equal(document.activeElement, withdrawn);
        notify('didLosePeripheral', {peripheralId: first.peripheralId});
        assert.equal(rowFor(body, 'Hub A'), undefined);
        assert.equal(document.activeElement, rowFor(body, 'Hub B'));
        withdrawn.click();
        notify('didLosePeripheral', {peripheralId: second.peripheralId});
        assert.equal(document.activeElement, rowFor(body, 'Cancel'));
        assert.ok(walk(body).some(node => node.getAttribute('role') === 'status' &&
            node.textContent === 'Searching…'));

        notify('didDiscoverPeripheral', first);
        assert.notEqual(rowFor(body, 'Hub A'), withdrawn);
        assert.equal((await within(pick(request, 'Hub A'), 1000, 'rediscovered hub')).id, first.peripheralId);
    });

    const controlChooserScan = t => {
        t.after(closeTestChoosers);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
            socket.deliver({id: message.id, result: null});
        });
        return async () => {
            const {params: {scanId}} = await waitForDiscover();
            const socket = native.sockets.at(-1);
            return (method, params) => socket.onmessage({
                data: JSON.stringify({method, params: {scanId, ...params}})
            });
        };
    };

    const watchDiscoveryDeadline = (t, duration = 15000) => {
        const deadlines = [];
        const schedule = globalThis.setTimeout;
        const clear = globalThis.clearTimeout;
        t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
            const timer = schedule(callback, delay, ...args);
            if (delay === duration) deadlines.push({timer, expire: callback, cleared: false});
            return timer;
        });
        t.mock.method(globalThis, 'clearTimeout', timer => {
            const deadline = deadlines.find(entry => entry.timer === timer);
            if (deadline) deadline.cleared = true;
            clear(timer);
        });
        t.after(() => deadlines.forEach(({timer}) => clear(timer)));
        return deadlines;
    };

    test('stock discovery with no completion notice closes an empty chooser at its deadline', async t => {
        const deadlines = watchDiscoveryDeadline(t);
        const start = controlChooserScan(t);
        native.refuse.add('getStatus');
        const request = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {
            name: 'NotFoundError', message: /No Bluetooth devices found/
        });
        await start();
        const socket = native.sockets.at(-1);
        assert.equal(deadlines.length, 1);
        deadlines[0].expire();
        await within(request, 1000, 'empty stock discovery expires');
        assert.equal(body.children.length, 0);
        assert.equal(deadlines[0].cleared, true);
        assert.equal(socket.readyState, 3);
    });

    test('the stock deadline leaves reported devices selectable and stops adding rows', async t => {
        const deadlines = watchDiscoveryDeadline(t);
        const start = controlChooserScan(t);
        native.refuse.add('getStatus');
        const request = requestWith([{namePrefix: 'Hub'}]);
        const notify = await start();
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A', scanId: undefined});
        deadlines[0].expire();
        notify('didDiscoverPeripheral', {peripheralId: 'B', name: 'Hub late', scanId: undefined});
        assert.equal(rowFor(body, 'Hub late'), undefined);
        assert.ok(walk(body).some(node => node.getAttribute('role') === 'status' &&
            node.textContent === 'Search finished. Tap a device to connect.'));
        assert.equal((await within(pick(request, 'Hub A'), 1000, 'select device after deadline')).id, 'A');
        assert.equal(deadlines[0].cleared, true);
    });

    test('the stock deadline aborts an empty discovery with a missing RPC reply', async t => {
        const deadlines = watchDiscoveryDeadline(t);
        t.after(closeTestChoosers);
        native.refuse.add('getStatus');
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
        });
        const request = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {name: 'NotFoundError'});
        const discover = await waitForDiscover();
        assert.equal(getSession()._pending.has(discover.id), true);
        deadlines[0].expire();
        await within(request, 1000, 'deadline aborts the pending RPC');
        assert.equal(getSession()._pending.has(discover.id), false);
    });

    test('cancelling a stock scan clears its deadline without affecting the next chooser', async t => {
        const deadlines = watchDiscoveryDeadline(t);
        const start = controlChooserScan(t);
        native.refuse.add('getStatus');
        const first = assert.rejects(requestWith([{namePrefix: 'Hub'}]), /cancelled/);
        await start();
        rowFor(body, 'Cancel').click();
        await within(first, 1000, 'cancel the first stock scan');
        assert.equal(deadlines[0].cleared, true);
        const second = assert.rejects(requestWith([{namePrefix: 'Hub'}]), /cancelled/);
        await waitForDiscover(2);
        deadlines[0].expire();
        assert.ok(rowFor(body, 'Cancel'));
        rowFor(body, 'Cancel').click();
        await within(second, 1000, 'cancel the replacement stock scan');
        assert.equal(deadlines[1].cleared, true);
    });

    test('a built-in scan closes an empty chooser if completion never arrives', async t => {
        const deadlines = watchDiscoveryDeadline(t, 18000);
        const start = controlChooserScan(t);
        native.status.stopDiscovery = true;
        const request = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {
            name: 'NotFoundError', message: /No Bluetooth devices found/
        });
        await start();
        const discover = await waitForDiscover();
        const socket = native.sockets.at(-1);
        assert.equal(deadlines.length, 1);
        deadlines[0].expire();
        await within(request, 1000, 'empty built-in discovery expires');
        assert.equal(body.children.length, 0);
        assert.equal(deadlines[0].cleared, true);
        assert.equal(socket.readyState, 1);
        assert.deepEqual(native.sent.filter(frame => frame.method === 'stopDiscovery').map(frame => frame.params),
            [{scanId: discover.params.scanId}]);
    });

    test('the built-in deadline preserves reported devices for native selection confirmation', async t => {
        const deadlines = watchDiscoveryDeadline(t, 18000);
        const start = controlChooserScan(t);
        native.status.stopDiscovery = true;
        const request = requestWith([{namePrefix: 'Hub'}]);
        const notify = await start();
        const discover = await waitForDiscover();
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A'});
        deadlines[0].expire();
        notify('didDiscoverPeripheral', {peripheralId: 'B', name: 'Hub late'});
        assert.equal(rowFor(body, 'Hub late'), undefined);
        assert.ok(walk(body).some(node => node.getAttribute('role') === 'status' &&
            node.textContent === 'Search finished. Tap a device to connect.'));
        assert.equal((await within(pick(request, 'Hub A'), 1000, 'choose after built-in timeout')).id, 'A');
        assert.deepEqual(native.sent.filter(frame => frame.method === 'stopDiscovery').map(frame => frame.params),
            [{scanId: discover.params.scanId, peripheralId: 'A'}]);
    });

    test('a native completion notification clears the built-in deadline immediately', async t => {
        const deadlines = watchDiscoveryDeadline(t, 18000);
        const start = controlChooserScan(t);
        const request = requestWith([{namePrefix: 'Hub'}]);
        const notify = await start();
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A'});
        assert.equal(deadlines[0].cleared, false);
        notify('discoverDidFinish', {count: 1});
        assert.equal(deadlines[0].cleared, true);
        assert.equal((await within(pick(request, 'Hub A'), 1000, 'built-in discovery completes')).id, 'A');
    });

    test('the built-in deadline aborts an unanswered discovery request', async t => {
        const deadlines = watchDiscoveryDeadline(t, 18000);
        t.after(closeTestChoosers);
        native.status.stopDiscovery = true;
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
        });
        const request = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {name: 'NotFoundError'});
        const discover = await waitForDiscover();
        assert.equal(getSession()._pending.has(discover.id), true);
        deadlines[0].expire();
        await within(request, 1000, 'built-in deadline aborts the pending RPC');
        assert.equal(getSession()._pending.has(discover.id), false);
    });

    test('cancelling a built-in scan clears its deadline without affecting the next chooser', async t => {
        const deadlines = watchDiscoveryDeadline(t, 18000);
        const start = controlChooserScan(t);
        const first = assert.rejects(requestWith([{namePrefix: 'Hub'}]), /cancelled/);
        await start();
        rowFor(body, 'Cancel').click();
        await within(first, 1000, 'cancel the first built-in scan');
        assert.equal(deadlines[0].cleared, true);

        const second = assert.rejects(requestWith([{namePrefix: 'Hub'}]), /cancelled/);
        await waitForDiscover(2);
        deadlines[0].expire();
        assert.ok(rowFor(body, 'Cancel'));
        rowFor(body, 'Cancel').click();
        await within(second, 1000, 'cancel the replacement built-in scan');
        assert.equal(deadlines[1].cleared, true);
    });

    test('stock cancellation retires the scan socket before a replacement opens', async t => {
        const start = controlChooserScan(t);
        native.refuse.add('getStatus');
        const cancelled = assert.rejects(requestWith([{namePrefix: 'Hub'}]), /cancelled/);
        await start();
        const old = native.sockets.at(-1);
        const oldHandler = old.onmessage;
        rowFor(body, 'Cancel').click();
        await within(cancelled, 1000, 'cancel the first stock chooser');
        assert.equal(old.readyState, 3);
        assert.equal(getSession().isOpen, false);

        const request = requestWith([{namePrefix: 'Hub'}]);
        const {params: {scanId}} = await waitForDiscover(2);
        const current = native.sockets.at(-1);
        assert.notEqual(current, old);
        oldHandler({data: JSON.stringify({
            method: 'didDiscoverPeripheral', params: {peripheralId: 'stale', name: 'Hub stale'}
        })});
        assert.equal(rowFor(body, 'Hub stale'), undefined);
        current.onmessage({data: JSON.stringify({
            method: 'didDiscoverPeripheral', params: {scanId, peripheralId: 'new', name: 'Hub new'}
        })});
        assert.equal((await within(pick(request, 'Hub new'), 1000, 'replacement selects a fresh row')).id, 'new');
    });

    test('stock selection keeps the discovery socket open for its connect request', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const handle = native.handle.bind(native);
        let discoverySocket;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method === 'discover') discoverySocket = socket;
            if (message.method === 'connect') assert.equal(socket, discoverySocket);
            return handle(socket, message);
        });
        const device = await pickHub();
        assert.equal(discoverySocket.readyState, 1);
        assert.equal(await device.gatt.connect(), device.gatt);
    });

    test('a live stock connection is protected from a new discovery', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const device = await pickHub();
        await device.gatt.connect();
        await assert.rejects(requestWith([{namePrefix: 'Other'}]), {
            name: 'InvalidStateError', message: /Disconnect the Bluetooth device/
        });
        assert.equal(native.sent.filter(message => message.method === 'discover').length, 1);
        assert.equal(device.gatt.connected, true);
        await (await device.gatt.getPrimaryService(BOOST_SERVICE)).getCharacteristic(BOOST_CHAR);
        device.gatt.disconnect();
        assert.equal((await pickHub()).id, device.id);
    });

    test('an in-progress stock connection also blocks discovery until it settles', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const handle = native.handle.bind(native);
        const device = await pickHub();
        let finishConnect;
        const connectSent = new Promise(resolve => {
            finishConnect = resolve;
        });
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'connect') return handle(socket, message);
            finishConnect(() => socket.deliver({id: message.id, error: {
                code: -32500, message: 'connection refused'
            }}));
        });
        const connecting = assert.rejects(device.gatt.connect(), /connection refused/);
        const reply = await within(connectSent, 1000, 'stock connect sent');
        await assert.rejects(requestWith([{namePrefix: 'Other'}]), {name: 'InvalidStateError'});
        assert.equal(native.sent.filter(message => message.method === 'discover').length, 1);
        reply();
        await connecting;
        assert.equal((await pickHub()).id, device.id);
    });

    test('stock discovery rejects a connect from an earlier selection until the chooser closes', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const device = await pickHub();
        controlChooserScan(t);
        const cancelled = assert.rejects(requestWith([{namePrefix: 'Hub'}]), /cancelled/);
        await waitForDiscover(2);
        await assert.rejects(device.gatt.connect(), {
            name: 'InvalidStateError', message: /Close the Bluetooth device chooser/
        });
        assert.equal(native.sent.some(message => message.method === 'connect'), false);
        rowFor(body, 'Cancel').click();
        await within(cancelled, 1000, 'close the stock chooser');
        assert.equal(getSession().isOpen, false);
    });

    test('a stock device selected on a closed socket cannot reopen the transport', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const device = await pickHub();
        getSession().close();
        const before = native.sent.length;
        await assert.rejects(device.gatt.connect(), {name: 'NetworkError', message: /Select the device again/});
        assert.equal(getSession().isOpen, false);
        assert.equal(native.sent.length, before);
    });

    test('a successful stock scan replaces the previous selection even for the same peripheral', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const first = await pickHub();
        const socket = native.sockets.at(-1);
        const second = await pickHub();
        assert.equal(native.sockets.at(-1), socket);
        assert.equal(first.id, second.id);
        assert.notEqual(first, second);
        await assert.rejects(first.gatt.connect(), {name: 'NetworkError'});
        assert.equal(await second.gatt.connect(), second.gatt);
        assert.equal(native.sent.filter(message => message.method === 'connect').length, 1);
    });

    test('abandoning a replacement stock scan invalidates the previous device', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const first = await pickHub();
        controlChooserScan(t);
        const cancelled = assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), /cancelled/);
        await waitForDiscover(2);
        rowFor(body, 'Cancel').click();
        await within(cancelled, 1000, 'cancel the replacement scan');
        await assert.rejects(first.gatt.connect(), {name: 'NetworkError', message: /Select the device again/});
        assert.equal(native.sent.some(message => message.method === 'connect'), false);
    });

    test('a stock chooser request refused before discovery preserves the previous device', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const device = await pickHub();
        await assert.rejects(requestWith([{serviceData: [{service: BOOST_SERVICE}]}]), {
            name: 'NotSupportedError'
        });
        assert.equal(native.sent.filter(message => message.method === 'discover').length, 1);
        assert.equal(await device.gatt.connect(), device.gatt);
    });

    test('a refused stock connect can retry while the original selection remains current', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const device = await pickHub();
        const handle = native.handle.bind(native);
        let refuse = true;
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'connect' || !refuse) return handle(socket, message);
            native.sent.push(message);
            refuse = false;
            socket.deliver({id: message.id, error: {code: -32500, message: 'connection refused'}});
        });
        await assert.rejects(device.gatt.connect(), /connection refused/);
        assert.equal(await device.gatt.connect(), device.gatt);
        assert.equal(native.sent.filter(message => message.method === 'discover').length, 1);
    });

    test('focus moves to a neighboring row when a focused device disappears', async t => {
        const start = controlChooserScan(t);
        const outcome = assert.rejects(requestWith([{namePrefix: 'Hub'}]), /cancelled/);
        const notify = await start();
        for (const id of ['A', 'B', 'C']) {
            notify('didDiscoverPeripheral', {peripheralId: id, name: `Hub ${id}`});
        }
        rowFor(body, 'Hub B').focus();
        notify('didLosePeripheral', {peripheralId: 'B'});
        assert.equal(document.activeElement, rowFor(body, 'Hub C'));
        notify('didLosePeripheral', {peripheralId: 'C'});
        assert.equal(document.activeElement, rowFor(body, 'Hub A'));
        rowFor(body, 'Cancel').click();
        await within(outcome, 1000, 'cancel after a focused device disappears');
    });

    test('the legacy scan timeout closes an empty chooser', async t => {
        const start = controlChooserScan(t);
        native.refuse.add('getStatus');
        const rejected = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {name: 'NotFoundError'});
        const notify = await start();
        notify('userDidNotPickPeripheral', {scanId: -1});
        assert.ok(rowFor(body, 'Cancel'));
        notify('userDidNotPickPeripheral', {scanId: undefined});
        await within(rejected, 1000, 'legacy scan timeout');
        assert.equal(body.children.length, 0);
    });

    test('a peer error after acknowledging discovery closes the chooser with the native reason', async t => {
        const start = controlChooserScan(t);
        const failure = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {
            name: 'NetworkError', message: 'Bluetooth became unavailable'
        });
        await start();
        const socket = native.sockets.at(-1);
        const discover = native.sent.find(message => message.method === 'discover');
        socket.onmessage({data: JSON.stringify({id: discover.id, result: null})});
        socket.onmessage({data: JSON.stringify({
            id: null, error: {code: -32500, message: 'Application Error', data: 'Bluetooth became unavailable'}
        })});
        await within(failure, 1000, 'chooser closes on peer error');
        assert.equal(body.children.length, 0);
    });

    test('losing the final row after discovery completes closes the chooser', async t => {
        const start = controlChooserScan(t);
        const rejected = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {name: 'NotFoundError'});
        const notify = await start();
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A'});
        notify('discoverDidFinish', {count: 1});
        notify('didDiscoverPeripheral', {peripheralId: 'B', name: 'Hub late'});
        assert.equal(rowFor(body, 'Hub late'), undefined);
        notify('didLosePeripheral', {peripheralId: 'A'});
        await within(rejected, 1000, 'last row lost after completion');
        assert.equal(body.children.length, 0);
    });

    test('a scan failure keeps its original reason after a duplicate terminal notice and row loss', async t => {
        const start = controlChooserScan(t);
        const rejected = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {
            name: 'NotFoundError', message: 'Radio became unavailable'
        });
        const notify = await start();
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A'});
        notify('discoverDidFail', {message: 'Radio became unavailable'});
        notify('userDidNotPickPeripheral', {});
        assert.ok(walk(body).some(node => node.getAttribute('role') === 'status' &&
            node.textContent === 'Radio became unavailable'));
        notify('didLosePeripheral', {peripheralId: 'A'});
        await within(rejected, 1000, 'last row lost after failure');
    });

    test('duplicate discovery refreshes a row and malformed identifiers never become selectable', async t => {
        const start = controlChooserScan(t);
        const request = requestWith([{namePrefix: 'Hub'}]);
        const notify = await start();
        for (const peripheralId of [undefined, '', 123]) {
            notify('didDiscoverPeripheral', {peripheralId, name: 'Hub invalid'});
        }
        assert.equal(rowFor(body, 'Hub invalid'), undefined);
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A', rssi: -50});
        const row = rowFor(body, 'Hub A');
        row.focus();
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub renamed', rssi: -70});
        assert.equal(rowFor(body, 'Hub renamed'), row);
        assert.equal(document.activeElement, row);
        assert.ok(row.deepText.includes('-70 dBm'));
        row.click();
        assert.equal((await within(request, 1000, 'select rediscovered row')).name, 'Hub renamed');
    });

    test('a renamed advertisement that no longer matches is removed from the chooser', async t => {
        const start = controlChooserScan(t);
        const request = requestWith([{name: 'Hub A'}]);
        const notify = await start();
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A'});
        const row = rowFor(body, 'Hub A');
        row.focus();
        notify('didUpdatePeripheral', {peripheralId: 'A', name: 'Hub B'});
        assert.equal(rowFor(body, 'Hub A'), undefined);
        assert.equal(rowFor(body, 'Hub B'), undefined);
        assert.equal(document.activeElement, rowFor(body, 'Cancel'));
        row.click();
        notify('didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A'});
        assert.notEqual(rowFor(body, 'Hub A'), row);
        assert.equal((await within(pick(request, 'Hub A'), 1000, 'matching advertisement returns')).name, 'Hub A');
    });

    test('a completed scan rejects if its last row was withdrawn', async t => {
        t.after(closeTestChoosers);
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'discover') return handle(socket, message);
            native.sent.push(message);
            socket.deliver({id: message.id, result: null});
        });
        const result = assert.rejects(requestWith([{namePrefix: 'Hub'}]), {name: 'NotFoundError'});
        const {params: {scanId}} = await waitForDiscover();
        const socket = native.sockets.at(-1);
        for (const [method, params] of [
            ['didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub A'}],
            ['didLosePeripheral', {peripheralId: 'A'}],
            ['discoverDidFinish', {count: 0}]
        ]) {
            socket.onmessage({data: JSON.stringify({method, params: {...params, scanId}})});
        }
        await within(result, 1000, 'scan completed after withdrawing its result');
        assert.equal(body.children.length, 0);
    });

    test('a disconnected transport dismisses a populated chooser', async t => {
        t.after(closeTestChoosers);
        const request = requestWith([{services: [BOOST_SERVICE]}]);
        const rejection = assert.rejects(request, {
            name: 'NetworkError', message: 'Bluetooth permission was revoked during discovery'
        });
        await waitForDiscover();
        for (let i = 0; i < 50 && !rowFor(body, 'LEGO Move Hub'); i++) {
            await new Promise(resolve => setTimeout(resolve, 5));
        }
        assert.ok(rowFor(body, 'LEGO Move Hub'));
        native.sockets.at(-1).finishClose(1006, 'Bluetooth permission was revoked during discovery');
        try {
            await within(rejection, 500, 'chooser on a closed Bluetooth connection');
            assert.equal(body.children.length, 0);
        } finally {
            rowFor(body, 'Cancel')?.click();
        }
    });

    test('separate filters retain their service and name constraints at the native boundary', async t => {
        t.after(closeTestChoosers);
        const filters = [
            {namePrefix: 'LEGO', services: [BOOST_SERVICE.toUpperCase()]},
            {name: 'Another hub', services: [0x180f]}
        ];
        await within(pick(requestWith(filters), 'LEGO Move Hub'), 1500, 'combined filters');
        const message = await waitForDiscover();
        assert.deepEqual(message.params.filters, [
            {namePrefix: 'LEGO', services: [BOOST_SERVICE]},
            {name: 'Another hub', services: ['0000180f-0000-1000-8000-00805f9b34fb']}
        ]);
    });

    test('name-only and explicit unfiltered requests are forwarded without inventing a service filter', async t => {
        t.after(closeTestChoosers);
        await within(pick(requestWith([{name: 'LEGO Move Hub'}]), 'LEGO Move Hub'), 1500, 'name filter');
        assert.deepEqual((await waitForDiscover()).params.filters, [{name: 'LEGO Move Hub'}]);
        const request = navigator.bluetooth.requestDevice({acceptAllDevices: true});
        await within(pick(request, 'LEGO Move Hub'), 1500, 'unfiltered chooser');
        const message = await waitForDiscover(2);
        assert.equal(message.params.acceptAllDevices, true);
        assert.deepEqual(message.params.filters, []);
    });

    test('stock Scratch Link refuses acceptAllDevices before opening a chooser', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const request = navigator.bluetooth.requestDevice({acceptAllDevices: true});
        await assert.rejects(within(request, 1000, 'stock unfiltered discovery'), {
            name: 'NotSupportedError', message: /requires at least one discovery filter/
        });
        assert.deepEqual(native.sent.map(message => message.method), ['getStatus']);
        assert.equal(body.children.length, 0);
    });

    test('refusing stock unfiltered discovery preserves the previous selection', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const device = await pickHub();
        const socket = native.sockets.at(-1);
        await assert.rejects(navigator.bluetooth.requestDevice({acceptAllDevices: true}),
            {name: 'NotSupportedError'});
        assert.equal(native.sockets.at(-1), socket);
        assert.equal(await device.gatt.connect(), device.gatt);
        assert.equal(native.sent.filter(message => message.method === 'discover').length, 1);
    });

    test('stock Scratch Link rejects a single filter requiring two companies', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const request = requestWith([{
            namePrefix: 'LEGO',
            manufacturerData: [{companyIdentifier: 1}, {companyIdentifier: 2}]
        }]);
        await assert.rejects(within(request, 1000, 'stock multi-company filter'), {
            name: 'NotSupportedError', message: /one manufacturer identifier per filter/
        });
        assert.equal(native.sent.some(message => message.method === 'discover'), false);
        assert.equal(body.children.length, 0);
    });

    test('separate stock filters can match either company', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const request = requestWith([
            {manufacturerData: [{companyIdentifier: 1}]},
            {manufacturerData: [{companyIdentifier: 2, dataPrefix: Uint8Array.of(9)}]}
        ]);
        await within(pick(request, 'LEGO Move Hub'), 1000, 'stock alternatives');
        const {params} = native.sent.find(message => message.method === 'discover');
        assert.deepEqual(params.filters, [
            {manufacturerData: {'1': {dataPrefix: []}}},
            {manufacturerData: {'2': {dataPrefix: [9]}}}
        ]);
    });

    test('stock discovery preserves the requested service grant when filtering by company', async t => {
        t.after(() => getSession().close());
        native.refuse.add('getStatus');
        const request = navigator.bluetooth.requestDevice({
            filters: [{namePrefix: 'LEGO', manufacturerData: [{
                companyIdentifier: 919, dataPrefix: Uint8Array.of(0x40), mask: Uint8Array.of(0xf0)
            }]}],
            optionalServices: [BOOST_SERVICE]
        });
        await within(pick(request, 'LEGO Move Hub'), 1000, 'stock manufacturer mask');
        const {params} = native.sent.find(message => message.method === 'discover');
        assert.deepEqual(params.filters, [{
            namePrefix: 'LEGO',
            manufacturerData: {'919': {dataPrefix: [0x40], mask: [0xf0]}}
        }]);
        assert.deepEqual(params.optionalServices, [BOOST_SERVICE]);
    });

    test('manufacturer filter prefixes and masks preserve the selected bytes of buffer views', async t => {
        t.after(closeTestChoosers);
        const bytes = new Uint8Array([0xcc, 0x00, 0x40, 0xdd]);
        const masks = new Uint8Array([0xaa, 0x00, 0xff, 0xbb]);
        const filters = [{
            namePrefix: 'LEGO',
            services: [BOOST_SERVICE],
            manufacturerData: [{
                companyIdentifier: 0x0397,
                dataPrefix: new DataView(bytes.buffer, 1, 2),
                mask: masks.subarray(1, 3)
            }]
        }, {name: 'Other hub'}];
        const chosen = await within(pick(requestWith(filters), 'LEGO Move Hub'), 1500, 'manufacturer filter');
        assert.equal(chosen.id, 'A1B2');
        assert.deepEqual((await waitForDiscover()).params.filters, [{
            namePrefix: 'LEGO',
            services: [BOOST_SERVICE],
            manufacturerData: {'919': {dataPrefix: [0x00, 0x40], mask: [0x00, 0xff]}}
        }, {name: 'Other hub'}]);
    });

    test('manufacturer-only discovery can match the presence of company data', async t => {
        t.after(closeTestChoosers);
        const request = navigator.bluetooth.requestDevice({
            filters: [{manufacturerData: [
                {companyIdentifier: 0},
                {companyIdentifier: 0xffff, dataPrefix: new Uint8Array([0x42]).buffer}
            ]}],
            optionalServices: [BOOST_SERVICE]
        });
        await within(pick(request, 'LEGO Move Hub'), 1500, 'manufacturer presence filter');
        const {params} = await waitForDiscover();
        assert.deepEqual(params.filters, [{
            manufacturerData: {'0': {dataPrefix: []}, '65535': {dataPrefix: [0x42]}}
        }]);
        assert.deepEqual(params.optionalServices, [BOOST_SERVICE]);
    });

    test('invalid manufacturer identifiers, duplicates and masks fail before scanning', async () => {
        const cases = [
            [{companyIdentifier: 0x10000}],
            [{companyIdentifier: -1}],
            [{companyIdentifier: 7}, {companyIdentifier: 7}],
            [{companyIdentifier: 7, mask: new Uint8Array(0)}],
            [{companyIdentifier: 7, dataPrefix: new Uint8Array(2), mask: new Uint8Array(1)}],
            [{companyIdentifier: 7, dataPrefix: [0, 1]}]
        ];
        for (const manufacturerData of cases) {
            await assert.rejects(requestWith([{manufacturerData}]), TypeError);
        }
        assert.equal(native.sent.length, 0);
        assert.equal(body.children.length, 0);
    });

    test('conflicting or empty filter options fail before opening the chooser', async () => {
        for (const options of [{}, {filters: []}, {filters: [{}]}, {
            filters: [{name: 'LEGO Move Hub'}], acceptAllDevices: true
        }]) {
            await assert.rejects(navigator.bluetooth.requestDevice(options), TypeError);
        }
        assert.equal(native.sent.length, 0);
        assert.equal(body.children.length, 0);
    });

    test('malformed Bluetooth criteria fail before a radio status request', async () => {
        for (const invalid of [
            {name: false},
            {namePrefix: ''},
            {namePrefix: 'é'.repeat(125)},
            {services: []},
            {services: null},
            {services: BOOST_SERVICE},
            {services: new Array(1)},
            {services: [-1]},
            {services: [4_294_967_296]},
            {manufacturerData: []},
            {manufacturerData: [{companyIdentifier: 1, dataPrefix: new Uint8Array(0)}]},
            {serviceData: []}
        ]) {
            await assert.rejects(requestWith([{name: 'Hub', ...invalid}]), TypeError);
            await assert.rejects(navigator.bluetooth.requestDevice({
                filters: [{namePrefix: 'Hub'}], exclusionFilters: [{name: 'Hub', ...invalid}]
            }), TypeError);
        }
        for (const optionalServices of [false, null, [Infinity]]) {
            await assert.rejects(navigator.bluetooth.requestDevice({
                filters: [{name: 'Hub'}], optionalServices
            }), TypeError);
        }
        assert.equal(native.sent.length, 0);
        assert.equal(body.children.length, 0);
    });

    test('name filters accept a 248-byte name and retain an explicit empty exact match', async t => {
        t.after(closeTestChoosers);
        const name = 'é'.repeat(124);
        native.peripherals = [{peripheralId: 'A', name}];
        const accepted = requestWith([{name, namePrefix: name}]);
        assert.equal((await within(pick(accepted, name), 1000, '248-byte Bluetooth name')).name, name);

        await within(assert.rejects(requestWith([{name: '', services: [BOOST_SERVICE]}]), {
            name: 'NotFoundError'
        }), 1000, 'empty exact name filter');
        const {params} = await waitForDiscover(2);
        assert.deepEqual(params.filters, [{name: '', services: [BOOST_SERVICE]}]);
    });

    test('service-data and exclusion filters preserve UUIDs, masks and optional service permissions', async t => {
        t.after(closeTestChoosers);
        const bytes = new Uint8Array([0xcc, 0x40, 0xdd]);
        const request = navigator.bluetooth.requestDevice({
            filters: [{serviceData: [{
                service: 0x180f,
                dataPrefix: new DataView(bytes.buffer, 1, 1),
                mask: new Uint8Array([0xff, 0xf0]).subarray(1)
            }]}],
            exclusionFilters: [{namePrefix: 'Test', serviceData: [{service: BOOST_SERVICE}]}],
            optionalServices: [BOOST_SERVICE]
        });
        await within(pick(request, 'LEGO Move Hub'), 1500, 'service-data filter');
        const {params} = await waitForDiscover();
        assert.deepEqual(params.filters, [{serviceData: {
            '0000180f-0000-1000-8000-00805f9b34fb': {dataPrefix: [0x40], mask: [0xf0]}
        }}]);
        assert.deepEqual(params.exclusionFilters, [{
            namePrefix: 'Test', serviceData: {[BOOST_SERVICE]: {dataPrefix: []}}
        }]);
        assert.deepEqual(params.optionalServices, [BOOST_SERVICE]);
    });

    test('malformed service-data and exclusion filters fail before opening the chooser', async () => {
        for (const options of [
            {filters: [{serviceData: [{service: 0x180f}, {service: 'battery_service'}]}]},
            {filters: [{serviceData: [{service: BOOST_SERVICE, mask: new Uint8Array(0)}]}]},
            {filters: [{name: 'Hub'}], exclusionFilters: []},
            {filters: [{name: 'Hub'}], exclusionFilters: [{}]},
            {acceptAllDevices: true, exclusionFilters: [{name: 'Hub'}]}
        ]) {
            await assert.rejects(navigator.bluetooth.requestDevice(options), TypeError);
        }
        assert.equal(native.sent.length, 0);
        assert.equal(body.children.length, 0);
    });

    test('peers must advertise each requested filter capability before scanning', async () => {
        for (const [scanFilters, options, missing] of [
            [undefined, {filters: [{serviceData: [{service: BOOST_SERVICE}]}]}, 'serviceData'],
            [{serviceData: true}, {
                filters: [{namePrefix: 'LEGO'}], exclusionFilters: [{name: 'LEGO Move Hub'}]
            }, 'exclusionFilters'],
            [{exclusionFilters: true}, {
                filters: [{namePrefix: 'LEGO'}], exclusionFilters: [{serviceData: [{service: BOOST_SERVICE}]}]
            }, 'serviceData']
        ]) {
            native.status.scanFilters = scanFilters;
            await assert.rejects(navigator.bluetooth.requestDevice(options), {
                name: 'NotSupportedError',
                message: new RegExp(missing)
            });
        }
        assert.ok(native.sent.some(message => message.method === 'getStatus'));
        assert.ok(!native.sent.some(message => message.method === 'discover'));
        assert.equal(body.children.length, 0);
    });

    test('a completed scan with no visible matches closes the chooser', async t => {
        t.after(closeTestChoosers);
        const missing = assert.rejects(requestWith([{name: 'Unavailable hub'}]), {name: 'NotFoundError'});
        await within(missing, 1000, 'scan completed with no matching chooser results');
        assert.equal(body.children.length, 0);
        assert.equal((await within(pickHub(), 1500, 'repeat the chooser after an empty scan')).id, 'A1B2');
    });

    test('a powered-off adapter still reports Bluetooth support', async () => {
        native.status.powerState = 'poweredOff';
        native.status.usable = false;
        assert.equal(await navigator.bluetooth.getAvailability(), true);
        assert.deepEqual(native.sent.map(message => message.method), ['getStatus']);
    });

    test('availability is false when Bluetooth access is denied or restricted', async () => {
        for (const authorization of ['denied', 'restricted']) {
            native.status.authorization = authorization;
            assert.equal(await navigator.bluetooth.getAvailability(), false);
        }
        native.status.authorization = 'allowed';
        native.status.powerState = 'unauthorized';
        assert.equal(await navigator.bluetooth.getAvailability(), false);
        native.status.powerState = 'poweredOn';
        assert.equal(await navigator.bluetooth.getAvailability(), true);
    });

    test('an unsupported adapter or failed handler reports unavailable', async () => {
        native.status.powerState = 'unsupported';
        assert.equal(await navigator.bluetooth.getAvailability(), false);
        native.status.powerState = 'unknown';
        native.status.handler = false;
        assert.equal(await navigator.bluetooth.getAvailability(), false);
        delete native.status.handler;
        assert.equal(await navigator.bluetooth.getAvailability(), true);
    });

    test('the chooser reports failed handler initialization before starting discovery and can retry', async t => {
        t.after(closeTestChoosers);
        native.status.handler = false;
        const request = requestWith([{services: [BOOST_SERVICE]}]);
        await assert.rejects(within(request, 1000, 'request against a failed handler'), {
            name: 'NotFoundError',
            message: /could not initialize the adapter/
        });
        assert.equal(native.sent.some(message => message.method === 'discover'), false);
        assert.equal(body.children.length, 0);

        native.status.usable = false;
        native.status.advice = 'Bluetooth is switched off.';
        await assert.rejects(requestWith([{services: [BOOST_SERVICE]}]), /switched off/);
        native.status.usable = true;
        native.status.handler = true;
        assert.equal((await pickHub()).id, 'A1B2');
    });

    test('availability resolves false on transport loss and retries without caching the result', async t => {
        const handle = native.handle.bind(native);
        t.mock.method(native, 'handle', (socket, message) => {
            if (message.method !== 'getStatus') return handle(socket, message);
            socket.onclose({code: 1006});
        });
        assert.equal(await navigator.bluetooth.getAvailability(), false);
        native.handle.mock.restore();
        assert.equal(await navigator.bluetooth.getAvailability(), true);
        native.refuse.add('getStatus');
        assert.equal(await navigator.bluetooth.getAvailability(), true, 'stock Scratch Link fallback');
    });

    test('a switched-off radio is reported, not scanned past', async () => {
        native.status.usable = false;
        native.status.powerState = 'poweredOff';
        native.status.advice = 'Bluetooth is switched off. Turn it on in Settings › Bluetooth.';
        await assert.rejects(
            within(
                navigator.bluetooth.requestDevice({filters: [{services: [BOOST_SERVICE]}]}),
                1000, 'requestDevice against a powered-off radio'
            ),
            /switched off/,
            'the whole point: on Apple platforms a scan against a powered-off radio is a SILENT no-op'
        );
        assert.equal(native.sent.some(m => m.method === 'discover'), false,
            'it should not have scanned at all');
    });

    test('getPrimaryService still works when the peer cannot enumerate', async () => {
        // A stock Scratch Link answers getServices with method-not-found. Named
        // lookups must keep working; only getPrimaryServices() is lost.
        native.refuse.add('getServices');
        const device = await pick(
            navigator.bluetooth.requestDevice({filters: [{services: [BOOST_SERVICE]}]}),
            'LEGO Move Hub'
        );
        await device.gatt.connect();
        const service = await device.gatt.getPrimaryService(BOOST_SERVICE);
        assert.equal(service.uuid, BOOST_SERVICE);
        await assert.rejects(() => device.gatt.getPrimaryServices(), /unavailable/);
        assert.equal((await device.gatt.getPrimaryService(0x180f)).uuid, BATTERY_SERVICE);
        assert.equal(native.sent.filter(message => message.method === 'getServices').length, 1);
    });
});

describe('native Bluetooth JSON-RPC frames', () => {
    const receive = (socket, frame) => socket.onmessage({data: JSON.stringify(frame)});

    test('malformed frames leave a pending request intact until its valid reply', async t => {
        const session = getSession();
        await session.open();
        t.mock.method(native, 'handle', (socket, message) => {
            socket.onmessage({data: '{broken JSON'});
            for (const frame of [
                null,
                [],
                {id: message.id},
                {id: message.id, error: 'invalid error'},
                {id: message.id, result: 99, error: {code: -32000}},
                {id: message.id, method: 7, result: 99},
                {id: message.id, result: null, jsonrpc: '1.0'}
            ]) {
                receive(socket, frame);
                assert.ok(session._pending.has(message.id));
            }
            receive(socket, {id: message.id, result: null});
        });
        assert.equal(await session.request('ping', {}), null);
    });

    test('a peer ping with the same ID as an outgoing request is answered independently', async t => {
        const session = getSession();
        await session.open();
        const responses = [];
        let id;
        t.mock.method(native, 'handle', (socket, message) => {
            if (!message.method) {
                responses.push(message);
                return;
            }
            id = message.id;
            receive(socket, {id, method: 'ping'});
            assert.ok(session._pending.has(id));
            receive(socket, {id, result: 'original request reply'});
        });
        assert.equal(await session.request('getStatus', {}), 'original request reply');
        assert.deepEqual(responses, [{jsonrpc: '2.0', id, result: 42}]);
    });

    test('native requests and notifications use separate dispatch paths', async t => {
        const session = getSession();
        await session.open();
        const notifications = [];
        const off = session.on('didDiscoverPeripheral', params => notifications.push(params));
        t.after(off);
        const responses = [];
        t.mock.method(native, 'handle', (socket, message) => {
            if (!message.method) {
                responses.push(message);
                return;
            }
            receive(socket, {id: 'request', method: 'didDiscoverPeripheral', params: {name: 'request'}});
            receive(socket, {id: [], method: 'ping'});
            receive(socket, {method: 'didDiscoverPeripheral', params: {name: 'notification'}});
            receive(socket, {method: 'ping'});
            receive(socket, {id: message.id, result: 42});
        });

        assert.equal(await session.request('ping', {}), 42);
        assert.deepEqual(notifications, [{name: 'notification'}]);
        assert.deepEqual(responses, [{
            jsonrpc: '2.0',
            id: 'request',
            error: {code: -32601, message: 'Method not found'}
        }]);
    });

    test('failure to answer a peer ping leaves the local request usable', async t => {
        const session = getSession();
        await session.open();
        let replyAttempts = 0;
        t.mock.method(native, 'handle', (socket, message) => {
            if (!message.method) {
                replyAttempts++;
                throw new Error('could not send the peer reply');
            }
            receive(socket, {id: 'other', method: 'ping'});
            receive(socket, {id: message.id, result: 42});
        });
        assert.equal(await session.request('ping', {}), 42);
        assert.equal(replyAttempts, 1);
    });
});

describe('cancelling native Bluetooth work', () => {
    test('an already-aborted request never sends a frame', async () => {
        const session = getSession();
        const controller = new AbortController();
        const before = native.sent.length;
        controller.abort();
        await assert.rejects(
            session.request('ping', {}, {signal: controller.signal}),
            {name: 'AbortError'}
        );
        assert.equal(native.sent.length, before);
    });

    test('cancellation while preparing a request prevents the frame from being sent', async () => {
        const session = getSession();
        const controller = new AbortController();
        const reason = new Error('cancel during serialization');
        const before = native.sent.length;
        const params = {
            toJSON () {
                controller.abort(reason);
                return {};
            }
        };
        await assert.rejects(
            session.request('ping', params, {signal: controller.signal}),
            error => error === reason
        );
        assert.equal(native.sent.length, before);
    });

    test('cancelling a self-test mid-handshake leaves other callers free to finish opening', async t => {
        const session = getSession();
        session.close();
        const sockets = [];
        class ControlledSocket {
            static OPEN = 1;
            readyState = 0;
            constructor () { sockets.push(this); }
            open () { this.readyState = 1; this.onopen?.(); }
            close () { this.readyState = 3; this.onclose?.({code: 1000}); }
        }
        define('WebSocket', ControlledSocket);
        t.after(() => {
            session.close();
            define('WebSocket', FakeWebSocket);
        });

        const controller = new AbortController();
        const report = selfTestReport({signal: controller.signal});
        const otherCaller = session.open();
        const requestController = new AbortController();
        const abortedRequest = assert.rejects(
            session.request('ping', {}, {signal: requestController.signal}),
            {name: 'AbortError'}
        );
        abortedRequest.catch(() => {});
        controller.abort();
        requestController.abort();
        try {
            const result = await within(report, 1000, 'cancel the opening self-test');
            assert.equal(result['local Bluetooth service'], undefined);
            await within(abortedRequest, 1000, 'cancel a request waiting for the socket');
            assert.equal(sockets.length, 2);
            assert.equal(sockets[0].readyState, 3);
            assert.equal(sockets[1].readyState, 0);
        } finally {
            sockets[1].open();
        }
        assert.equal(await otherCaller, session);
        assert.equal(session.isOpen, true);
    });

    test('aborting a pending ping leaves an active hub and a concurrent request intact', async t => {
        const session = getSession();
        await session.request('connect', {peripheralId: 'A1B2'});
        const controller = new AbortController();
        const original = native.handle.bind(native);
        let socket;
        let pingId;
        t.mock.method(native, 'handle', (candidate, message) => {
            if (message.method !== 'ping') return original(candidate, message);
            socket = candidate;
            pingId = message.id;
            controller.abort();
        });
        const report = selfTestReport({signal: controller.signal});
        const read = session.request('read', {characteristicId: BOOST_CHAR});
        try {
            assert.equal((await read).message, 'AQID');
            const result = await within(report, 1000, 'cancel the pending self-test ping');
            assert.equal(result['local Bluetooth service'], 'reachable');
            assert.equal(result.ping, undefined);
            assert.equal(session._pending.has(pingId), false);
            assert.equal(socket.readyState, 1);
            assert.equal(native.status.connected, true);
        } finally {
            socket?.deliver({id: pingId, result: 42});
        }
    });

    test('cancelling adapter status preserves previous steps and skips the route probe', async t => {
        const session = getSession();
        await session.open();
        const controller = new AbortController();
        const original = native.handle.bind(native);
        let socket;
        let statusId;
        t.mock.method(native, 'handle', (candidate, message) => {
            if (message.method !== 'getStatus') return original(candidate, message);
            socket = candidate;
            statusId = message.id;
            controller.abort();
        });
        const socketCount = native.sockets.length;
        try {
            const report = await within(selfTestReport({signal: controller.signal}), 1000, 'cancel adapter status');
            assert.equal(report.ping, 'ok');
            assert.equal(report.adapter, undefined);
            assert.equal(report.platform, undefined);
            assert.equal(session._pending.has(statusId), false);
            assert.equal(native.sockets.length, socketCount);
        } finally {
            socket?.deliver({id: statusId, result: native.status});
        }
    });

    test('a progress listener can cancel a step before it sends its request', async () => {
        const controller = new AbortController();
        const sentBefore = native.sent.length;
        const report = await selfTestReport({
            signal: controller.signal,
            onProgress: (partial, step) => {
                if (step === 'ping') controller.abort();
            }
        });
        assert.equal(report['local Bluetooth service'], 'reachable');
        assert.equal(report.ping, undefined);
        assert.deepEqual(native.sent.slice(sentBefore), []);
    });
});

describe('the self-test says which step failed', () => {
    test('a healthy stack reports the adapter facts', async () => {
        native.reset();
        getSession().close();
        const report = await selfTestReport();
        assert.equal(report['local Bluetooth service'], 'reachable');
        assert.equal(report.ping, 'ok');
        assert.equal(report['bluetooth permission'], 'allowed');
        assert.equal(report['adapter power'], 'poweredOn');
        assert.equal(report['radio usable'], 'yes');
    });

    test('the native self-test reports the session queue drops including zero', async t => {
        native.reset();
        getSession().close();
        t.after(() => getSession().close());
        for (const count of [0, 3]) {
            native.status.notificationQueueDrops = count;
            const report = await selfTestReport();
            assert.equal(report['notification queue drops this session'], count);
        }
    });

    test('older or malformed status reports do not claim a notification queue drop count', async t => {
        native.reset();
        getSession().close();
        t.after(() => getSession().close());
        for (const count of [undefined, -1, 0.5, '2']) {
            native.status.notificationQueueDrops = count;
            const report = await selfTestReport();
            assert.equal(Object.hasOwn(report, 'notification queue drops this session'), false);
        }
    });
});

/* ------------------------------- the extensions' own Scratch Link adapter */

const extensionSource = id => {
    const file = readFileSync(resolve(EXT, id, 'index.js'), 'utf8');
    // The extension is a source STRING passed to the adapter; decode it the
    // same way the adapter does so these assertions read the real code.
    return JSON.parse(file.slice(file.indexOf('makeExt(') + 8, file.lastIndexOf(');')));
};

describe('the extensions can reach the app\'s own Scratch Link', () => {
    for (const id of ['legoboostunified', 'legopoweredup']) {
        test(`${id} dials the local service before the legacy host`, () => {
            const src = extensionSource(id);
            const table = balancedAfter(src, 'const SCRATCH_LINK_ENDPOINTS =');
            const urls = [...table.matchAll(/"([^"]+)"/g)].map(m => m[1]);
            assert.match(urls[0], /^ws:\/\/127\.0\.0\.1:20111\//,
                'the app\'s in-process service must be tried first, or the app can never connect');
            assert.equal(urls.length, 2, 'legacy Scratch Link should remain as the fallback');
        });

        test(`${id} takes its peripheral from didDiscoverPeripheral`, () => {
            const src = extensionSource(id);
            assert.ok(src.includes('didDiscoverPeripheral'),
                'discover() resolves with null; the device only ever arrives as a notification');
            assert.ok(!/\_sendRequest\("discover"[\s\S]{0,200}\.then\(\(device\)/.test(src),
                'reading .peripheralId off discover\'s null reply is the original TypeError');
        });
    }
});

/* ------------------------------------------------------------------ i18n */

describe('the chooser speaks the app\'s language', () => {
    /** Open the chooser, read its heading, then cancel so nothing leaks. */
    const headingWithLocale = async locale => {
        if (locale === null) delete window.__brickwrightStore;
        else window.__brickwrightStore = {getState: () => ({locales: {locale}})};

        // Attach the rejection handler NOW, not after the click: cancelling
        // rejects synchronously inside the handler, and a promise that is only
        // caught afterwards has already been seen as unhandled.
        const before = body.children.length;
        const promise = navigator.bluetooth.requestDevice({filters: [{services: [BOOST_SERVICE]}]});
        const settled = promise.catch(() => 'cancelled');
        // The heading is the first element carrying text in the overlay.
        // Look ONLY inside the overlay this call appends. Earlier tests leave
        // their choosers open in the same body, and matching on text alone
        // finds one of those instead — then cancelling it rejects a promise
        // nobody is holding, and the test fails as an unhandled rejection for
        // a reason that has nothing to do with language. Text matching was
        // enough locally and not in CI, which is the usual shape of this bug.
        let mine = null;
        for (let i = 0; i < 100 && !mine; i++) {
            if (body.children.length > before) mine = body.children[body.children.length - 1];
            else await new Promise(r => setTimeout(r, 5));
        }
        const inMine = pred => (mine ? walk(mine).filter(pred) : []);
        const heading = inMine(n => /Bluetooth-Gerät auswählen|Choose a Bluetooth device/
            .test(n.deepText || ''))[0];
        const text = heading ? heading.deepText : '(no chooser appeared)';
        const cancel = inMine(n => n.tagName === 'button' &&
            /^(Abbrechen|Cancel)$/.test(n.deepText))[0];
        if (cancel) cancel.click();
        await settled;                   // cancelling rejects with NotFoundError, by design
        delete window.__brickwrightStore;
        return text;
    };

    test('German when the app is in German', async () => {
        assert.match(await headingWithLocale('de'), /Bluetooth-Gerät auswählen/);
    });

    test('English for a locale we have no table for', async () => {
        // Falling back is the whole contract: an untranslated locale must not
        // produce an empty heading.
        assert.match(await headingWithLocale('fr'), /Choose a Bluetooth device/);
    });

    test('English when the store is not mounted yet', async () => {
        // The chooser can open before the GUI has finished mounting, and
        // reading through a missing store must not throw inside the dialog.
        assert.match(await headingWithLocale(null), /Choose a Bluetooth device/);
    });
});

describe('a scan that cannot start does not leave a dialog behind', () => {
    test('the chooser is taken down when discover fails', async () => {
        // requestDevice opens the chooser BEFORE it asks for the scan, and
        // `await picker.promise` sits below the line that throws. So a failed
        // scan used to leave the dialog on screen attached to a promise nobody
        // was awaiting: the user got a chooser that never finds anything and
        // whose Cancel raises an unhandled rejection instead of closing it.
        const before = body.children.length;
        native.refuse.add('discover');
        try {
            await assert.rejects(
                navigator.bluetooth.requestDevice({filters: [{services: [BOOST_SERVICE]}]}),
                /refused the scan|could not be started/
            );
            assert.equal(body.children.length, before,
                'the chooser must be removed from the document, not merely rejected');
        } finally {
            native.refuse.delete('discover');
        }
    });
});

describe('switching transport while connected is not a silent no-op', () => {
    // The reported symptom was "set connection to Scratch Link, then connect —
    // nothing happens". One way to get exactly that, with a working Scratch
    // Link, is to have connected over Direct first: the guard saw a live
    // connection and returned, logging only to a console no phone displays.
    // Whether or not it was THE cause, a connect block that silently does
    // nothing is wrong on its own terms — and both extensions that offer a
    // transport menu had the identical guard, so both are checked.
    for (const [id, field] of [['legoboostunified', '_peripheral'], ['legopoweredup', '_hub']]) {
        test(`${id} reconnects instead of returning on a changed transport`, () => {
            const src = extensionSource(id);
            // Either shape: `if (this.<field> && this.<field>.isConnected()) {…}`, or
            // (legopoweredup since 61cce19) `if (this.<field>) { if (….isConnected() &&
            // ….connectionType === …) return; …disconnect()… }`, read from connect().
            const guard = src.match(new RegExp(
                `if \\(this\\.${field} && this\\.${field}\\.isConnected\\(\\)\\) \\{([\\s\\S]*?)\\n        \\}`)) ||
                src.match(new RegExp(`async connect\\(\\) \\{[\\s\\S]{0,200}?if \\(this\\.${field}\\) \\{` +
                    `([\\s\\S]*?this\\.${field}\\.isConnected\\(\\)[\\s\\S]*?this\\.${field} = null;)`));
            assert.ok(guard, `${id}: the already-connected guard is gone or reshaped — re-read this test`);
            assert.match(guard[1], /_connectionType === this\._connectionType/,
                `${id}: the guard must compare transports, not just "am I connected"`);
            assert.match(guard[1], /disconnect\(\)/,
                `${id}: a changed transport has to drop the old connection before reconnecting`);
        });
    }
});


describe('the Scratch Link route reports itself, on its own socket', () => {
    const probeNotifications = (t, frames) => {
        t.mock.method(native, 'handle', (socket, message) => {
            assert.equal(message.method, 'discover');
            assert.ok(Number.isInteger(message.params.scanId));
            const {scanId} = message.params;
            for (const [method, params] of frames) {
                socket.deliver({method, params: {scanId, ...params}});
            }
            socket.deliver({id: message.id, result: null});
        });
        return within(scratchLinkRouteReport(), 1500, 'discovery snapshot');
    };

    test('a diagnostic scan reports the latest name of a known peripheral', async t => {
        const route = await probeNotifications(t, [
            ['didDiscoverPeripheral', {peripheralId: 'A', name: 'Old name'}],
            ['didUpdatePeripheral', {peripheralId: 'A', name: 'New name'}],
            ['didUpdatePeripheral', {peripheralId: 'B', name: 'Unseen hub'}],
            ['discoverDidFinish', {count: 1}]
        ]);
        assert.equal(route['devices seen'], 'New name');
        assert.equal(route['scan finished'], '1 device(s)');
    });

    test('withdrawing the last peripheral reports an empty diagnostic scan', async t => {
        const route = await probeNotifications(t, [
            ['didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub'}],
            ['didLosePeripheral', {peripheralId: 'A'}],
            ['discoverDidFinish', {}]
        ]);
        assert.equal(route['devices seen'], 'none');
        assert.equal(route['scan finished'], '0 device(s)');
    });

    test('a rediscovered peripheral is listed once by its latest name', async t => {
        const route = await probeNotifications(t, [
            ['didDiscoverPeripheral', {peripheralId: 'A', name: 'Old name'}],
            ['didDiscoverPeripheral', {peripheralId: 'B', name: 'Other hub'}],
            ['didLosePeripheral', {peripheralId: 'A'}],
            ['didDiscoverPeripheral', {peripheralId: 'A', name: 'New name'}],
            ['discoverDidFinish', {count: -1}]
        ]);
        assert.equal(route['devices seen'], 'Other hub, New name');
        assert.equal(route['scan finished'], '2 device(s)');
    });

    test('diagnostics ignore malformed rows and notifications for another scan', async t => {
        const route = await probeNotifications(t, [
            ['didDiscoverPeripheral', {name: 'Missing ID'}],
            ['didDiscoverPeripheral', {peripheralId: 'A', name: 'Stale hub', scanId: -1}],
            ['didDiscoverPeripheral', {peripheralId: 'B', name: 'Current hub'}],
            ['didLosePeripheral', {peripheralId: 'B', scanId: -1}],
            ['discoverDidFail', {message: 'Earlier scan', scanId: -1}],
            ['discoverDidFinish', {count: 1}]
        ]);
        assert.equal(route['devices seen'], 'Current hub');
        assert.equal(route['scan failed'], undefined);
        assert.equal(route['scan finished'], '1 device(s)');
    });

    test('diagnostics keep the completed snapshot while waiting for the discover acknowledgement', async t => {
        const route = await probeNotifications(t, [
            ['didDiscoverPeripheral', {peripheralId: 'A', name: 'Hub'}],
            ['discoverDidFinish', {count: 1}],
            ['didLosePeripheral', {peripheralId: 'A'}],
            ['didDiscoverPeripheral', {peripheralId: 'B', name: 'Late hub'}]
        ]);
        assert.match(route['discover reply'], /accepted/);
        assert.equal(route['devices seen'], 'Hub');
        assert.equal(route['scan finished'], '1 device(s)');
    });

    test('a second concurrent client walks discover and sees the hub', async () => {
        // The extension does NOT reuse the shim's session — it opens its own
        // socket. A self-test that reuses the shared one cannot see a server
        // that refuses a second client, or a discover that is never answered,
        // which is precisely the shape of "press connect, nothing happens".
        const route = await scratchLinkRouteReport();
        assert.match(route['second socket'], /open/,
            'a concurrent client must be accepted — the extension always is one');
        assert.equal(route['discover request'], 'sent');
        assert.match(route['discover reply'], /accepted/,
            'discover resolves with null by design; "no reply" is the failure');
        assert.match(String(route['devices seen']), /LEGO Move Hub/,
            'didDiscoverPeripheral notifications must reach this socket, not just the shared one');
    });

    test('an empty completed scan returns promptly and reports zero devices', async t => {
        t.mock.method(native, 'handle', (socket, message) => {
            socket.deliver({id: message.id, result: null});
            socket.deliver({method: 'discoverDidFinish', params: {count: 0}});
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'completed empty scan');
        assert.match(route['discover reply'], /accepted/);
        assert.equal(route['scan finished'], '0 device(s)');
        assert.equal(route['devices seen'], 'none');
    });

    test('scan completion can arrive before the discover acknowledgement', async t => {
        let acknowledgementSent = false;
        const responses = [];
        t.mock.method(native, 'handle', (socket, message) => {
            if (!message.method) {
                responses.push(message);
                return;
            }
            const row = {method: 'didDiscoverPeripheral', params: {peripheralId: 'A1', name: 'Hub'}};
            socket.deliver(row);
            socket.deliver(row);
            socket.deliver({method: 'discoverDidFinish', params: {count: 1}});
            socket.deliver(null);
            socket.deliver({id: message.id, method: 'ping'});
            setTimeout(() => {
                acknowledgementSent = true;
                socket.deliver({id: message.id, result: null});
            }, 10);
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'completion before acknowledgement');
        assert.equal(acknowledgementSent, true);
        assert.deepEqual(responses, [{jsonrpc: '2.0', id: 1, result: 42}]);
        assert.match(route['discover reply'], /accepted/);
        assert.equal(route['scan finished'], '1 device(s)');
        assert.equal(route['devices seen'], 'Hub');
    });

    test('the native scan failure notification reports its reason promptly', async t => {
        t.mock.method(native, 'handle', (socket, message) => {
            socket.deliver({method: 'discoverDidFail', params: {message: 'Bluetooth permission denied'}});
            socket.deliver({method: 'userDidNotPickPeripheral', params: {}});
            socket.deliver({id: message.id, result: null});
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'failed native scan');
        assert.match(route['discover reply'], /accepted/);
        assert.equal(route['scan failed'], 'Bluetooth permission denied');
        assert.equal(route['scan finished'], undefined);
    });

    test('the legacy no-selection notification completes the probe', async t => {
        t.mock.method(native, 'handle', (socket, message) => {
            socket.deliver({id: message.id, result: null});
            socket.deliver({method: 'userDidNotPickPeripheral', params: {}});
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'legacy scan completion');
        assert.equal(route['scan finished'], '0 device(s)');
        assert.equal(route['devices seen'], 'none');
    });

    test('a legacy session error preserves its native reason', async t => {
        t.mock.method(native, 'handle', (socket, message) => {
            socket.deliver({id: message.id, result: null});
            socket.deliver({
                id: null,
                error: {code: -32000, message: 'Server Error', data: 'Bluetooth became unavailable'}
            });
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'legacy session error');
        assert.equal(route['scan failed'], 'Bluetooth became unavailable');
    });

    test('a stock peer application error ends the diagnostic probe before a discover reply', async t => {
        t.mock.method(native, 'handle', (socket, message) => {
            assert.equal(message.method, 'discover');
            socket.deliver({
                id: null,
                error: {code: -32500, message: 'Application Error', data: 'Bluetooth became unavailable'}
            });
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'peer error before discover acknowledgement');
        assert.equal(route['scan failed'], 'Bluetooth became unavailable');
        assert.equal(route['discover reply'], undefined);
    });

    test('a rejected discover reply preserves the native error detail', async t => {
        t.mock.method(native, 'handle', (socket, message) => {
            socket.deliver({
                id: message.id,
                error: {code: -32000, message: 'Server Error', data: 'Radio is unavailable'}
            });
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'rejected discovery');
        assert.equal(route['discover reply'], 'ERROR — Radio is unavailable');
    });

    test('a synchronous send failure is captured and closes the probe socket', async t => {
        let probe;
        t.mock.method(native, 'handle', socket => {
            probe = socket;
            throw new Error('socket refused the frame');
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'discovery send failure');
        assert.match(route['second socket'], /open/);
        assert.equal(route['discover request'], 'FAILED — socket refused the frame');
        assert.equal(probe.readyState, 3);
    });

    test('a bridge error keeps the close reason from a refused handshake', async t => {
        class RefusingSocket {
            constructor () {
                queueMicrotask(() => {
                    this.onerror?.();
                    this.onclose?.({code: 1006, reason: 'another native bridge session is still active'});
                });
            }
            close () {}
        }
        define('WebSocket', RefusingSocket);
        t.after(() => define('WebSocket', FakeWebSocket));
        const report = await within(scratchLinkRouteReport(), 1500, 'refused bridge handshake');
        assert.equal(report['socket error'], 'ERROR before open');
        assert.equal(report['second socket'], 'closed before open (code 1006) — another native bridge session is still active');
        assert.equal(report.carrier, undefined);
    });

    test('a close after opening is reported separately from the handshake', async t => {
        t.mock.method(native, 'handle', socket => {
            setTimeout(() => socket.close(), 0);
        });
        const route = await within(scratchLinkRouteReport(), 1500, 'probe socket closed after open');
        assert.match(route['second socket'], /open/);
        assert.equal(route['socket closed'], 'code 1000');
        assert.equal(route['discover reply'], 'socket closed before the reply');
    });

    test('it stops before connect, so it is safe with a hub already in use', async () => {
        // Running the self-test must never seize a hub or disturb a live
        // session — a diagnostic that changes what it measures is worse than
        // none. Measured over THIS probe's frames only: asserting on the whole
        // of native.sent passes or fails depending on which tests ran first,
        // since the end-to-end test above legitimately connects.
        const before = native.sent.length;
        await scratchLinkRouteReport();
        const mine = native.sent.slice(before).map(m => m.method);
        assert.deepEqual(mine, ['discover'],
            `the route probe must send discover and nothing else; it sent: ${mine.join(', ')}`);
    });
});


describe('JSON-RPC errors carry a code, not just prose', () => {
    test('an unsupported method is detected by its code', async () => {
        // getStatus is OURS, not Scratch Link's, so the stock implementation
        // answers "method not found" — which means "this peer is the real
        // thing", not "something went wrong". We detected that by string-
        // matching our own wording, which only worked against ourselves.
        native.refuse.add('getStatus');
        try {
            const {getNativeStatus} = await import(`${LIB}/native-ble.js`);
            assert.equal(await getNativeStatus(), null,
                'a method-not-found must read as "not supported", not as a failure');
        } finally {
            native.refuse.delete('getStatus');
        }
    });

    test('the human-readable detail survives, not just the category', async () => {
        // JSON-RPC puts the category in `message` and the detail in `data`.
        // Rejecting with `message` alone would show a user "Server Error"
        // where a sentence belongs.
        const s = getSession();
        await s.open();
        await assert.rejects(
            s.request('explode', {}),
            err => /unknown method|explode/i.test(err.message),
            'the error must carry the detail, not the bare category'
        );
    });
});


describe('the self-test stays fast enough to watch', () => {
    test('the whole report lands well inside the time a person waits', async () => {
        // The route probe is awaited by selfTestReport, so its timeouts are the
        // self-test's timeouts. A 15s cap here stopped the report rendering
        // within the 15s the CI gate — and any user staring at the button —
        // waits for it. A diagnostic nobody sees finish diagnoses nothing.
        const started = Date.now();
        await selfTestReport();
        const elapsed = Date.now() - started;
        assert.ok(elapsed < 8000, `the self-test took ${elapsed}ms; it must stay watchable`);
    });
});


describe('getServices answers in two shapes, and both are read', () => {
    test('the reference\'s plain UUID strings are understood', async () => {
        // BLESession returns canonical UUID STRINGS. Our own server returns
        // {uuid, characteristics} objects to save a round trip. Reading only
        // `s.uuid` yielded undefined against the genuine Scratch Link — the
        // very peer the fifth connection path exists to talk to.
        native.plainServices = true;
        try {
            const promise = navigator.bluetooth.requestDevice({filters: [{services: [BOOST_SERVICE]}]});
            for (let i = 0; i < 50; i++) {
                const row = rowFor(body, 'LEGO Move Hub');
                if (row) { row.click(); break; }
                await new Promise(r => setTimeout(r, 5));
            }
            const device = await promise;
            const server = await device.gatt.connect();
            const services = await server.getPrimaryServices();
            assert.equal(services.length, 1);
            assert.equal(services[0].uuid, BOOST_SERVICE,
                'a string answer must still yield a usable service');
            assert.equal((await services[0].getCharacteristic(BOOST_CHAR)).uuid, BOOST_CHAR);
        } finally {
            native.plainServices = false;
        }
    });
});
