// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The Robot Lab's radio hubs as virtual BLE peripherals (docs/ROBOT-LAB-HUBS-PLAN.md P0, P3): an
// LWP3 hub (BOOST Move Hub, Powered Up City Hub, Technic Hub, SPIKE Essential;
// bw-sim/hubs/lwp3/) or a WeDo 2.0 Smart Hub (bw-sim/hubs/wedo2/) of the scene now open is
// offered through the virtual peripheral registry (web-bluetooth-shim.js
// registerVirtualPeripheral), so the REAL LEGO extensions reach it over Web Bluetooth or over the
// Scratch Link BLE double (scratch-link-ble.js), byte for byte as they would reach a hub. This
// module is only the GATT surface: every byte goes to the hub's own protocol (`receive` /
// `onWrite`), every notification comes from it (its sink), asynchronously as over a radio.
//
// A peripheral carries the hub as `hubState`, so connectVirtualHub (connect-virtual-hub.js) picks
// exactly the scene's hub.

import {registerVirtualPeripheral} from './web-bluetooth-shim.js';
import installVirtualScratchLinkBle from './scratch-link-ble.js';
import {LWP3_SERVICE, LWP3_CHARACTERISTIC, LEGO_COMPANY_ID} from '../bw-sim/hubs/lwp3/lwp3-protocol.js';
import {WEDO2_GATT, WEDO2_SERVICE} from '../bw-sim/hubs/wedo2/wedo2-protocol.js';
import {WEDO2_NAME} from '../bw-sim/hubs/wedo2/wedo2-virtual-hub.js';

/**
 * Notifications as a radio delivers them: on a later task, in order. Not a microtask: a host
 * that subscribes (`await characteristic.startNotifications()`) and only then adds its listener
 * must not miss what the hub sends on subscription (an LWP3 hub's Attached I/O), as it does not
 * with a real hub, whose answer comes a connection interval later. One queue per connection.
 */
const radioQueue = () => {
    let queue = [];
    let timer = null;
    return {
        push (fn) {
            queue.push(fn);
            if (timer === null) {
                timer = setTimeout(() => {
                    timer = null;
                    const due = queue;
                    queue = [];
                    for (const f of due) f();
                }, 0);
            }
        },
        clear () {
            if (timer !== null) clearTimeout(timer);
            timer = null;
            queue = [];
        }
    };
};

const requireConnection = peripheral => {
    if (!peripheral.connected || !peripheral._releaseSink?.isCurrent()) {
        throw new DOMException('The virtual radio connection is closed or has been replaced.', 'NetworkError');
    }
};

const disposeRadio = peripheral => {
    if (peripheral.disposed) return;
    peripheral.disposed = true;
    const close = peripheral._closeTransport;
    peripheral.setTransportClose(null);
    try { close?.(); }
    finally {
        try { peripheral.disconnect(); }
        finally { peripheral.onDispose?.(); }
    }
};

/**
 * The LWP3 hub's GATT peripheral (LWP3 §3: one service 0x1623, one characteristic 0x1624, every
 * message both ways), advertising LEGO's manufacturer data (§2: company 0x0397, then button
 * state, System Type and Device Number, capabilities, last network, status, option).
 */
export class Lwp3Peripheral {
    constructor (hub) {
        this.hub = hub;
        this.hubState = hub;
        this.id = `brickwright-lab-${hub.profile.id}-${hub.id}`;
        this.name = hub.type.advertisedName;
        this.services = [{uuid: LWP3_SERVICE, characteristics: [{uuid: LWP3_CHARACTERISTIC}]}];
        // §2.2 capabilities 0x02 (peripheral role) | 0x04 (LPF2 devices); §2.4 status 0x01 ("I can be Peripheral").
        this.manufacturerData = {[LEGO_COMPANY_ID]: [0x00, hub.type.systemType, 0x06, 0x00, 0x01, 0x00]};
        this.connected = false;
        this.radio = radioQueue();
    }

    connect () {
        this.connected = true;
    }

    disconnect () {
        this.connected = false;
        this.setNotificationSink(null);
    }

    setTransportClose (close) { this._closeTransport = close; }

    setNotificationSink (fn) {
        this.radio.clear();
        const release = this._releaseSink;
        this._releaseSink = null;
        if (release) release();
        const owner = this._sinkOwner = {};
        if (!fn) return;
        this._releaseSink = this.hub.setSink(bytes => {
            const copy = Uint8Array.from(bytes);
            this.radio.push(() => { if (this.connected && this._sinkOwner === owner) fn(LWP3_CHARACTERISTIC, copy); });
        });
    }

    onStartNotifications (uuid) {
        requireConnection(this);
        if (uuid === LWP3_CHARACTERISTIC) this.hub.announce();
    }

    onWrite (uuid, bytes) {
        requireConnection(this);
        if (uuid !== LWP3_CHARACTERISTIC) throw new Error(`no characteristic ${uuid} on the LWP3 hub`);
        this.hub.receive(Uint8Array.from(bytes));
    }

    dispose () {
        disposeRadio(this);
    }
}

/** The WeDo 2.0 hub's GATT peripheral (its own services; bw-sim/hubs/wedo2/wedo2-protocol.js). */
export class Wedo2Peripheral {
    constructor (hub) {
        this.hub = hub;
        this.hubState = hub;
        this.id = `brickwright-lab-wedo2-${hub.id}`;
        this.name = WEDO2_NAME;
        this.services = WEDO2_GATT.map(s => ({uuid: s.uuid, characteristics: s.characteristics.map(c => ({uuid: c.uuid}))}));
        this.connected = false;
        this.radio = radioQueue();
    }

    connect () {
        this.connected = true;
    }

    disconnect () {
        this.connected = false;
        this.setNotificationSink(null);
    }

    setTransportClose (close) { this._closeTransport = close; }

    setNotificationSink (fn) {
        this.radio.clear();
        const release = this._releaseSink;
        this._releaseSink = null;
        if (release) release();
        const owner = this._sinkOwner = {};
        if (!fn) return;
        this._releaseSink = this.hub.setSink((uuid, bytes) => {
            const copy = Uint8Array.from(bytes);
            this.radio.push(() => { if (this.connected && this._sinkOwner === owner) fn(uuid, copy); });
        });
    }

    onStartNotifications (uuid) {
        requireConnection(this);
        this.hub.startNotifications(uuid);
    }

    read (uuid) {
        requireConnection(this);
        return this.hub.read(uuid);
    }

    onWrite (uuid, bytes) {
        requireConnection(this);
        this.hub.onWrite(uuid, Uint8Array.from(bytes));
    }

    dispose () {
        disposeRadio(this);
    }
}

/** The service a host filters a WeDo 2.0 hub by (advertised). */
export {WEDO2_SERVICE};

/**
 * Offers the scene's radio hubs as virtual peripherals while registered.
 * @param {() => object[]} getHubs the VirtualHubs of the scene now open ([] when none)
 * @returns {Function} unregister
 */
export const registerRobotLabBlePeripherals = getHubs => {
    // Scratch Link's BLE route to these hubs: the double (scratch-link-ble.js) is the Robot Lab's,
    // not the first load's, so its WebSocket wrapper goes in here, when the Lab first offers a hub.
    // It is idempotent and inert unless the Lab is connecting a program to its hub (a virtual chooser
    // installed, a virtual peripheral registered); every other socket passes through to the one
    // installed before (the native Scratch Link bridge's, the browser's).
    installVirtualScratchLinkBle();
    const made = new Set();
    const factory = (protocol, Make) => registerVirtualPeripheral(() => (getHubs() || [])
        .filter(hub => hub?.protocol === protocol)
        .map(hub => {
            const peripheral = new Make(hub);
            peripheral.isAvailable = () => !peripheral.disposed && (getHubs() || []).includes(hub);
            peripheral.onDispose = () => made.delete(peripheral);
            made.add(peripheral);
            return peripheral;
        }));
    const off = [factory('lwp3', Lwp3Peripheral), factory('wedo2', Wedo2Peripheral)];
    return () => {
        for (const f of off) f();
        for (const p of made) p.dispose();
        made.clear();
    };
};
