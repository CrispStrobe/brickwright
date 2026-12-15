// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// A Scratch Link BLE socket double (docs/ROBOT-LAB-HUBS-PLAN.md P0): the virtual
// peripherals of the Web Bluetooth registry (web-bluetooth-shim.js
// registerVirtualPeripheral) offered over the OTHER route the LEGO extensions use,
// Scratch Link's JSON-RPC 2.0 WebSocket at `/scratch/ble`. scratch-vm's own
// io/ble.js (stock boost, wedo2), and the CrispStrobe extensions' Scratch Link
// adapters (legopoweredup, legoboostunified, wedo2unified) speak this protocol:
//
//   page → Scratch Link   discover {filters, optionalServices}   (reply null at once; then the
//                                                               scan streams didDiscoverPeripheral)
//                         connect {peripheralId}
//                         read {serviceId, characteristicId, startNotifications?}  → {message, encoding}
//                         write {serviceId, characteristicId, message, encoding, withResponse?}
//                         startNotifications / stopNotifications {serviceId, characteristicId}
//                         getServices, ping
//   Scratch Link → page   didDiscoverPeripheral {peripheralId, name, rssi}
//                         characteristicDidChange {serviceId, characteristicId, message, encoding}
//
// (Scratch Link's network protocol, scratch-link's NETWORK-PROTOCOL.md, BSD-3-Clause, LLK; and
// scratch-vm src/io/ble.js, which is in this repository.) Bytes are base64.
//
// WHEN IT ANSWERS. Only while a host has installed a virtual chooser
// (`__brickwrightChooseVirtualBluetooth`, connectVirtualHub's, connect-virtual-hub.js) AND a
// virtual peripheral is registered: then a Scratch Link BLE URL opens this double instead of a
// socket. Any other time — no registry entry (a headless test), no chooser (the user clicked
// the extension's own Connect: their real Scratch Link) — the URL reaches the page's real
// WebSocket unchanged. BT-classic (`/scratch/bt`) is never touched here.

import {virtualFactories, matchesVirtual, chooseVirtual, collectVirtualOffers, discardVirtualOffers} from './web-bluetooth-shim.js';
import {canonicalUuid} from '../native-web-bluetooth.js';

/** Whether any virtual peripheral factory is registered. */
const hasVirtualPeripherals = () => virtualFactories.size > 0;

/** The largest base64 message a write may carry (a GATT write is ≤ 512 bytes; generous). */
export const BLE_MESSAGE_MAX_BYTES = 4096;

const isScratchLinkBle = value => {
    let url;
    try { url = new URL(String(value)); } catch (_) { return false; }
    const host = ['127.0.0.1', 'localhost', '[::1]', 'device-manager.scratch.mit.edu'].includes(url.hostname);
    return host && ['ws:', 'wss:'].includes(url.protocol) && ['20110', '20111'].includes(url.port) &&
        (/^\/ble(?:\/|$)/.test(url.pathname) || /^\/scratch\/ble(?:\/|$)/.test(url.pathname));
};

const toBase64 = bytes => {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
};

const fromBase64 = text => {
    if (typeof text !== 'string' || text.length > Math.ceil(BLE_MESSAGE_MAX_BYTES / 3) * 4) {
        throw new RangeError('virtual Scratch Link BLE message is too large');
    }
    return Uint8Array.from(atob(text), character => character.charCodeAt(0));
};

const decodeMessage = params => {
    const encoding = params.encoding || 'base64';
    if (encoding === 'base64') return fromBase64(params.message);
    if (encoding === 'utf8') return new TextEncoder().encode(String(params.message));
    throw new Error(`unsupported encoding ${encoding}`);
};

/** JSON-RPC error codes Scratch Link answers with. */
const RPC_ERROR = Object.freeze({invalidParams: -32602, methodNotFound: -32601, internal: -32603});

/**
 * A WebSocket-shaped Scratch Link BLE session over the virtual peripheral registry. One
 * instance is one socket: one discovery, at most one connected peripheral.
 */
export class VirtualScratchLinkBleSocket {
    constructor (url) {
        this.url = String(url);
        this.readyState = 0;
        this.onopen = null;
        this.onclose = null;
        this.onerror = null;
        this.onmessage = null;
        this._listeners = {};
        /** peripheralId → offer from the last discovery */
        this._offered = new Map();
        this._candidates = [];
        this.peripheral = null;
        this._activeOffer = null;
        this._connecting = false;
        this._discovery = 0;
        /** The canonical service ids the last discover allowed (filters + optionalServices). */
        this._allowed = new Set();
        this._notifying = new Set();
        queueMicrotask(() => {
            if (this.readyState !== 0) return;
            this.readyState = 1;
            this._emit('open', new Event('open'));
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

    _reply (request, result = null) {
        if (Object.prototype.hasOwnProperty.call(request, 'id')) this._json({jsonrpc: '2.0', id: request.id, result});
    }

    _error (request, message, code = RPC_ERROR.internal) {
        if (Object.prototype.hasOwnProperty.call(request, 'id')) this._json({jsonrpc: '2.0', id: request.id, error: {code, message}});
    }

    _notify (method, params) {
        this._json({jsonrpc: '2.0', method, params});
    }

    send (frame) {
        if (this.readyState !== 1) throw new Error('virtual Scratch Link socket is not open');
        let request;
        try {
            request = JSON.parse(String(frame));
        } catch (_) {
            return;
        }
        // Each request is answered asynchronously, as over a real socket.
        Promise.resolve().then(() => this._handle(request)).catch(error => this._error(request, error.message));
    }

    async _handle (request) {
        if (this.readyState !== 1) return;
        const {method, params = {}} = request;
        switch (method) {
        case 'discover': return this._discover(request, params);
        case 'connect': return this._connect(request, params);
        case 'write': return this._write(request, params);
        case 'read': return this._read(request, params);
        case 'startNotifications': return this._startNotifications(request, params);
        case 'stopNotifications':
            this._notifying.delete(this._key(params));
            return this._reply(request);
        case 'getServices':
            return this._reply(request, this._activeOffer?.isCurrent() ? this.peripheral.services.map(s => canonicalUuid(s.uuid)) : []);
        case 'ping': return this._reply(request, 42);
        case 'getVersion': return this._reply(request, {protocol: '1.3'});
        default: return this._error(request, `method ${method} is not offered by the virtual Scratch Link`, RPC_ERROR.methodNotFound);
        }
    }

    _discover (request, params) {
        const filters = Array.isArray(params.filters) ? params.filters : [];
        if (filters.length === 0) return this._error(request, 'discover needs filters', RPC_ERROR.invalidParams);
        const allowed = new Set([...filters.flatMap(f => f.services || []), ...(params.optionalServices || [])].map(canonicalUuid));
        const chooser = globalThis.__brickwrightChooseVirtualBluetooth;
        const offers = collectVirtualOffers(peripheral => (chooser?.offers?.(peripheral) ?? true) &&
            filters.some(filter => matchesVirtual(peripheral, {filters: [filter]}) && manufacturerMatches(peripheral, filter)));
        try {
            this._disconnectPeripheral();
            discardVirtualOffers(this._candidates);
        } catch (error) {
            discardVirtualOffers(offers);
            throw error;
        }
        this._allowed = allowed;
        this._candidates = offers;
        this._offered.clear();
        const generation = ++this._discovery;
        // Install discovery entries before replying. Callers can immediately
        // ask the socket to connect from the reply handler.
        offers.forEach((offer, index) => {
            const {peripheral} = offer;
            const peripheralId = `brickwright-virtual-${generation}-${index}-${peripheral.id}`;
            this._offered.set(peripheralId, offer);
            queueMicrotask(() => {
                if (this._offered.get(peripheralId) === offer && offer.isCurrent()) {
                    this._notify('didDiscoverPeripheral', {peripheralId, name: peripheral.name, rssi: -40});
                }
            });
        });
        this._reply(request);
    }

    async _connect (request, params) {
        const offer = this._offered.get(params.peripheralId);
        if (!offer?.isCurrent()) return this._error(request, `no peripheral ${params.peripheralId}`, RPC_ERROR.invalidParams);
        if (this._connecting) return this._error(request, 'a virtual connection is already opening');
        const {peripheral} = offer;
        if (this.peripheral === peripheral) return this._reply(request);
        const chooser = globalThis.__brickwrightChooseVirtualBluetooth;
        const current = () => this.readyState === 1 && this._offered.get(params.peripheralId) === offer &&
            offer.isCurrent() && globalThis.__brickwrightChooseVirtualBluetooth === chooser;
        this._connecting = true;
        let started = false;
        try {
            const selected = typeof chooser === 'function' ? await chooseVirtual([peripheral], false, chooser) : peripheral;
            if (selected !== peripheral || !current()) throw new Error('the virtual chooser refused this peripheral');
            this._disconnectPeripheral();
            started = true;
            await selected.connect?.();
            if (!current()) throw new Error('the virtual Bluetooth connection was replaced');
            this.peripheral = selected;
            this._activeOffer = offer;
            selected.setTransportClose?.(() => {
                if (this.peripheral === selected) this.close();
            });
            if (!current() || this.peripheral !== selected) throw new Error('the virtual Bluetooth connection was replaced');
            selected.setNotificationSink?.((uuid, bytes) => {
                if (this.peripheral === selected) this._onPeripheralNotify(uuid, bytes);
            });
            if (!current() || this.peripheral !== selected) throw new Error('the virtual Bluetooth connection was replaced');
            discardVirtualOffers(this._candidates, offer);
            this._candidates = [offer];
            this._offered.clear();
            this._offered.set(params.peripheralId, offer);
            return this._reply(request);
        } catch (error) {
            if (this.peripheral === peripheral) this._disconnectPeripheral();
            else if (started) peripheral.disconnect?.();
            throw error;
        } finally {
            this._connecting = false;
        }
    }

    _serviceOf (characteristicId) {
        const wanted = canonicalUuid(characteristicId);
        const service = this.peripheral.services.find(s => (s.characteristics || []).some(c => canonicalUuid(c.uuid) === wanted));
        return service ? canonicalUuid(service.uuid) : null;
    }

    /** The checks Scratch Link makes before touching a characteristic. */
    _resolve (params) {
        if (!this._activeOffer?.isCurrent()) throw new Error('not connected');
        const serviceId = canonicalUuid(params.serviceId);
        const characteristicId = canonicalUuid(params.characteristicId);
        if (!this._allowed.has(serviceId)) throw new Error(`attempt to access unexpected service: ${params.serviceId}`);
        const service = this.peripheral.services.find(s => canonicalUuid(s.uuid) === serviceId);
        if (!service || !(service.characteristics || []).some(c => canonicalUuid(c.uuid) === characteristicId)) {
            throw new Error(`no characteristic ${params.characteristicId} on service ${params.serviceId}`);
        }
        return {serviceId, characteristicId};
    }

    _key ({serviceId, characteristicId}) {
        return `${canonicalUuid(serviceId)}/${canonicalUuid(characteristicId)}`;
    }

    async _write (request, params) {
        const {characteristicId} = this._resolve(params);
        const peripheral = this.peripheral;
        const bytes = decodeMessage(params);
        if (bytes.length > BLE_MESSAGE_MAX_BYTES) throw new RangeError('write too large');
        await peripheral.onWrite(characteristicId, bytes, params.withResponse === true);
        if (this.peripheral !== peripheral || !this._activeOffer?.isCurrent()) {
            throw new Error('the virtual Bluetooth connection was replaced');
        }
        return this._reply(request, bytes.length);
    }

    async _read (request, params) {
        const {serviceId, characteristicId} = this._resolve(params);
        const peripheral = this.peripheral;
        if (typeof peripheral.read !== 'function') throw new Error(`characteristic ${characteristicId} is not readable`);
        const bytes = Uint8Array.from(await peripheral.read(characteristicId));
        if (this.peripheral !== peripheral || !this._activeOffer?.isCurrent()) {
            throw new Error('the virtual Bluetooth connection was replaced');
        }
        this._reply(request, {serviceId, characteristicId, message: toBase64(bytes), encoding: 'base64'});
        if (params.startNotifications && this.peripheral === peripheral && this._activeOffer?.isCurrent()) {
            this._subscribed(serviceId, characteristicId);
        }
    }

    _startNotifications (request, params) {
        const {serviceId, characteristicId} = this._resolve(params);
        this._reply(request);
        this._subscribed(serviceId, characteristicId);
    }

    /** A subscription is in place: the peripheral may speak (web-bluetooth-shim.js onStartNotifications). */
    _subscribed (serviceId, characteristicId) {
        this._notifying.add(this._key({serviceId, characteristicId}));
        if (this.peripheral && typeof this.peripheral.onStartNotifications === 'function') {
            this.peripheral.onStartNotifications(characteristicId);
        }
    }

    _onPeripheralNotify (uuid, bytes) {
        if (!this._activeOffer?.isCurrent()) return;
        const characteristicId = canonicalUuid(uuid);
        const serviceId = this._serviceOf(characteristicId);
        if (!serviceId || !this._notifying.has(`${serviceId}/${characteristicId}`)) return;
        this._notify('characteristicDidChange', {serviceId, characteristicId, message: toBase64(bytes), encoding: 'base64'});
    }

    _disconnectPeripheral () {
        const p = this.peripheral;
        this.peripheral = null;
        this._activeOffer = null;
        this._notifying.clear();
        if (!p) return;
        p.setTransportClose?.(null);
        if (typeof p.setNotificationSink === 'function') p.setNotificationSink(null);
        if (typeof p.disconnect === 'function') p.disconnect();
    }

    close () {
        if (this.readyState === 3) return;
        this.readyState = 3;
        this._offered.clear();
        const offers = this._candidates;
        this._candidates = [];
        try {
            this._disconnectPeripheral();
        } finally {
            try {
                discardVirtualOffers(offers);
            } finally {
                this._emit('close', {code: 1000, wasClean: true});
            }
        }
    }
}

/**
 * Whether a peripheral passes a Scratch Link filter's manufacturerData: every company id named
 * must be advertised with bytes that equal dataPrefix under mask. A filter without it passes.
 */
export const manufacturerMatches = (peripheral, filter) => {
    const wanted = filter && filter.manufacturerData;
    if (!wanted || typeof wanted !== 'object') return true;
    const advertised = peripheral.manufacturerData || {};
    return Object.entries(wanted).every(([company, {dataPrefix = [], mask = []} = {}]) => {
        const data = advertised[Number(company)];
        if (!data) return false;
        return dataPrefix.every((byte, i) => {
            const m = mask[i] === undefined ? 0xff : mask[i];
            return i < data.length && (data[i] & m) === (byte & m);
        });
    });
};

/** Whether a Scratch Link BLE socket opened now would reach the double (see the header). */
export const virtualScratchLinkActive = () => {
    const chooser = globalThis.__brickwrightChooseVirtualBluetooth;
    return typeof chooser === 'function' && (chooser.virtualOnly === true || hasVirtualPeripherals());
};

/**
 * Wrap the page's WebSocket so Scratch Link BLE URLs reach the double while it is active.
 * Additive and idempotent: every other URL, and these when inactive, open the WebSocket that
 * was installed before (the native Scratch Link bridge's fallback, the browser's own).
 */
export default function installVirtualScratchLinkBle (win = typeof window === 'undefined' ? null : window) {
    if (!win || typeof win.WebSocket !== 'function') return 'unavailable';
    if (win.WebSocket.__brickwrightVirtualScratchLinkBle) return 'already installed';
    const Previous = win.WebSocket;
    const Wrapped = function WebSocket (url, protocols) {
        if (isScratchLinkBle(url) && virtualScratchLinkActive()) return new VirtualScratchLinkBleSocket(url);
        return protocols === undefined ? new Previous(url) : new Previous(url, protocols);
    };
    Wrapped.prototype = Previous.prototype;
    for (const key of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) Wrapped[key] = Previous[key];
    Wrapped.__brickwrightVirtualScratchLinkBle = true;
    // The Classic wrapper recognizes itself by its mark on the outermost WebSocket. Hidden behind this one
    // it would be installed again, around this one, at the next connection, and never be removed.
    if (Previous.__brickwrightVirtualClassic) Wrapped.__brickwrightVirtualClassic = true;
    win.WebSocket = Wrapped;
    return 'installed';
}

export {isScratchLinkBle};
