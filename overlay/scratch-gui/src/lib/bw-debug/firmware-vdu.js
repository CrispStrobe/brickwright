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
    return {
        get epoch () { return epoch; },
        append (byte) {
            if (length === limit) {
                overflow = true;
                return;
            }
            bytes ??= new Uint8Array(limit);
            bytes[length++] = byte;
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
        }
    };
}
