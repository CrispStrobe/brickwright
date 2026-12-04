// SPDX-License-Identifier: BSD-3-Clause

// The virtual cable queues host bytes while an XT keyboard latch or UART
// receive register is occupied. Delivery is recorded when it reaches the guest.
export function createPcInputQueue(deliver, occupied) {
    const bytes = [];
    return {
        enqueue(data) {
            const incoming = typeof data === 'number' ? [data] : typeof data === 'string' ?
                Array.from(data, character => character.charCodeAt(0)) : data;
            if (!Array.isArray(incoming) && !(incoming instanceof Uint8Array)) return false;
            if (bytes.length + incoming.length > 256) return false;
            for (const byte of incoming) bytes.push(byte & 0xff);
            return true;
        },
        pump() {
            if (bytes.length && !occupied() && deliver(bytes[0]) !== false) bytes.shift();
        },
        get pending() { return bytes.length; },
        clear() { bytes.length = 0; }
    };
}
