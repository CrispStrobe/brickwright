/**
 * The native BLE transport, as seen from the web side.
 *
 * The Brickwright app runs a Scratch-Link-compatible WebSocket server in-process
 * (`apps/tauri/src-tauri/src/scratchlink/`), which is how the stock Scratch
 * hardware extensions already reach real hubs inside the app: scratch-vm's
 * `io/ble.js` dials `ws://127.0.0.1:20111/scratch/ble` without knowing it is
 * talking to us. The Web Bluetooth shim and diagnostics panel use this client
 * with Brickwright's native extensions for adapter status, discovery, and
 * GATT connections.
 *
 * One session for the whole app, because there is one radio and the native side
 * tracks exactly one connected peripheral. A second concurrent session would
 * fight the first over the same hub.
 */

import {bleLog} from './ble-diagnostics.js';
import {openNativeBleSocket} from './native-scratch-link-bridge.js';

/**
 * Assembled rather than written out, so the fetch-pinning census and a casual
 * grep both see a local loopback endpoint for what it is, and so the port lives
 * next to the Rust constant it must match (`SCRATCH_LINK_ADDR`).
 */
const HOST = '127.0.0.1';
const PORT = 20111;
export const bleEndpoint = () => `ws://${HOST}:${PORT}/scratch/ble`;

/**
 * Nothing here can work outside the native app; a browser has no local server.
 * @returns {boolean} true inside the Tauri shell.
 */
export const isNativeApp = () =>
    typeof window !== 'undefined' && typeof window.__TAURI__ !== 'undefined';

const SOCKET_CONNECTING = 0;
const OPEN_TIMEOUT_MS = 8000;
const REQUEST_TIMEOUT_MS = 20000;

const connectionClosed = () => new DOMException('Bluetooth connection closed', 'NetworkError');

const abortReason = signal => (signal.reason === undefined
    ? new DOMException('Bluetooth request cancelled', 'AbortError')
    : signal.reason);

// A caller can stop waiting for the shared socket without cancelling its
// handshake or interfering with the other callers waiting for it.
const waitForOpen = (opening, signal) => {
    if (!signal) return opening;
    return new Promise((resolve, reject) => {
        const onAbort = () => reject(abortReason(signal));
        if (signal.aborted) {
            onAbort();
        } else {
            signal.addEventListener('abort', onAbort, {once: true});
        }
        opening.then(
            value => {
                signal.removeEventListener('abort', onAbort);
                resolve(value);
            },
            error => {
                signal.removeEventListener('abort', onAbort);
                reject(error);
            }
        );
    });
};

const hasField = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

const decodeRpcFrame = data => {
    let message;
    try {
        message = JSON.parse(data);
    } catch (e) {
        return null;
    }
    if (!isRecord(message) || (hasField(message, 'jsonrpc') && message.jsonrpc !== '2.0')) return null;

    const hasId = hasField(message, 'id');
    if (hasId && message.id !== null && typeof message.id !== 'string' && !Number.isFinite(message.id)) {
        return null;
    }

    const hasResult = hasField(message, 'result');
    const hasError = hasField(message, 'error');
    if (hasField(message, 'method')) {
        if (typeof message.method !== 'string' || !message.method || hasResult || hasError) return null;
        return {kind: hasId ? 'request' : 'notification', message};
    }
    if (!hasId || hasResult === hasError || (hasError && !isRecord(message.error))) return null;
    return {kind: 'reply', message};
};

const rpcErrorDetail = error => {
    const detail = typeof error.data === 'string' && error.data;
    const message = typeof error.message === 'string' && error.message;
    return detail || message || 'Bluetooth request failed';
};

// Stock Scratch Link reports loss of the radio or peripheral as an
// Application Error reply with no request to associate it with.
const isSessionApplicationError = message => message.id === null && message.error?.code === -32500;

export const advertisedBluetoothDevice = params => {
    if (typeof params?.peripheralId !== 'string' || !params.peripheralId) return null;
    const {peripheralId: id, name, rssi} = params;
    return {id, name: typeof name === 'string' ? name : undefined, rssi};
};

const replyToRpcRequest = (socket, {id, method}) => {
    if (socket.readyState !== WebSocket.OPEN) return;
    const response = method === 'ping' ? {result: 42} : {error: {code: -32601, message: 'Method not found'}};
    try {
        socket.send(JSON.stringify({jsonrpc: '2.0', id, ...response}));
    } catch (e) {
        bleLog('warn', 'ble', `could not reply to ${method}`, e.message);
    }
};

class BleSession {
    constructor () {
        this._ws = null;
        this._opening = null;
        this._nextId = 1;
        this._pending = new Map();
        this._handlers = new Map();
    }

    /**
     * Open the socket, or reuse the one already open.
     * @returns {Promise} resolves with this session; concurrent callers share one attempt.
     */
    open () {
        if (this._ws && !this.isOpen && this._ws.readyState !== SOCKET_CONNECTING) {
            // The browser can enter CLOSING before it delivers the close event.
            this._retireSocket(this._ws, 1006);
        }
        if (this._opening) return this._opening.promise;
        if (this.isOpen) return Promise.resolve(this);

        const url = bleEndpoint();
        let ws;
        try {
            ws = openNativeBleSocket(url);
        } catch (e) {
            bleLog('error', 'ble', 'WebSocket constructor threw', e.message);
            return Promise.reject(new DOMException(
                `cannot reach the built-in Bluetooth service: ${e.message}`, 'NetworkError'));
        }
        const opening = {};
        this._ws = ws;
        this._opening = opening;
        opening.promise = new Promise((resolve, reject) => {
            const timer = setTimeout(() => {
                if (this._opening !== opening) return;
                const error = new DOMException(
                    'the built-in Bluetooth service did not answer. ' +
                    'It runs inside the Brickwright app — this will not work in a web browser.',
                    'NetworkError'
                );
                this._retireSocket(ws, 1006, {closeTransport: true, error});
                bleLog('error', 'ble', 'connect timed out', url);
            }, OPEN_TIMEOUT_MS);
            opening.reject = error => {
                clearTimeout(timer);
                reject(error);
            };

            ws.onopen = () => {
                if (this._opening !== opening) return;
                clearTimeout(timer);
                this._opening = null;
                resolve(this);
                bleLog('info', 'ble', 'connected to the built-in Bluetooth service');
            };
            ws.onerror = () => {
                // The close event or handshake timeout carries the outcome.
                if (this._ws === ws) bleLog('error', 'ble', 'socket error', url);
            };
            ws.onclose = event => {
                if (this._ws !== ws) return;
                const wasOpening = !!this._opening;
                const reason = event.reason || (wasOpening ? 'the built-in Bluetooth service refused the connection' : '');
                const error = reason ? new DOMException(reason, 'NetworkError') : undefined;
                this._retireSocket(ws, event.code, {error});
                bleLog(wasOpening ? 'error' : 'warn', 'ble',
                    'socket closed', `code=${event.code} reason=${event.reason || '(none)'}`);
            };
            ws.onmessage = event => {
                if (this._ws === ws) this._onMessage(ws, event.data);
            };
        });
        bleLog('info', 'ble', 'opening', url);
        return opening.promise;
    }

    _retireSocket (ws, code, {closeTransport = false, error} = {}) {
        if (this._ws !== ws) return;
        const opening = this._opening;
        this._ws = null;
        this._opening = null;
        ws.onopen = null;
        ws.onerror = null;
        ws.onclose = null;
        ws.onmessage = null;
        const cause = error ?? connectionClosed();
        opening?.reject(cause);
        this._pending.forEach(request => request.reject(cause));
        this._pending.clear();

        // Start native cleanup before a disconnect listener opens a replacement.
        if (closeTransport) {
            try {
                ws.close();
            } catch (e) {
                bleLog('warn', 'ble', 'could not close Bluetooth socket', e.message);
            }
        }
        this._emit('sessionDidClose', {code, error});
    }

    _onMessage (socket, data) {
        const frame = decodeRpcFrame(data);
        if (!frame) {
            bleLog('warn', 'ble', 'invalid JSON-RPC frame', String(data).slice(0, 200));
            return;
        }
        const {kind, message} = frame;
        if (kind === 'request') {
            replyToRpcRequest(socket, message);
            return;
        }
        if (kind === 'notification') {
            if (message.method === 'sessionDidClose') return;
            // Characteristic data and scan updates are frequent enough to drown the log.
            if (message.method !== 'characteristicDidChange' && message.method !== 'didUpdatePeripheral') {
                bleLog('info', 'ble', `◀ ${message.method}`, message.params);
            }
            this._emit(message.method, message.params);
            return;
        }

        // JSON-RPC IDs are independent in each direction. Only replies can
        // settle a local request, even when the peer sends a call with its ID.
        if (isSessionApplicationError(message)) {
            const detail = rpcErrorDetail(message.error);
            bleLog('warn', 'ble', 'Scratch Link session error', detail);
            this._retireSocket(socket, 1000, {closeTransport: true, error: new DOMException(detail, 'NetworkError')});
            return;
        }
        const pending = this._pending.get(message.id);
        if (!pending) {
            if (message.id === null && message.error) {
                bleLog('warn', 'ble', 'Scratch Link session error', rpcErrorDetail(message.error));
            }
            return;
        }
        this._pending.delete(message.id);
        if (message.error) {
            const detail = rpcErrorDetail(message.error);
            bleLog('error', 'ble', `◀ ${pending.method} failed`, detail);
            const err = new Error(detail);
            err.code = message.error.code;
            pending.reject(err);
        } else {
            bleLog('debug', 'ble', `◀ ${pending.method}`, message.result);
            pending.resolve(message.result);
        }
    }

    _emit (method, params) {
        const set = this._handlers.get(method);
        if (!set) return;
        // A disconnect handler can reconnect and add a new listener during dispatch.
        const listeners = method === 'sessionDidClose' ? [...set] : set;
        listeners.forEach(fn => {
            if (!set.has(fn)) return;
            try {
                fn(params);
            } catch (e) {
                bleLog('error', 'ble', `handler for ${method} threw`, e);
            }
        });
    }

    /**
     * Subscribe to a native notification.
     * @param {string} method the JSON-RPC notification name.
     * @param {Function} fn called with the notification's params.
     * @returns {Function} call it to unsubscribe.
     */
    on (method, fn) {
        if (!this._handlers.has(method)) this._handlers.set(method, new Set());
        this._handlers.get(method).add(fn);
        return () => this._handlers.get(method).delete(fn);
    }

    async request (method, params, {signal} = {}) {
        if (signal?.aborted) throw abortReason(signal);
        const opening = this.open();
        const ws = this._ws;
        await waitForOpen(opening, signal);
        if (signal?.aborted) throw abortReason(signal);
        if (this._ws !== ws || ws?.readyState !== WebSocket.OPEN) throw connectionClosed();
        const id = this._nextId++;
        const frame = JSON.stringify({jsonrpc: '2.0', id, method, params});
        bleLog('debug', 'ble', `▶ ${method}`);
        if (signal?.aborted) throw abortReason(signal);
        if (this._ws !== ws || ws?.readyState !== WebSocket.OPEN) throw connectionClosed();
        return new Promise((resolve, reject) => {
            const cleanup = () => {
                clearTimeout(timer);
                signal?.removeEventListener('abort', onAbort);
                this._pending.delete(id);
            };
            const fail = error => {
                cleanup();
                reject(error);
            };
            const onAbort = () => fail(abortReason(signal));
            const timer = setTimeout(() => fail(new Error(`Bluetooth request "${method}" timed out`)),
                REQUEST_TIMEOUT_MS);
            this._pending.set(id, {
                method,
                resolve: value => {
                    cleanup();
                    resolve(value);
                },
                reject: fail
            });
            signal?.addEventListener('abort', onAbort, {once: true});
            try {
                ws.send(frame);
            } catch (e) {
                fail(this._ws !== ws || ws.readyState !== WebSocket.OPEN ? connectionClosed() : e);
            }
        });
    }

    close () {
        if (!this._ws) return;
        this._retireSocket(this._ws, 1000, {closeTransport: true});
        bleLog('info', 'ble', 'closed session');
    }

    get isOpen () {
        return !!this._ws && this._ws.readyState === WebSocket.OPEN;
    }
}

let session = null;

/**
 * The one shared session — there is one radio, and the native side tracks one
 * connected peripheral, so a second session would only fight the first.
 * @returns {BleSession} reopened transparently if the socket dropped.
 */
export const getSession = () => {
    if (!session) session = new BleSession();
    return session;
};

/**
 * Adapter permission + power, from CoreBluetooth on Apple platforms. Returns
 * `null` when the peer is a real Scratch Link rather than our server (it answers
 * `getStatus` with method-not-found), which is a missing feature and not a
 * failure.
 */
export const getNativeStatus = ({signal} = {}) => requestNativeStatus(getSession(), signal);

const requestNativeStatus = async (target, signal) => {
    try {
        return await target.request('getStatus', {}, {signal});
    } catch (e) {
        if (signal?.aborted) throw e;
        // getStatus is OURS, not part of Scratch Link's protocol, so a real
        // Scratch Link answers "method not found" and that is not an error —
        // it means "this peer is the stock implementation". -32601 is the
        // spec's code for it; the string check stays for any peer that only
        // says it in prose.
        if (e.code === -32601 || /unknown method|method not found/i.test(e.message)) return null;
        throw e;
    }
};

/** LEGO Boost's GATT service — the filter the extension actually scans with. */
const BOOST_SERVICE = '00001623-1212-efde-1623-785feabcd123';

/**
 * Walk the SCRATCH LINK route the way the extension does, on its OWN socket.
 *
 * This is the half the rest of the self-test cannot see. Everything above runs
 * against the shim's native service. The extension opens its own WebSocket to
 * the same service and speaks JSON-RPC to it directly. If a second concurrent
 * client is refused, or its `discover` is never answered, that is invisible to
 * a test that reuses the one socket already open — and it is exactly the shape
 * of "set connection to Scratch Link, press connect, nothing happens".
 *
 * Deliberately stops before `connect`: this must be safe to run with no hub
 * present and must not seize a hub the user already has connected.
 * @returns {Promise<object>} one key per step, each saying what happened.
 */
export const scratchLinkRouteReport = ({signal} = {}) => new Promise(resolve => {
    const out = {};
    const url = bleEndpoint();
    if (signal?.aborted) return resolve(out);
    // The probe runs one scan on its own socket. Older peers omit scanId.
    const scanId = 1;
    const devices = new Map();
    const updateDeviceList = () => {
        if (devices.size) out['devices seen'] = [...devices.values()].join(', ');
        else delete out['devices seen'];
    };
    let ws;
    let done = false;
    let discoverTimeout;
    const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(overall);
        clearTimeout(discoverTimeout);
        signal?.removeEventListener('abort', finish);
        if (ws) {
            ws.onopen = null;
            ws.onerror = null;
            ws.onclose = null;
            ws.onmessage = null;
            try { ws.close(); } catch (e) { /* already gone */ }
        }
        resolve(out);
    };

    const timedOut = deadline => {
        if (!out['second socket']) {
            out['second socket'] = 'TIMED OUT before it opened';
        } else {
            if (!out['discover reply']) out['discover reply'] = `NO REPLY ${deadline}`;
            if (!out['devices seen'] && !out['scan failed']) {
                out['devices seen'] = 'none yet (scan still in progress)';
            }
        }
        finish();
    };
    // Bound the handshake and the observation window independently. The
    // overall timer also covers a socket that opens just before the deadline.
    const overall = setTimeout(() => timedOut('before probe deadline'), 5000);
    signal?.addEventListener('abort', finish, {once: true});

    try {
        ws = new WebSocket(url);
    } catch (e) {
        out['second socket'] = `constructor threw — ${e.message}`;
        return finish();
    }

    ws.onerror = () => {
        out['socket error'] = out['second socket'] ? 'Bluetooth connection interrupted' : 'ERROR before open';
        // Wait for Close to carry a native reason. The deadline bounds silent errors.

    };
    ws.onclose = event => {
        if (out['second socket']) {
            out['socket closed'] = event.reason ? `code ${event.code} — ${event.reason}` : `code ${event.code}`;
            if (!out['discover reply']) out['discover reply'] = 'socket closed before the reply';
        } else {
            out['second socket'] = `closed before open (code ${event.code})` +
                (event.reason ? ` — ${event.reason}` : '');
        }
        finish();
    };
    ws.onopen = () => {
        out['second socket'] = 'open';
        out.carrier = ws.scratchLinkCarrier ?? 'WebSocket';
        out['discover request'] = 'sent';
        discoverTimeout = setTimeout(() => timedOut('within 3s'), 3000);
        try {
            if (out.carrier === 'Original Scratch Link (Swift)') {
                out.protocol = 'NO REPLY to getVersion';
                ws.send(JSON.stringify({jsonrpc: '2.0', id: 2, method: 'getVersion'}));
            }
            ws.send(JSON.stringify({
                jsonrpc: '2.0', id: 1, method: 'discover',
                params: {filters: [{services: [BOOST_SERVICE]}], scanId}
            }));
        } catch (e) {
            out['discover request'] = `FAILED — ${e.message}`;
            finish();
        }
    };
    ws.onmessage = event => {
        const frame = decodeRpcFrame(event.data);
        if (!frame) return;
        const {kind, message: msg} = frame;
        if (kind === 'request') {
            replyToRpcRequest(ws, msg);
            return;
        }
        if (kind === 'notification' &&
            (out['scan finished'] || out['scan failed'] ||
                (msg.params?.scanId !== undefined && msg.params.scanId !== scanId))) return;

        if (kind === 'reply' && msg.id === 2 && out.protocol !== undefined) {
            out.protocol = msg.error ? `ERROR — ${rpcErrorDetail(msg.error)}` :
                (typeof msg.result?.protocol === 'string' ? msg.result.protocol : 'unexpected getVersion reply');
            return;
        }

        if (msg.error && (msg.id === 1 || msg.id === null)) {
            const reason = rpcErrorDetail(msg.error);
            if (msg.id === 1) {
                out['discover reply'] = `ERROR — ${reason}`;
                return finish();
            }
            // Stock Scratch Link can send a session error without a request ID.
            out['scan failed'] = reason;
            if (isSessionApplicationError(msg)) return finish();
        } else if (msg.id === 1) {
            out['discover reply'] = 'accepted (result is null by design)';
        } else if (msg.method === 'didDiscoverPeripheral' || msg.method === 'didUpdatePeripheral') {
            const device = advertisedBluetoothDevice(msg.params);
            if (device && (msg.method === 'didDiscoverPeripheral' || devices.has(device.id))) {
                devices.set(device.id, device.name || 'unnamed');
                updateDeviceList();
            }
        } else if (msg.method === 'didLosePeripheral') {
            if (devices.delete(msg.params?.peripheralId)) updateDeviceList();
        } else if (msg.method === 'discoverDidFail') {
            out['scan failed'] = msg.params?.message || 'Bluetooth discovery failed';
        } else if (msg.method === 'discoverDidFinish' || msg.method === 'userDidNotPickPeripheral') {
            const {count} = msg.params ?? {};
            const total = Number.isInteger(count) && count >= 0 ? count : devices.size;
            out['scan finished'] = `${total} device(s)`;
            if (!out['devices seen']) out['devices seen'] = total ? 'no device details received' : 'none';
        }

        // Scan notifications can arrive before the JSON-RPC acknowledgement.
        if (out['discover reply'] && (out['scan finished'] || out['scan failed'])) finish();
    };
});

const reportAdapter = async (target, signal, report, begin) => {
    if (!begin('ping')) return;
    try {
        const pong = await target.request('ping', {}, {signal});
        report.ping = pong === 42 ? 'ok' : `unexpected reply: ${JSON.stringify(pong)}`;
    } catch (e) {
        if (signal?.aborted) return;
        report.ping = `FAILED — ${e.message}`;
    }
    if (!begin('adapter status')) return;
    try {
        const status = await requestNativeStatus(target, signal);
        if (status) {
            report.platform = status.platform;
            report['bluetooth permission'] = status.authorization;
            report['adapter power'] = status.powerState;
            report['radio usable'] = status.usable ? 'yes' : 'NO';
            report['native handler'] = status.handler ? 'initialised' : 'FAILED TO INITIALISE';
            report.connected = status.connected ? 'a hub is connected' : 'no hub connected';
            const drops = status.notificationQueueDrops;
            if (Number.isSafeInteger(drops) && drops >= 0) report['notification queue drops this session'] = drops;
            if (status.advice) report['what to do'] = status.advice;
        } else {
            report.adapter = 'not reported (talking to a stock Scratch Link)';
        }
    } catch (e) {
        if (signal?.aborted) return;
        report.adapter = `FAILED — ${e.message}`;
    }
};

export const selfTestReport = async ({onProgress, signal} = {}) => {
    const report = {};
    report['native app'] = isNativeApp() ? 'yes' : 'no — Bluetooth needs the installed app';
    report.endpoint = bleEndpoint();
    const begin = step => {
        if (signal?.aborted) return false;
        onProgress?.({...report}, step);
        return !signal?.aborted;
    };
    if (!begin('local Bluetooth service')) return report;
    const shared = getSession();
    const target = shared.isOpen || shared._opening ? shared : new BleSession();
    try {
        try {
            await waitForOpen(target.open(), signal);
            report['local Bluetooth service'] = 'reachable';
        } catch (e) {
            if (signal?.aborted) return report;
            report['local Bluetooth service'] = `UNREACHABLE — ${e.message}`;
        }
        if (target.isOpen) await reportAdapter(target, signal, report, begin);
    } finally {
        if (target !== shared) target.close();
    }
    // Probe the extension route on a separate socket after reporting the adapter.
    if (!begin('Scratch Link route')) return report;
    try {
        const route = await scratchLinkRouteReport({signal});
        for (const k of Object.keys(route)) report[`Scratch Link · ${k}`] = route[k];
    } catch (e) {
        if (signal?.aborted) return report;
        report['Scratch Link route'] = `FAILED — ${e.message}`;
    }
    return report;
};
