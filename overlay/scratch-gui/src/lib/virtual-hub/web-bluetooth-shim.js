/**
 * Additive in-memory Web Bluetooth devices for Brickwright's virtual lab.
 *
 * Real Web Bluetooth (or the native-app shim) remains the default delegate.
 * With an empty registry every call is forwarded with the original options and
 * return value. Virtual devices implement the same small GATT surface used by
 * the LEGO extensions, so protocol emulators do not depend on browser or Tauri
 * internals.
 *
 * A VirtualPeripheral factory returns:
 * - `id`, `name`, and `services`, where each service has `uuid` and
 *   `characteristics` (`uuid` plus optional Web Bluetooth properties);
 * - optional `connect()` and `disconnect()` lifecycle methods;
 * - optional `read(uuid)` returning bytes;
 * - `onWrite(uuid, bytes, withResponse)` accepting bytes;
 * - optional `setNotificationSink(fn)`, where `fn(uuid, bytes)` emits a GATT
 *   notification. The sink is removed by passing `null` on disconnect.
 * - optional `onStartNotifications(uuid)`, told when the host subscribes to a
 *   characteristic (after the subscription is in place, so a notification sent
 *   from it is delivered);
 * - optional `hubState`: the hub this peripheral is (connectVirtualHub chooses by it);
 * - optional `manufacturerData` ({companyId: byte[]}): what it advertises, for a
 *   Scratch Link filter that names manufacturer data (scratch-link-ble.js).
 */

import {canonicalUuid} from '../native-web-bluetooth.js';
import {confirmAsync} from '../native-dialog.js';

const factories = new Set();

const asDataView = value => {
    if (value instanceof DataView) return value;
    if (ArrayBuffer.isView(value)) return new DataView(value.buffer, value.byteOffset, value.byteLength);
    if (value instanceof ArrayBuffer) return new DataView(value);
    throw new TypeError('value must be an ArrayBuffer or typed array');
};

const copyBytes = value => {
    const view = asDataView(value);
    return new Uint8Array(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength));
};

const matches = (peripheral, options) => {
    const filters = options.acceptAllDevices ? [] : (options.filters || []);
    if (filters.length === 0) return !!options.acceptAllDevices;
    const services = new Set((peripheral.services || []).map(service => canonicalUuid(service.uuid)));
    return filters.some(filter => {
        if (filter.name && peripheral.name !== filter.name) return false;
        if (filter.namePrefix && !String(peripheral.name || '').startsWith(filter.namePrefix)) return false;
        return (filter.services || []).every(uuid => services.has(canonicalUuid(uuid)));
    });
};

const disconnected = () => new DOMException('The virtual Bluetooth connection is closed.', 'NetworkError');
const unavailable = () => new DOMException('This virtual Bluetooth device is no longer available.', 'NotFoundError');

class VirtualCharacteristic extends EventTarget {
    constructor (service, definition) {
        super();
        this.service = service;
        this.uuid = canonicalUuid(definition.uuid);
        this.properties = definition.properties || {
            read: true,
            write: true,
            writeWithoutResponse: true,
            notify: true
        };
        this.value = null;
        this._subscription = null;
    }

    async readValue () {
        const peripheral = this.service._peripheral();
        if (typeof peripheral.read !== 'function') throw new Error(`Characteristic ${this.uuid} is not readable.`);
        const value = await peripheral.read(this.uuid);
        this.service._peripheral();
        this.value = new DataView(copyBytes(value).buffer);
        return this.value;
    }

    async _write (value, withResponse) {
        const peripheral = this.service._peripheral();
        if (typeof peripheral.onWrite !== 'function') throw new Error(`Characteristic ${this.uuid} is not writable.`);
        await peripheral.onWrite(this.uuid, copyBytes(value), withResponse);
        this.service._peripheral();
    }

    writeValue (value) {
        return this._write(value, false);
    }

    writeValueWithoutResponse (value) {
        return this._write(value, false);
    }

    writeValueWithResponse (value) {
        return this._write(value, true);
    }

    async startNotifications () {
        const peripheral = this.service._peripheral();
        if (!this._subscription) {
            const subscription = {};
            this._subscription = subscription;
            subscription.ready = Promise.resolve().then(() => {
                this.service._peripheral();
                if (this._subscription === subscription) return peripheral.onStartNotifications?.(this.uuid);
            }).catch(error => {
                if (this._subscription === subscription) this._subscription = null;
                throw error;
            });
        }
        await this._subscription.ready;
        this.service._peripheral();
        return this;
    }

    async stopNotifications () {
        this.service._peripheral();
        this._subscription = null;
        return this;
    }

    _notify (bytes) {
        if (!this._subscription) return;
        const copy = copyBytes(bytes);
        this.value = new DataView(copy.buffer);
        this.dispatchEvent(new Event('characteristicvaluechanged'));
    }
}

class VirtualService {
    constructor (server, session, definition) {
        this._server = server;
        this._session = session;
        this.device = server.device;
        this.uuid = canonicalUuid(definition.uuid);
        this.isPrimary = true;
        this._characteristics = new Map((definition.characteristics || []).map(characteristic => {
            const instance = new VirtualCharacteristic(this, characteristic);
            return [instance.uuid, instance];
        }));
    }

    _peripheral () {
        this._server._checkConnection(this._session);
        return this._server._offer.peripheral;
    }

    async getCharacteristic (uuid) {
        this._peripheral();
        const characteristic = this._characteristics.get(canonicalUuid(uuid));
        if (!characteristic) throw new DOMException(`No characteristic ${uuid} on service ${this.uuid}.`, 'NotFoundError');
        return characteristic;
    }

    async getCharacteristics () {
        this._peripheral();
        return [...this._characteristics.values()];
    }
}

class VirtualGattServer {
    constructor (device, offer) {
        this.device = device;
        this._offer = offer;
        this._session = null;
    }

    get connected () {
        return Boolean(this._session?.ready && !this._session.closed && this._offer.isCurrent());
    }

    _checkConnection (session) {
        if (!this.connected || this._session !== session) throw disconnected();
    }

    connect () {
        if (!this._offer.isCurrent()) return Promise.reject(unavailable());
        const current = this._session;
        if (current) {
            return current.closed ? current.readyPromise.catch(() => {}).then(() => this.connect()) : current.readyPromise;
        }
        const session = {started: false, ready: false, closed: false};
        this._session = session;
        const peripheral = this._offer.peripheral;
        const check = () => {
            if (session.closed) throw disconnected();
            if (!this._offer.isCurrent()) throw unavailable();
        };
        session.readyPromise = Promise.resolve().then(async () => {
            check();
            session.services = new Map((peripheral.services || []).map(definition => {
                const service = new VirtualService(this, session, definition);
                return [service.uuid, service];
            }));
            session.started = true;
            await peripheral.connect?.();
            check();
            peripheral.setTransportClose?.(() => {
                if (this._session === session) this.disconnect();
            });
            check();
            peripheral.setNotificationSink?.((uuid, bytes) => {
                if (this._session === session && this.connected) this._notify(session, uuid, bytes);
            });
            check();
            session.ready = true;
            return this;
        }).catch(error => {
            try {
                if (session.started) this._release();
            } catch (cleanupError) {
                throw new AggregateError([error, cleanupError], 'Virtual Bluetooth connect and cleanup failed.');
            } finally {
                this._session = null;
            }
            throw error;
        });
        return session.readyPromise;
    }

    _release () {
        const peripheral = this._offer.peripheral;
        try {
            peripheral.setTransportClose?.(null);
        } finally {
            try {
                peripheral.setNotificationSink?.(null);
            } finally {
                peripheral.disconnect?.();
            }
        }
    }

    disconnect () {
        const session = this._session;
        if (!session || session.closed) return;
        session.closed = true;
        if (!session.ready) return;
        try {
            this._release();
        } finally {
            this._session = null;
            this.device.dispatchEvent(new Event('gattserverdisconnected'));
        }
    }

    async getPrimaryService (uuid) {
        const session = this._session;
        this._checkConnection(session);
        const service = session.services.get(canonicalUuid(uuid));
        if (!service) throw new DOMException(`No service ${uuid} on ${this.device.name}.`, 'NotFoundError');
        return service;
    }

    async getPrimaryServices () {
        const session = this._session;
        this._checkConnection(session);
        return [...session.services.values()];
    }

    _notify (session, uuid, bytes) {
        const canonical = canonicalUuid(uuid);
        for (const service of session.services.values()) {
            service._characteristics.get(canonical)?._notify(bytes);
            if (this._session !== session || !this.connected) return;
        }
    }
}

class VirtualDevice extends EventTarget {
    constructor (offer) {
        super();
        this.id = offer.peripheral.id;
        this.name = offer.peripheral.name;
        this.gatt = new VirtualGattServer(this, offer);
    }
}

/**
 * Register a factory rather than a singleton so each selection starts with a
 * fresh protocol session.
 * @param {Function} factory no-argument VirtualPeripheral factory.
 * @returns {Function} unregister callback.
 */
const registrations = new Map();

export const registerVirtualPeripheral = factory => {
    if (typeof factory !== 'function') throw new TypeError('virtual peripheral factory must be a function');
    let registration = registrations.get(factory);
    if (!registration) {
        registration = () => factory();
        registrations.set(factory, registration);
        factories.add(registration);
    }
    return () => {
        if (registrations.get(factory) !== registration) return;
        registrations.delete(factory);
        factories.delete(registration);
    };
};

export const clearVirtualPeripheralsForTest = () => {
    registrations.clear();
    factories.clear();
};

/** Collect current device offers and dispose any rejected or partially discovered sessions. */
export const collectVirtualOffers = accepts => {
    const offers = [];
    try {
        for (const factory of [...factories]) {
            const provided = factory();
            for (const peripheral of Array.isArray(provided) ? provided : [provided]) {
                if (!peripheral) continue;
                let discarded = false;
                offers.push({
                    peripheral,
                    isCurrent: () => !discarded && factories.has(factory) && peripheral.isAvailable?.() !== false,
                    dispose () {
                        if (discarded) return;
                        discarded = true;
                        peripheral.dispose?.();
                    }
                });
            }
        }
        return offers.filter(offer => {
            if (offer.isCurrent() && accepts(offer.peripheral)) return true;
            offer.dispose();
            return false;
        });
    } catch (error) {
        try {
            discardVirtualOffers(offers);
        } catch (cleanupError) {
            throw new AggregateError([error, cleanupError], 'Virtual Bluetooth discovery and cleanup failed.');
        }
        throw error;
    }
};

export const discardVirtualOffers = (offers, keep = null) => {
    const errors = [];
    for (const offer of offers) {
        if (offer === keep) continue;
        try { offer.dispose(); } catch (error) { errors.push(error); }
    }
    if (errors.length) throw new AggregateError(errors, 'Virtual Bluetooth discovery cleanup failed.');
};

/**
 * Which virtual peripheral to use: the host's chooser (`__brickwrightChooseVirtualBluetooth`,
 * connectVirtualHub's), else the only one when no real radio exists, else ask.
 */
export const chooseVirtual = async (candidates, hasReal, chooser = globalThis.__brickwrightChooseVirtualBluetooth) => {
    if (typeof chooser === 'function') return chooser(candidates, hasReal);
    if (!hasReal) return candidates[0];
    // Awaited: in the desktop/iOS app `confirm` cannot block (lib/native-dialog.js), and its
    // always-truthy Promise made the real device picker unreachable.
    if (await confirmAsync(`Connect to virtual Bluetooth device “${candidates[0].name}”?\n\n` +
            'Choose Cancel to open the real Bluetooth device picker.')) return candidates[0];
    return null;
};
const hasUnsupportedVirtualFilters = options => !!(options?.exclusionFilters?.length ||
    (options?.filters || []).some(filter => filter?.manufacturerData !== undefined ||
        filter?.serviceData !== undefined));

/**
 * The registry and its filter match, read by the other transport that offers the same virtual
 * peripherals: the Scratch Link BLE double (scratch-link-ble.js, in the Robot Lab's chunk — its
 * candidate helpers live there, not in this first-load module).
 */
export {factories as virtualFactories, matches as matchesVirtual};

/**
 * Wrap the currently installed Web Bluetooth object. Safe to call repeatedly.
 * @returns {string} installation result for diagnostics.
 */
export default function installVirtualWebBluetooth () {
    if (typeof navigator === 'undefined') return 'unavailable';
    const current = navigator.bluetooth;
    if (current && current.__brickwrightVirtualShim) return 'already installed';
    const realRequest = current && typeof current.requestDevice === 'function' ?
        current.requestDevice.bind(current) : null;

    const shim = Object.create(current || null);
    Object.defineProperties(shim, {
        __brickwrightVirtualShim: {value: true},
        requestDevice: {
            value: async options => {
                const chooser = globalThis.__brickwrightChooseVirtualBluetooth;
                const delegate = () => {
                    if (globalThis.__brickwrightChooseVirtualBluetooth !== chooser) throw unavailable();
                    if (realRequest && chooser?.virtualOnly !== true) return realRequest(options);
                    throw new DOMException('No Bluetooth device was selected.', 'NotFoundError');
                };
                if (hasUnsupportedVirtualFilters(options)) return delegate();
                const offers = collectVirtualOffers(peripheral => matches(peripheral, options || {}) &&
                    (chooser?.offers?.(peripheral) ?? true));
                if (!offers.length) return delegate();
                let keep;
                try {
                    const chosen = await chooseVirtual(offers.map(offer => offer.peripheral), Boolean(realRequest), chooser);
                    if (globalThis.__brickwrightChooseVirtualBluetooth !== chooser) throw unavailable();
                    const selected = offers.find(offer => offer.peripheral === chosen);
                    if (!selected) return delegate();
                    if (!selected.isCurrent()) throw unavailable();
                    const device = new VirtualDevice(selected);
                    keep = selected;
                    return device;
                } finally {
                    try {
                        discardVirtualOffers(offers, keep);
                    } catch (error) {
                        keep?.dispose();
                        throw error;
                    }
                }
            }
        },
        getAvailability: {
            value: async () => factories.size > 0 ||
                !!(current && current.getAvailability && await current.getAvailability())
        },
        getDevices: {
            value: async () => current && current.getDevices ? current.getDevices() : []
        }
    });
    Object.defineProperty(navigator, 'bluetooth', {value: shim, configurable: true});
    return 'installed';
}
