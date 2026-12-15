// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// A virtual WebSocket bridge: the local relay an extension's "bridge" mode dials, served in the page
// by the Robot Lab's virtual bricks instead of a helper program on the user's machine.
//
// A relay forwards a brick's byte stream; each extension decides how the bytes ride the WebSocket,
// and an endpoint here is registered with that framing:
//   - 'binary': ev3comprehensive's BridgeBackend. ws://host:port (default localhost:8080, optional
//     ?token=), binaryType "arraybuffer", ws.send(Uint8Array) of EV3 command frames; replies are
//     ArrayBuffer messages handed to its reassembling _onMessage. Text messages are JSON it only
//     logs ({error}); its "test bridge" sends {"command":"status"} and accepts any JSON back.
//   - 'base64': legonxt's BridgeBackend. ws://localhost:8765 by default; each telegram with its two
//     length bytes is sent as ONE base64 text message, and every message received is base64 of
//     length-prefixed reply telegrams.
//   - 'text': spikeprime's BridgeLink (the 2.x REPL stream). ws://localhost:8081 by default; text
//     both ways (the hub's REPL is a text stream).
// The bytes are routed to a peripheral record ({id, name, available(), open(link) => {receive, close}}),
// the same records the BT-classic registry serves, so the brick behind the bridge is the scene's.

import {createHostPropertyLeases} from './host-property-lease.js';
import {findVirtualEndpoint} from './virtual-endpoint-scope.js';
import {copyStreamBytes} from './virtual-stream-bytes.js';

const endpoints = [];
const acquireBridge = createHostPropertyLeases();

const removeEndpoint = entry => {
    if (!entry.active) return;
    entry.active = false;
    const i = endpoints.indexOf(entry);
    if (i >= 0) endpoints.splice(i, 1);
    const errors = [];
    for (const socket of [...entry.sockets]) {
        try { socket.close(); } catch (error) { errors.push(error); }
    }
    if (errors.length) throw new AggregateError(errors, 'virtual bridge session cleanup failed');
};

const loopback = host => ['localhost', '127.0.0.1', '[::1]', '::1'].includes(host);

/**
 * Registers a virtual bridge endpoint. Returns its removal.
 * @param {{port: number, host?: string, framing: 'binary'|'base64'|'text', peripheral: object,
 *          onStatus?: (request: object) => object|null}} endpoint host defaults to loopback
 * @param {{scopeHost?: object}} [options] restrict this endpoint to wrappers on one host
 */
export const registerVirtualBridge = (endpoint, {scopeHost} = {}) => {
    if (!endpoint || !Number.isInteger(endpoint.port)) throw new TypeError('a virtual bridge needs a port');
    if (!['binary', 'base64', 'text'].includes(endpoint.framing)) throw new TypeError(`unknown bridge framing ${endpoint.framing}`);
    if (!endpoint.peripheral || typeof endpoint.peripheral.open !== 'function') throw new TypeError('a virtual bridge needs a peripheral');
    if (endpoint.matches !== undefined && typeof endpoint.matches !== 'function') throw new TypeError('a virtual bridge path matcher must be a function');
    const entry = {endpoint, scopeHost, active: true, sockets: new Set()};
    endpoints.push(entry);
    return () => removeEndpoint(entry);
};

export const clearVirtualBridgesForTest = () => {
    const errors = [];
    for (const entry of [...endpoints]) {
        try { removeEndpoint(entry); } catch (error) { errors.push(error); }
    }
    if (errors.length) throw new AggregateError(errors, 'virtual bridge endpoint cleanup failed');
};

/** The endpoint a ws:// URL reaches, or null. */
const bridgeEntryFor = (value, scopeHost) => {
    let url;
    try { url = new URL(String(value)); } catch { return null; }
    if (!['ws:', 'wss:'].includes(url.protocol)) return null;
    const port = Number(url.port || (url.protocol === 'wss:' ? 443 : 80));
    return findVirtualEndpoint(endpoints, scopeHost, e => e.port === port &&
        (e.host ? e.host === url.hostname : loopback(url.hostname)) &&
        (!e.matches || e.matches(url)) &&
        (e.claimUnavailable === true || typeof e.peripheral.available !== 'function' || e.peripheral.available()));
};

export const bridgeEndpointFor = (value, scopeHost) => bridgeEntryFor(value, scopeHost)?.endpoint || null;

const base64Encode = bytes => {
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
};
const base64Decode = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));

/** The WebSocket-shaped end of a virtual relay. */
export class VirtualBridgeSocket {
    constructor (url, endpoint, owner = null) {
        this.url = String(url);
        this.endpoint = endpoint;
        this.readyState = 0;
        this.binaryType = 'blob';
        this.protocol = '';
        this.onopen = null;
        this.onmessage = null;
        this.onclose = null;
        this.onerror = null;
        this._listeners = {};
        this.session = null;
        this._decoder = new TextDecoder();
        this._encoder = new TextEncoder();
        this._owner = owner;
        this._peripheral = endpoint.peripheral;
        this._identity = this._peripheral.identity?.();
        this._pendingWrite = null;
        if (owner) owner.sockets.add(this);
        setTimeout(() => {
            if (this.readyState !== 0) return;
            let session;
            try {
                if (!this._available()) throw this._disconnected();
                session = this._peripheral.open({
                    send: bytes => {
                        const packet = copyStreamBytes(bytes);
                        setTimeout(() => this._deliver(packet), 0);
                    },
                    close: error => { if (error) this._fail(error); else this.close(); }
                });
                if (this.readyState !== 0 || !this._available()) throw this._disconnected();
                if (typeof session?.receive !== 'function') throw new TypeError('a virtual bridge session needs receive()');
                this.session = session;
            } catch (error) {
                try { session?.close?.(); }
                catch (cleanupError) {
                    error = new AggregateError([error, cleanupError], 'Virtual bridge open and cleanup failed.');
                }
                this._fail(error);
                return;
            }
            if (session.ready) {
                Promise.resolve(session.ready).then(() => this._open(), error => this._fail(error));
            } else {
                this._open();
            }
        }, 0);
    }

    _open () {
        if (this.readyState !== 0) return;
        if (!this._available()) {
            this._fail(this._disconnected());
            return;
        }
        this.readyState = 1;
        this._emit('open', {type: 'open'});
    }

    _available () {
        return (!this._owner || this._owner.active) && this._peripheral.identity?.() === this._identity &&
            this._peripheral.available?.() !== false;
    }

    _disconnected () {
        return new DOMException('The virtual brick is not in the scene.', 'NetworkError');
    }

    _fail (error) {
        if (this.readyState === 3) return;
        try { this.close(1006, 'Virtual bridge connection failed'); }
        catch (cleanupError) {
            error = new AggregateError([error, cleanupError], 'Virtual bridge session and cleanup failed.');
        }
        this._emit('error', {type: 'error', error});
    }

    _active () {
        if (this.readyState !== 1) return false;
        if (this._available()) return true;
        this._fail(this._disconnected());
        return false;
    }

    addEventListener (type, fn) { (this._listeners[type] = this._listeners[type] || []).push(fn); }

    removeEventListener (type, fn) { this._listeners[type] = (this._listeners[type] || []).filter(x => x !== fn); }

    _emit (type, event) {
        if (typeof this[`on${type}`] === 'function') this[`on${type}`](event);
        for (const fn of (this._listeners[type] || []).slice()) fn(event);
    }

    _deliver (bytes) {
        if (!this._active()) return;
        const framing = this.endpoint.framing;
        let data;
        if (framing === 'binary') {
            const copy = new Uint8Array(bytes);
            data = this.binaryType === 'arraybuffer' ? copy.buffer : copy;
        } else if (framing === 'base64') data = base64Encode(bytes);
        else {
            data = this._decoder.decode(bytes, {stream: true});
            if (!data) return;
        }
        this._emit('message', {type: 'message', data});
    }

    send (data) {
        if (this.readyState !== 1) throw new DOMException('WebSocket is not open', 'InvalidStateError');
        if (!this._active()) return;
        const blob = typeof Blob === 'function' && data instanceof Blob;
        if (!blob && typeof data !== 'string' && !(data instanceof ArrayBuffer) && !ArrayBuffer.isView(data)) {
            throw new TypeError('the virtual bridge takes strings and binary data');
        }
        const packet = blob || typeof data === 'string' ? data : copyStreamBytes(data);
        const write = () => {
            if (!this._active()) return;
            if (blob) return packet.arrayBuffer().then(buffer => this._receive(new Uint8Array(buffer)));
            return this._receive(packet);
        };
        try {
            const result = this._pendingWrite ? this._pendingWrite.then(write) : write();
            if (result && typeof result.then === 'function') {
                const pending = Promise.resolve(result).catch(error => this._fail(error)).finally(() => {
                    if (this._pendingWrite === pending) this._pendingWrite = null;
                });
                this._pendingWrite = pending;
            }
        } catch (error) {
            this._fail(error);
        }
    }

    _receive (data) {
        if (!this._active()) return;
        const framing = this.endpoint.framing;
        let bytes = data;
        if (typeof data === 'string') {
            if (framing === 'base64') bytes = base64Decode(data);
            else if (framing === 'text') bytes = this._encoder.encode(data);
            else {
                // A text message on a binary relay is a control request.
                let request = null;
                try { request = JSON.parse(data); } catch { /* not JSON: a relay ignores it */ }
                const reply = request && this.endpoint.onStatus ? this.endpoint.onStatus(request) : null;
                if (reply) {
                    const response = JSON.stringify(reply);
                    setTimeout(() => {
                        if (this._active()) this._emit('message', {type: 'message', data: response});
                    }, 0);
                }
                return;
            }
        } else if (framing === 'base64') {
            bytes = base64Decode(new TextDecoder().decode(bytes));
        }
        return this.session.receive(bytes);
    }

    close (code = 1000, reason = '') {
        if (this.readyState === 3) return;
        const opened = this.readyState === 1;
        this.readyState = 3;
        const session = this.session;
        this.session = null;
        if (this._owner) this._owner.sockets.delete(this);
        try {
            if (session && typeof session.close === 'function') session.close();
        } finally {
            setTimeout(() => this._emit('close', {type: 'close', code, reason, wasClean: opened}), 0);
        }
    }
}

/**
 * Wraps host.WebSocket: a URL a registered endpoint serves gets a VirtualBridgeSocket, every other
 * URL the WebSocket that was there before (which may itself be the Scratch Link wrapper). Returns a restore.
 */
export const installVirtualBridge = ({host = typeof window === 'undefined' ? globalThis : window} = {}) => {
    return acquireBridge(host, 'WebSocket', (Before, active) => {
        const Wrapped = function WebSocket (url, protocols) {
            const entry = active() ? bridgeEntryFor(url, host) : null;
            if (entry) return new VirtualBridgeSocket(url, entry.endpoint, entry);
            if (typeof Before !== 'function') throw new Error('no WebSocket');
            return protocols === undefined ? new Before(url) : new Before(url, protocols);
        };
        if (Before) {
            Wrapped.prototype = Before.prototype;
            Object.setPrototypeOf(Wrapped, Before);
        }
        for (const [key, value] of Object.entries({CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3, __brickwrightVirtualBridge: true})) {
            Object.defineProperty(Wrapped, key, {value, configurable: true, writable: true, enumerable: true});
        }
        return Wrapped;
    });
};
