// SPDX-License-Identifier: Apache-2.0
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = '../overlay/scratch-gui/src/lib/virtual-hub/';
const {default: HubState} = await import(resolve(here, `${root}spike-hub-state.js`));
const {VirtualSpikePrimePeripheral} = await import(resolve(here, `${root}spike-prime-peripheral.js`));
const {VirtualSpikeClassicSocket} = await import(resolve(here, `${root}spike-classic-scratch-link.js`));

test('BLE and Classic adapters share one neutral state and failsafe', async () => {
    const hubState = new HubState();
    hubState.setSimulationEnabled(true);
    const ble = new VirtualSpikePrimePeripheral({hubState});
    const classic = new VirtualSpikeClassicSocket('ws://127.0.0.1:20111/scratch/bt', {hubState});
    ble.setPort('D', 'motor', {speed: 60, position: 45});
    hubState.stepMotors(1000);
    assert.equal(classic.state.classicPorts[3][1][0], 60);
    hubState.setPort('B', 'distance', {distance: 321});
    assert.equal(ble.state.sensors[1].distance, 321);
    await Promise.resolve();
    classic.send(JSON.stringify({method: 'connect', params: {peripheralId: 'brickwright-virtual-spike-classic'}}));
    classic.close();
    assert.equal(ble.state.motors[3].speed, 0);
});

test('firmware target controls which transport is advertised', () => {
    const state = new HubState();
    state.setFirmwareTarget('legacy-v2');
    assert.equal(new VirtualSpikePrimePeripheral({hubState: state}).services.length, 0);
    state.setFirmwareTarget('official-v3');
    assert.equal(new VirtualSpikePrimePeripheral({hubState: state}).services.length, 1);
    state.setFirmwareTarget('brickwright');
    assert.equal(new VirtualSpikePrimePeripheral({hubState: state}).services.length, 1);
    assert.equal(state.data.simulationEnabled, false,
        'choosing a profile does not implicitly opt into simulation');
});

test('profile switches atomically stop motors and disconnect incompatible transports', () => {
    const state = new HubState();
    state.setSimulationEnabled(true);
    const ble = new VirtualSpikePrimePeripheral({hubState: state});
    ble.connect();
    const classic = new VirtualSpikeClassicSocket('ws://127.0.0.1:20111/scratch/bt', {hubState: state});
    state.setMotorSpeed('A', 80);
    state.setFirmwareTarget('legacy-v2');
    assert.equal(state.data.motors[0].speed, 0);
    assert.equal(ble.state.connected, false);
    assert.equal(classic.readyState, 0);
    state.setFirmwareTarget('official-v3');
    assert.equal(classic.readyState, 3);
    state.setSimulationEnabled(false);
    assert.equal(state.transports.size, 0);
});

test('BLE dispose is idempotent and releases state subscriptions', () => {
    const state = new HubState();
    state.setSimulationEnabled(true);
    const ble = new VirtualSpikePrimePeripheral({hubState: state});
    ble.connect();
    assert.equal(state.listeners.size, 1);
    ble.dispose();
    ble.dispose();
    assert.equal(state.listeners.size, 0);
    assert.equal(state.transports.size, 0);
});

test('disposing an unselected BLE offer does not stop the live SPIKE session', () => {
    const state = new HubState();
    state.setSimulationEnabled(true);
    const active = new VirtualSpikePrimePeripheral({hubState: state});
    const unused = new VirtualSpikePrimePeripheral({hubState: state});
    active.connect();
    state.setMotorSpeed('A', 80);
    state.stepMotors(1000);
    assert.throws(() => unused.connect(), {name: 'NetworkError'});
    unused.dispose();
    assert.equal(state.data.motors[0].speed, 80);
    assert.equal(state.data.connected, true);
    active.disconnect();
});

test('disabling a simulated SPIKE hub closes its selected BLE transport', () => {
    const state = new HubState();
    state.setSimulationEnabled(true);
    const peripheral = new VirtualSpikePrimePeripheral({hubState: state});
    let closed = 0;
    peripheral.connect();
    peripheral.setTransportClose(() => closed++);
    state.setSimulationEnabled(false);
    assert.equal(closed, 1);
    assert.equal(state.data.connected, false);
    assert.equal(state.listeners.size, 0);
    peripheral.dispose();
    assert.equal(closed, 1);
});

test('an already disposed SPIKE offer cannot reconnect even while simulation is enabled', () => {
    const state = new HubState();
    state.setSimulationEnabled(true);
    const peripheral = new VirtualSpikePrimePeripheral({hubState: state});
    peripheral.dispose();
    assert.throws(() => peripheral.connect(), /not enabled/);
    assert.equal(state.transports.size, 0);
});

test('SPIKE Classic and BLE cannot drive the same hub at the same time', async () => {
    const state = new HubState();
    state.setSimulationEnabled(true);
    const ble = new VirtualSpikePrimePeripheral({hubState: state});
    const classic = new VirtualSpikeClassicSocket('ws://127.0.0.1:20111/scratch/bt', {hubState: state});
    const replies = [];
    classic.onmessage = message => replies.push(JSON.parse(message.data));
    await Promise.resolve();
    const connect = () => classic.send(JSON.stringify({id: 1, method: 'connect',
        params: {peripheralId: 'brickwright-virtual-spike-classic'}}));
    ble.connect();
    connect();
    assert.match(replies.at(-1).error.message, /already has a connection/);
    ble.disconnect();
    connect();
    assert.equal(replies.at(-1).result, null);
    assert.throws(() => ble.connect(), {name: 'NetworkError'});
    classic.close();
    assert.equal(state.data.connected, false);
});
