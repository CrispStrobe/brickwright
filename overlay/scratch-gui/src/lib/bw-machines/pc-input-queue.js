// SPDX-License-Identifier: BSD-3-Clause
import {textToBytes} from '../bw-debug/terminal-keys.js';

// The virtual cable queues host bytes while an XT keyboard latch or UART
// receive register is occupied. Delivery is recorded when it reaches the guest.
const CAPACITY = 256;

export function createPcInputQueue(deliver, occupied) {
    const bytes = [];
    let pumping = false;
    let generation = 0;
    return {
        enqueue(data) {
            // Every UTF-16 code unit needs at least one UTF-8 byte. Check the
            // cheap lower bound before encoding a potentially large paste.
            if (typeof data === 'string' && data.length > CAPACITY - bytes.length) return false;
            const incoming = typeof data === 'number' ? [data] : typeof data === 'string' ? textToBytes(data) : data;
            if (!Array.isArray(incoming) && !(incoming instanceof Uint8Array)) return false;
            if (incoming.length > CAPACITY - bytes.length) return false;
            const chunk = Array.from(incoming);
            if (!chunk.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 0xff)) return false;
            bytes.push(...chunk);
            return true;
        },
        pump() {
            if (pumping || !bytes.length) return;
            pumping = true;
            const current = generation;
            try {
                // The device callback may synchronously reset the cable or
                // request a nested tick. A reset belongs to the new queue.
                if (!occupied() && current === generation && deliver(bytes[0]) !== false && current === generation) {
                    bytes.shift();
                }
            } finally {
                pumping = false;
            }
        },
        get pending() { return bytes.length; },
        clear() {
            generation++;
            bytes.length = 0;
        }
    };
}
