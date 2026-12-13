// SPDX-License-Identifier: BSD-3-Clause
import {createReadyGatedInput, READY_GATED_INPUT_LIMIT} from './ready-gated-input.js';

const isBreak = byte => byte === 0x03 || byte === 0x1b;

/** Give the ACIA one byte at a time so BASIC can finish its line editor after CR. */
export function createCpmConsoleInput (acia, sendByte, limit = READY_GATED_INPUT_LIMIT) {
    const input = createReadyGatedInput({
        isReady: () => true, canAccept: () => acia?.rdrf === false, send: sendByte, burst: 1, limit
    });

    return {
        flush: input.flush,
        clear: input.clear,
        send (data) {
            if (typeof acia?.rdrf !== 'boolean') return false;
            const byte = typeof data === 'string' && data.length === 1 ? data.charCodeAt(0) : data;
            if (isBreak(byte)) {
                // Leave the byte already in the ACIA alone. Deliver Break ahead of any unsent text.
                input.clear();
                return input.push(byte);
            }
            if (typeof data === 'number') return input.push(data);
            const remaining = limit - input.pending();
            if (typeof data !== 'string' || data.length > remaining * 2 || /[^\x00-\x7f]/.test(data)) return false;
            const text = data.replace(/\r\n|\n/g, '\r');
            return text.length <= remaining && input.write(Uint8Array.from(text, ch => ch.charCodeAt(0)));
        }
    };
}
