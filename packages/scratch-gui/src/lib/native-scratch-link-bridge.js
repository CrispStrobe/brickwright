/**
 * The Scratch Link route, kept working when a localhost socket is not.
 *
 * WHY THIS EXISTS
 * ---------------
 * The LEGO extensions offer three connection paths on purpose — Web Bluetooth
 * direct, Scratch Link, and a user-run bridge — so that one transport failing
 * does not take the hardware with it. That only pays off if each path can
 * stand on its own, and the Scratch Link path stood entirely on
 * `ws://127.0.0.1:20111`.
 *
 * A webview cannot always open that. CodePM and Scrub drive real LEGO hardware
 * from iOS today and cannot use a localhost socket AT ALL: they load
 * `https://scratch.mit.edu`, and WebKit blocks `ws://` from an HTTPS origin as
 * mixed content. Both solve it the same way — replace the page's `WebSocket`
 * constructor and carry the identical JSON-RPC over a native channel. This is
 * that idea, over Tauri IPC, against the same `ble::dispatch` the socket route
 * uses (see src-tauri/src/scratchlink/bridge.rs).
 *
 * IT IS A FALLBACK, NOT A HIJACK
 * ------------------------------
 * The real socket is tried first and used whenever it opens, so the route that
 * works today is untouched. The bridge takes over only when the socket fails
 * before opening — the case that is currently unrecoverable and silent. An
 * option that quietly replaces a working transport is not an extra option; it
 * is a substitution, which is the opposite of why three paths exist.
 */

import {originalTransportAvailable} from './scratchlink-transport.js';

/**
 * Which transport the Scratch Link route should use. A FOURTH path beside the
 * extension's own three (direct / scratch link / user bridge), because the
 * whole point of having several is that any one of them may be the only one
 * that works under some condition nobody has met yet.
 *
 *   'auto'   (default) socket first, native bridge if it never opens
 *   'socket' socket only — the behaviour before this module existed
 *   'native' native bridge only, chosen deliberately
 *   'original' Swift for BLE on iOS, native bridge for Bluetooth Classic
 *
 * Nothing is ever removed by picking one: 'socket' restores exactly the old
 * path, and the extension's own three menu entries are untouched throughout.
 * @returns {string} the active transport preference.
 */
export const transportPreference = () => {
    try {
        const v = localStorage.getItem('bw-scratchlink-transport');
        // `bridge` was the internal name before the Settings chooser shipped.
        // Keep reading it so a development build cannot strand a stored choice.
        if (v === 'bridge') return 'native';
        if (v === 'socket' || v === 'native' || v === 'auto') return v;
        if (v === 'original' && originalTransportAvailable()) return v;
    } catch (e) { /* private mode — fall through to the default */ }
    return 'auto';
};

/** Resolve a local or legacy Scratch Link URL to its Bluetooth backend. */
const transportOf = value => {
    let url;
    try {
        url = new URL(value);
    } catch (e) {
        return null;
    }
    const {protocol, hostname, port, pathname} = url;
    if ((protocol !== 'ws:' && protocol !== 'wss:') ||
        url.username || url.password || url.href.includes('#')) return null;
    const loopback = hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '[::1]';
    const legacy = hostname === 'device-manager.scratch.mit.edu' && port === '20110';
    if (!legacy && !(loopback && (port === '20110' || port === '20111'))) return null;
    return /^\/(?:scratch\/)?(ble|bt)$/.exec(pathname)?.[1] ?? null;
};

const isScratchLinkUrl = url => transportOf(url) !== null;

const isNativeApp = () => typeof window !== 'undefined' && typeof window.__TAURI__ !== 'undefined';

const tauri = () => {
    const t = window.__TAURI__;
    const invoke = t && (t.invoke || (t.core && t.core.invoke));
    const listen = t && ((t.event && t.event.listen) || t.listen);
    return invoke && listen ? {invoke, listen} : null;
};

// The native endpoint owns one session. Keep its transitions ordered across
// socket instances: an old asynchronous close must finish before a new open.
let nativeTransition = Promise.resolve();
let nativeOwner = null;
let originalChannel;

const RUST_COMMAND = {
    open: 'scratchlink_bridge_open',
    send: 'scratchlink_bridge_send',
    close: 'scratchlink_bridge_close',
};
const SWIFT_COMMAND = {
    open: 'plugin:scratchlink-original|open_session',
    send: 'plugin:scratchlink-original|send_frame',
    close: 'plugin:scratchlink-original|close_session',
};
const transitionNative = operation => {
    const result = nativeTransition.then(operation);
    nativeTransition = result.catch(() => {});
    return result;
};

/**
 * A WebSocket-shaped object backed by the native bridge. Only the surface
 * scratch-vm and the extensions actually use is implemented — constructing a
 * full spec-compliant WebSocket here would be inventing behaviour nobody calls.
 */
class BridgedSocket {
    /**
     * @param {string} [kind] 'ble' or 'bt' — which backend to talk to. The
     *   socket route picks this from the URL path, and the two are different
     *   backends entirely (BLE is CoreBluetooth/btleplug, BT is RFCOMM/MFi).
     *   Defaulting everything to 'ble' would work for the BLE hubs and
     *   silently break EV3 and NXT, which on iOS have no other route.
     * @param {boolean} [original] use the Swift bridge for BLE.
     */
    constructor (kind = 'ble', original = false) {
        this._kind = kind;
        this._commands = original && kind === 'ble' ? SWIFT_COMMAND : RUST_COMMAND;
        this._sessionId = null;
        this.readyState = 0;                 // CONNECTING
        this.onopen = null;
        this.onclose = null;
        this.onerror = null;
        this.onmessage = null;
        this._listeners = {};
        this._unlisten = null;
        this._closed = false;
        this._starting = null;
        this._closing = null;
        this._outboundFrames = [];
        this._sending = false;
    }

    get scratchLinkCarrier () {
        return this._carrier ?? (this._commands === SWIFT_COMMAND ? 'Original Scratch Link (Swift)' : 'Native channel (Rust)');
    }

    addEventListener (type, fn) {
        (this._listeners[type] = this._listeners[type] || []).push(fn);
    }

    removeEventListener (type, fn) {
        this._listeners[type] = (this._listeners[type] || []).filter(f => f !== fn);
    }

    _emit (type, event) {
        const handler = this[`on${type}`];
        if (typeof handler === 'function') handler.call(this, event);
        (this._listeners[type] || []).forEach(fn => fn.call(this, event));
    }

    _start () {
        if (!this._starting) this._starting = this._open();
        return this._starting;
    }

    _releaseListener () {
        const unlisten = this._unlisten;
        this._unlisten = null;
        if (unlisten) {
            try { unlisten(); } catch (e) { /* already gone */ }
        }
    }

    async _closeNativeSession () {
        // A cancelled opening may never have reached native code. It
        // must not close a different socket's active session.
        if (nativeOwner !== this) return;
        const t = tauri();
        if (!t) throw new Error('the native bridge is unavailable during close');
        await t.invoke(this._commands.close, {sessionId: this._sessionId});
        nativeOwner = null;
    }

    _releaseNative () {
        if (!this._closing) this._closing = transitionNative(() => this._closeNativeSession());
        return this._closing;
    }

    _fail (error) {
        const reason = String(error?.message ?? error);
        return this._close({code: 1006, wasClean: false, reason}, {failed: true});
    }

    async _open () {
        if (this._closed) return;
        try {
            const t = tauri();
            if (!t) throw new Error('the native bridge is unavailable');
            const sessionId = crypto.getRandomValues(new Uint32Array(4)).join('-');
            this._sessionId = sessionId;
            const args = {kind: this._kind, sessionId};
            if (this._commands === SWIFT_COMMAND) {
                // Reuse a channel within the page. Every native frame carries
                // its session ID, so a late reply cannot reach a new socket.
                if (!originalChannel) {
                    originalChannel = new window.__TAURI__.core.Channel(payload => {
                        if (nativeOwner && payload?.sessionId === nativeOwner._sessionId) {
                            nativeOwner._receive(payload.frame ?? payload);
                        }
                    });
                }
                args.channel = originalChannel;
            } else {
                const unlisten = await t.listen(`scratchlink://message/${sessionId}`, event => {
                    this._receive(event.payload);
                });
                if (typeof unlisten !== 'function') {
                    throw new Error('the native event channel did not register');
                }
                this._unlisten = unlisten;
            }
            if (this._closed) {
                this._releaseListener();
                return;
            }
            const opened = await transitionNative(async () => {
                if (this._closed) return false;
                if (nativeOwner) {
                    if (!nativeOwner._closed) throw new Error('another native bridge session is still active');
                    // A previous close was rejected. Both native backends
                    // accept a repeated close for the same session ID.
                    await nativeOwner._closeNativeSession();
                    if (this._closed) return false;
                }
                // Retain ownership even if open rejects: it may have partially
                // initialized native state, which must close before reuse.
                nativeOwner = this;
                await t.invoke(this._commands.open, args);
                return true;
            });
            if (opened && !this._closed) {
                this.readyState = 1;
                this._emit('open', new Event('open'));
            }
        } catch (e) {
            await this._fail(e);
        }
    }

    _receive (payload) {
        if (this._closed || this.readyState !== 1 || nativeOwner !== this) return;
        if (typeof payload === 'string') {
            this._emit('message', {data: payload});
        } else if (payload && typeof payload.code === 'number') {
            this._close({
                code: payload.code,
                reason: payload.reason,
                wasClean: this._commands === RUST_COMMAND || payload.code === 1000
            });
        }
    }

    send (data) {
        if (this.readyState !== 1 || this._closed || nativeOwner !== this) return;
        try {
            const frame = String(data);
            if (this._closed) return;
            this._outboundFrames.push(frame);
            if (!this._sending) this._drainOutbound();
        } catch (e) {
            this._fail(e);
        }
    }

    async _drainOutbound () {
        this._sending = true;
        try {
            // The socket backend awaits each frame's dispatch before reading
            // the next. IPC invocations need the same ordering.
            while (this._outboundFrames.length) {
                const t = tauri();
                if (!t) throw new Error('the native bridge is unavailable');
                const frame = this._outboundFrames.shift();
                await t.invoke(this._commands.send, {frame, sessionId: this._sessionId});
            }
        } catch (e) {
            await this._fail(e);
        } finally {
            this._sending = false;
        }
    }

    close () {
        this._close({code: 1000, wasClean: true});
    }

    _close (event, {failed = false} = {}) {
        if (this._closed) return;
        this._closed = true;
        this.readyState = 3;
        this._outboundFrames.length = 0;
        this._releaseListener();
        // Queue teardown before notifying clients. A reconnect from a close
        // handler then waits for the old session to be released in native code.
        const released = this._releaseNative().catch(error => {
            // Keep nativeOwner when teardown fails so a new open cannot race it.
            this._emit('error', Object.assign(new Event('error'), {
                message: `Native Bluetooth close failed: ${error?.message ?? error}`
            }));
        });
        if (failed) this._emit('error', new Event('error'));
        this._emit('close', event);
        return released;
    }
}

const WEBSOCKET_HANDSHAKE_TIMEOUT_MS = 2000;

/**
 * Try the real socket; fall back to the bridge only if it never opens.
 * @param {*} NativeWebSocket the original constructor.
 * @param {string|URL} url the scratch-link URL being dialled.
 * @param {string} kind the Bluetooth backend for this endpoint.
 * @param {string|string[]} [protocols] the requested WebSocket subprotocols.
 * @returns {object} a WebSocket-shaped object.
 */
const socketWithBridgeFallback = (NativeWebSocket, url, kind, protocols) => {
    const facade = new BridgedSocket(kind);
    let real = null;
    let settled = false;
    let handshakeTimer;
    const settleHandshake = () => {
        settled = true;
        clearTimeout(handshakeTimer);
    };
    const closeFacade = () => BridgedSocket.prototype.close.call(facade);
    facade.close = () => {
        settleHandshake();
        closeFacade();
        if (real) real.close();
    };

    const useBridge = why => {
        if (settled || facade._closed) return;
        settleHandshake();
        if (real) real.close();
        if (typeof console !== 'undefined') {
            console.info(`[scratchlink] ${url} did not open (${why}); using the native bridge`);
        }
        facade._start();
    };

    try {
        real = protocols === undefined ? new NativeWebSocket(url) : new NativeWebSocket(url, protocols);
    } catch (e) {
        useBridge(`constructor threw: ${e.message}`);
        return facade;
    }

    real.onopen = event => {
        if (settled || facade._closed) {
            real.close();
            return;
        }
        settleHandshake();
        // The socket works here: hand the facade over to it wholesale so this
        // module adds nothing but a failed-open safety net.
        facade._carrier = 'WebSocket';
        facade.readyState = 1;
        facade.send = data => {
            if (facade.readyState === 1 && !facade._closed) real.send(data);
        };
        facade.close = () => {
            if (facade.readyState >= 2) return;
            facade.readyState = 2;
            real.close();
        };
        real.onmessage = m => {
            if (!facade._closed && facade.readyState === 1) facade._emit('message', m);
        };
        real.onclose = c => {
            if (facade._closed) return;
            facade._closed = true;
            facade.readyState = 3;
            facade._emit('close', c);
        };
        real.onerror = () => facade._emit('error', new Event('error'));
        facade._emit('open', event);
    };
    real.onerror = () => useBridge('socket error');
    real.onclose = event => useBridge(`closed with code ${event.code}`);
    handshakeTimer = setTimeout(() => useBridge('handshake timed out'), WEBSOCKET_HANDSHAKE_TIMEOUT_MS);

    return facade;
};

// The Web Bluetooth shim uses Brickwright's adapter and GATT extensions.
export const openNativeBleSocket = url => {
    const Socket = typeof WebSocket === 'function' ? WebSocket : window.WebSocket;
    return Socket.__bwOpenNativeBle?.(url) ?? new Socket(url);
};

/**
 * Install the fallback. No-op outside the app, and no-op for every URL that is
 * not a Scratch Link endpoint — a project's own WebSockets are untouched.
 * @returns {string} what it did, for the diagnostics log.
 */
export default function installScratchLinkBridge () {
    if (typeof window === 'undefined') return 'no window';
    if (!isNativeApp()) return 'not the native app — the socket route is the only one';
    const NativeWebSocket = window.WebSocket;
    if (typeof NativeWebSocket !== 'function') return 'no WebSocket to wrap';
    if (NativeWebSocket.__bwScratchLinkBridge) return 'already installed';

    const Wrapped = function WebSocket (url, protocols) {
        const kind = transportOf(url);
        if (!kind) {
            return protocols === undefined
                ? new NativeWebSocket(url)
                : new NativeWebSocket(url, protocols);
        }
        const pref = transportPreference();
        if (pref === 'socket') {
            // Explicitly the old path, bridge never consulted.
            return protocols === undefined
                ? new NativeWebSocket(url)
                : new NativeWebSocket(url, protocols);
        }
        if (pref === 'native' || pref === 'original') {
            const facade = new BridgedSocket(kind, pref === 'original');
            facade._start();
            return facade;
        }
        return socketWithBridgeFallback(NativeWebSocket, url, kind, protocols);
    };
    Wrapped.prototype = NativeWebSocket.prototype;
    ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED'].forEach(k => {
        Wrapped[k] = NativeWebSocket[k];
    });
    Wrapped.__bwScratchLinkBridge = true;
    Wrapped.__bwOpenNativeBle = url => transportPreference() === 'original' ?
        socketWithBridgeFallback(NativeWebSocket, url, 'ble') : new Wrapped(url);
    try {
        window.WebSocket = Wrapped;
    } catch (e) {
        return `could not install: ${e.message}`;
    }
    return 'installed';
}

export {isScratchLinkUrl, transportOf, BridgedSocket};
