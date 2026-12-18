// SPDX-License-Identifier: BSD-3-Clause
/**
 * Clean-room, DOM-free Web Serial MCU flashing protocol framers
 * (`WEBSERIAL-UNIFIED`):
 *   1. ESP32 / ESP32-S3 / ESP32-C3 ROM bootloader SLIP protocol
 *   2. AVR STK500v1 (Optiboot) protocol for ATmega328P / ATmega2560
 *
 * Pure Uint8Array codecs with zero browser-global dependencies so they run
 * identically in Web Serial Workers and Node.js unit tests.
 */

// ---- 1. ESP32 ROM Bootloader SLIP Protocol ----

export const SLIP_END = 0xc0;
export const SLIP_ESC = 0xdb;
export const SLIP_ESC_END = 0xdc;
export const SLIP_ESC_ESC = 0xdd;

export const ESP_CMD = Object.freeze({
    FLASH_BEGIN: 0x02,
    FLASH_DATA: 0x03,
    FLASH_END: 0x04,
    SYNC: 0x08,
    READ_REG: 0x0a,
    CHANGE_BAUDRATE: 0x0f
});

export function slipEncode (payload) {
    const src = payload instanceof Uint8Array ? payload : Uint8Array.from(payload);
    const out = [SLIP_END];
    for (let i = 0; i < src.length; i++) {
        const b = src[i];
        if (b === SLIP_END) {
            out.push(SLIP_ESC, SLIP_ESC_END);
        } else if (b === SLIP_ESC) {
            out.push(SLIP_ESC, SLIP_ESC_ESC);
        } else {
            out.push(b);
        }
    }
    out.push(SLIP_END);
    return Uint8Array.from(out);
}

export function slipDecode (frame) {
    const src = frame instanceof Uint8Array ? frame : Uint8Array.from(frame);
    const start = src.indexOf(SLIP_END);
    if (start < 0) throw new Error('SLIP frame missing start delimiter 0xC0');
    const out = [];
    let escaped = false;
    for (let i = start + 1; i < src.length; i++) {
        const b = src[i];
        if (escaped) {
            if (b === SLIP_ESC_END) out.push(SLIP_END);
            else if (b === SLIP_ESC_ESC) out.push(SLIP_ESC);
            else throw new Error(`Invalid SLIP escape byte 0x${b.toString(16)}`);
            escaped = false;
        } else if (b === SLIP_ESC) {
            escaped = true;
        } else if (b === SLIP_END) {
            if (out.length === 0) continue; // skip consecutive leading 0xC0
            return Uint8Array.from(out);
        } else {
            out.push(b);
        }
    }
    throw new Error('SLIP frame missing terminating delimiter 0xC0');
}

/** ESP ROM bootloader XOR checksum (seed 0xEF). */
export function espChecksum (data) {
    const src = data instanceof Uint8Array ? data : Uint8Array.from(data);
    let chk = 0xef;
    for (let i = 0; i < src.length; i++) chk ^= src[i];
    return chk & 0xff;
}

export function espBuildCommand (opcode, payload = new Uint8Array(0), checksum = 0) {
    const body = payload instanceof Uint8Array ? payload : Uint8Array.from(payload);
    const raw = new Uint8Array(8 + body.length);
    const dv = new DataView(raw.buffer);
    raw[0] = 0x00; // request direction
    raw[1] = opcode & 0xff;
    dv.setUint16(2, body.length, true);
    dv.setUint32(4, checksum >>> 0, true);
    raw.set(body, 8);
    return slipEncode(raw);
}

export function espBuildSync () {
    const payload = new Uint8Array(36);
    payload[0] = 0x07;
    payload[1] = 0x07;
    payload[2] = 0x12;
    payload[3] = 0x20;
    payload.fill(0x55, 4);
    return espBuildCommand(ESP_CMD.SYNC, payload, 0);
}

export function espBuildFlashBegin (eraseSize, numBlocks, blockSize, offset) {
    const payload = new Uint8Array(16);
    const dv = new DataView(payload.buffer);
    dv.setUint32(0, eraseSize >>> 0, true);
    dv.setUint32(4, numBlocks >>> 0, true);
    dv.setUint32(8, blockSize >>> 0, true);
    dv.setUint32(12, offset >>> 0, true);
    return espBuildCommand(ESP_CMD.FLASH_BEGIN, payload, 0);
}

export function espBuildFlashData (data, seq) {
    const src = data instanceof Uint8Array ? data : Uint8Array.from(data);
    const payload = new Uint8Array(16 + src.length);
    const dv = new DataView(payload.buffer);
    dv.setUint32(0, src.length >>> 0, true);
    dv.setUint32(4, seq >>> 0, true);
    dv.setUint32(8, 0, true);
    dv.setUint32(12, 0, true);
    payload.set(src, 16);
    return espBuildCommand(ESP_CMD.FLASH_DATA, payload, espChecksum(src));
}

export function espBuildFlashEnd (reboot = true) {
    const payload = new Uint8Array(4);
    new DataView(payload.buffer).setUint32(0, reboot ? 0 : 1, true);
    return espBuildCommand(ESP_CMD.FLASH_END, payload, 0);
}

export function espParseResponse (slipFrame) {
    const raw = slipDecode(slipFrame);
    if (raw.length < 8) throw new Error(`ESP response too short (${raw.length} bytes)`);
    const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const direction = raw[0];
    if (direction !== 0x01) throw new Error(`Expected ESP response direction 0x01, got 0x${direction.toString(16)}`);
    const opcode = raw[1];
    const size = dv.getUint16(2, true);
    const value = dv.getUint32(4, true);
    const data = raw.slice(8, 8 + size);
    const status = data.length >= 2 ? data[data.length - 2] : 0;
    const errorCode = data.length >= 2 ? data[data.length - 1] : 0;
    return {opcode, size, value, data, ok: status === 0, status, errorCode};
}

// ---- 2. AVR STK500v1 (Optiboot) Protocol ----

export const STK = Object.freeze({
    OK: 0x10,
    FAILED: 0x11,
    INSYNC: 0x14,
    CRC_EOP: 0x20,
    GET_SYNC: 0x30,
    ENTER_PROGMODE: 0x50,
    LEAVE_PROGMODE: 0x51,
    LOAD_ADDRESS: 0x55,
    PROG_PAGE: 0x64,
    READ_SIGN: 0x75
});

export const stkBuildGetSync = () => Uint8Array.from([STK.GET_SYNC, STK.CRC_EOP]);
export const stkBuildEnterProgMode = () => Uint8Array.from([STK.ENTER_PROGMODE, STK.CRC_EOP]);
export const stkBuildLeaveProgMode = () => Uint8Array.from([STK.LEAVE_PROGMODE, STK.CRC_EOP]);
export const stkBuildReadSign = () => Uint8Array.from([STK.READ_SIGN, STK.CRC_EOP]);

export function stkBuildLoadAddress (wordAddress) {
    const addr = wordAddress >>> 0;
    return Uint8Array.from([STK.LOAD_ADDRESS, addr & 0xff, (addr >> 8) & 0xff, STK.CRC_EOP]);
}

export function stkBuildProgPage (pageBytes, memType = 0x46 /* 'F' flash */) {
    const src = pageBytes instanceof Uint8Array ? pageBytes : Uint8Array.from(pageBytes);
    const out = new Uint8Array(src.length + 5);
    out[0] = STK.PROG_PAGE;
    out[1] = (src.length >> 8) & 0xff;
    out[2] = src.length & 0xff;
    out[3] = memType & 0xff;
    out.set(src, 4);
    out[out.length - 1] = STK.CRC_EOP;
    return out;
}

export function stkVerifyReply (reply, expectedPayloadLen = 0) {
    const buf = reply instanceof Uint8Array ? reply : Uint8Array.from(reply);
    if (buf.length !== expectedPayloadLen + 2) {
        return {ok: false, reason: `expected ${expectedPayloadLen + 2} bytes, got ${buf.length}`};
    }
    if (buf[0] !== STK.INSYNC || buf[buf.length - 1] !== STK.OK) {
        return {ok: false, reason: `bad STK500v1 framing (0x${buf[0].toString(16)}..0x${buf[buf.length - 1].toString(16)})`};
    }
    return {ok: true, payload: buf.slice(1, buf.length - 1)};
}
