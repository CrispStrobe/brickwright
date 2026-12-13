// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spikeStreamPeripheral} from '../overlay/scratch-gui/src/lib/bw-sim/transports/virtual-spike-stream.js';
import {VirtualBridgeSocket} from '../overlay/scratch-gui/src/lib/bw-sim/transports/virtual-bridge.js';
import {VirtualSpikeClassicSocket, CLASSIC_MESSAGE_MAX_BYTES} from
    '../overlay/scratch-gui/src/lib/virtual-hub/spike-classic-scratch-link.js';
import HubState from '../overlay/scratch-gui/src/lib/virtual-hub/spike-hub-state.js';

const url = 'ws://127.0.0.1:20111/scratch/bt';
const link = {send () {}, close () {}};
const tick = () => new Promise(resolve => setImmediate(resolve));

test('SPIKE stream admission refuses an absent hub', () => {
    assert.throws(() => spikeStreamPeripheral(() => null).open(link), {name: 'NetworkError'});
});

test('queued SPIKE commands retain their bytes across the connection acknowledgement', async () => {
    const hub = new HubState();
    const stream = spikeStreamPeripheral(hub).open(link);
    const command = new TextEncoder().encode('hub.port.A.motor.pwm(35)\r\n');
    stream.receive(command);
    command.fill(0);
    try {
        await stream.ready;
        hub.stepMotors(1000);
        assert.equal(hub.data.motors[0].speed, 35);
    } finally {
        stream.close();
    }
    assert.throws(() => stream.receive(command), {name: 'NetworkError'});
});

test('the SPIKE bridge reports a refused Classic connection without an open event', async t => {
    const hub = new HubState();
    const classic = new VirtualSpikeClassicSocket(url, {hubState: hub});
    await Promise.resolve();
    classic.send(JSON.stringify({method: 'connect', params: {peripheralId: 'brickwright-virtual-spike-classic'}}));
    const socket = new VirtualBridgeSocket('ws://localhost:8081/', {framing: 'text', peripheral: spikeStreamPeripheral(hub)});
    const failed = Promise.withResolvers();
    let opened = false;
    socket.onopen = () => { opened = true; };
    socket.onerror = event => failed.resolve(event.error);
    t.after(() => { socket.close(); classic.close(); });
    const error = await Promise.race([failed.promise, new Promise(resolve => setTimeout(resolve, 50))]);
    assert.match(error?.message ?? '', /already has a connection/);
    assert.equal(opened, false);
    assert.equal(socket.readyState, 3);
    assert.equal(hub.data.connected, true);
});

test('the SPIKE opening buffer is bounded and closes only once on overflow', async () => {
    let error = null, closes = 0;
    const hub = new HubState();
    const stream = spikeStreamPeripheral(hub).open({send () {}, close (fault) { closes++; error = fault; }});
    assert.throws(() => stream.receive(new Uint8Array(CLASSIC_MESSAGE_MAX_BYTES + 1)), /opening buffer is full/);
    await tick();
    assert.equal(closes, 1);
    assert.match(error.message, /opening buffer is full/);
    assert.equal(hub.data.connected, false);
    assert.throws(() => stream.receive(Uint8Array.of(1)), {name: 'NetworkError'});
});

test('a stream waiting to open cannot connect to a replacement SPIKE hub', async () => {
    const first = new HubState(), second = new HubState();
    let hub = first;
    let fault;
    const stream = spikeStreamPeripheral(() => hub).open({send () {}, close (error) { fault = error; }});
    hub = second;
    await assert.rejects(stream.ready, {name: 'NetworkError'});
    assert.equal(fault?.name, 'NetworkError');
    assert.equal(first.data.connected, false);
    assert.equal(second.data.connected, false);
});

test('a Classic send error closes the SPIKE byte stream and reaches the bridge consumer', async () => {
    const hub = new HubState();
    const opened = Promise.withResolvers(), failed = Promise.withResolvers();
    const socket = new VirtualBridgeSocket('ws://localhost:8081/', {framing: 'text', peripheral: spikeStreamPeripheral(hub)});
    socket.onopen = opened.resolve;
    socket.onerror = event => failed.resolve(event.error);
    await opened.promise;
    socket.send('x'.repeat(4097));
    const error = await Promise.race([failed.promise, new Promise(resolve => setTimeout(resolve, 50))]);
    assert.match(error?.message ?? '', /command buffer is too large/);
    assert.equal(socket.readyState, 3);
    assert.equal(hub.data.connected, false);
});

test('a refused command queued before Classic connect rejects SPIKE stream admission', async () => {
    const hub = new HubState();
    const stream = spikeStreamPeripheral(hub).open(link);
    stream.receive(new TextEncoder().encode('x'.repeat(4097)));
    await assert.rejects(stream.ready, /command buffer is too large/);
    assert.equal(hub.data.connected, false);
});
