// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

if (!globalThis.btoa) globalThis.btoa = value => Buffer.from(value, 'binary').toString('base64');
if (!globalThis.atob) globalThis.atob = value => Buffer.from(value, 'base64').toString('binary');

const here = dirname(fileURLToPath(import.meta.url));
const modulePath = resolve(here, '../overlay/scratch-gui/src/lib/virtual-hub/spike-classic-scratch-link.js');
const {VirtualSpikeClassicSocket, isClassicScratchLink,
    CLASSIC_MESSAGE_MAX_BYTES, CLASSIC_INPUT_MAX_BYTES} = await import(modulePath);
const wait = () => new Promise(resolvePromise => queueMicrotask(resolvePromise));
const task = () => new Promise(resolvePromise => setTimeout(resolvePromise, 0));
const CONNECT = {method: 'connect', params: {peripheralId: 'brickwright-virtual-spike-classic'}};
const connect = socket => socket.send(JSON.stringify(CONNECT));

test('implements Scratch Link discovery, connect, and base64 RFCOMM', async () => {
    const socket = new VirtualSpikeClassicSocket('ws://127.0.0.1:20111/scratch/bt');
    const messages = [];
    socket.onmessage = event => messages.push(JSON.parse(event.data));
    await wait();
    assert.equal(socket.readyState, 1);
    socket.send(JSON.stringify({jsonrpc: '2.0', id: 1, method: 'discover', params: {}}));
    await wait();
    assert.equal(messages[0].id, 1);
    assert.equal(messages[1].method, 'didDiscoverPeripheral');
    socket.send(JSON.stringify({jsonrpc: '2.0', id: 2, method: 'connect', params: {
        peripheralId: 'brickwright-virtual-spike-classic'
    }}));
    assert.equal(socket.state.connected, true);

    const command = Buffer.from('import hub\r\nprint("PYTHON_AVAILABLE")\r\n').toString('base64');
    socket.send(JSON.stringify({jsonrpc: '2.0', id: 3, method: 'send', params: {
        message: command, encoding: 'base64'
    }}));
    assert.equal(messages.at(-1).id, 3);
    await task();
    const received = messages.find(message => message.method === 'didReceiveMessage');
    assert.equal(Buffer.from(received.params.message, 'base64').toString(), 'PYTHON_AVAILABLE\r\n');
});

test('translates bounded motor REPL and stops motors on close', async () => {
    const socket = new VirtualSpikeClassicSocket('ws://127.0.0.1:20111/scratch/bt');
    await wait();
    connect(socket);
    const message = Buffer.from('hub.port.C.motor.pwm(-50)\r\n').toString('base64');
    socket.send(JSON.stringify({jsonrpc: '2.0', id: 1, method: 'send', params: {
        message, encoding: 'base64'
    }}));
    assert.equal(socket.state.motors[2].speed, 0, 'speed ramps only with simulated time');
    socket.hubState.stepMotors(1000);
    assert.equal(socket.state.classicPorts[2][0], 48);
    assert.equal(socket.state.classicPorts[2][1][0], -50);
    assert.ok(socket.state.classicPorts[2][1][1] < 0);
    socket.close();
    assert.equal(socket.state.classicPorts[2][1][0], 0);
});

test('only local Scratch Link BT endpoints and the exact legacy TLS alias are intercepted', () => {
    assert.equal(isClassicScratchLink('ws://127.0.0.1:20111/scratch/bt'), true);
    assert.equal(isClassicScratchLink('ws://localhost:20110/bt'), true);
    assert.equal(isClassicScratchLink('ws://[::1]:20111/scratch/bt'), true);
    assert.equal(isClassicScratchLink('wss://device-manager.scratch.mit.edu:20110/scratch/bt'), true);
    assert.equal(isClassicScratchLink('wss://device-manager.scratch.mit.edu:20110/scratch/ble'), false);
    assert.equal(isClassicScratchLink('wss://device-manager.scratch.mit.edu:20111/scratch/bt'), false);
    assert.equal(isClassicScratchLink('wss://device-manager.scratch.mit.edu.example:20110/scratch/bt'), false);
    assert.equal(isClassicScratchLink('ws://example.com:20111/scratch/bt'), false);
    assert.equal(isClassicScratchLink('https://127.0.0.1:20111/scratch/bt'), false);
    assert.equal(isClassicScratchLink('ws://127.0.0.1:20111/not-bt'), false);
});

test('Classic input and base64 payloads are bounded and recover after partial overflow', async () => {
    const socket = new VirtualSpikeClassicSocket('ws://127.0.0.1:20111/scratch/bt');
    await wait();
    connect(socket);
    const replies = [];
    socket.onmessage = event => replies.push(JSON.parse(event.data));
    const send = bytes => socket.send(JSON.stringify({id: 1, method: 'send', params: {encoding: 'base64',
        message: Buffer.from(bytes).toString('base64')}}));
    send('x'.repeat(CLASSIC_INPUT_MAX_BYTES + 1));
    assert.match(replies.at(-1).error.message, /buffer is too large/);
    assert.equal(socket._input, '');
    send(Buffer.alloc(CLASSIC_MESSAGE_MAX_BYTES + 1));
    assert.match(replies.at(-1).error.message, /message is too large/);
    send('hub.port.A.motor.pwm(12)\r\n');
    socket.hubState.stepMotors(1000);
    assert.equal(socket.state.motors[0].speed, 12);
    socket.close();
});

const spikeUrl = 'ws://127.0.0.1:20111/scratch/bt';
const sendClassic = (socket, id, bytes) => socket.send(JSON.stringify({
    id, method: 'send', params: {encoding: 'base64', message: Buffer.from(bytes).toString('base64')}
}));

test('SPIKE Classic refuses send before connect and rejects unknown discovery IDs', async () => {
    const socket = new VirtualSpikeClassicSocket(spikeUrl);
    const messages = [];
    socket.onmessage = event => messages.push(JSON.parse(event.data));
    await wait();
    sendClassic(socket, 1, 'hub.port.A.motor.pwm(55)\r');
    assert.match(messages.at(-1).error.message, /not connected/);
    socket.send(JSON.stringify({id: 2, method: 'connect', params: {peripheralId: 'virtual-ev3'}}));
    assert.match(messages.at(-1).error.message, /no virtual peripheral/);
    assert.equal(socket.state.connected, false);
    socket.hubState.stepMotors(1000);
    assert.equal(socket.state.motors[0].speed, 0);
    socket.close();
});

test('SPIKE Classic retains UTF-8 bytes split between RFCOMM chunks', async () => {
    const socket = new VirtualSpikeClassicSocket(spikeUrl);
    await wait();
    connect(socket);
    const command = 'print("Fahrzeug 🚗")';
    const bytes = Buffer.from(`${command}\r\n`);
    const split = bytes.indexOf(0xf0) + 2;
    sendClassic(socket, 1, bytes.subarray(0, split));
    sendClassic(socket, 2, bytes.subarray(split));
    assert.equal(socket.state.lastPython, command);
    socket.close();
});

test('SPIKE Classic discards only the outstanding partial command at Ctrl-C', async () => {
    const socket = new VirtualSpikeClassicSocket(spikeUrl);
    await wait();
    connect(socket);
    sendClassic(socket, 1, 'hub.port.A.motor.pwm(60)\r\nhub.port.B.motor.pwm(');
    sendClassic(socket, 2, '90\x03hub.port.C.motor.pwm(30)\r\n');
    socket.hubState.stepMotors(1000);
    assert.equal(socket.state.motors[0].speed, 60);
    assert.equal(socket.state.motors[1].speed, 0);
    assert.equal(socket.state.motors[2].speed, 30);
    socket.close();
});

test('the SPIKE Classic size limit applies per unfinished record, not per valid batch', async () => {
    const socket = new VirtualSpikeClassicSocket(spikeUrl);
    await wait();
    connect(socket);
    const command = 'hub.port.A.motor.pwm(25)\r\n';
    const packet = command.repeat(1 + Math.ceil(CLASSIC_INPUT_MAX_BYTES / command.length));
    const replies = [];
    socket.onmessage = event => replies.push(JSON.parse(event.data));
    sendClassic(socket, 1, packet);
    assert.equal(replies.at(-1).result, null);
    socket.hubState.stepMotors(1000);
    assert.equal(socket.state.motors[0].speed, 25);
    socket.close();
});

test('unconnected and competing SPIKE Classic sockets cannot stop or take over a run', async () => {
    const owner = new VirtualSpikeClassicSocket(spikeUrl);
    const spare = new VirtualSpikeClassicSocket(spikeUrl, {hubState: owner.hubState});
    const messages = [];
    spare.onmessage = event => messages.push(JSON.parse(event.data));
    await wait();
    connect(owner);
    sendClassic(owner, 1, 'hub.port.A.motor.pwm(60)\r\n');
    owner.hubState.stepMotors(1000);
    spare.send(JSON.stringify({id: 1, ...CONNECT}));
    assert.match(messages.at(-1).error.message, /already has a connection/);
    spare.close();
    assert.equal(owner.state.connected, true);
    assert.equal(owner.state.motors[0].speed, 60);
    owner.close();
    assert.equal(owner.state.motors[0].speed, 0);
});

test('closing a SPIKE Classic socket cancels queued discovery and command replies', async () => {
    const socket = new VirtualSpikeClassicSocket(spikeUrl);
    const messages = [];
    socket.onmessage = event => messages.push(JSON.parse(event.data));
    await wait();
    connect(socket);
    socket.send(JSON.stringify({id: 1, method: 'discover'}));
    sendClassic(socket, 2, 'print("PYTHON_AVAILABLE")\r\n');
    socket.close();
    await task();
    assert.deepEqual(messages.map(message => message.id), [1, 2]);
});

test('a second SPIKE Classic scan suppresses announcements queued by the first', async () => {
    const socket = new VirtualSpikeClassicSocket(spikeUrl);
    const messages = [];
    socket.onmessage = event => messages.push(JSON.parse(event.data));
    await wait();
    socket.send(JSON.stringify({id: 1, method: 'discover'}));
    socket.send(JSON.stringify({id: 2, method: 'discover'}));
    await wait();
    assert.equal(messages.filter(message => message.method === 'didDiscoverPeripheral').length, 1);
    socket.close();
});

test('a SPIKE Classic claim applies only to its own host and can be registered again after removal', async () => {
    const {default: install, installVirtualClassicScratchLink} = await import(modulePath);
    const {default: HubState} = await import(resolve(here, '../overlay/scratch-gui/src/lib/virtual-hub/spike-hub-state.js'));
    class NativeSocket {}
    const host = {WebSocket: NativeSocket}, other = {WebSocket: NativeSocket};
    const hub = new HubState();
    hub.setSimulationEnabled(true);
    hub.setFirmwareTarget('legacy-v2');
    install(hub, {host});
    installVirtualClassicScratchLink({host: other});
    try {
        assert.ok(new other.WebSocket(spikeUrl) instanceof NativeSocket);
        const first = new host.WebSocket(spikeUrl);
        assert.ok(first instanceof VirtualSpikeClassicSocket);
        first.close();
        host.__brickwrightVirtualSpikeClassicClaim();
        assert.ok(new host.WebSocket(spikeUrl) instanceof NativeSocket);
        install(hub, {host});
        const again = new host.WebSocket(spikeUrl);
        assert.ok(again instanceof VirtualSpikeClassicSocket);
        again.close();
    } finally {
        host.__brickwrightVirtualSpikeClassicClaim?.();
    }
});

test('closing a SPIKE Classic session during a batch prevents later records from reaching the hub', async () => {
    const socket = new VirtualSpikeClassicSocket(spikeUrl);
    await wait();
    connect(socket);
    const unbind = socket.hubState.subscribe(() => {
        unbind();
        socket.close();
    });
    sendClassic(socket, 1, 'hub.port.A.motor.pwm(40)\r\nhub.port.B.motor.pwm(60)\r\n');
    socket.hubState.stepMotors(1000);
    assert.equal(socket.readyState, 3);
    assert.equal(socket.state.motors[1].speed, 0);
});
