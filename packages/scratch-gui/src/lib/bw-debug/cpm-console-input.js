// SPDX-License-Identifier: BSD-3-Clause
import {createReadyGatedInput} from './ready-gated-input.js';

/** Deliver at most one byte per frame so BASIC can finish its line editor after CR. */
export function createCpmConsoleInput (acia, sendByte) {
    const input = createReadyGatedInput({
        isReady: () => true, canAccept: () => !acia.rdrf, send: sendByte, burst: 1
    });
    return {
        flush: input.flush,
        send: data => typeof data === 'number' ? input.push(data & 0xff) :
            input.write(Uint8Array.from(String(data), ch => ch.charCodeAt(0)))
    };
}
