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
    const received = messages.find(message => message.method === 'didReceiveMessage');
    assert.equal(Buffer.from(received.params.message, 'base64').toString(), 'PYTHON_AVAILABLE\r\n');
});

test('translates bounded motor REPL and stops motors on close', async () => {
    const socket = new VirtualSpikeClassicSocket('ws://127.0.0.1:20111/scratch/bt');
    await wait();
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
    const send = bytes => socket.send(JSON.stringify({method: 'send', params: {encoding: 'base64',
        message: Buffer.from(bytes).toString('base64')}}));
    assert.throws(() => send('x'.repeat(CLASSIC_INPUT_MAX_BYTES + 1)), /buffer is too large/);
    assert.equal(socket._input, '');
    assert.throws(() => send(Buffer.alloc(CLASSIC_MESSAGE_MAX_BYTES + 1)), /message is too large/);
    send('hub.port.A.motor.pwm(12)\r\n');
    socket.hubState.stepMotors(1000);
    assert.equal(socket.state.motors[0].speed, 12);
    socket.close();
});
