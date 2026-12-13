// Brickwright: the Tauri half of Pico deploy. picoRepl (sb3-creator's
// transport-agnostic MicroPython raw-REPL codec) speaks {write, read, close};
// on the web that transport is WebSerial, here it is four invoke() commands
// backed by the Rust serialport crate — which is what makes deploy work on
// Safari-engine webviews and on Windows without drivers.
//
// The UI side decides when to call this; everything here is a no-op outside
// Tauri (window.__TAURI__ absent → available() is false).

const nativeInvoker = () => {
    const core = window.__TAURI__.core;
    return core.invoke.bind(core);
};
const invoke = (...args) => nativeInvoker()(...args);

export const available = () =>
    typeof window !== 'undefined' && typeof window.__TAURI__?.core?.invoke === 'function';

/** @returns {Promise<string[]>} candidate serial ports (callout devices only) */
export const listPorts = usbVendorId => invoke('pico_serial_list', {usbVendorId});

export const selectPort = async (ports, choose) => {
    if (ports.length <= 1) return ports[0] || null;
    if (!choose) throw new Error('More than one USB device matches. Choose a port to continue.');
    const reply = await choose(ports);
    if (reply === null) return null;
    const choice = String(reply).trim();
    const port = /^[1-9]\d*$/.test(choice) && ports[Number(choice) - 1];
    if (!port) throw new Error('Choose a listed serial port number.');
    return port;
};

/** True when a Pico in BOOTSEL mode is mounted (its RPI-RP2 volume found). */
export const bootselVolume = () => invoke('pico_bootsel_volume');

/**
 * Write a .uf2 to the mounted BOOTSEL volume — first-time flashing
 * (MicroPython itself, or a baked firmware+littlefs image).
 * @param {Uint8Array} uf2
 * @returns {Promise<string>} human-readable result
 */
export const flashUf2 = uf2 => {
    let binary = '';
    for (let i = 0; i < uf2.length; i += 0x8000) {
        binary += String.fromCharCode.apply(null, uf2.subarray(i, i + 0x8000));
    }
    return invoke('pico_flash_uf2', {uf2Base64: btoa(binary)});
};

// The native app has one serial handle. Keep an older operation's close from
// closing a newer operation's port, including across Code profile changes.
let serialAvailable = Promise.resolve();

/**
 * Open a port and wrap it in the Transport shape picoRepl consumes.
 * The Rust read has a 50 ms timeout returning '' — picoRepl polls, so map
 * empty reads to a small delay to avoid a hot loop.
 * @param {string} path — one of listPorts()
 * @param {number} [baud]
 * @param {{signal?: AbortSignal, usbVendorId?: number}} [options] cancellation and selected USB vendor
 */
export const openTransport = async (path, baud, {signal, usbVendorId} = {}) => {
    signal?.throwIfAborted();
    const invokeNative = nativeInvoker();
    const previous = serialAvailable;
    let release;
    const reservation = new Promise(resolve => { release = resolve; });
    // A cancelled waiter may release its own reservation immediately, but the
    // next waiter must still wait for the physical port's current owner.
    serialAvailable = previous.then(() => reservation);
    let onAbort;
    try {
        if (signal) {
            await new Promise((resolve, reject) => {
                onAbort = () => reject(signal.reason);
                signal.addEventListener('abort', onAbort, {once: true});
                previous.then(resolve);
            });
        } else {
            await previous;
        }
        signal?.throwIfAborted();
        await invokeNative('pico_serial_open', {path, baud, usbVendorId});
    } catch (error) {
        release();
        throw error;
    } finally {
        if (onAbort) signal.removeEventListener('abort', onAbort);
    }
    const pending = new Set();
    let closing;
    const usePort = async (command, args) => {
        if (closing) throw new Error('The serial adapter is closed.');
        const request = invokeNative(command, args);
        pending.add(request);
        try {
            return await request;
        } finally {
            pending.delete(request);
        }
    };
    const close = () => {
        if (!closing) closing = Promise.allSettled([...pending]).then(() => invokeNative('pico_serial_close')).finally(release);
        return closing;
    };
    if (signal?.aborted) {
        await close().catch(() => {});
        signal.throwIfAborted();
    }
    return {
        write: data => usePort('pico_serial_write', {data}),
        read: async () => {
            const chunk = await usePort('pico_serial_read');
            if (chunk === '') {
                await new Promise(resolve => setTimeout(resolve, 20));
            }
            return chunk;
        },
        close
    };
};
