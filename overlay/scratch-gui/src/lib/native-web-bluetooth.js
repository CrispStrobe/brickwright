/**
 * `navigator.bluetooth` for the native app.
 *
 * THE DEFECT THIS CLOSES
 * ----------------------
 * The LEGO extensions (Boost, WeDo 2.0, Powered Up, SPIKE BLE) default to a
 * connection type called "ble", which is `navigator.bluetooth.requestDevice`.
 * No webview Brickwright ships on has Web Bluetooth: WKWebView (iOS, macOS) has
 * never implemented it, WebKitGTK does not, and WebView2 keeps it behind a flag.
 * So the default path threw `undefined is not an object` inside the extension's
 * own try/catch, which logged to a console nobody can see on a phone — and the
 * block simply did nothing. It was never an iOS entitlement problem; the app's
 * Info.plist has carried NSBluetoothAlwaysUsageDescription and the CoreBluetooth
 * framework all along.
 *
 * THE FIX
 * -------
 * Implement the slice of Web Bluetooth those extensions actually use, on top of
 * the app's in-process Scratch-Link server (`native-ble.js`), which already
 * drives real CoreBluetooth/BlueZ/WinRT radios. Every gallery extension written
 * against Web Bluetooth then works in the app too, without being rewritten.
 *
 * WHAT IS NOT IMPLEMENTED, AND WHY THAT IS SAFE
 * ---------------------------------------------
 * Descriptors, `watchAdvertisements`, and multiple simultaneous peripherals.
 * The native side tracks exactly one connected peripheral, which is what a
 * single-hub teaching app needs; the unimplemented calls reject with a clear
 * message rather than returning something plausible and wrong.
 *
 * This installs ONLY when Web Bluetooth is genuinely absent and we are inside
 * the app — a real implementation is always preferred, and a browser has no
 * local server to talk to.
 */

import {bleLog} from './ble-diagnostics.js';
import {advertisedBluetoothDevice, getSession, getNativeStatus, isNativeApp} from './native-ble.js';

/* ------------------------------------------------------------------ uuids */

// Common Web Bluetooth assigned names. Use a numeric or full UUID for entries
// outside these tables. Some names (such as current_time) exist in both tables.
const SERVICE_NAMES = {
    generic_access: 0x1800,
    generic_attribute: 0x1801,
    current_time: 0x1805,
    health_thermometer: 0x1809,
    device_information: 0x180a,
    heart_rate: 0x180d,
    battery_service: 0x180f,
    cycling_speed_and_cadence: 0x1816,
    environmental_sensing: 0x181a,
    // Brickwright alias for the vendor-specific Nordic UART service.
    nordic_uart: '6e400001-b5a3-f393-e0a9-e50e24dcca9e'
};

const CHARACTERISTIC_NAMES = {
    'gap.device_name': 0x2a00,
    'gap.appearance': 0x2a01,
    'gatt.service_changed': 0x2a05,
    battery_level: 0x2a19,
    temperature_measurement: 0x2a1c,
    system_id: 0x2a23,
    model_number_string: 0x2a24,
    serial_number_string: 0x2a25,
    firmware_revision_string: 0x2a26,
    hardware_revision_string: 0x2a27,
    software_revision_string: 0x2a28,
    manufacturer_name_string: 0x2a29,
    current_time: 0x2a2b,
    heart_rate_measurement: 0x2a37,
    body_sensor_location: 0x2a38,
    heart_rate_control_point: 0x2a39,
    csc_measurement: 0x2a5b,
    csc_feature: 0x2a5c,
    sensor_location: 0x2a5d,
    elevation: 0x2a6c,
    pressure: 0x2a6d,
    temperature: 0x2a6e,
    humidity: 0x2a6f
};

const BASE_UUID_SUFFIX = '-0000-1000-8000-00805f9b34fb';
const FULL_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_GATT_VALUE_BYTES = 512;
const MAX_PENDING_NOTIFICATIONS = 32;

const resolveUuid = (value, names) => {
    if (typeof value === 'number') {
        if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
            throw new TypeError(`Bluetooth UUID must be a 32-bit unsigned integer: ${value}`);
        }
        return `${value.toString(16).padStart(8, '0')}${BASE_UUID_SUFFIX}`;
    }
    if (typeof value !== 'string') throw new TypeError(`not a UUID: ${value}`);
    const lower = value.toLowerCase();
    if (FULL_UUID.test(lower)) return lower;
    if (/^(0x)?[0-9a-f]{1,8}$/.test(lower)) {
        return resolveUuid(parseInt(lower.replace(/^0x/, ''), 16), names);
    }
    if (Object.prototype.hasOwnProperty.call(names, lower)) return resolveUuid(names[lower], names);
    throw new TypeError(`unrecognised Bluetooth UUID: ${value}`);
};

export const canonicalUuid = value => resolveUuid(value, SERVICE_NAMES);
const characteristicUuid = value => resolveUuid(value, CHARACTERISTIC_NAMES);

const toDataView = value => {
    if (value instanceof DataView) return value;
    if (ArrayBuffer.isView(value)) return new DataView(value.buffer, value.byteOffset, value.byteLength);
    if (value instanceof ArrayBuffer) return new DataView(value);
    throw new TypeError('value must be an ArrayBuffer or a typed array');
};

const toBase64 = view => {
    const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
};

const fromBase64 = b64 => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new DataView(bytes.buffer);
};

/* ------------------------------------------------------------------ i18n */

/**
 * Our own strings, the way every other component of ours does it: a per-module
 * table with an English fallback. This one cannot use redux connect — it is a
 * navigator shim, not a React tree — so it reads the same store the rest of the
 * non-React libs read, and falls back to the browser's own language when the
 * store is not up yet (the chooser can open before the GUI has mounted).
 */
const L10N = {
    de: {
        title: 'Bluetooth-Gerät auswählen',
        searching: 'Suche läuft…',
        tap: 'Tippe auf ein Gerät, um zu verbinden.',
        cancel: 'Abbrechen',
        unnamed: 'Gerät ohne Namen',
        finished: 'Suche beendet. Tippe auf ein Gerät, um zu verbinden.',
        none: 'Keine Bluetooth-Geräte gefunden. Prüfe, ob der Hub eingeschaltet und in der Nähe ist.',
        scanFailed: 'Der Bluetooth-Scan konnte nicht gestartet werden.',
        adapterUnavailable: 'Der Bluetooth-Dienst konnte den Adapter nicht initialisieren.',
        bluetoothUnavailable: 'Bluetooth ist auf diesem Gerät nicht verfügbar.',
        stockConnectionActive: 'Trenne das Bluetooth-Gerät, bevor du mit Scratch Link erneut suchst.',
        stockScanActive: 'Schließe die Bluetooth-Geräteauswahl, bevor du eine Verbindung herstellst.',
        stockSelectionExpired: 'Wähle das Gerät erneut aus, um eine Verbindung mit Scratch Link herzustellen.',
        busy: 'Ein Bluetooth-Gerät wird bereits ausgewählt.',
        disconnected: 'Die Bluetooth-Verbindung wurde getrennt.',
        selectionExpired: 'Die Bluetooth-Sitzung wurde beendet. Wähle das Gerät erneut aus.',
        selectionBeingForgotten: 'Das Bluetooth-Gerät wird gerade aus der Auswahl entfernt.',
        connectCancelled: 'Der Bluetooth-Verbindungsaufbau wurde abgebrochen.',
        selectionUnavailable: 'Das ausgewählte Bluetooth-Gerät ist nicht mehr verfügbar.',
        retryingSelection: 'Das Gerät ist nicht mehr verfügbar. Erneute Suche…'
    }
};

const EN = {
    title: 'Choose a Bluetooth device',
    searching: 'Searching…',
    tap: 'Tap a device to connect.',
    cancel: 'Cancel',
    unnamed: 'Unnamed device',
    finished: 'Search finished. Tap a device to connect.',
    none: 'No Bluetooth devices found. Make sure the hub is switched on and nearby.',
    scanFailed: 'The Bluetooth scan could not start.',
    adapterUnavailable: 'The Bluetooth service could not initialize the adapter.',
    bluetoothUnavailable: 'Bluetooth is unavailable on this device.',
    stockConnectionActive: 'Disconnect the Bluetooth device before scanning again with Scratch Link.',
    stockScanActive: 'Close the Bluetooth device chooser before connecting.',
    stockSelectionExpired: 'Select the device again before connecting with Scratch Link.',
    busy: 'A Bluetooth device chooser is already open.',
    disconnected: 'The Bluetooth connection closed.',
    selectionExpired: 'The Bluetooth session ended. Select the device again.',
    selectionBeingForgotten: 'The Bluetooth device is being forgotten.',
    connectCancelled: 'The Bluetooth connection attempt was cancelled.',
    selectionUnavailable: 'The selected Bluetooth device is no longer available.',
    retryingSelection: 'That device is no longer available. Searching again…'
};

const currentLocale = () => {
    try {
        const l = window.__brickwrightStore.getState().locales.locale;
        if (l) return String(l);
    } catch (e) { /* store not mounted yet — fall through */ }
    try {
        return String(navigator.language || '');
    } catch (e) {
        return '';
    }
};

/**
 * @param {string} key one of the keys in EN.
 * @returns {string} the translation, or the English original.
 */
const tx = key => {
    const table = L10N[currentLocale().slice(0, 2).toLowerCase()];
    return (table && table[key]) || EN[key];
};

/* ----------------------------------------------------------------- picker */

const el = (tag, style, text) => {
    const node = document.createElement(tag);
    if (style) node.setAttribute('style', style);
    if (typeof text === 'string') node.textContent = text;
    return node;
};

/**
 * The chooser a browser would draw itself. Returns a handle: `promise` settles
 * with the chosen device, and `add`/`setStatus`/`fail` are driven by the caller
 * from the native scan notifications.
 *
 * Cancelling rejects with a `NotFoundError` named exactly as a real browser
 * names it — extension code branches on that, so the shape matters more than
 * the styling does.
 * @param {object} options `onCancel` is called when the user dismisses it.
 * @returns {object} the handle described above.
 */
const chooseDevice = ({onCancel}) => {
    const overlay = el('div', 'position:fixed;inset:0;z-index:2147483500;background:rgba(12,16,22,.72);' +
        'display:flex;align-items:center;justify-content:center;' +
        'font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;' +
        'padding:env(safe-area-inset-top) 16px env(safe-area-inset-bottom) 16px;');
    const card = el('div', 'background:#fff;color:#1b2129;border-radius:14px;width:min(420px,100%);' +
        'max-height:min(70vh,560px);display:flex;flex-direction:column;overflow:hidden;' +
        'box-shadow:0 18px 48px rgba(0,0,0,.35);');
    const statusLine = el('div', 'padding:0 18px 10px;color:#5a6673;font-size:13px;', tx('searching'));
    const list = el('div', 'flex:1 1 auto;overflow:auto;border-top:1px solid #e6eaee;' +
        '-webkit-overflow-scrolling:touch;');
    const footer = el('div', 'padding:12px 18px;display:flex;gap:10px;justify-content:flex-end;' +
        'border-top:1px solid #e6eaee;');
    const cancel = el('button', 'background:#e9edf1;border:0;border-radius:8px;padding:9px 16px;min-height:44px;' +
        'font:inherit;cursor:pointer;', tx('cancel'));

    const title = el('h2', 'margin:0;padding:16px 18px 8px;font-size:16px;font-weight:600;', tx('title'));
    title.id = 'brickwright-bluetooth-chooser-title';
    statusLine.id = 'brickwright-bluetooth-chooser-status';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', title.id);
    card.setAttribute('aria-describedby', statusLine.id);
    statusLine.setAttribute('role', 'status');
    cancel.setAttribute('type', 'button');

    card.appendChild(title);
    card.appendChild(statusLine);
    card.appendChild(list);
    footer.appendChild(cancel);
    card.appendChild(footer);
    overlay.appendChild(card);

    const previousFocus = document.activeElement;
    const background = new Set();
    const disableBackground = () => {
        if (!overlay.isConnected) return;
        for (const element of document.body.children) {
            if (element === overlay || element.hasAttribute('inert')) continue;
            element.setAttribute('inert', '');
            background.add(element);
        }
    };
    document.body.appendChild(overlay);
    disableBackground();
    const observer = typeof MutationObserver === 'function' ? new MutationObserver(disableBackground) : null;
    observer?.observe(document.body, {childList: true});

    let settle = null;
    let settled = false;
    let noRowsMessage = null;
    const seen = new Map();

    const finish = fn => {
        if (settled) return;
        settled = true;
        document.removeEventListener('keydown', onKeyDown, {capture: true});
        document.removeEventListener('focusin', onFocusIn, {capture: true});
        observer?.disconnect();
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
        background.forEach(element => element.removeAttribute('inert'));
        if (previousFocus?.isConnected && previousFocus !== document.body) {
            previousFocus.focus?.({preventScroll: true});
        }
        fn();
    };

    const promise = new Promise((resolve, reject) => {
        settle = {resolve, reject};
    });

    const cancelSelection = () => finish(() => {
        onCancel();
        const err = new Error('User cancelled the requestDevice() chooser.');
        err.name = 'NotFoundError';
        settle.reject(err);
    });

    const rejectEmptyChooser = () => finish(() => {
        settle.reject(new DOMException(noRowsMessage, 'NotFoundError'));
    });

    const endScan = (message, emptyMessage = message) => {
        if (settled || noRowsMessage !== null) return;
        noRowsMessage = emptyMessage;
        if (seen.size) statusLine.textContent = message;
        else rejectEmptyChooser();
    };

    const onKeyDown = event => {
        // The modal owns the keyboard while it is open. Leave native button activation intact.
        event.stopPropagation();
        if (event.key === 'Escape' || event.key === 'Esc') {
            event.preventDefault();
            cancelSelection();
        } else if (event.key === 'Tab') {
            event.preventDefault();
            const buttons = [...list.children, cancel];
            const current = buttons.indexOf(document.activeElement);
            const direction = event.shiftKey ? -1 : 1;
            const start = current < 0 && event.shiftKey ? 0 : current;
            buttons[(start + direction + buttons.length) % buttons.length].focus();
        }
    };

    const onFocusIn = event => {
        if (!overlay.contains(event.target)) cancel.focus();
    };

    cancel.addEventListener('click', cancelSelection);
    document.addEventListener('keydown', onKeyDown, {capture: true});
    document.addEventListener('focusin', onFocusIn, {capture: true});
    cancel.focus();

    return {
        promise,
        add (device) {
            if (settled || noRowsMessage !== null) return;
            if (seen.has(device.id)) {
                this.update(device);
                return;
            }
            statusLine.textContent = tx('tap');
            const button = el('button', 'display:block;width:100%;text-align:left;background:none;' +
                'border:0;border-bottom:1px solid #f0f3f6;padding:13px 18px;font:inherit;cursor:pointer;outline-offset:-3px;');
            const name = el('div', 'font-weight:600;');
            const signal = el('div', 'color:#6b7785;font-size:12px;');
            const row = {button, name, signal, device};
            button.setAttribute('type', 'button');
            button.appendChild(name);
            button.appendChild(signal);
            button.addEventListener('click', () => {
                if (seen.get(device.id) === row) finish(() => settle.resolve(row.device));
            });
            seen.set(device.id, row);
            this.update(device);
            list.appendChild(button);
        },
        update (device) {
            const row = seen.get(device.id);
            if (settled || !row) return;
            row.device = device;
            const name = device.name || tx('unnamed');
            if (row.name.textContent !== name) row.name.textContent = name;
            const {rssi} = device;
            const hasSignal = Number.isFinite(rssi) && rssi !== 0 && rssi !== 127;
            row.signal.textContent = hasSignal ? `${device.id} · ${rssi} dBm` : device.id;
        },
        remove (id) {
            const row = seen.get(id);
            if (settled || !row) return;
            const hadFocus = document.activeElement === row.button;
            const position = Array.from(list.children).indexOf(row.button);
            seen.delete(id);
            list.removeChild(row.button);
            if (hadFocus) (list.children[position] || list.children[position - 1] || cancel).focus();
            if (seen.size === 0) {
                if (noRowsMessage !== null) rejectEmptyChooser();
                else this.setStatus(tx('searching'));
            }
        },
        setStatus (text) {
            if (!settled) statusLine.textContent = text;
        },
        fail: endScan,
        complete () {
            endScan(tx('finished'), tx('none'));
        },
        /**
         * Take the chooser down without anyone having chosen. Used when the
         * CALLER is unwinding — a failed scan leaves this dialog on screen with
         * a promise nobody is awaiting, so it has to be closed from outside.
         */
        dismiss (message, name = 'NotFoundError') {
            finish(() => {
                const err = new Error(message || 'The Bluetooth chooser was dismissed.');
                err.name = name;
                settle.reject(err);
            });
        }
    };
};

/* -------------------------------------------------------------- GATT tree */

// blec serializes its characteristic flags as a numeric GATT bitmask.
// The extended-properties flag alone does not describe the descriptor's bits.
const GATT_PROPERTY_BITS = {
    broadcast: 0x01,
    read: 0x02,
    writeWithoutResponse: 0x04,
    write: 0x08,
    notify: 0x10,
    indicate: 0x20,
    authenticatedSignedWrites: 0x40,
    reliableWrite: 0,
    writableAuxiliaries: 0
};

const propertiesForCharacteristic = properties => {
    const reported = properties ?? {read: true, write: true, writeWithoutResponse: true, notify: true};
    return Object.fromEntries(Object.entries(GATT_PROPERTY_BITS).map(([name, bit]) => [
        name,
        typeof reported === 'number' ? Boolean(reported & bit) : reported[name] === true
    ]));
};

const isUnsupportedMethod = error => (
    error.code === -32601 || /unknown method|method not found/i.test(error.message)
);

// Stock Scratch Link sends only the value. One subscription per socket
// gives that value an unambiguous characteristic.
const unqualifiedSubscriptions = new WeakMap();

const defineEventHandler = (prototype, type) => {
    const handlers = new WeakMap();
    Object.defineProperty(prototype, `on${type}`, {
        configurable: true,
        enumerable: true,
        get () {
            return handlers.get(this)?.callback ?? null;
        },
        set (callback) {
            const handler = handlers.get(this);
            if (typeof callback !== 'function') {
                if (handler) this.removeEventListener(type, handler.listener);
                handlers.delete(this);
            } else if (handler) {
                handler.callback = callback;
            } else {
                const entry = {callback, listener: event => entry.callback.call(this, event)};
                handlers.set(this, entry);
                this.addEventListener(type, entry.listener);
            }
        }
    });
};

class BluetoothRemoteGATTCharacteristic extends EventTarget {
    constructor (service, uuid, properties) {
        super();
        this.service = service;
        this.uuid = uuid;
        this.value = null;
        this.properties = propertiesForCharacteristic(properties);
        this._subscription = null;
        this._notificationChange = null;
        this._pendingNotificationStops = 0;
    }

    async readValue () {
        this.service._requireConnection();
        if (!this.properties.read) {
            throw new DOMException('This Bluetooth characteristic does not support reads.', 'NotSupportedError');
        }
        const result = await this.service._request('read', {
            serviceId: this.service.uuid,
            characteristicId: this.uuid,
            encoding: 'base64'
        });
        this.service._requireConnection();
        if (typeof result?.message !== 'string') {
            throw new TypeError('Bluetooth read reply is missing a message.');
        }
        let value;
        if (result.encoding === 'base64') {
            value = fromBase64(result.message);
        } else if (result.encoding === undefined || result.encoding === null) {
            // Scratch Link represents an untagged value as UTF-8 text.
            value = toDataView(new TextEncoder().encode(result.message));
        } else {
            throw new TypeError(`Unsupported Bluetooth read encoding: ${result.encoding}`);
        }
        this._publishValue(value);
        return value;
    }

    _publishValue (value) {
        this.value = value;
        this.dispatchEvent(new Event('characteristicvaluechanged', {bubbles: true}));
    }

    writeValue (value) {
        // Scratch Link chooses a supported mode when withResponse is omitted.
        return this._writeValue(value);
    }

    writeValueWithoutResponse (value) {
        return this._writeValue(value, false);
    }

    writeValueWithResponse (value) {
        return this._writeValue(value, true);
    }

    async _writeValue (value, withResponse) {
        const view = toDataView(value);
        if (view.byteLength > MAX_GATT_VALUE_BYTES) {
            throw new DOMException('A Bluetooth characteristic value cannot exceed 512 bytes.',
                'InvalidModificationError');
        }
        this.service._requireConnection();
        const canWriteWithResponse = withResponse !== false && this.properties.write;
        const canWriteWithoutResponse = withResponse !== true && this.properties.writeWithoutResponse;
        if (!canWriteWithResponse && !canWriteWithoutResponse) {
            throw new DOMException('This Bluetooth characteristic does not support the requested write mode.',
                'NotSupportedError');
        }
        const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength).slice();
        await this.service._request('write', {
            serviceId: this.service.uuid,
            characteristicId: this.uuid,
            message: toBase64(bytes),
            encoding: 'base64',
            withResponse
        });
        this.service._requireConnection();
        this.value = new DataView(bytes.buffer);
    }

    startNotifications () {
        return this._changeNotifications(true);
    }

    stopNotifications () {
        return this._changeNotifications(false);
    }

    _changeNotifications (enabled) {
        const previous = this._notificationChange;
        if (previous?.enabled === enabled) return previous.result;

        const change = {enabled};
        if (!enabled) this._pendingNotificationStops++;
        const ready = previous ? previous.result.catch(() => {}) : Promise.resolve();
        // Keep start and stop RPCs ordered even when callers do not await
        // each step. Share consecutive requests for the same state.
        change.result = ready.then(() => (
            enabled ? this._startNotifications() : this._stopNotifications()
        )).finally(() => {
            if (!enabled) this._pendingNotificationStops--;
            if (this._notificationChange === change) this._notificationChange = null;
        });
        this._notificationChange = change;
        return change.result;
    }

    async _startNotifications () {
        const connection = this.service._requireConnection();
        if (!this.properties.notify && !this.properties.indicate) {
            throw new DOMException('This Bluetooth characteristic does not support notifications or indications.',
                'NotSupportedError');
        }
        if (this._subscription) {
            this._subscription.deliver = true;
            return this;
        }

        const {session, unqualifiedNotifications} = connection;
        if (unqualifiedNotifications && unqualifiedSubscriptions.has(session)) {
            throw new DOMException('Stock Scratch Link supports one unqualified notification subscription at a time.',
                'NotSupportedError');
        }
        const subscription = {deliver: true, canStop: true, pendingValues: []};
        const canDeliver = () => this._subscription === subscription &&
            subscription.deliver && !this._pendingNotificationStops;
        const off = session.on('characteristicDidChange', params => {
            if (!canDeliver()) return;
            if (typeof params?.message !== 'string') return;
            if (params.encoding != null && params.encoding !== 'base64') return;
            let value;
            try {
                const unqualified = params.characteristicId === undefined && params.serviceId === undefined;
                if (!unqualified || unqualifiedSubscriptions.get(session) !== subscription) {
                    if (characteristicUuid(params.characteristicId) !== this.uuid) return;
                    if (params.serviceId != null && canonicalUuid(params.serviceId) !== this.service.uuid) return;
                }
                // Older Scratch Link peers can omit the encoding tag on notifications.
                value = fromBase64(params.message);
            } catch {
                return;
            }
            if (value.byteLength > MAX_GATT_VALUE_BYTES) return;
            const pending = subscription.pendingValues;
            if (pending) {
                if (pending.length === MAX_PENDING_NOTIFICATIONS) pending.shift();
                pending.push(value);
            } else {
                this._publishValue(value);
            }
        });
        subscription.discardPending = () => {
            clearTimeout(subscription.deliveryTimer);
            subscription.pendingValues = null;
        };
        subscription.unsubscribe = () => {
            subscription.discardPending();
            off();
            if (unqualifiedSubscriptions.get(session) === subscription) unqualifiedSubscriptions.delete(session);
            connection.notifications.delete(subscription.unsubscribe);
            if (this._subscription === subscription) this._subscription = null;
        };
        this._subscription = subscription;
        if (unqualifiedNotifications) unqualifiedSubscriptions.set(session, subscription);
        connection.notifications.add(subscription.unsubscribe);
        try {
            await this.service._request('startNotifications', {
                serviceId: this.service.uuid,
                characteristicId: this.uuid
            });
            this.service._requireConnection();
        } catch (e) {
            subscription.unsubscribe();
            throw e;
        }
        if (subscription.pendingValues.length) {
            // Let callers attach their handlers after startNotifications resolves.
            subscription.deliveryTimer = setTimeout(() => {
                const pending = subscription.pendingValues;
                subscription.discardPending();
                for (const value of pending) {
                    if (!canDeliver()) break;
                    this._publishValue(value);
                }
            }, 0);
        } else {
            subscription.discardPending();
        }
        bleLog('info', 'ble', 'notifications started', this.uuid);
        return this;
    }

    async _stopNotifications () {
        const subscription = this._subscription;
        if (!subscription) return this;
        subscription.deliver = false;
        subscription.discardPending();
        if (!subscription.canStop) return this;
        try {
            await this.service._request('stopNotifications', {
                serviceId: this.service.uuid,
                characteristicId: this.uuid
            });
            subscription.unsubscribe();
        } catch (e) {
            if (this._subscription !== subscription) return this;
            if (!isUnsupportedMethod(e)) throw e;
            // Keep the native subscription when an older peer lacks stop.
            // A later start can resume it without registering another callback.
            subscription.canStop = false;
        }
        return this;
    }

}

defineEventHandler(BluetoothRemoteGATTCharacteristic.prototype, 'characteristicvaluechanged');

class BluetoothRemoteGATTService {
    constructor (server, connection, uuid, characteristics) {
        this.device = server.device;
        this.uuid = uuid;
        this.isPrimary = true;
        this._server = server;
        this._connection = connection;
        // Populated from `getServices` when enumeration was possible; otherwise
        // characteristics are created on demand, which is all the LEGO
        // extensions ever need (they know their UUIDs).
        this._known = characteristics || null;
        this._cache = new Map();
    }

    _requireConnection () {
        return this._server._requireConnection(this._connection);
    }

    _request (method, params) {
        const {session, abort} = this._requireConnection();
        return session.request(method, params, {signal: abort.signal});
    }

    // eslint-disable-next-line require-await -- the API it stands in for returns a promise
    async getCharacteristic (uuid) {
        this._requireConnection();
        const canonical = characteristicUuid(uuid);
        if (this._cache.has(canonical)) return this._cache.get(canonical);
        let properties = null;
        if (this._known) {
            const match = this._known.find(c => c.uuid === canonical);
            if (!match) {
                throw new DOMException(`No characteristic ${canonical} on service ${this.uuid}.`, 'NotFoundError');
            }
            properties = match.properties;
        }
        const characteristic = new BluetoothRemoteGATTCharacteristic(this, canonical, properties);
        this._cache.set(canonical, characteristic);
        return characteristic;
    }

    async getCharacteristics (uuid) {
        this._requireConnection();
        if (!this._known) {
            throw new DOMException('Characteristic enumeration is unavailable on this transport.', 'NotSupportedError');
        }
        const requested = uuid === undefined ? this._known.map(c => c.uuid) : [uuid];
        const characteristics = await Promise.all(requested.map(id => this.getCharacteristic(id)));
        this._requireConnection();
        return characteristics;
    }

}

const selectedDevices = new Map();
const selectionActions = new Map();
const stockConnections = new Set();
let stockScanInProgress = false;
let stockSelection = null;

// Keep native grants and the device list in the same order when a chooser
// confirms a device while a forget request for that device is pending.
const runSelectionAction = (id, action) => {
    const previous = selectionActions.get(id);
    const ready = previous ? previous.catch(() => {}) : Promise.resolve();
    const result = ready.then(action);
    selectionActions.set(id, result);
    const clear = () => {
        if (selectionActions.get(id) === result) selectionActions.delete(id);
    };
    result.then(clear, clear);
    return result;
};

const supportsSessionSelections = status => (
    status?.sessionSelections === true && status.stopDiscovery === true
);

let nextDisconnectToken = 0;

class BluetoothRemoteGATTServer {
    constructor (device, status) {
        const capabilities = status ?? {};
        this.device = device;
        this._usesStockScratchLink = status === null;
        this._canDisconnect = capabilities.gattDisconnect === true;
        this._watchDisconnect = capabilities.gattDisconnectNotification === true;
        this._canCancelConnect = capabilities.cancelGattConnect === true;
        this._requiresSelection = supportsSessionSelections(capabilities);
        this._reportsServiceGrants = capabilities.gattServiceGrants === true;
        this._disconnecting = null;
        this.connected = false;
        this._connection = null;
        this._cache = new Map();
    }

    connect () {
        if (this.device._forgetting) {
            return Promise.reject(new DOMException(tx('selectionBeingForgotten'), 'NetworkError'));
        }
        if (this._usesStockScratchLink && stockScanInProgress) {
            return Promise.reject(new DOMException(tx('stockScanActive'), 'InvalidStateError'));
        }
        if (this._disconnecting) return this._disconnecting.then(() => this.connect());
        const session = getSession();
        if (this._usesStockScratchLink && (!session.isOpen || stockSelection !== this.device)) {
            return Promise.reject(new DOMException(tx('stockSelectionExpired'), 'NetworkError'));
        }
        if (this._requiresSelection && (!session.isOpen || selectedDevices.get(this.device.id) !== this.device)) {
            return Promise.reject(new DOMException(tx('selectionExpired'), 'NetworkError'));
        }
        if (this._connection) return this._connection.ready;
        const disconnectToken = this._watchDisconnect ? ++nextDisconnectToken : undefined;
        const connection = {
            session,
            disconnectToken,
            unqualifiedNotifications: this._usesStockScratchLink,
            notifications: new Set(),
            abort: new AbortController()
        };
        this._connection = connection;
        if (this._usesStockScratchLink) stockConnections.add(connection);
        // Start opening the transport before subscribing. Opening can retire
        // a previous socket and emit its close event synchronously.
        const request = session.request('connect', {peripheralId: this.device.id, disconnectToken}, {
            signal: connection.abort.signal
        });
        connection.offClose = session.on('sessionDidClose', ({error}) => this._markDisconnected(connection, error));
        if (disconnectToken !== undefined) {
            connection.offDrop = session.on('peripheralDidDisconnect', params => {
                if (params?.peripheralId === this.device.id &&
                    Array.isArray(params.disconnectTokens) && params.disconnectTokens.includes(disconnectToken)) {
                    this._markDisconnected(connection);
                }
            });
        }
        connection.ready = request.then(() => {
            this._requireConnection(connection);
            this.connected = true;
            bleLog('info', 'ble', 'connected to', `${this.device.name} (${this.device.id})`);
            return this;
        }).catch(error => {
            const reason = connection.abort.signal.reason;
            this._markDisconnected(connection);
            throw reason?.name === 'AbortError' ? reason : error;
        });
        return connection.ready;
    }

    _requireConnection (connection = this.connected ? this._connection : null) {
        if (!connection || this._connection !== connection || !connection.session.isOpen) {
            const reason = connection?.abort.signal.reason;
            if (reason?.name === 'NetworkError') throw reason;
            throw new DOMException('Bluetooth GATT connection closed', 'NetworkError');
        }
        return connection;
    }

    _markDisconnected (connection, reason) {
        if (this._connection !== connection) return;
        const wasConnected = this.connected;
        this._connection = null;
        this.connected = false;
        stockConnections.delete(connection);
        this._cache.clear();
        connection.offClose();
        connection.offDrop?.();
        connection.notifications.forEach(unsubscribe => unsubscribe());
        connection.abort.abort(reason ?? new DOMException('Bluetooth GATT connection closed', 'NetworkError'));
        if (wasConnected) this.device.dispatchEvent(new Event('gattserverdisconnected'));
    }

    disconnect () {
        const connection = this._connection;
        if (!connection) return;
        const {session} = connection;
        const cancellation = this.connected ? undefined : new DOMException(tx('connectCancelled'), 'AbortError');
        const disconnectToken = cancellation ? connection.disconnectToken : undefined;
        const canRelease = this._canDisconnect && session.isOpen &&
            (!cancellation || (this._canCancelConnect && disconnectToken !== undefined));
        if (!canRelease) {
            if (cancellation) connection.abort.abort(cancellation);
            session.close();
            this._markDisconnected(connection);
            return;
        }

        const release = new AbortController();
        const offClose = session.on('sessionDidClose', () => release.abort());
        this._disconnecting = session.request('disconnect', {peripheralId: this.device.id, disconnectToken}, {
            signal: release.signal
        }).catch(error => {
            if (release.signal.aborted) return;
            bleLog('warn', 'ble', 'could not release Bluetooth peripheral', error.message);
            session.close();
        }).finally(() => {
            offClose();
            this._disconnecting = null;
        });
        this._markDisconnected(connection, cancellation);
    }

    _invalidateServiceEnumeration () {
        if (this._connection) this._connection.enumeration = null;
    }

    _enumerate (connection) {
        if (!connection.enumeration) {
            const enumeration = this._readServices(connection).catch(error => {
                if (connection.enumeration === enumeration) connection.enumeration = null;
                throw error;
            });
            connection.enumeration = enumeration;
        }
        return connection.enumeration;
    }

    async _readServices (connection) {
        let raw;
        try {
            raw = await connection.session.request('getServices', {
                peripheralId: this.device.id,
                includeAllowedServices: this._reportsServiceGrants ? true : undefined
            }, {signal: connection.abort.signal});
        } catch (e) {
            this._requireConnection(connection);
            if (!isUnsupportedMethod(e)) throw e;
            bleLog('warn', 'ble', 'service enumeration unavailable', e.message);
            // Older peers can still use named lookups with known UUIDs.
            return null;
        }
        this._requireConnection(connection);
        const {services, allowedServices} = this._reportsServiceGrants ? (raw ?? {}) : {services: raw};
        if (!Array.isArray(services)) throw new TypeError('Bluetooth service discovery did not return a list.');
        if (this._reportsServiceGrants && !Array.isArray(allowedServices)) {
            throw new TypeError('Bluetooth service discovery did not return its service grants.');
        }
        const entries = services.map(service => {
            if (typeof service === 'string') {
                return {uuid: canonicalUuid(service), characteristics: null};
            }
            const characteristics = service?.characteristics ?? null;
            if (characteristics !== null && !Array.isArray(characteristics)) {
                throw new TypeError('Bluetooth characteristic discovery did not return a list.');
            }
            return {
                uuid: canonicalUuid(service?.uuid),
                characteristics: characteristics?.map(({uuid, properties}) => ({
                    uuid: characteristicUuid(uuid),
                    properties
                })) ?? null
            };
        });
        return {
            services: entries,
            allowedServices: allowedServices ? new Set(allowedServices.map(canonicalUuid)) : null
        };
    }

    async getPrimaryService (uuid) {
        const connection = this._requireConnection();
        const canonical = canonicalUuid(uuid);
        if (this._cache.has(canonical)) return this._cache.get(canonical);
        const discovery = await this._enumerate(connection);
        this._requireConnection(connection);
        if (this._cache.has(canonical)) return this._cache.get(canonical);
        if (discovery?.allowedServices && !discovery.allowedServices.has(canonical)) {
            throw new DOMException(`Access to Bluetooth service ${canonical} was not granted.`, 'SecurityError');
        }
        const match = discovery?.services.find(service => service.uuid === canonical);
        if (discovery && !match) {
            throw new DOMException(
                `No service ${canonical} on ${this.device.name || this.device.id}.`, 'NotFoundError');
        }
        const service = new BluetoothRemoteGATTService(
            this, connection, canonical, match ? match.characteristics : null);
        this._cache.set(canonical, service);
        return service;
    }

    async getPrimaryServices (uuid) {
        const connection = this._requireConnection();
        const filter = uuid === undefined ? null : canonicalUuid(uuid);
        const discovery = await this._enumerate(connection);
        this._requireConnection(connection);
        if (!discovery) {
            throw new DOMException('Service enumeration is unavailable on this transport.', 'NotSupportedError');
        }
        const requested = filter === null ? discovery.services.map(service => service.uuid) : [filter];
        const matches = await Promise.all(requested.map(id => this.getPrimaryService(id)));
        this._requireConnection(connection);
        return matches;
    }

}

class BluetoothDevice extends EventTarget {
    constructor (id, name, capabilities) {
        super();
        this.id = id;
        this.name = name;
        this.gatt = new BluetoothRemoteGATTServer(this, capabilities);
        if (supportsSessionSelections(capabilities) && capabilities.forgetDevice === true) {
            this.forget = () => {
                if (!this._forgetting) {
                    this._forgetting = runSelectionAction(this.id, () => this._forgetSelection()).finally(() => {
                        this._forgetting = null;
                    });
                }
                return this._forgetting;
            };
        }
    }

    async _forgetSelection () {
        const session = getSession();
        if (!session.isOpen || selectedDevices.get(this.id) !== this) return;
        try {
            await session.request('forgetDevice', {peripheralId: this.id});
        } catch (error) {
            if (selectedDevices.get(this.id) !== this) return;
            throw error;
        }
        if (selectedDevices.get(this.id) !== this) return;
        selectedDevices.delete(this.id);
        const connection = this.gatt._connection;
        if (connection) this.gatt._markDisconnected(connection);
    }
}

defineEventHandler(BluetoothDevice.prototype, 'gattserverdisconnected');

/* ---------------------------------------------------------------- install */

const matchesFilters = (device, filters) => {
    if (!filters || filters.length === 0) return true;
    return filters.some(f => {
        // `services` is already enforced natively by the scan filter; only the
        // name predicates need checking here.
        if (f.name !== undefined && (!device.name || device.name !== f.name)) return false;
        if (f.namePrefix && String(device.name || '').indexOf(f.namePrefix) !== 0) return false;
        return true;
    });
};

const bytesForFilter = value => {
    const view = toDataView(value);
    return Array.from(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
};

const advertisementPattern = (dataPrefix, mask) => {
    const prefix = dataPrefix === undefined ? [] : bytesForFilter(dataPrefix);
    if (dataPrefix !== undefined && !prefix.length) {
        throw new TypeError('An advertisement data prefix must contain at least one byte.');
    }
    const maskBytes = mask === undefined ? undefined : bytesForFilter(mask);
    if (maskBytes && (dataPrefix === undefined || maskBytes.length !== prefix.length)) {
        throw new TypeError('An advertisement data mask requires a prefix of the same length.');
    }
    return {dataPrefix: prefix, mask: maskBytes};
};

const manufacturerFilters = entries => {
    if (entries === undefined) return undefined;
    if (!Array.isArray(entries) || !entries.length) {
        throw new TypeError('manufacturerData must contain at least one filter.');
    }

    const filters = {};
    for (const {companyIdentifier, dataPrefix, mask} of entries) {
        if (!Number.isInteger(companyIdentifier) || companyIdentifier < 0 || companyIdentifier > 0xffff) {
            throw new TypeError('companyIdentifier must be a 16-bit unsigned integer.');
        }
        if (Object.prototype.hasOwnProperty.call(filters, companyIdentifier)) {
            throw new TypeError('A manufacturer can appear only once in each Bluetooth filter.');
        }
        filters[companyIdentifier] = advertisementPattern(dataPrefix, mask);
    }
    return filters;
};

const serviceDataFilters = entries => {
    if (entries === undefined) return undefined;
    if (!Array.isArray(entries) || !entries.length) {
        throw new TypeError('serviceData must contain at least one filter.');
    }

    const filters = {};
    for (const {service, dataPrefix, mask} of entries) {
        const uuid = canonicalUuid(service);
        if (Object.prototype.hasOwnProperty.call(filters, uuid)) {
            throw new TypeError('A service can appear only once in each Bluetooth service data filter.');
        }
        filters[uuid] = advertisementPattern(dataPrefix, mask);
    }
    return filters;
};

const unsupportedScanFilter = option =>
    new DOMException(`${option} is unavailable on the native Bluetooth transport.`, 'NotSupportedError');

const scanFilterName = (value, field) => {
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || new TextEncoder().encode(value).length > 248) {
        throw new TypeError(`${field} must be a string of at most 248 UTF-8 bytes.`);
    }
    if (field === 'namePrefix' && !value) throw new TypeError('namePrefix must be nonempty.');
    return value;
};

const scanServiceList = (value, field) => {
    if (value === undefined) return undefined;
    if (!Array.isArray(value)) throw new TypeError(`${field} must be an array of Bluetooth UUIDs.`);
    if (field === 'services' && !value.length) throw new TypeError('services must contain at least one UUID.');
    return Array.from(value, canonicalUuid);
};

const normalizeScanFilter = ({name, namePrefix, services, manufacturerData, serviceData}) => {
    const filter = {
        name: scanFilterName(name, 'name'),
        namePrefix: scanFilterName(namePrefix, 'namePrefix'),
        services: scanServiceList(services, 'services'),
        manufacturerData: manufacturerFilters(manufacturerData),
        serviceData: serviceDataFilters(serviceData)
    };
    if (Object.values(filter).every(value => value === undefined)) {
        throw new TypeError('Each Bluetooth filter must specify what to match.');
    }
    return filter;
};

const SELECTION_UNAVAILABLE = -32001;
const DISCOVERY_WINDOW_MS = 15000;
const NATIVE_DISCOVERY_GRACE_MS = 3000;

class SelectionUnavailableError extends Error {
    constructor () {
        super(tx('selectionUnavailable'));
        this.name = 'NotFoundError';
    }
}

const normalizeDeviceOptions = options => {
    const acceptAllDevices = options.acceptAllDevices === true;
    if (acceptAllDevices && options.filters !== undefined) {
        throw new TypeError('Choose either filters or acceptAllDevices.');
    }
    if (!acceptAllDevices && (!Array.isArray(options.filters) || !options.filters.length)) {
        throw new TypeError('Provide Bluetooth filters or set acceptAllDevices.');
    }
    const exclusions = options.exclusionFilters;
    if (exclusions !== undefined && (acceptAllDevices || !Array.isArray(exclusions) || !exclusions.length)) {
        throw new TypeError('Provide nonempty exclusionFilters together with inclusion filters.');
    }
    const exclusionFilters = exclusions === undefined ? undefined : Array.from(exclusions, normalizeScanFilter);
    const filters = acceptAllDevices ? [] : Array.from(options.filters, normalizeScanFilter);
    const optionalServices = scanServiceList(options.optionalServices, 'optionalServices') ?? [];
    return {filters, exclusionFilters, optionalServices, acceptAllDevices};
};

const findDevice = async ({filters, exclusionFilters, optionalServices, acceptAllDevices}, scanId, retrying = false) => {
    bleLog('info', 'ble', 'requestDevice', JSON.stringify({filters, exclusionFilters, optionalServices, acceptAllDevices}));

    // Ask the radio's state BEFORE scanning. On Apple platforms a scan issued
    // against a central that is not powered on is a silent no-op, so without
    // this the only symptom is an empty chooser — which reads as "no hub here"
    // when the real answer is "Bluetooth is off" or "permission denied".
    const status = await getNativeStatus();
    const stock = status === null;
    if (stock && acceptAllDevices) {
        throw new DOMException('Stock Scratch Link requires at least one discovery filter. Supply filters instead of acceptAllDevices.',
            'NotSupportedError');
    }
    if (stock && filters.some(filter => Object.keys(filter.manufacturerData ?? {}).length > 1)) {
        throw new DOMException('Stock Scratch Link supports one manufacturer identifier per filter.',
            'NotSupportedError');
    }
    const usesServiceData = filters.some(f => f.serviceData) || exclusionFilters?.some(f => f.serviceData);
    if (usesServiceData && status?.scanFilters?.serviceData !== true) {
        throw unsupportedScanFilter('serviceData');
    }
    if (exclusionFilters && status?.scanFilters?.exclusionFilters !== true) {
        throw unsupportedScanFilter('exclusionFilters');
    }
    if (status?.usable === false || status?.handler === false) {
        const advice = status.usable === false && status.advice;
        const fallback = status.handler === false ? tx('adapterUnavailable') : tx('bluetoothUnavailable');
        const err = new DOMException(advice || fallback, 'NotFoundError');
        bleLog('error', 'ble', 'refusing to scan', err.message);
        throw err;
    }
    // Stock discover replaces connection state on the same socket, and
    // closing that socket is the only way to cancel an abandoned scan.
    if (stock && stockConnections.size) {
        throw new DOMException(tx('stockConnectionActive'), 'InvalidStateError');
    }

    const session = getSession();
    const picker = chooseDevice({
        onCancel: () => bleLog('info', 'ble', 'chooser cancelled')
    });
    if (retrying) picker.setStatus(tx('retryingSelection'));
    // Stop waiting if the peer omits completion. Give the built-in adapter's
    // 15-second scan time to start and deliver its terminal notification.
    const discoveryDeadline = setTimeout(() => picker.complete(),
        DISCOVERY_WINDOW_MS + (stock ? 0 : NATIVE_DISCOVERY_GRACE_MS));
    // Stock Scratch Link leaves scanId out. Brickwright echoes it so a late
    // notification from a cancelled scan cannot reach the replacement chooser.
    const forThisScan = params => params?.scanId === undefined || params.scanId === scanId;
    const offDiscover = session.on('didDiscoverPeripheral', params => {
        if (!forThisScan(params)) return;
        const device = advertisedBluetoothDevice(params);
        if (device && matchesFilters(device, filters)) picker.add(device);
    });
    const offUpdate = session.on('didUpdatePeripheral', params => {
        if (params?.scanId !== scanId) return;
        const device = advertisedBluetoothDevice(params);
        if (!device) return;
        if (matchesFilters(device, filters)) picker.update(device);
        else picker.remove(device.id);
    });
    const offLost = session.on('didLosePeripheral', params => {
        if (params?.scanId === scanId) picker.remove(params.peripheralId);
    });
    const offFail = session.on('discoverDidFail', params => {
        if (!forThisScan(params)) return;
        clearTimeout(discoveryDeadline);
        picker.fail(params?.message || tx('scanFailed'));
    });
    const finishScan = params => {
        if (!forThisScan(params)) return;
        clearTimeout(discoveryDeadline);
        picker.complete();
    };
    const offDone = session.on('discoverDidFinish', finishScan);
    const offTimeout = session.on('userDidNotPickPeripheral', finishScan);
    let sessionCloseError;
    const offClose = session.on('sessionDidClose', ({error}) => {
        sessionCloseError ??= error ?? new DOMException(tx('disconnected'), 'NetworkError');
        picker.dismiss(sessionCloseError.message, 'NetworkError');
    });

    const scan = new AbortController();
    const canStopDiscovery = status?.stopDiscovery === true;
    let selectionConfirmed = false;
    if (stock) {
        stockSelection = null;
        stockScanInProgress = true;
    }
    try {
        // Wait for the reply before returning a device, while letting Cancel
        // reject immediately even if the native peer has not replied yet.
        const [chosen] = await Promise.all([
            picker.promise,
            session.request('discover', {
                filters, exclusionFilters, optionalServices, acceptAllDevices, scanId
            }, {signal: scan.signal})
        ]);
        const confirmSelection = async () => {
            if (canStopDiscovery && !sessionCloseError && session.isOpen) {
                try {
                    await session.request('stopDiscovery', {scanId, peripheralId: chosen.id}, {signal: scan.signal});
                } catch (error) {
                    if (error.code === SELECTION_UNAVAILABLE ||
                        (error.code === -32000 && error.message === `invalid peripheralId: ${chosen.id}`)) {
                        throw new SelectionUnavailableError();
                    }
                    throw error;
                }
            }
            if (sessionCloseError) throw sessionCloseError;
            if (!session.isOpen) {
                throw new DOMException(tx('disconnected'), 'NetworkError');
            }
            selectionConfirmed = true;
            bleLog('info', 'ble', 'chose', `${chosen.name} (${chosen.id})`);
            if (!supportsSessionSelections(status)) {
                const device = new BluetoothDevice(chosen.id, chosen.name, status);
                if (stock) stockSelection = device;
                return device;
            }
            const existing = selectedDevices.get(chosen.id);
            if (existing) {
                existing.name = chosen.name;
                existing.gatt._invalidateServiceEnumeration();
                return existing;
            }
            const device = new BluetoothDevice(chosen.id, chosen.name, status);
            selectedDevices.set(chosen.id, device);
            return device;
        };
        return await (supportsSessionSelections(status) ?
            runSelectionAction(chosen.id, confirmSelection) : confirmSelection());
    } finally {
        clearTimeout(discoveryDeadline);
        scan.abort();
        offDiscover();
        offUpdate();
        offLost();
        offFail();
        offDone();
        offTimeout();
        offClose();
        picker.dismiss(tx('scanFailed'));
        if (stock) stockScanInProgress = false;
        if (!selectionConfirmed && !sessionCloseError && session.isOpen) {
            if (stock) {
                session.close();
            } else if (canStopDiscovery) {
                session.request('stopDiscovery', {scanId}).catch(error => {
                    bleLog('debug', 'ble', 'could not stop Bluetooth discovery', error.message);
                });
            }
        }
    }
};

let nextScanId = 0;
let choosingDevice = false;

const requestDevice = async (options = {}) => {
    if (choosingDevice) {
        const err = new Error(tx('busy'));
        err.name = 'InvalidStateError';
        throw err;
    }
    choosingDevice = true;
    try {
        const scanOptions = normalizeDeviceOptions(options);
        return await findDevice(scanOptions, ++nextScanId).catch(error => {
            if (!(error instanceof SelectionUnavailableError)) throw error;
            return findDevice(scanOptions, ++nextScanId, true);
        });
    } finally {
        choosingDevice = false;
    }
};

const getAvailability = async () => {
    try {
        const status = await getNativeStatus();
        // A powered-off adapter still provides Bluetooth support. Keep the
        // stock Scratch Link fallback when the peer has no getStatus method.
        return status?.handler !== false &&
            status?.powerState !== 'unsupported' && status?.powerState !== 'unauthorized' &&
            status?.authorization !== 'denied' && status?.authorization !== 'restricted';
    } catch (error) {
        bleLog('warn', 'ble', 'could not check Bluetooth availability', error.message);
        return false;
    }
};

let installed = false;

/**
 * Install the shim if and only if it is both needed and possible.
 * @returns {string} what it decided, reported verbatim by the diagnostics panel.
 */
export default function installNativeWebBluetooth () {
    if (installed || typeof navigator === 'undefined') return 'already installed';
    if (typeof navigator.bluetooth !== 'undefined') {
        bleLog('info', 'ble', 'Web Bluetooth is native here; shim not installed');
        return 'native Web Bluetooth present';
    }
    if (!isNativeApp()) {
        bleLog('warn', 'ble',
            'no Web Bluetooth and no native app — hardware blocks needing BLE will not connect');
        return 'unavailable (browser without Web Bluetooth)';
    }
    const shim = {
        __brickwrightShim: true,
        requestDevice,
        getAvailability,
        // The native service holds permissions only for the open session.
        // eslint-disable-next-line require-await -- the API it stands in for returns a promise
        getDevices: async () => (getSession().isOpen ? [...selectedDevices.values()] : [])
    };
    try {
        Object.defineProperty(navigator, 'bluetooth', {value: shim, configurable: true});
    } catch (e) {
        navigator.bluetooth = shim;
    }
    getSession().on('sessionDidClose', () => {
        stockSelection = null;
        selectedDevices.clear();
        selectionActions.clear();
    });
    installed = true;
    bleLog('info', 'ble', 'installed the native Web Bluetooth shim');
    return 'installed';
}
