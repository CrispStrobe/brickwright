// SPDX-License-Identifier: Apache-2.0
import VirtualSpikeHubState from './spike-hub-state.js';
import {applyHubPython, applyScratchVerb} from './spike-hub-commands.js';

// The Scratch Link Bluetooth-Classic plumbing every virtual BT brick shares: the URL test,
// base64, the socket claims and the ONE window.WebSocket wrapper that serves them. It lives here,
// in the first load, because SPIKE 2.x's REPL simulation (below) claims through it at boot,
// without the Robot Lab, and claims first while the virtual SPIKE's Classic simulation is enabled.
// The Robot Lab's virtual peripheral registry (bt-classic-registry.js, its JSON-RPC socket double)
// is lazy: it lives in the bw-sim-lab chunk and adds its claim, after SPIKE's, when that chunk
// loads. Until then — and whenever no claim takes a URL — a Scratch Link BT URL reaches the real
// WebSocket. (One module, not a separate boot hook: P17 counts each module's export plumbing.)

export const CLASSIC_MESSAGE_MAX_BYTES = 64 * 1024;

/** Whether a URL is a local Scratch Link BT endpoint or its legacy TLS alias. */
export const isClassicScratchLink = value => {
    let url;
    try { url = new URL(String(value)); } catch (_) { return false; }
    // Scratch Link's physical transport races loopback and this legacy alias.
    // A virtual brick must claim both to keep the race inside the simulation.
    if (url.origin === 'wss://device-manager.scratch.mit.edu:20110' && url.pathname === '/scratch/bt') return true;
    const loopback = ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
    return loopback && ['ws:', 'wss:'].includes(url.protocol) && ['20110', '20111'].includes(url.port) &&
        (/^\/bt(?:\/|$)/.test(url.pathname) || /^\/scratch\/bt(?:\/|$)/.test(url.pathname));
};

export const encodeBase64 = bytes => {
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
};

export const decodeBase64 = text => {
    if (typeof text !== 'string' || text.length > Math.ceil(CLASSIC_MESSAGE_MAX_BYTES / 3) * 4) {
        throw new RangeError('virtual Classic message is too large');
    }
    const binary = atob(text);
    if (binary.length > CLASSIC_MESSAGE_MAX_BYTES) throw new RangeError('virtual Classic message is too large');
    return Uint8Array.from(binary, character => character.charCodeAt(0));
};

/** Parse the shared Scratch Link envelope before touching a virtual brick. */
export const parseClassicRequest = frame => {
    try {
        const text = String(frame);
        if (text.length > 2 * CLASSIC_MESSAGE_MAX_BYTES) return null;
        const request = JSON.parse(text);
        if (!request || typeof request.method !== 'string' || (request.jsonrpc !== undefined && request.jsonrpc !== '2.0')) return null;
        return request;
    } catch (_) {
        return null;
    }
};

/** Deliver serial replies after the RPC result and the caller's next microtask. */
export const deferClassicReply = fn => {
    const timer = typeof window !== 'undefined' && window.setTimeout ? window.setTimeout.bind(window) : setTimeout;
    timer(fn, 0);
};

/**
 * Socket claims, in priority order: (url) => a socket, or null to pass. SPIKE's 2.x REPL
 * simulation claims FIRST while it is enabled, as it always did, whenever the Robot Lab's
 * registry added its own claim (at the end) — before or after it.
 */
const claims = [];

/** Adds a claim, at the front when `first`; returns its removal. */
export const addClassicSocketClaim = (claim, first) => {
    if (first) claims.unshift(claim);
    else claims.push(claim);
    return () => {
        const i = claims.indexOf(claim);
        if (i >= 0) claims.splice(i, 1);
    };
};

/**
 * Wraps window.WebSocket once: a Scratch Link BT URL goes to the first claim that takes it (SPIKE's
 * REPL simulation, then the registry once the Robot Lab loaded it), anything else — and a BT URL
 * nobody claims — to the real WebSocket. `host` and `NativeWebSocket` are for tests.
 */
export const installVirtualClassicScratchLink = ({host = typeof window === 'undefined' ? null : window,
    NativeWebSocket = host ? host.WebSocket : null} = {}) => {
    if (!host || typeof NativeWebSocket !== 'function') return 'unavailable';
    if (host.WebSocket && host.WebSocket.__brickwrightVirtualClassic) return 'already installed';
    const Wrapped = function WebSocket (url, protocols) {
        if (isClassicScratchLink(url)) {
            for (const claim of claims.slice()) {
                const socket = claim(url, host);
                if (socket) return socket;
            }
        }
        return protocols === undefined ? new NativeWebSocket(url) : new NativeWebSocket(url, protocols);
    };
    Wrapped.prototype = NativeWebSocket.prototype;
    for (const key of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) Wrapped[key] = NativeWebSocket[key];
    Wrapped.__brickwrightVirtualClassic = true;
    host.WebSocket = Wrapped;
    return 'installed';
};

export const CLASSIC_INPUT_MAX_BYTES = 4096;
const SPIKE_PERIPHERAL_ID = 'brickwright-virtual-spike-classic';
const classicOwners = new WeakMap();

export class VirtualSpikeClassicSocket {
    constructor (url, {hubState = new VirtualSpikeHubState()} = {}) {
        this.url = String(url);
        this.readyState = 0;
        this.onopen = null;
        this.onclose = null;
        this.onerror = null;
        this.onmessage = null;
        this._listeners = {};
        this._input = '';
        this._decoder = new TextDecoder();
        this._replies = null;
        this._discovery = 0;
        this.hubState = hubState;
        this.state = hubState.data;
        this._unregisterTransport = this.hubState.registerTransport('classic', () => this.close(false));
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
        if (this.readyState === 1) this._emit('message', {data: JSON.stringify(value)});
    }

    _result (request, result = null) {
        if (Object.prototype.hasOwnProperty.call(request, 'id')) {
            this._json({jsonrpc: '2.0', id: request.id, result});
        }
    }

    _error (request, message, code = -32000) {
        if (Object.prototype.hasOwnProperty.call(request, 'id')) {
            this._json({jsonrpc: '2.0', id: request.id, error: {code, message}});
        }
    }

    _ownsConnection () {
        return classicOwners.get(this.hubState) === this;
    }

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
            case 'discover': {
                const discovery = ++this._discovery;
                this._result(request);
                queueMicrotask(() => {
                    if (discovery === this._discovery) this._json({
                        jsonrpc: '2.0',
                        method: 'didDiscoverPeripheral',
                        params: {peripheralId: SPIKE_PERIPHERAL_ID, name: 'Brickwright Virtual SPIKE Prime (Classic)', rssi: -30}
                    });
                });
                return;
            }
            case 'connect':
                if (params.peripheralId !== SPIKE_PERIPHERAL_ID) {
                    return this._error(request, `no virtual peripheral ${params.peripheralId}`);
                }
                if (!this._ownsConnection() && (this.state.connected || classicOwners.has(this.hubState))) {
                    return this._error(request, 'the virtual SPIKE already has a connection');
                }
                classicOwners.set(this.hubState, this);
                this.state.connected = true;
                return this._result(request);
            case 'send': return this._sendCommand(request, params);
            case 'ping': return this._result(request, 42);
            case 'getVersion': return this._result(request, {protocol: '1.3'});
            default: return this._error(request, `Unknown virtual Classic method ${method}`, -32601);
            }
        } catch (error) {
            this._error(request, error?.message || String(error));
        }
    }

    _sendCommand (request, params) {
        if (!this._ownsConnection()) return this._error(request, 'not connected');
        const replies = [];
        this._replies = replies;
        try { this._receiveRfcomm(params); }
        finally { this._replies = null; }
        if (replies.length) deferClassicReply(() => {
            if (this._ownsConnection()) for (const reply of replies) this._json(reply);
        });
        this._result(request);
    }

    _receiveRfcomm (params) {
        if (params.encoding !== 'base64' || typeof params.message !== 'string') {
            throw new Error('virtual Classic transport requires base64 bytes');
        }
        const text = this._decoder.decode(decodeBase64(params.message), {stream: true});
        const encoder = new TextEncoder();
        for (const part of text.split(/([\r\n\x03])/)) {
            if (!this._ownsConnection()) return;
            if (part === '\x03') {
                this._input = '';
            } else if (part === '\r' || part === '\n') {
                const record = this._input.trim();
                this._input = '';
                if (record) this._handleRecord(record);
            } else if (part) {
                this._input += part;
                if (encoder.encode(this._input).length > CLASSIC_INPUT_MAX_BYTES) {
                    this._input = '';
                    this._decoder = new TextDecoder();
                    throw new RangeError('virtual Classic command buffer is too large');
                }
            }
        }
    }

    _sendRfcomm (text, deferred = false) {
        if (!this._ownsConnection() || this.readyState !== 1) return;
        const message = encodeBase64(new TextEncoder().encode(text));
        const frame = {jsonrpc: '2.0', method: 'didReceiveMessage', params: {message, encoding: 'base64'}};
        if (this._replies) this._replies.push(frame);
        else if (deferred) deferClassicReply(() => {
            if (this._ownsConnection()) this._json(frame);
        });
        else this._json(frame);
    }

    _handleRecord (record) {
        let command;
        try {
            command = JSON.parse(record);
        } catch (_) {
            this.state.lastPython = record;
            if (/print\(["']PYTHON_AVAILABLE["']\)/.test(record)) this._sendRfcomm('PYTHON_AVAILABLE\r\n');
            else this._translatePython(record);
            return;
        }
        if (!command || typeof command !== 'object' || Array.isArray(command)) return;
        this.state.lastCommand = command;
        if (command.m === 'trigger_current_state') {
            this.emitCurrentState();
            // A 2.x hub keeps streaming its port report once asked, as the BLE peripheral notifies on
            // every hub change (spike-prime-peripheral.js): report again whenever the hub state changes.
            this._unsubscribe ||= this.hubState.subscribe(() => { if (this.readyState === 1) this.emitCurrentState(); });
        }
        if (command.m === 'motor' && command.p) {
            const port = Number(command.p.port);
            if (Number.isInteger(port) && port >= 0 && port < 6) {
                this.hubState.setMotorSpeed(port, command.p.speed);
            }
        }
        // Motion verbs go through the hub's motor model. A SPIKE 2 hub answers
        // a motion request when the motion ENDS, which is what lets the Scratch
        // blocks that send one wait for it; this hub does the same.
        const motion = typeof command.m === 'string' ? applyScratchVerb(this.hubState, command.m, command.p || {}) : null;
        if (!motion && command.m === 'scratch.display_clear') {
            this.hubState.setDisplay(Array(25).fill(0));
        } else if (!motion && command.m === 'scratch.display_image' && command.p) {
            this.hubState.setDisplay(String(command.p.image || '').replaceAll(':', '').split('').map(Number));
        } else if (!motion && command.m === 'scratch.display_set_pixel' && command.p) {
            const pixels = [...this.state.display];
            const index = Number(command.p.y) * 5 + Number(command.p.x);
            if (index >= 0 && index < 25) pixels[index] = Number(command.p.brightness) || 0;
            this.hubState.setDisplay(pixels);
        }
        if (command.i === undefined) return;
        const reply = () => this._sendRfcomm(`${JSON.stringify({i: command.i, r: null})}\r\n`, true);
        if (motion && motion.done) motion.done.then(reply);
        else reply();
    }

    _translatePython (text) {
        return applyHubPython(this.hubState, text).recognised > 0;
    }

    emitCurrentState () {
        const ports = this.state.classicPorts.map(port => [port[0], [...port[1]]]);
        const payload = [...ports, [], [], [this.state.imu.yaw, this.state.imu.pitch, this.state.imu.roll]];
        this._sendRfcomm(`${JSON.stringify({m: 0, p: payload})}\r\n`);
    }

    close (stop = true) {
        if (this.readyState === 3) return;
        this.readyState = 3;
        if (this._unregisterTransport) { this._unregisterTransport(); this._unregisterTransport = null; }
        if (this._unsubscribe) { this._unsubscribe(); this._unsubscribe = null; }
        this._input = '';
        this._replies = null;
        try {
            if (this._ownsConnection()) {
                classicOwners.delete(this.hubState);
                this.state.connected = false;
                if (stop) this.hubState.stopAll();
            }
        } finally {
            this._emit('close', {code: 1000, wasClean: true});
        }
    }
}

/**
 * The SPIKE claim on Scratch Link BT sockets (inert unless the virtual SPIKE's simulation is on and
 * its firmware target is not official 3.x), and the one WebSocket wrapper that serves every claim.
 */
export default function installVirtualSpikeClassicScratchLink (hubState = new VirtualSpikeHubState(), options = {}) {
    if (typeof window === 'undefined' && !options.host) return 'unavailable';
    const host = options.host || window;
    if (host.__brickwrightVirtualSpikeClassicClaim) return 'already installed';
    const removeClaim = addClassicSocketClaim((url, socketHost) => (
        socketHost === host && hubState.data.simulationEnabled && hubState.data.firmwareTarget !== 'official-v3' ?
            new VirtualSpikeClassicSocket(url, {hubState}) : null), true);
    const unregister = () => {
        removeClaim();
        if (host.__brickwrightVirtualSpikeClassicClaim === unregister) delete host.__brickwrightVirtualSpikeClassicClaim;
    };
    host.__brickwrightVirtualSpikeClassicClaim = unregister;
    const result = installVirtualClassicScratchLink({host, NativeWebSocket: options.NativeWebSocket});
    if (result === 'unavailable') unregister();
    return result;
}
