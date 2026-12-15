// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
/**
 * The Scratch Link BT-classic virtual peripheral registry (lib/virtual-hub/bt-classic-registry.js;
 * docs/ROBOT-LAB-HUBS-PLAN.md P0): JSON-RPC discover/connect/send with base64 bytes, peripherals
 * keyed by name and device class, replies after the `send` result, and fall-through to the real
 * WebSocket when nothing is registered — with SPIKE's 2.x REPL simulation still claiming first.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

if (!globalThis.btoa) globalThis.btoa = value => Buffer.from(value, 'binary').toString('base64');
if (!globalThis.atob) globalThis.atob = value => Buffer.from(value, 'base64').toString('binary');

const here = dirname(fileURLToPath(import.meta.url));
const LIB = resolve(here, '../overlay/scratch-gui/src/lib/virtual-hub');
const {VirtualClassicSocket, registerVirtualClassicPeripheral, clearVirtualClassicPeripheralsForTest,
    installVirtualClassicScratchLink, availableClassicPeripherals} = await import(`${LIB}/bt-classic-registry.js`);
const {default: installSpike, VirtualSpikeClassicSocket} = await import(`${LIB}/spike-classic-scratch-link.js`);
const {default: HubState} = await import(`${LIB}/spike-hub-state.js`);

const URL = 'ws://127.0.0.1:20111/scratch/bt';
const macrotask = () => new Promise(r => setTimeout(r, 0));
const settle = async () => { for (let i = 0; i < 4; i++) await macrotask(); };

/** An echo brick: replies with its input reversed, records what it got. */
const echo = (id, name, cls = {}) => {
    const log = {opened: 0, closed: 0, got: []};
    return {log, peripheral: {id, name, ...cls, open: link => {
        log.opened++;
        return {receive: bytes => { log.got.push([...bytes]); link.send(Uint8Array.from([...bytes].reverse())); },
            close: () => { log.closed++; }};
    }}};
};

const rpc = socket => {
    const messages = [];
    socket.onmessage = event => messages.push(JSON.parse(event.data));
    let id = 0;
    return {messages, call: (method, params) => { socket.send(JSON.stringify({jsonrpc: '2.0', id: ++id, method, params})); return id; }};
};

test('discover announces registered peripherals of the asked device class; connect + send carry base64 bytes both ways', async t => {
    clearVirtualClassicPeripheralsForTest();
    t.after(clearVirtualClassicPeripheralsForTest);
    const ev3 = echo('virtual-ev3', 'Virtual EV3', {majorDeviceClass: 8, minorDeviceClass: 1});
    const other = echo('virtual-printer', 'Virtual Printer', {majorDeviceClass: 6, minorDeviceClass: 32});
    registerVirtualClassicPeripheral(ev3.peripheral);
    registerVirtualClassicPeripheral(other.peripheral);
    const socket = new VirtualClassicSocket(URL);
    const {messages, call} = rpc(socket);
    await settle();
    assert.equal(socket.readyState, 1);
    call('discover', {majorDeviceClass: 8, minorDeviceClass: 1});
    await settle();
    const found = messages.filter(m => m.method === 'didDiscoverPeripheral').map(m => m.params.name);
    assert.deepEqual(found, ['Virtual EV3'], 'the toy/robot class only');
    const connect = call('connect', {peripheralId: 'virtual-ev3', pin: '1234'});
    assert.deepEqual(messages.find(m => m.id === connect), {jsonrpc: '2.0', id: connect, result: null});
    assert.equal(ev3.log.opened, 1);
    const send = call('send', {message: Buffer.from([1, 2, 3]).toString('base64'), encoding: 'base64'});
    // The result first, the reply on a later macrotask (an extension that awaits `send` before
    // listening for the reply must still get it).
    const resultAt = messages.findIndex(m => m.id === send);
    assert.ok(resultAt >= 0);
    assert.equal(messages.slice(resultAt).some(m => m.method === 'didReceiveMessage'), false);
    await settle();
    const reply = messages.find(m => m.method === 'didReceiveMessage');
    assert.deepEqual([...Buffer.from(reply.params.message, 'base64')], [3, 2, 1]);
    assert.equal(reply.params.encoding, 'base64');
    assert.deepEqual(ev3.log.got, [[1, 2, 3]]);
    socket.close();
    assert.equal(ev3.log.closed, 1, 'closing the socket closes the session');
});

test('an unknown or unavailable peripheral is refused; text is refused; ping answers 42', async t => {
    clearVirtualClassicPeripheralsForTest();
    t.after(clearVirtualClassicPeripheralsForTest);
    let up = true;
    const nxt = echo('virtual-nxt', 'Virtual NXT');
    registerVirtualClassicPeripheral({...nxt.peripheral, available: () => up});
    assert.equal(availableClassicPeripherals().length, 1);
    const socket = new VirtualClassicSocket(URL);
    const {messages, call} = rpc(socket);
    await settle();
    const missing = call('connect', {peripheralId: 'nobody'});
    assert.match(messages.find(m => m.id === missing).error.message, /no virtual peripheral/);
    up = false;
    const gone = call('connect', {peripheralId: 'virtual-nxt'});
    assert.ok(messages.find(m => m.id === gone).error, 'an unavailable peripheral cannot be connected');
    up = true;
    call('connect', {peripheralId: 'virtual-nxt'});
    const text = call('send', {message: 'hello', encoding: 'utf8'});
    assert.match(messages.find(m => m.id === text).error.message, /base64/);
    const ping = call('ping', {});
    assert.equal(messages.find(m => m.id === ping).result, 42);
    assert.throws(() => registerVirtualClassicPeripheral(nxt.peripheral), /twice/);
});

test('the WebSocket wrapper: nothing registered falls through to the real socket; SPIKE claims first while enabled', async t => {
    clearVirtualClassicPeripheralsForTest();
    t.after(clearVirtualClassicPeripheralsForTest);
    class Native { constructor (url) { this.url = url; this.native = true; } }
    const host = {WebSocket: Native};
    const legacy = 'wss://device-manager.scratch.mit.edu:20110/scratch/bt';
    assert.equal(installVirtualClassicScratchLink({host}), 'installed');
    assert.equal(installVirtualClassicScratchLink({host}), 'already installed');
    assert.equal(new host.WebSocket(URL).native, true, 'nothing registered: the real Scratch Link');
    assert.equal(new host.WebSocket(legacy).native, true);
    assert.equal(new host.WebSocket('ws://example.com:20111/scratch/bt').native, true);
    const unregister = registerVirtualClassicPeripheral(echo('virtual-ev3', 'Virtual EV3').peripheral);
    assert.ok(new host.WebSocket(URL) instanceof VirtualClassicSocket, 'a registered brick: the registry');
    assert.ok(new host.WebSocket(legacy) instanceof VirtualClassicSocket, 'both endpoints stay virtual');
    assert.equal(new host.WebSocket('ws://127.0.0.1:20111/scratch/ble').native, true, 'BLE is not this registry\'s');
    // SPIKE's REPL simulation: its claim comes first while it is enabled, and passes otherwise.
    const hubState = new HubState();
    assert.equal(installSpike(hubState, {host}), 'already installed', 'one wrapper serves both');
    assert.ok(new host.WebSocket(URL) instanceof VirtualClassicSocket);
    hubState.setSimulationEnabled(true);
    assert.ok(new host.WebSocket(URL) instanceof VirtualClassicSocket, 'official 3.x firmware speaks no REPL: the registry');
    hubState.setFirmwareTarget('legacy-v2');
    assert.ok(new host.WebSocket(URL) instanceof VirtualSpikeClassicSocket);
    hubState.setSimulationEnabled(false);
    unregister();
    assert.equal(new host.WebSocket(URL).native, true);
    assert.equal(new host.WebSocket(legacy).native, true);
    host.__brickwrightVirtualSpikeClassicClaim();
});

test('a late reply or close callback from a replaced Classic session cannot affect the new brick', async () => {
    let oldLink;
    const first = {id: 'first', name: 'First', open: link => {
        oldLink = link;
        return {receive () { link.send(Uint8Array.of(7)); }};
    }};
    const current = echo('next', 'Next');
    const socket = new VirtualClassicSocket(URL, {peripherals: [first, current.peripheral]});
    const {messages, call} = rpc(socket);
    await settle();
    call('connect', {peripheralId: 'first'});
    call('send', {message: 'AQ==', encoding: 'base64'});
    call('connect', {peripheralId: 'next'});
    oldLink.send(Uint8Array.of(8));
    oldLink.close();
    call('send', {message: 'CQ==', encoding: 'base64'});
    await settle();
    assert.equal(socket.readyState, 1);
    assert.deepEqual(messages.filter(message => message.method === 'didReceiveMessage')
        .map(message => message.params.message), ['CQ==']);
    socket.close();
});

test('Classic snapshots a reply buffer before a simulated brick can reuse it', async () => {
    const peripheral = {id: 'brick', name: 'Brick', open: link => ({
        receive () {
            const bytes = Uint8Array.of(5);
            link.send(bytes);
            bytes[0] = 9;
        }
    })};
    const socket = new VirtualClassicSocket(URL, {peripherals: [peripheral]});
    const {messages, call} = rpc(socket);
    await settle();
    call('connect', {peripheralId: 'brick'});
    call('send', {message: 'AQ==', encoding: 'base64'});
    await settle();
    assert.equal(messages.find(message => message.method === 'didReceiveMessage').params.message, 'BQ==');
    socket.close();
});

test('a failed receive gets one RPC error and never publishes a staged success reply', async () => {
    const peripheral = {id: 'brick', name: 'Brick', open: link => ({
        receive () {
            link.send(Uint8Array.of(5));
            throw new Error('device rejected command');
        }
    })};
    const socket = new VirtualClassicSocket(URL, {peripherals: [peripheral]});
    const {messages, call} = rpc(socket);
    await settle();
    call('connect', {peripheralId: 'brick'});
    const send = call('send', {message: 'AQ==', encoding: 'base64'});
    await settle();
    assert.match(messages.find(message => message.id === send).error.message, /rejected command/);
    assert.equal(messages.filter(message => message.id === send).length, 1);
    assert.ok(!messages.some(message => message.method === 'didReceiveMessage'));
    socket.close();
});

test('Classic accepts connections only from the latest matching discovery', async () => {
    const robot = echo('robot', 'Robot', {majorDeviceClass: 8});
    const printer = echo('printer', 'Printer', {majorDeviceClass: 6});
    const socket = new VirtualClassicSocket(URL, {peripherals: [robot.peripheral, printer.peripheral]});
    const {messages, call} = rpc(socket);
    await settle();
    call('discover', {majorDeviceClass: 8});
    call('discover', {majorDeviceClass: 6});
    await settle();
    assert.deepEqual(messages.filter(message => message.method === 'didDiscoverPeripheral')
        .map(message => message.params.peripheralId), ['printer']);
    const refused = call('connect', {peripheralId: 'robot'});
    assert.match(messages.find(message => message.id === refused).error.message, /no virtual peripheral/);
    assert.equal(robot.log.opened, 0);
    socket.close();
});

test('an old registration cannot be reselected by its discovery ID after unregister and re-register', async t => {
    clearVirtualClassicPeripheralsForTest();
    t.after(clearVirtualClassicPeripheralsForTest);
    const brick = echo('same', 'Brick');
    const remove = registerVirtualClassicPeripheral(brick.peripheral);
    const socket = new VirtualClassicSocket(URL);
    const {messages, call} = rpc(socket);
    await settle();
    call('discover', {});
    await settle();
    remove();
    registerVirtualClassicPeripheral(brick.peripheral);
    remove();
    const refused = call('connect', {peripheralId: 'same'});
    assert.match(messages.find(message => message.id === refused).error.message, /no virtual peripheral/);
    call('discover', {});
    const next = call('connect', {peripheralId: 'same'});
    assert.equal(messages.find(message => message.id === next).result, null);
    socket.close();
});

test('retiring a registration closes only the Classic sockets connected to that brick', async t => {
    clearVirtualClassicPeripheralsForTest();
    t.after(clearVirtualClassicPeripheralsForTest);
    const brick = echo('brick', 'Brick');
    const other = echo('other', 'Other');
    const remove = registerVirtualClassicPeripheral(brick.peripheral);
    registerVirtualClassicPeripheral(other.peripheral);
    const socket = new VirtualClassicSocket(URL);
    const unrelated = new VirtualClassicSocket(URL);
    await settle();
    rpc(socket).call('connect', {peripheralId: 'brick'});
    rpc(unrelated).call('connect', {peripheralId: 'other'});
    remove();
    assert.equal(socket.readyState, 3);
    assert.equal(brick.log.closed, 1);
    assert.equal(unrelated.readyState, 1);
    assert.equal(other.log.closed, 0);
    unrelated.close();
});

test('a scene replacement invalidates pending I/O even when its peripheral object is still registered', async () => {
    const brick = echo('brick', 'Brick');
    let hub = {};
    brick.peripheral.identity = () => hub;
    const socket = new VirtualClassicSocket(URL, {peripherals: [brick.peripheral]});
    const {messages, call} = rpc(socket);
    await settle();
    call('connect', {peripheralId: 'brick'});
    call('send', {message: 'AA==', encoding: 'base64'});
    hub = {};
    await settle();
    const stale = call('send', {message: 'AQ==', encoding: 'base64'});
    assert.match(messages.find(message => message.id === stale).error.message, /no longer available/);
    assert.deepEqual(brick.log.got, [[0]]);
    assert.ok(!messages.some(message => message.method === 'didReceiveMessage'));
    assert.equal(brick.log.closed, 1);
    socket.close();
});

test('Classic duplicate connects reuse the session and a second socket cannot take it over', async t => {
    clearVirtualClassicPeripheralsForTest();
    t.after(clearVirtualClassicPeripheralsForTest);
    const brick = echo('brick', 'Brick');
    registerVirtualClassicPeripheral(brick.peripheral);
    const socket = new VirtualClassicSocket(URL), rival = new VirtualClassicSocket(URL);
    const primary = rpc(socket), secondary = rpc(rival);
    await settle();
    primary.call('connect', {peripheralId: 'brick'});
    primary.call('connect', {peripheralId: 'brick'});
    const busy = secondary.call('connect', {peripheralId: 'brick'});
    assert.match(secondary.messages.find(message => message.id === busy).error.message, /already connected/);
    assert.equal(brick.log.opened, 1);
    socket.close();
    secondary.call('connect', {peripheralId: 'brick'});
    assert.equal(brick.log.opened, 2);
    rival.close();
});

test('a virtual brick that closes during its open cannot retain a session', async () => {
    let released = 0;
    const peripheral = {id: 'brick', name: 'Brick', open: link => {
        link.close();
        return {receive () {}, close () { released++; }};
    }};
    const socket = new VirtualClassicSocket(URL, {peripherals: [peripheral]});
    const {call} = rpc(socket);
    await settle();
    call('connect', {peripheralId: 'brick'});
    assert.equal(socket.readyState, 3);
    assert.equal(socket.session, null);
    assert.equal(released, 1);
});

test('malformed Classic requests return errors without poisoning the active socket', async () => {
    const brick = echo('brick', 'Brick');
    const socket = new VirtualClassicSocket(URL, {peripherals: [brick.peripheral]});
    const {messages, call} = rpc(socket);
    await settle();
    assert.doesNotThrow(() => socket.send('null'));
    const badParams = call('connect', null);
    assert.equal(messages.find(message => message.id === badParams).error.code, -32602);
    const unknown = call('unrecognized');
    assert.equal(messages.find(message => message.id === unknown).error.code, -32601);
    call('connect', {peripheralId: 'brick'});
    const invalid = call('send', {message: '!', encoding: 'base64'});
    assert.ok(messages.find(message => message.id === invalid).error);
    const valid = call('send', {message: 'AA==', encoding: 'base64'});
    assert.equal(messages.find(message => message.id === valid).result, null);
    socket.close();
});

test('an explicit EV3 route stays virtual and offers its brick before the global SPIKE route', async t => {
    const {withClassicPeripheral} = await import(`${LIB}/bt-classic-registry.js`);
    clearVirtualClassicPeripheralsForTest();
    t.after(clearVirtualClassicPeripheralsForTest);
    class NativeSocket {}
    const host = {WebSocket: NativeSocket};
    const state = new HubState();
    state.setSimulationEnabled(true);
    state.setFirmwareTarget('legacy-v2');
    installSpike(state, {host});
    t.after(host.__brickwrightVirtualSpikeClassicClaim);
    registerVirtualClassicPeripheral(echo('ev3', 'EV3').peripheral);
    registerVirtualClassicPeripheral(echo('nxt', 'NXT').peripheral);
    await withClassicPeripheral(host, 'ev3', async () => {
        const socket = new host.WebSocket(URL);
        assert.ok(socket instanceof VirtualClassicSocket);
        const {messages, call} = rpc(socket);
        await settle();
        call('discover', {});
        await settle();
        assert.deepEqual(messages.filter(message => message.method === 'didDiscoverPeripheral')
            .map(message => message.params.peripheralId), ['ev3']);
        socket.close();
    });
    const normal = new host.WebSocket(URL);
    assert.ok(normal instanceof VirtualSpikeClassicSocket);
    normal.close();
});

test('a Classic connection does not wrap WebSocket again around the BLE wrapper', async t => {
    const {withClassicPeripheral} = await import(`${LIB}/bt-classic-registry.js`);
    const {default: installBle} = await import(`${LIB}/scratch-link-ble.js`);
    class NativeSocket {}
    const host = {WebSocket: NativeSocket};
    installSpike(new HubState(), {host}); // at boot
    t.after(host.__brickwrightVirtualSpikeClassicClaim);
    installBle(host); // when the Robot Lab loads
    const installed = host.WebSocket;
    for (let i = 0; i < 2; i++) {
        await withClassicPeripheral(host, 'ev3', async () => {
            const socket = new host.WebSocket(URL);
            assert.ok(socket instanceof VirtualClassicSocket);
            socket.close();
        });
        assert.equal(host.WebSocket, installed);
        assert.equal(installBle(host), 'already installed');
    }
});

test('a scoped Lab Classic request stays on the virtual socket while its target is absent', async () => {
    const {withClassicPeripheral} = await import(`${LIB}/bt-classic-registry.js`);
    class NativeSocket {}
    const host = {WebSocket: NativeSocket};
    await withClassicPeripheral(host, 'missing-ev3', async () => {
        const socket = new host.WebSocket(URL);
        assert.ok(socket instanceof VirtualClassicSocket);
        const {messages, call} = rpc(socket);
        await settle();
        const connect = call('connect', {peripheralId: 'missing-ev3'});
        assert.match(messages.find(message => message.id === connect).error.message, /no virtual peripheral/);
        socket.close();
    });
    assert.ok(new host.WebSocket(URL) instanceof NativeSocket);
});
