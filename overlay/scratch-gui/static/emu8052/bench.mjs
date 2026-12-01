// SPDX-License-Identifier: BSD-3-Clause
import createCore from './core.mjs';

const UART_RING_BYTES = 18; // The pinned emu8051 serial_out array.
const ACK_HALT = [0x30, 0x99, 0xfd, 0x80, 0xfe]; // jnb TI,$; sjmp $

export async function createAck8052Bench (image) {
    const core = await createCore();
    core._emu_init_8052_console();
    const length = image.byteLength;
    const ptr = core._malloc(length + 1);
    if (!ptr) throw new Error('Could not allocate the 8052 Intel HEX image.');
    try {
        core.HEAPU8.set(image, ptr);
        core.HEAPU8[ptr + length] = 0;
        if (core._emu_load_hex(ptr, length) !== 0) throw new Error('The 8052 rejected the Intel HEX image.');
    } finally { core._free(ptr); }
    const uart = core._emu_serial_read_buf();
    let cursor = 0;
    let tail = null;
    return {
        runSlice () {
            const output = [];
            let received = false;
            for (let batch = 0; batch < 1024; batch++) {
                // A UART ring slot cannot be overwritten in 16 machine cycles.
                core._emu_run(16);
                const end = core._emu_serial_read_idx();
                while (cursor !== end) {
                    received = true;
                    if (tail !== null) output.push(tail);
                    tail = core.HEAPU8[uart + cursor];
                    cursor = (cursor + 1) % UART_RING_BYTES;
                }
                const pc = core._emu_get_pc();
                if (tail !== null && ACK_HALT.every((byte, i) => core._emu_get_code(pc - 3 + i) === byte)) {
                    // ACK sends its exit or trap status as the final byte once
                    // the runtime reaches this exact UART drain and halt.
                    return {bytes: Uint8Array.from(output), status: tail};
                }
            }
            // Once a full slice passes without UART activity or the ACK
            // halt, the held byte is ordinary output from a running program.
            if (!received && tail !== null) {
                output.push(tail);
                tail = null;
            }
            return {bytes: Uint8Array.from(output), status: null};
        }
    };
}
