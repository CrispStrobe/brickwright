// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// A virtual Web Serial port (a `navigator.serial` double) in front of the Robot Lab's virtual bricks.
//
// What it has to speak is set by the extensions that use Web Serial, not by this file:
//   - ev3comprehensive's SerialBackend: navigator.serial.getPorts() (a port already granted, for its
//     `auto` probe) or requestPort(); port.open({baudRate: 115200, flowControl: "none"});
//     port.writable.getWriter().write(Uint8Array); port.readable.getReader().read() in a loop;
//     reader.cancel(), writer.releaseLock(), port.close(). The bytes are EV3 direct/system command
//     frames, each led by its two length bytes, exactly as over Bluetooth (EV3 CDK §4).
//   - legonxt's SerialBackend ("direct" mode): requestPort(); port.open({baudRate: 9600, dataBits: 8,
//     stopBits: 1, parity: "none"}); the same reader/writer calls. The bytes are NXT telegrams with
//     their two Bluetooth length bytes (NXT BDK Appendix 1).
// Both are the byte streams the bricks' existing sessions already cut into frames
// (hubs/ev3/ev3-peripheral.js createEv3Session, hubs/nxt/nxt-peripheral.js createNxtSession), so a
// port here is only a pipe: what is written goes to session.receive(bytes), what the session sends
// is handed to the next read(). Baud rate and line settings are recorded and not judged: a virtual
// pipe has no line.
//
// The ports are the same peripheral records the BT-classic registry holds ({id, name, available(),
// open(link)}), so the registry's virtual EV3 and NXT are the ports a chooser offers by default.

import {availableClassicPeripherals} from '../../virtual-hub/bt-classic-registry.js';

import {copyStreamBytes} from './virtual-stream-bytes.js';

const disconnected = () => new DOMException('The virtual brick is not in the scene.', 'NetworkError');
const closedPort = () => new DOMException('The port is closed.', 'InvalidStateError');

/** One virtual port: a SerialPort-shaped object over a peripheral record. */
export class VirtualSerialPort {
    constructor (peripheral, {current = null} = {}) {
        this.peripheral = peripheral;
        this.readable = null;
        this.writable = null;
        this.session = null;
        this.openOptions = null;
        this._controller = null;
        this.onconnect = null;
        this.ondisconnect = null;
        this._disposed = false;
        this._opening = null;
        this._closing = null;
        this._activeToken = null;
        this._identity = typeof peripheral.identity === 'function' ? peripheral.identity() : peripheral;
        this._ownerCurrent = current;
    }

    isCurrent () {
        return !this._disposed &&
            (!this._ownerCurrent || this._ownerCurrent()) &&
            (typeof this.peripheral.identity !== 'function' || this.peripheral.identity() === this._identity) &&
            (typeof this.peripheral.available !== 'function' || this.peripheral.available());
    }

    getInfo () {
        // A USB-serial adapter would report its vendor/product; a virtual one has none.
        return {virtual: true, peripheralId: this.peripheral.id, name: this.peripheral.name};
    }

    async open (options = {}) {
        if (this._closing) await this._closing;
        if (this.session || this._opening) throw new DOMException('The port is already open.', 'InvalidStateError');
        const baudRate = Number(options?.baudRate);
        if (!Number.isFinite(baudRate) || baudRate <= 0) {
            // Web Serial requires a baud rate: open() without one is a TypeError there too.
            throw new TypeError('open() needs a baudRate');
        }
        if (!this.isCurrent()) throw disconnected();
        const opening = {packets: [], pulling: false};
        this._opening = opening;
        this._activeToken = opening;
        this.openOptions = {...options};
        let controller = null;
        this.readable = new ReadableStream({
            start: value => { controller = value; this._controller = value; },
            pull () {
                if (opening.packets.length) controller.enqueue(opening.packets.shift());
                else opening.pulling = true;
            },
            cancel: () => {
                opening.packets.length = 0;
                if (this._activeToken === opening && this._controller === controller) this._controller = null;
            }
        }, {highWaterMark: 0});
        this.writable = new WritableStream({
            write: async chunk => {
                if (this._activeToken !== opening || !this.session) throw closedPort();
                if (!this.isCurrent()) {
                    await this.dispose();
                    throw disconnected();
                }
                await this.session.receive(copyStreamBytes(chunk));
                if (!this.isCurrent()) {
                    if (this._activeToken === opening) await this.dispose();
                    throw disconnected();
                }
                if (this._activeToken !== opening) throw closedPort();
            }
        });
        let session;
        try {
            session = this.peripheral.open({
                send: bytes => {
                    // A reply lands on a later macrotask, as bytes off a wire do.
                    const packet = copyStreamBytes(bytes);
                    setTimeout(() => {
                        if (this._activeToken !== opening || this.session !== session) return;
                        if (!this.isCurrent()) {
                            this.dispose().catch(() => {});
                        } else if (this._controller === controller) {
                            // Keep unread bytes under this open's ownership so
                            // retirement can drop them and still signal EOF.
                            if (opening.pulling) {
                                opening.pulling = false;
                                controller.enqueue(packet);
                            } else {
                                opening.packets.push(packet);
                            }
                        }
                    }, 0);
                },
                close: error => this._activeToken === opening ? this.close(error) : undefined
            });
            if (this._opening !== opening || !this.isCurrent()) throw disconnected();
            if (!session || typeof session.receive !== 'function') throw new TypeError('a virtual serial session needs receive()');
            this.session = session;
        } catch (error) {
            try {
                if (this._activeToken === opening) await this.close();
                await session?.close?.();
            } catch (cleanupError) {
                throw new AggregateError([error, cleanupError], 'Virtual serial open and cleanup failed.');
            }
            throw error;
        } finally {
            if (this._opening === opening) this._opening = null;
        }
    }

    close (error = null) {
        if (this._closing) return this._closing;
        const session = this.session;
        const controller = this._controller;
        if (this._activeToken) this._activeToken.packets.length = 0;
        this.session = null;
        this._opening = null;
        this._activeToken = null;
        this._controller = null;
        this.readable = null;
        this.writable = null;
        if (controller) {
            if (error) controller.error(error);
            else controller.close();
        }
        if (!session) return Promise.resolve();
        this._closing = Promise.resolve().then(() => session.close?.()).finally(() => {
            this._closing = null;
        });
        return this._closing;
    }

    dispose () {
        this._disposed = true;
        return this.close();
    }
}

const finishRetirements = pending => Promise.allSettled(pending).then(results => {
    const errors = results.filter(result => result.status === 'rejected').map(result => result.reason);
    if (errors.length) throw new AggregateError(errors, 'Virtual serial cleanup failed.');
});

/**
 * A `navigator.serial` double.
 * @param {object} [options]
 * @param {() => object[]} [options.peripherals] the peripheral records a chooser offers (default:
 *   the BT-classic registry's available ones)
 * @param {(ports: VirtualSerialPort[]) => VirtualSerialPort|null|Promise<VirtualSerialPort|null>} [options.choose] what the user picks
 *   in requestPort()'s chooser (default: the first port); null is "cancelled"
 * @param {boolean} [options.granted] whether the ports count as already authorised for getPorts()
 */
export const createVirtualSerial = ({peripherals = availableClassicPeripherals, choose = ports => ports[0] || null,
    granted = false} = {}) => {
    const ports = new Map();
    const authorised = new Set();
    const retiring = new Map();
    let disposed = false;
    let closing = null;
    const retire = (id, slot) => {
        if (ports.get(id) === slot) ports.delete(id);
        authorised.delete(slot.port);
        const prior = retiring.get(id);
        const pending = finishRetirements([prior, slot.port.dispose()]).finally(() => {
            if (retiring.get(id) === pending) retiring.delete(id);
        });
        retiring.set(id, pending);
        return pending;
    };
    const catalog = () => {
        const devices = new Map();
        for (const peripheral of peripherals()) {
            if (!devices.has(peripheral.id) && peripheral.available?.() !== false) devices.set(peripheral.id, peripheral);
        }
        return devices;
    };
    const portOf = (id, peripheral) => {
        let slot = ports.get(id);
        if (!slot) {
            const port = new VirtualSerialPort(peripheral, {current: () => !disposed &&
                ports.get(id)?.port === port && catalog().get(id) === peripheral});
            slot = {port, pending: null};
            ports.set(id, slot);
            const admitted = slot;
            slot.pending = Promise.resolve(retiring.get(id)).then(async () => {
                if (port.isCurrent()) return port;
                await retire(id, admitted);
                return null;
            }, async error => {
                if (ports.get(id) === admitted) ports.delete(id);
                await port.dispose();
                throw error;
            });
        }
        return slot.pending;
    };
    const offered = async () => {
        if (disposed) return [];
        const current = catalog();
        const removed = [];
        for (const [id, slot] of ports) {
            if (current.get(id) !== slot.port.peripheral || !slot.port.isCurrent()) removed.push(retire(id, slot));
        }
        const [offeredPorts] = await Promise.all([
            Promise.all([...current].map(([id, peripheral]) => portOf(id, peripheral))),
            finishRetirements(removed)
        ]);
        return offeredPorts.filter(port => port?.isCurrent());
    };
    return {
        __brickwrightVirtualSerial: true,
        async getPorts () {
            return (await offered()).filter(port => granted || authorised.has(port));
        },
        async requestPort () {
            const portsOffered = await offered();
            const port = portsOffered.length ? await choose(portsOffered) : null;
            if (!portsOffered.includes(port) || !port.isCurrent()) {
                throw new DOMException('No port selected by the user.', 'NotFoundError');
            }
            authorised.add(port);
            return port;
        },
        addEventListener () {},
        removeEventListener () {},
        dispose () {
            if (!closing) {
                disposed = true;
                closing = finishRetirements([...retiring.values(), ...[...ports].map(([id, slot]) => retire(id, slot))]);
            }
            return closing;
        }
    };
};

const installations = new WeakMap();

/**
 * Puts a virtual `navigator.serial` on `host` (window.navigator in the app). Returns a restore function.
 * A real Web Serial, when the browser has one, is replaced only while the double is installed.
 */
export const installVirtualSerial = ({host = typeof navigator === 'undefined' ? null : navigator, ...options} = {}) => {
    if (!host) return () => {};
    const installed = host.serial;
    let record = installations.get(host);
    if (!record || installed !== record.facade) {
        const descriptor = Object.getOwnPropertyDescriptor(host, 'serial');
        const owners = [];
        const current = () => owners.at(-1)?.serial;
        const facade = {
            __brickwrightVirtualSerial: true,
            getPorts (...args) { return current()?.getPorts?.(...args) || Promise.resolve([]); },
            requestPort (...args) {
                const serial = current();
                if (!serial || typeof serial.requestPort !== 'function') {
                    return Promise.reject(new DOMException('No serial port is available.', 'NotFoundError'));
                }
                return serial.requestPort(...args);
            },
            addEventListener (...args) { current()?.addEventListener?.(...args); },
            removeEventListener (...args) { current()?.removeEventListener?.(...args); }
        };
        record = {facade, descriptor, owners};
        Object.defineProperty(host, 'serial', {value: facade, configurable: true, writable: true,
            enumerable: descriptor ? descriptor.enumerable : true});
        installations.set(host, record);
    }
    const serial = createVirtualSerial(options);
    const owner = {serial};
    record.owners.push(owner);
    let released = false;
    return () => {
        if (released) return;
        released = true;
        const i = record.owners.indexOf(owner);
        if (i >= 0) record.owners.splice(i, 1);
        if (record.owners.length === 0) {
            if (installations.get(host) === record) installations.delete(host);
            if (host.serial === record.facade) {
                if (record.descriptor) Object.defineProperty(host, 'serial', record.descriptor);
                else delete host.serial;
            }
        }
        return serial.dispose();
    };
};
