// SPDX-License-Identifier: BSD-3-Clause
import {createTerminalOutput} from '../bw-debug/terminal-output.js';

export const M68K_SERIAL_MACHINE = 'm68k-serial';
export const M68K_SERIAL_LABEL = 'Motorola 68000 serial bench';
export const M68K_ROM_MAX_BYTES = 64 * 1024;
const INPUT_LIMIT = 1024;

export function m68kSerialDemo () {
    const rom = [0, 0x20, 0, 0, 0, 0, 0, 8]; // Initial SP and PC
    for (const byte of new TextEncoder().encode('68000 ready\r\n')) {
        rom.push(0x13, 0xfc, 0, byte, 0, 0xf0, 0, 2); // MOVE.B #byte,$F00002
    }
    rom.push(
        0x10, 0x39, 0, 0xf0, 0, 0, // MOVE.B $F00000,D0
        0x08, 0x00, 0, 0,          // BTST #0,D0
        0x67, 0xf4,                // BEQ to the status read
        0x10, 0x39, 0, 0xf0, 0, 2, // MOVE.B $F00002,D0
        0x13, 0xc0, 0, 0xf0, 0, 2, // MOVE.B D0,$F00002
        0x60, 0xe6                 // BRA to the status read
    );
    return Uint8Array.from(rom);
}

export async function createM68kTerminal (rom, {signal, locale = 'en'} = {}) {
    signal?.throwIfAborted();
    if (!(rom instanceof Uint8Array) || rom.length < 8 || rom.length > M68K_ROM_MAX_BYTES) {
        throw new RangeError('68000 ROM must contain reset vectors and fit in 64 KiB.');
    }
    const worker = new Worker(new URL('./m68k-worker.js', import.meta.url), {type: 'module'});
    const output = createTerminalOutput();
    const german = /^de/i.test(locale);
    const title = M68K_SERIAL_LABEL;
    let active = true;
    let pendingInput = 0;
    let rejectReady;
    let resolveReady;
    const ready = new Promise((resolve, reject) => {
        resolveReady = resolve;
        rejectReady = reject;
    });
    const dispose = () => {
        if (!active) return;
        active = false;
        worker.terminate();
    };
    const fail = message => {
        if (!active) return;
        const error = new Error(message || 'The 68000 worker stopped.');
        dispose();
        if (rejectReady) rejectReady(error);
        else {
            for (const byte of new TextEncoder().encode('\r\n' + error.message + '\r\n')) output.push(byte);
            output.deliver();
        }
    };
    const sendToWorker = (message, transfer = []) => {
        if (!active) return false;
        try {
            worker.postMessage(message, transfer);
            return true;
        } catch (error) {
            fail(error.message);
            return false;
        }
    };
    const abort = () => {
        dispose();
        rejectReady(signal.reason);
    };
    worker.onmessage = ({data}) => {
        if (!active) return;
        if (data.type === 'ready') resolveReady();
        if (data.type === 'serial') {
            for (const byte of data.bytes) output.push(byte);
            output.deliver();
        }
        if (data.type === 'drained') pendingInput -= data.count;
        if (data.type === 'error') fail(data.message);
    };
    worker.onerror = event => fail(event.message);
    worker.onmessageerror = () => fail('Could not read the 68000 worker response.');
    const deadline = setTimeout(() => fail('The 68000 worker did not start in time.'), 15000);
    signal?.addEventListener('abort', abort, {once: true});
    try {
        const image = rom.slice();
        worker.postMessage({type: 'boot', rom: image,
            moduleUrl: new URL('static/musashi/musashi.mjs', document.baseURI).href}, [image.buffer]);
        await ready;
        signal?.throwIfAborted();
    } catch (error) {
        dispose();
        throw error;
    } finally {
        clearTimeout(deadline);
        signal?.removeEventListener('abort', abort);
        rejectReady = null;
    }
    return {
        title,
        help: german ? '68000-ROM mit Resetvektoren, RAM und serieller Ein- und Ausgabe.' :
            '68000 reset ROM, RAM, and serial input and output.',
        start: () => sendToWorker({type: 'run'}),
        reset: () => sendToWorker({type: 'reset'}),
        dispose,
        raw: {
            id: 'm68k-serial',
            subscribe: output.subscribe,
            send (input) {
                if (!active || (!Array.isArray(input) && !(input instanceof Uint8Array)) ||
                    input.length > INPUT_LIMIT - pendingInput) return false;
                const chunk = Array.from(input);
                if (chunk.some(byte => !Number.isInteger(byte) || byte < 0 || byte > 0xff)) return false;
                if (!chunk.length) return true;
                const bytes = Uint8Array.from(chunk);
                const length = bytes.length;
                if (!sendToWorker({type: 'input', bytes}, [bytes.buffer])) return false;
                pendingInput += length;
                return true;
            }
        }
    };
}
