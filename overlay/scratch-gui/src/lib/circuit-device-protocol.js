// SPDX-License-Identifier: BSD-3-Clause

const modes = ['input', 'output', 'input-pullup'];
const invalidRequest = new Set(['invalid-pin', 'invalid-mode', 'invalid-level', 'pin-not-output', 'invalid-time']);

/** Version 1 reserved-device frame. Read/write operate on logical pads.
 * I2C takes SCL, SDA, 7-bit address and, for writes, the data octet. */
export async function dispatchCircuitRequest (host, packet) {
    if (!(packet instanceof Uint8Array) || packet.length !== 10 || packet[0] !== 1) return -1;
    const view = new DataView(packet.buffer, packet.byteOffset, packet.byteLength);
    const a = view.getInt16(2, true), b = view.getInt16(4, true);
    const operation = packet[1];
    const c = (operation === 7 || operation === 8) ? view.getUint16(6, true) : view.getInt16(6, true);
    const d = view.getInt16(8, true);
    if (a < 0 || b < 0 || c < 0 || d < 0) return -1;
    try {
        switch (operation) {
        case 1:
            if (b >= modes.length || c || d) return -1;
            host.pinMode(a, modes[b]);
            break;
        case 2:
            if (c || d) return -1;
            host.digitalWrite(a, b);
            break;
        case 3:
            return b || c || d ? -1 : host.digitalRead(a);
        case 4:
            if (b || c || d) return -1;
            await host.delay(a);
            break;
        case 5:
            return d ? -1 : await host.i2cByte(a, b, c);
        case 6:
            return await host.i2cByte(a, b, c, d);
        case 7: {
            if (b >= 256 && b <= 259) return await host.serialTransfer('i2c', a, b * 65536 + c, d);
            const threeBytes = (b & 0x30) === 0x30;
            if (d > 255 || (!threeBytes && c > 255)) return -1;
            return await host.serialTransfer('i2c', a, b * 65536 + (threeBytes ? c : c * 256 + d), threeBytes ? d : 0);
        }
        case 8: {
            if (a > 16383 || b > 16383) return -1;
            if (d <= 256) return await host.serialTransfer('spi', a * 16384 + b, d * 65536 + c);
            // Compact wire representation of two writes to the same MAX7219 register.
            const register = c >> 8;
            if (d < 512 || d > 767 || register < 1 || register > 15 || (b & 127) !== 127) return -1;
            const pins = a * 16384 + b - 127 + (a >> 7);
            const frame = register * 65536 + (d - 512) * 256 + (c & 255);
            return await host.serialTransfer('spi', pins, frame);
        }
        case 9:
            return b || c || d ? -1 : host.serialResult(a);
        default:
            return -1;
        }
    } catch (error) {
        if (invalidRequest.has(error?.code)) return -1;
        throw error;
    }
    return 0;
}
