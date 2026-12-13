// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The Scratch Link Bluetooth-Classic (RFCOMM) virtual peripheral registry
// (docs/ROBOT-LAB-HUBS-PLAN.md P0; docs/ROBOT-LAB-EV3-NXT.md "The transport").
//
// Scratch Link's BT endpoint (ws://127.0.0.1:20111/scratch/bt and the older
// wss://device-manager.scratch.mit.edu:20110/scratch/bt) speaks JSON-RPC 2.0:
//
//   → discover {majorDeviceClass, minorDeviceClass}   ← result; then didDiscoverPeripheral {peripheralId, name, rssi}
//   → connect {peripheralId, pin}                     ← result (or an error)
//   → send {message: base64, encoding: 'base64'}      ← result; the brick's bytes come back as
//                                                        didReceiveMessage {message: base64, encoding: 'base64'}
//
// That is what every BT-classic extension the app ships uses (the stock `ev3`, `ev3comprehensive`,
// `legonxt`, SPIKE's 2.x REPL route), so swapping the SOCKET underneath them is how the Robot Lab
// tests the real extensions: an extension dials Scratch Link, finds "Virtual EV3", and its direct
// command bytes reach the simulated brick unchanged.
//
// A peripheral is registered with
//   {id, name, majorDeviceClass?, minorDeviceClass?, available(): boolean, open(link) => session}
// where link = {send(bytes), close()} carries the brick's replies back, and the session takes
//   receive(bytes) per `send` and close() when the socket goes.
// It is announced to a `discover` whose device class matches (an absent class on either side
// matches anything) while available() is true. With nothing available, a Scratch Link URL falls
// through to the real WebSocket: a real Scratch Link and a real brick keep working.
//
// This module is the Robot Lab's (its chunk, bw-sim-lab), never the first load's: the URL test,
// base64 and the WebSocket wrapper it serves through are in the first load
// (spike-classic-scratch-link.js, where SPIKE's REPL simulation claims at boot), and the
// registry's claim joins that wrapper, after SPIKE's, when this module loads.
//
// Replies are delivered on a later macrotask, after the JSON-RPC result of the `send` that caused
// them: the stock and NXT extensions only start waiting for a reply once their `send` resolved, so a
// reply that overtook the result would be dropped, as it never is on the real link.

import {CLASSIC_MESSAGE_MAX_BYTES, isClassicScratchLink, encodeBase64, decodeBase64, addClassicSocketClaim,
    installVirtualClassicScratchLink, parseClassicRequest, deferClassicReply} from './spike-classic-scratch-link.js';

export {CLASSIC_MESSAGE_MAX_BYTES, isClassicScratchLink, encodeBase64, decodeBase64, addClassicSocketClaim,
    installVirtualClassicScratchLink};

/** Registered peripherals by id. One registry per page (the Robot Lab chunk and the app share it). */
const peripherals = new Map();

/**
 * Registers a virtual BT-classic peripheral. Returns an unregister function.
 * @param {{id: string, name: string, majorDeviceClass?: number, minorDeviceClass?: number,
 *          available?: () => boolean, open: (link: {send: Function, close: Function}) => {receive: Function, close?: Function}}} peripheral
 */
export const registerVirtualClassicPeripheral = peripheral => {
    if (!peripheral || typeof peripheral.id !== 'string' || !peripheral.id) throw new TypeError('a virtual peripheral needs an id');
    if (typeof peripheral.open !== 'function') throw new TypeError(`virtual peripheral ${peripheral.id} needs open(link)`);
    if (peripherals.has(peripheral.id)) throw new Error(`virtual peripheral ${peripheral.id} is registered twice`);
    const entry = {peripheral, sockets: new Set()};
    peripherals.set(peripheral.id, entry);
    return () => unregister(peripheral.id, entry);
};

const unregister = (id, entry) => {
    if (peripherals.get(id) !== entry) return;
    peripherals.delete(id);
    const errors = [];
    for (const socket of [...entry.sockets]) {
        try { socket.close(); } catch (error) { errors.push(error); }
    }
    if (errors.length) throw new AggregateError(errors, `Could not retire virtual peripheral ${id}`);
};

const isAvailable = p => (typeof p.available === 'function' ? Boolean(p.available()) : true);

/** The registered peripherals a discover would find now. */
export const availableClassicPeripherals = () => [...peripherals.values()].map(entry => entry.peripheral).filter(isAvailable);

/** Tests: forget every registration. */
export const clearVirtualClassicPeripheralsForTest = () => {
    for (const [id, entry] of [...peripherals]) unregister(id, entry);
};

const classicClassFields = ['majorDeviceClass', 'minorDeviceClass'];
const classMatches = (peripheral, params) => classicClassFields.every(key =>
    params[key] === undefined || peripheral[key] === undefined || Number(params[key]) === Number(peripheral[key]));

/**
 * A WebSocket-shaped Scratch Link BT socket served by the registry. `peripherals` (default: the
 * registry's available ones at each discover) is what a discover announces.
 */
export class VirtualClassicSocket {
    constructor (url, {peripherals: fixed = null, peripheralId = null} = {}) {
        this.url = String(url);
        this.readyState = 0;
        this.onopen = null;
        this.onclose = null;
        this.onerror = null;
        this.onmessage = null;
        this._listeners = {};
        this._fixed = fixed;
        this._peripheralId = peripheralId;
        this._known = null;
        this._connection = null;
        queueMicrotask(() => {
            if (this.readyState !== 0) return;
            this.readyState = 1;
            this._emit('open', {type: 'open'});
        });
    }

    addEventListener (type, callback) {
        (this._listeners[type] = this._listeners[type] || []).push(callback);
    }

    removeEventListener (type, callback) {
        this._listeners[type] = (this._listeners[type] || []).filter(item => item !== callback);
    }

    _emit (type, event) {
        if (typeof this[`on${type}`] === 'function') this[`on${type}`](event);
        for (const callback of this._listeners[type] || []) callback(event);
    }

    _json (value) {
        if (this.readyState !== 1) return;
        this._emit('message', {data: JSON.stringify(value)});
    }

    _result (request, result = null) {
        if (Object.prototype.hasOwnProperty.call(request, 'id')) this._json({jsonrpc: '2.0', id: request.id, result});
    }

    _error (request, message, code = -32000) {
        if (Object.prototype.hasOwnProperty.call(request, 'id')) {
            this._json({jsonrpc: '2.0', id: request.id, error: {code, message}});
        }
    }

    _candidates () {
        const entries = this._fixed ? this._fixed.map(peripheral => ({peripheral})) : [...peripherals.values()];
        return entries
            .filter(({peripheral}) => (!this._peripheralId || peripheral.id === this._peripheralId) && isAvailable(peripheral))
            .map(entry => ({
                peripheral: entry.peripheral,
                entry: this._fixed ? null : entry,
                identity: entry.peripheral.identity?.()
            }));
    }

    _available (offer) {
        const {peripheral, entry, identity} = offer;
        return (entry ? peripherals.get(peripheral.id) === entry : this._fixed?.includes(peripheral)) &&
            isAvailable(peripheral) && peripheral.identity?.() === identity;
    }

    get peripheral () { return this._connection?.offer.peripheral || null; }
    get session () { return this._connection?.session || null; }

    send (frame) {
        if (this.readyState !== 1) throw new Error('virtual Scratch Link socket is not open');
        const request = parseClassicRequest(frame);
        if (!request) return;
        try {
            const {method, params = {}} = request;
            if (!params || typeof params !== 'object' || Array.isArray(params)) {
                return this._error(request, 'virtual Classic params must be an object', -32602);
            }
            switch (method) {
            case 'discover': return this._discover(request, params);
            case 'connect': return this._connect(request, params.peripheralId);
            case 'send': return this._sendBytes(request, params);
            case 'ping': return this._result(request, 42);
            case 'getVersion': return this._result(request, {protocol: '1.3'});
            default: return this._error(request, `Unknown virtual Classic method ${method}`, -32601);
            }
        } catch (error) {
            this._error(request, error?.message || String(error));
        }
    }

    _discover (request, params) {
        const known = new Map(this._candidates().filter(offer => classMatches(offer.peripheral, params))
            .map(offer => [offer.peripheral.id, offer]));
        this._known = known;
        this._result(request);
        queueMicrotask(() => {
            for (const [id, offer] of known) {
                if (this.readyState !== 1 || this._known !== known) return;
                if (this._available(offer)) {
                    this._json({jsonrpc: '2.0', method: 'didDiscoverPeripheral',
                        params: {peripheralId: id, name: offer.peripheral.name, rssi: -30}});
                }
            }
        });
    }

    _connect (request, id) {
        const offer = this._known ? this._known.get(id) : this._candidates().find(candidate => candidate.peripheral.id === id);
        if (!offer || !this._available(offer)) return this._error(request, `no virtual peripheral ${id}`);
        const current = this._connection;
        if (current && !current.session) return this._error(request, 'a virtual Classic connection is already opening');
        if (current?.offer.peripheral === offer.peripheral && current.offer.entry === offer.entry &&
            current.offer.identity === offer.identity) return this._result(request);
        const occupied = () => [...(offer.entry?.sockets || [])].some(socket =>
            socket !== this && socket._connection?.offer.identity === offer.identity);
        if (occupied()) return this._error(request, 'the virtual peripheral is already connected');
        this._closeSession();
        if (this.readyState !== 1 || !this._available(offer)) return this._error(request, `no virtual peripheral ${id}`);
        if (occupied() || this._connection) return this._error(request, 'the virtual peripheral is already connected');
        const connection = {offer, session: null, replies: null};
        this._connection = connection;
        offer.entry?.sockets.add(this);
        let session;
        try {
            session = offer.peripheral.open({
                send: bytes => {
                    if (this._connection !== connection || this.readyState !== 1) return;
                    const message = encodeBase64(bytes);
                    if (connection.replies) connection.replies.push(message);
                    else this._replyBytes(connection, message);
                },
                close: () => { if (this._connection === connection) this.close(); }
            });
            if (this._connection !== connection || !this._available(offer)) throw new Error(`no virtual peripheral ${id}`);
            if (typeof session?.receive !== 'function') throw new TypeError('a virtual Classic session needs receive(bytes)');
            connection.session = session;
        } catch (error) {
            if (this._connection === connection) this._closeSession();
            session?.close?.();
            throw error;
        }
        this._result(request);
    }

    _sendBytes (request, params) {
        const connection = this._connection;
        if (!connection?.session) return this._error(request, 'not connected');
        if (!this._available(connection.offer)) {
            this._closeSession();
            return this._error(request, 'the virtual peripheral is no longer available');
        }
        if (params.encoding !== 'base64' || typeof params.message !== 'string') {
            return this._error(request, 'virtual Classic transport requires base64 bytes');
        }
        const bytes = decodeBase64(params.message);
        const replies = [];
        const previous = connection.replies;
        connection.replies = replies;
        try { connection.session.receive(bytes); }
        finally { connection.replies = previous; }
        if (this._connection !== connection) return;
        for (const reply of replies) this._replyBytes(connection, reply);
        this._result(request);
    }

    _replyBytes (connection, message) {
        deferClassicReply(() => {
            if (this._connection !== connection || !this._available(connection.offer)) return;
            this._json({jsonrpc: '2.0', method: 'didReceiveMessage', params: {message, encoding: 'base64'}});
        });
    }

    _closeSession () {
        const connection = this._connection;
        this._connection = null;
        connection?.offer.entry?.sockets.delete(this);
        connection?.session?.close?.();
    }

    close () {
        if (this.readyState === 3) return;
        this.readyState = 3;
        this._known = null;
        try { this._closeSession(); }
        finally { this._emit('close', {code: 1000, wasClean: true}); }
    }

}

/** Keep an explicit Robot Lab connection scoped to its brick for both Scratch Link endpoints. */
export const withClassicPeripheral = async (host, peripheralId, connect) => {
    const remove = addClassicSocketClaim((url, socketHost) => socketHost === host ?
        new VirtualClassicSocket(url, {peripheralId}) : null, true);
    try {
        installVirtualClassicScratchLink({host});
        return await connect();
    } finally {
        remove();
    }
};

/** The registry's own claim: a VirtualClassicSocket while any registered peripheral is available. */
const registryClaim = url => (availableClassicPeripherals().length ? new VirtualClassicSocket(url) : null);
addClassicSocketClaim(registryClaim);
