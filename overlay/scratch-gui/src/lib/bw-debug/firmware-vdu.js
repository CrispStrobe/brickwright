// SPDX-License-Identifier: BSD-3-Clause

// Retain the beginning of the stream so a display opened after Run can replay
// its MODE, palette and cursor commands. Losing any byte would desynchronize VDU.
export const FIRMWARE_VDU_LIMIT = 1024 * 1024;
export const FIRMWARE_VDU_CHUNK = 64 * 1024;

export function createFirmwareVdu (limit = FIRMWARE_VDU_LIMIT) {
    // Allocate on first output so a silent firmware session costs nothing.
    let bytes;
    let length = 0;
    let overflow = false;
    let epoch = 0;
    const listeners = new Set();
    const notify = () => listeners.forEach(listener => listener());
    return {
        subscribe (listener) {
            listeners.add(listener);
            return () => listeners.delete(listener);
        },
        get epoch () { return epoch; },
        append (byte) {
            if (length === limit) {
                if (!overflow) {
                    overflow = true;
                    notify();
                }
                return;
            }
            bytes ??= new Uint8Array(limit);
            bytes[length++] = byte;
            notify();
        },
        read (offset) {
            if (!Number.isSafeInteger(offset) || offset < 0 || offset > length) return null;
            const end = Math.min(length, offset + FIRMWARE_VDU_CHUNK);
            return {
                bytes: bytes?.slice(offset, end) || new Uint8Array(),
                overflow: end === length && overflow
            };
        },
        reset () {
            length = 0;
            overflow = false;
            epoch++;
            notify();
        }
    };
}

// Keep an empty read pending until new data arrives. The iframe can stay idle
// after Stop, and a burst of UART bytes only schedules one delivery.
export function connectFirmwareVdu (source, port, {
    schedule = requestAnimationFrame, cancel = cancelAnimationFrame, onStatus
} = {}) {
    const epoch = source.epoch;
    let offset = null;
    let frame = null;
    let active = true;
    const close = () => {
        if (!active) return;
        active = false;
        unsubscribe();
        if (frame !== null) cancel(frame);
        frame = null;
        port.onmessage = null;
        port.onmessageerror = null;
        port.close();
    };
    const fail = () => {
        if (!active || source.epoch !== epoch) return;
        close();
        onStatus?.('failed');
    };
    const send = () => {
        frame = null;
        if (!active || offset === null || source.epoch !== epoch) return;
        const chunk = source.read(offset);
        if (!chunk) {
            fail();
            return;
        }
        if (!chunk.bytes.length && !chunk.overflow) return;
        offset = null;
        try {
            port.postMessage(chunk, [chunk.bytes.buffer]);
        } catch {
            fail();
        }
    };
    const unsubscribe = source.subscribe(() => {
        if (active && offset !== null && frame === null && source.epoch === epoch) frame = schedule(send);
    });
    port.onmessageerror = fail;
    port.onmessage = ({data}) => {
        if (!active || source.epoch !== epoch) return;
        if (data?.type === 'status') {
            if (data.value === 'ready') onStatus?.('ready');
            else if (data.value === 'failed') fail();
            return;
        }
        if (data?.type !== 'read') return;
        if (!Number.isSafeInteger(data.offset) || data.offset < 0) {
            fail();
            return;
        }
        offset = data.offset;
        if (frame === null) send();
    };
    return {close};
}
