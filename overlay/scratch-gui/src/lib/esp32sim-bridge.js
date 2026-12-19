// SPDX-License-Identifier: BSD-3-Clause
/**
 * Browser- and Node-safe, zero-dependency controller (`ESP32-WIFI-BT-UI`) for
 * running an App-Store-safe non-JIT `esp32sim` WebAssembly module and bridging:
 *
 * - `esp32sim_bt_*` binary VHCI frames:
 *   - Classic Bluetooth (BR/EDR) inquiry, ACL handles `0x0080..0x0083`, and
 *     L2CAP/SDP/RFCOMM frames for virtual EV3/NXT bricks.
 *   - Multi-peer BLE Advertising/Scan (`0xFFF0` Mould King 4.0/6.0 manufacturer
 *     data) and GATT ATT/L2CAP (CID `0x0004`, handles `0x0001..0x0004`)
 *     including Brickwright NUS (`6e400001..6e400004`).
 * - `esp32sim_bw_*` breadboard peripheral sync per simulation slice:
 *   - GPIO digital input/output edges
 *   - RMT (WS2812 / 38 kHz IR) packed bit frames
 *   - UART0/1/2 TX/RX streams
 *   - GP-SPI TX/RX transfers
 *   - 12-bit ADC channel inputs (`0..=4095`)
 *
 * Strictly zero external network calls and zero JIT host imports (sole Wasm
 * import is `env.host_log`).
 */

// ---------------------------------------------------------------------------
// Wire-format constants (`esp-soc/src/ble/bridge.rs` & `bw-board/esp32-bt-air`)
// ---------------------------------------------------------------------------

/** Outbound (`controller -> host`) binary frame tags from `esp32sim_bt_take`. */
export const BT_TX_TAG = Object.freeze({
    BLE_ADV: 0x01,
    BLE_ADV_STOP: 0x02,
    BLE_SCAN_START: 0x03,
    BLE_SCAN_STOP: 0x04,
    BLE_CONNECTED: 0x05,
    BLE_DISCONNECTED: 0x06,
    BLE_DATA: 0x07,
    BREDR_INQUIRY_START: 0x10,
    BREDR_CONNECTED: 0x11,
    BREDR_DISCONNECTED: 0x12,
    BREDR_ACL: 0x13,
    RESET: 0x7f
});

/** Inbound (`host -> controller`) binary frame tags for `esp32sim_bt_inject`. */
export const BT_RX_TAG = Object.freeze({
    BLE_REPORT: 0x01,
    BLE_CONNECT: 0x02,
    BLE_DISCONNECT: 0x03,
    BLE_DATA: 0x04,
    BREDR_DEVICE_ADD: 0x10,
    BREDR_DEVICES_CLEAR: 0x11,
    BREDR_CONNECT_REQUEST: 0x12,
    BREDR_DISCONNECT: 0x13,
    BREDR_ACL: 0x14
});

export const LE_HANDLE_MIN = 0x0001;
export const LE_HANDLE_MAX = 0x0004;
export const BREDR_HANDLE_MIN = 0x0080;
export const BREDR_HANDLE_MAX = 0x0083;

export const L2CAP_CID_SIGNALING = 0x0001;
export const L2CAP_CID_ATT = 0x0004;

export const MOULD_KING_COMPANY_ID = 0xfff0;

/** Default relative URL of the bundled zero-JIT `esp32sim` Wasm binary. */
export const DEFAULT_ESP32SIM_WASM_URL = 'static/esp32sim/esp32sim.wasm';

/** Brickwright Nordic UART Service (NUS) UUIDs. */
export const BRICKWRIGHT_NUS = Object.freeze({
    SERVICE_UUID: '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
    RX_UUID: '6e400002-b5a3-f393-e0a9-e50e24dcca9e',
    TX_UUID: '6e400003-b5a3-f393-e0a9-e50e24dcca9e',
    CTRL_UUID: '6e400004-b5a3-f393-e0a9-e50e24dcca9e'
});

const FORBIDDEN_JIT_IMPORTS = new Set(['host_jit_compile', 'host_jit_release']);
const DEFAULT_LOCAL_ADDR = new Uint8Array([0x01, 0x00, 0x00, 0x49, 0x53, 0x02]);
const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

// ---------------------------------------------------------------------------
// Byte & Bluetooth address helpers
// ---------------------------------------------------------------------------

function toBytes (input) {
    if (input == null) return new Uint8Array(0);
    if (input instanceof Uint8Array) return input;
    if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
    if (input instanceof ArrayBuffer) return new Uint8Array(input);
    return Uint8Array.from(input);
}

function readU16le (buf, off) {
    return buf[off] | (buf[off + 1] << 8);
}

function writeU16le (buf, off, val) {
    buf[off] = val & 0xff;
    buf[off + 1] = (val >> 8) & 0xff;
}

function readU32le (buf, off) {
    return (
        (buf[off]) |
        (buf[off + 1] << 8) |
        (buf[off + 2] << 16) |
        (buf[off + 3] << 24)
    ) >>> 0;
}

function readU64le (buf, off) {
    const lo = BigInt(readU32le(buf, off));
    const hi = BigInt(readU32le(buf, off + 4));
    return (hi << 32n) | lo;
}

/** Format 6-byte HCI little-endian address into `AA:BB:CC:DD:EE:FF`. */
export function formatBtAddr (addr) {
    if (typeof addr === 'string') return addr.toUpperCase();
    const b = toBytes(addr);
    if (b.length !== 6) throw new RangeError(`BT address must be 6 bytes, got ${b.length}`);
    return [b[5], b[4], b[3], b[2], b[1], b[0]]
        .map(x => x.toString(16).padStart(2, '0').toUpperCase())
        .join(':');
}

/** Parse `AA:BB:CC:DD:EE:FF` or 6-byte array into HCI little-endian Uint8Array(6). */
export function parseBtAddr (addr) {
    if (addr instanceof Uint8Array && addr.length === 6) return addr.slice();
    if (Array.isArray(addr) && addr.length === 6) return Uint8Array.from(addr);
    if (typeof addr === 'string') {
        const parts = addr.trim().split(':');
        if (parts.length !== 6) throw new RangeError(`Invalid BT address string: ${addr}`);
        const msb = parts.map(p => {
            const v = parseInt(p, 16);
            if (!Number.isInteger(v) || v < 0 || v > 0xff) {
                throw new RangeError(`Invalid BT address octet: ${p}`);
            }
            return v;
        });
        return new Uint8Array([msb[5], msb[4], msb[3], msb[2], msb[1], msb[0]]);
    }
    throw new TypeError('BT address must be a 6-byte array or AA:BB:CC:DD:EE:FF string');
}

// ---------------------------------------------------------------------------
// BLE AD Structures & Mould King 0xFFF0 codec
// ---------------------------------------------------------------------------

/** Parse standard BLE Advertising Data (AD) LTV structures. */
export function parseBleAdStructures (advBytes) {
    const b = toBytes(advBytes);
    const out = [];
    let i = 0;
    while (i < b.length) {
        const len = b[i];
        if (len === 0) break;
        if (i + 1 + len > b.length) break;
        out.push({type: b[i + 1], data: b.slice(i + 2, i + 1 + len)});
        i += 1 + len;
    }
    return out;
}

/** Build a BLE Advertising / EIR payload from `[{ type, data }]` structures. */
export function buildBleAdStructures (structures, maxLen = 31) {
    const chunks = [];
    let total = 0;
    for (const s of structures) {
        const data = toBytes(s.data);
        const entryLen = 2 + data.length;
        if (total + entryLen > maxLen) break;
        chunks.push(new Uint8Array([1 + data.length, s.type & 0xff, ...data]));
        total += entryLen;
    }
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) {
        out.set(c, off);
        off += c.length;
    }
    return out;
}

function levelToMkNibble (level) {
    const clamped = Math.max(-1, Math.min(1, Number(level) || 0));
    return (8 + Math.round(clamped * 7)) & 0x0f;
}

function mkNibbleToLevel (nibble) {
    const n = nibble & 0x0f;
    if (n === 0 || n === 8) return 0;
    return (n - 8) / 7;
}

/** Encode a Mould King 4.0 (A..D) or 6.0 (A..F) BLE Advertising payload (0xFFF0). */
export function encodeMouldKingAdv ({version = '4.0', channels = {}, flags = 0x06} = {}) {
    const is6 = version === '6.0' || version === 6;
    const tag = is6 ? 0x61 : 0x6d;
    const body = is6
        ? [
            tag, 0x7b, 0xa7,
            (levelToMkNibble(channels.A ?? 0) << 4) | levelToMkNibble(channels.B ?? 0),
            (levelToMkNibble(channels.C ?? 0) << 4) | levelToMkNibble(channels.D ?? 0),
            (levelToMkNibble(channels.E ?? 0) << 4) | levelToMkNibble(channels.F ?? 0)
        ]
        : [
            tag, 0x7b, 0xa7,
            (levelToMkNibble(channels.A ?? 0) << 4) | levelToMkNibble(channels.B ?? 0),
            (levelToMkNibble(channels.C ?? 0) << 4) | levelToMkNibble(channels.D ?? 0)
        ];
    let xor = 0;
    for (const byte of body) xor ^= byte;
    const mfg = new Uint8Array([
        MOULD_KING_COMPANY_ID & 0xff,
        (MOULD_KING_COMPANY_ID >> 8) & 0xff,
        ...body,
        xor & 0xff
    ]);
    return buildBleAdStructures([
        {type: 0x01, data: [flags]},
        {type: 0xff, data: mfg}
    ], 31);
}

/** Decode a Mould King 4.0/6.0 BLE Advertising payload (AD type 0xFF, 0xFFF0). */
export function decodeMouldKingAdv (advBytes) {
    for (const s of parseBleAdStructures(advBytes)) {
        if (s.type !== 0xff || s.data.length < 7) continue;
        const companyId = readU16le(s.data, 0);
        if (companyId !== MOULD_KING_COMPANY_ID) continue;
        const payload = s.data.slice(2);
        const tag = payload[0];
        if (payload[1] !== 0x7b || payload[2] !== 0xa7) continue;
        if (tag === 0x6d && payload.length >= 5) {
            const channels = payload.length >= 7
                ? {
                    A: mkNibbleToLevel(payload[3] >> 4),
                    B: mkNibbleToLevel(payload[4] >> 4),
                    C: mkNibbleToLevel(payload[5] >> 4),
                    D: mkNibbleToLevel(payload[6] >> 4)
                }
                : {
                    A: mkNibbleToLevel(payload[3] >> 4),
                    B: mkNibbleToLevel(payload[3] & 0x0f),
                    C: mkNibbleToLevel(payload[4] >> 4),
                    D: mkNibbleToLevel(payload[4] & 0x0f)
                };
            return {companyId, version: '4.0', channels, raw: payload};
        }
        if (tag === 0x61 && payload.length >= 6) {
            return {
                companyId,
                version: '6.0',
                channels: {
                    A: mkNibbleToLevel(payload[3] >> 4),
                    B: mkNibbleToLevel(payload[3] & 0x0f),
                    C: mkNibbleToLevel(payload[4] >> 4),
                    D: mkNibbleToLevel(payload[4] & 0x0f),
                    E: mkNibbleToLevel(payload[5] >> 4),
                    F: mkNibbleToLevel(payload[5] & 0x0f)
                },
                raw: payload
            };
        }
    }
    return null;
}

// ---------------------------------------------------------------------------
// Binary VHCI frame codecs (`esp32sim_bt_*`)
// ---------------------------------------------------------------------------

/** Decode an outbound (`controller -> host`) binary frame from `esp32sim_bt_take`. */
export function decodeBtTxFrame (raw) {
    const b = toBytes(raw);
    if (b.length < 1) throw new RangeError('Empty BT TX frame');
    const tag = b[0];
    switch (tag) {
    case BT_TX_TAG.BLE_ADV: {
        if (b.length < 3) throw new RangeError('Truncated TX_BLE_ADV frame');
        const advLen = b[1];
        if (b.length < 3 + advLen) throw new RangeError('Truncated TX_BLE_ADV adv payload');
        const adv = b.slice(2, 2 + advLen);
        const rspLen = b[2 + advLen];
        if (b.length < 3 + advLen + rspLen) throw new RangeError('Truncated TX_BLE_ADV scan response');
        const scanResponse = b.slice(3 + advLen, 3 + advLen + rspLen);
        return {tag, kind: 'ble-adv', adv, scanResponse, mouldKing: decodeMouldKingAdv(adv)};
    }
    case BT_TX_TAG.BLE_ADV_STOP:
        return {tag, kind: 'ble-adv-stop'};
    case BT_TX_TAG.BLE_SCAN_START:
        if (b.length < 2) throw new RangeError('Truncated TX_BLE_SCAN_START frame');
        return {tag, kind: 'ble-scan-start', active: b[1] !== 0};
    case BT_TX_TAG.BLE_SCAN_STOP:
        return {tag, kind: 'ble-scan-stop'};
    case BT_TX_TAG.BLE_CONNECTED:
        if (b.length < 11) throw new RangeError('Truncated TX_BLE_CONNECTED frame');
        return {
            tag,
            kind: 'ble-connected',
            handle: readU16le(b, 1),
            addrType: b[3],
            addr: b.slice(4, 10),
            peerAddr: formatBtAddr(b.slice(4, 10)),
            guestCentral: b[10] !== 0
        };
    case BT_TX_TAG.BLE_DISCONNECTED:
        if (b.length < 4) throw new RangeError('Truncated TX_BLE_DISCONNECTED frame');
        return {tag, kind: 'ble-disconnected', handle: readU16le(b, 1), reason: b[3]};
    case BT_TX_TAG.BLE_DATA:
        if (b.length < 5) throw new RangeError('Truncated TX_BLE_DATA frame');
        return {
            tag,
            kind: 'ble-data',
            handle: readU16le(b, 1),
            cid: readU16le(b, 3),
            pdu: b.slice(5)
        };
    case BT_TX_TAG.BREDR_INQUIRY_START:
        return {tag, kind: 'bredr-inquiry-start'};
    case BT_TX_TAG.BREDR_CONNECTED:
        if (b.length < 10) throw new RangeError('Truncated TX_BREDR_CONNECTED frame');
        return {
            tag,
            kind: 'bredr-connected',
            handle: readU16le(b, 1),
            addr: b.slice(3, 9),
            peerAddr: formatBtAddr(b.slice(3, 9)),
            initiator: b[9] !== 0
        };
    case BT_TX_TAG.BREDR_DISCONNECTED:
        if (b.length < 4) throw new RangeError('Truncated TX_BREDR_DISCONNECTED frame');
        return {tag, kind: 'bredr-disconnected', handle: readU16le(b, 1), reason: b[3]};
    case BT_TX_TAG.BREDR_ACL:
        if (b.length < 5) throw new RangeError('Truncated TX_BREDR_ACL frame');
        return {
            tag,
            kind: 'bredr-acl',
            handle: readU16le(b, 1),
            cid: readU16le(b, 3),
            pdu: b.slice(5)
        };
    case BT_TX_TAG.RESET:
        return {tag, kind: 'reset'};
    default:
        return {tag, kind: 'unknown', raw: b.slice()};
    }
}

/** Encode an inbound (`host -> controller`) binary frame for `esp32sim_bt_inject`. */
export function encodeBtRxFrame (frame) {
    if (frame instanceof Uint8Array) return frame;
    if (!frame || typeof frame !== 'object') {
        throw new TypeError('encodeBtRxFrame expects a Uint8Array or frame object');
    }
    switch (frame.tag) {
    case BT_RX_TAG.BLE_REPORT: {
        const addr = parseBtAddr(frame.addr ?? DEFAULT_LOCAL_ADDR);
        const adv = toBytes(frame.adv).slice(0, 31);
        const rsp = toBytes(frame.scanResponse).slice(0, 31);
        const out = new Uint8Array(13 + adv.length + rsp.length);
        out[0] = BT_RX_TAG.BLE_REPORT;
        out[1] = frame.eventType ?? 0x00;
        out[2] = frame.addrType ?? 0x00;
        out.set(addr, 3);
        out[9] = (frame.rssi ?? -55) & 0xff;
        out[10] = frame.active ? 1 : 0;
        out[11] = adv.length;
        out.set(adv, 12);
        out[12 + adv.length] = rsp.length;
        out.set(rsp, 13 + adv.length);
        return out;
    }
    case BT_RX_TAG.BLE_CONNECT: {
        const addr = parseBtAddr(frame.addr);
        const out = new Uint8Array(8);
        out[0] = BT_RX_TAG.BLE_CONNECT;
        out[1] = frame.addrType ?? 0x00;
        out.set(addr, 2);
        return out;
    }
    case BT_RX_TAG.BLE_DISCONNECT: {
        const out = new Uint8Array(4);
        out[0] = BT_RX_TAG.BLE_DISCONNECT;
        writeU16le(out, 1, frame.handle ?? LE_HANDLE_MIN);
        out[3] = frame.reason ?? 0x13;
        return out;
    }
    case BT_RX_TAG.BLE_DATA: {
        const pdu = toBytes(frame.pdu);
        const out = new Uint8Array(5 + pdu.length);
        out[0] = BT_RX_TAG.BLE_DATA;
        writeU16le(out, 1, frame.handle ?? LE_HANDLE_MIN);
        writeU16le(out, 3, frame.cid ?? L2CAP_CID_ATT);
        out.set(pdu, 5);
        return out;
    }
    case BT_RX_TAG.BREDR_DEVICE_ADD: {
        const addr = parseBtAddr(frame.addr);
        const cod = toBytes(frame.cod ?? [0x04, 0x08, 0x00]).slice(0, 3);
        const pin = textEncoder.encode(frame.pin ?? '').slice(0, 16);
        const name = textEncoder.encode(frame.name ?? '').slice(0, 248);
        const out = new Uint8Array(14 + pin.length + name.length);
        out[0] = BT_RX_TAG.BREDR_DEVICE_ADD;
        out.set(addr, 1);
        out.set(cod, 7);
        out[10] = (frame.rssi ?? -50) & 0xff;
        out[11] = frame.ssp ? 1 : 0;
        out[12] = pin.length;
        out.set(pin, 13);
        out[13 + pin.length] = name.length;
        out.set(name, 14 + pin.length);
        return out;
    }
    case BT_RX_TAG.BREDR_DEVICES_CLEAR:
        return new Uint8Array([BT_RX_TAG.BREDR_DEVICES_CLEAR]);
    case BT_RX_TAG.BREDR_CONNECT_REQUEST: {
        const addr = parseBtAddr(frame.addr);
        const cod = toBytes(frame.cod ?? [0x04, 0x08, 0x00]).slice(0, 3);
        const out = new Uint8Array(10);
        out[0] = BT_RX_TAG.BREDR_CONNECT_REQUEST;
        out.set(addr, 1);
        out.set(cod, 7);
        return out;
    }
    case BT_RX_TAG.BREDR_DISCONNECT: {
        const out = new Uint8Array(4);
        out[0] = BT_RX_TAG.BREDR_DISCONNECT;
        writeU16le(out, 1, frame.handle ?? BREDR_HANDLE_MIN);
        out[3] = frame.reason ?? 0x13;
        return out;
    }
    case BT_RX_TAG.BREDR_ACL: {
        const pdu = toBytes(frame.pdu);
        const out = new Uint8Array(5 + pdu.length);
        out[0] = BT_RX_TAG.BREDR_ACL;
        writeU16le(out, 1, frame.handle ?? BREDR_HANDLE_MIN);
        writeU16le(out, 3, frame.cid ?? L2CAP_CID_SIGNALING);
        out.set(pdu, 5);
        return out;
    }
    default:
        throw new RangeError(`Unknown BT RX frame tag: ${frame.tag}`);
    }
}

// ---------------------------------------------------------------------------
// Packed `esp32sim_bw_*` peripheral record decoders
// ---------------------------------------------------------------------------

/** Decode packed 12-byte LE GPIO records: `[cycle: u64, pin: u8, level: u8, reserved: u16]`. */
export function decodeBwGpioRecords (bytes) {
    const b = toBytes(bytes);
    const out = [];
    for (let off = 0; off + 12 <= b.length; off += 12) {
        out.push({
            cycle: readU64le(b, off),
            pin: b[off + 8],
            level: b[off + 9] !== 0 ? 1 : 0
        });
    }
    return out;
}

/** Decode packed RMT records: `[pin: u8, reserved: u8, bit_count: u16, byte_len: u16, bytes[byte_len]]`. */
export function decodeBwRmtRecords (bytes) {
    const b = toBytes(bytes);
    const out = [];
    let off = 0;
    while (off + 6 <= b.length) {
        const pin = b[off];
        const bitCount = readU16le(b, off + 2);
        const byteLen = readU16le(b, off + 4);
        if (off + 6 + byteLen > b.length) break;
        out.push({
            pin,
            bitCount,
            bytes: b.slice(off + 6, off + 6 + byteLen)
        });
        off += 6 + byteLen;
    }
    return out;
}

/** Decode packed 16-byte LE UART TX records: `[cycle: u64, baud: u32, port: u8, byte: u8, reserved: u16]`. */
export function decodeBwUartTxRecords (bytes) {
    const b = toBytes(bytes);
    const out = [];
    for (let off = 0; off + 16 <= b.length; off += 16) {
        out.push({
            cycle: readU64le(b, off),
            baud: readU32le(b, off + 8),
            port: b[off + 12],
            byte: b[off + 13]
        });
    }
    return out;
}

/** Decode packed GP-SPI TX records: `[host: u8, miso: u8, tx_len: u16, sclk: u64, mosi: u64, cs: u64, tx[tx_len]]`. */
export function decodeBwSpiRecords (bytes) {
    const b = toBytes(bytes);
    const out = [];
    let off = 0;
    while (off + 28 <= b.length) {
        const host = b[off];
        const miso = b[off + 1];
        const txLen = readU16le(b, off + 2);
        const sclk = readU64le(b, off + 4);
        const mosi = readU64le(b, off + 12);
        const cs = readU64le(b, off + 20);
        if (off + 28 + txLen > b.length) break;
        out.push({
            host,
            miso: miso === 0xff ? null : miso,
            sclk,
            mosi,
            cs,
            tx: b.slice(off + 28, off + 28 + txLen)
        });
        off += 28 + txLen;
    }
    return out;
}

// ---------------------------------------------------------------------------
// Esp32SimBridge controller
// ---------------------------------------------------------------------------

/**
 * Controller managing an `esp32sim` static non-JIT Wasm instance, its
 * `esp32sim_bt_*` VHCI radio bridge, and its `esp32sim_bw_*` breadboard pin
 * state synchronization.
 */
export class Esp32SimBridge {
    /**
     * @param {object} [options]
     * @param {string|Uint8Array} [options.addr] Local Bluetooth MAC address
     * @param {string} [options.band=''] Optional air band suffix for isolation
     * @param {function} [options.onLog] Host log callback for `env.host_log`
     * @param {function} [options.onBtTxFrame] Optional listener for decoded BT TX frames
     * @param {object} [options.airBus] Optional `air.js`-compatible bus (`{ joinAir, leaveAir, airSend }`) or adapter
     * @param {boolean} [options.requireNonJit=true] Reject Wasm binaries importing JIT host hooks
     */
    constructor ({
        addr = DEFAULT_LOCAL_ADDR,
        band = '',
        onLog = null,
        onBtTxFrame = null,
        airBus = null,
        requireNonJit = true
    } = {}) {
        this.localAddrBytes = parseBtAddr(addr);
        this.localAddr = formatBtAddr(this.localAddrBytes);
        this.band = band;
        this.onLog = onLog;
        this.onBtTxFrame = onBtTxFrame;
        this.requireNonJit = requireNonJit;

        this.wasm = null;
        this.emuPtr = 0;
        this.booted = false;
        this.btBridgeEnabled = false;
        this.boardEnabled = false;
        this.disposed = false;
        this.logs = [];
        this.totalCycles = 0;

        /** Pin state maps synchronized across simulation slices. */
        this._gpioState = new Map();
        this._adcState = new Map();
        this._rmtLast = new Map();
        this._uartTxBuffers = new Map();
        this._spiHistory = [];

        /** Active BT connection tracking for air-bus routing. */
        this.leConnections = new Map();
        this.bredrConnections = new Map();
        this.advertising = false;
        this.scanning = false;

        this._airBus = null;
        this._airMembers = [];
        if (airBus) this.attachAirBus(airBus);
    }

    _space (base) {
        return this.band ? `${base}:${this.band}` : base;
    }

    _ensureLoaded () {
        if (this.disposed) throw new Error('Esp32SimBridge has been disposed');
        if (!this.wasm) throw new Error('Esp32SimBridge: call loadWasm() first');
    }

    _withWasmBuffer (bytes, fn) {
        const data = toBytes(bytes);
        if (this.wasm.memory && typeof this.wasm.esp32sim_alloc === 'function') {
            const ptr = this.wasm.esp32sim_alloc(data.length);
            new Uint8Array(this.wasm.memory.buffer, ptr, data.length).set(data);
            try {
                return fn(ptr, data.length);
            } finally {
                if (typeof this.wasm.esp32sim_free === 'function') {
                    this.wasm.esp32sim_free(ptr, data.length);
                }
            }
        }
        return fn(data, data.length);
    }

    _readMemorySlice (ptr, len) {
        if (!ptr || !len || !this.wasm?.memory) return new Uint8Array(0);
        return new Uint8Array(this.wasm.memory.buffer, ptr, len).slice();
    }

    /**
     * Load an App-Store-safe non-JIT `esp32sim` Wasm module (sole host import:
     * `env.host_log`), a `WebAssembly.Instance`, or a mock exports object.
     */
    async loadWasm (source, options = {}) {
        if (this.disposed) throw new Error('Esp32SimBridge has been disposed');
        const hostLog = (ptr, len) => {
            if (!this.wasm?.memory || len <= 0) return;
            const msg = textDecoder.decode(new Uint8Array(this.wasm.memory.buffer, ptr, len));
            this.logs.push(msg);
            if (typeof this.onLog === 'function') this.onLog(msg);
        };
        const importObject = {env: {host_log: hostLog}};

        let exportsObj = null;
        if (source instanceof Uint8Array || source instanceof ArrayBuffer || ArrayBuffer.isView(source)) {
            const wasmBytes = toBytes(source);
            const mod = await WebAssembly.compile(wasmBytes);
            if (this.requireNonJit) {
                for (const imp of WebAssembly.Module.imports(mod)) {
                    if (FORBIDDEN_JIT_IMPORTS.has(imp.name)) {
                        throw new Error(`Forbidden JIT Wasm import "${imp.module}.${imp.name}" rejected in non-JIT mode`);
                    }
                    if (imp.module !== 'env' || imp.name !== 'host_log') {
                        throw new Error(`Unexpected Wasm import "${imp.module}.${imp.name}" (only env.host_log is permitted)`);
                    }
                }
            }
            const instance = await WebAssembly.instantiate(mod, importObject);
            exportsObj = instance.exports;
        } else if (typeof WebAssembly !== 'undefined' && source instanceof WebAssembly.Module) {
            if (this.requireNonJit) {
                for (const imp of WebAssembly.Module.imports(source)) {
                    if (FORBIDDEN_JIT_IMPORTS.has(imp.name)) {
                        throw new Error(`Forbidden JIT Wasm import "${imp.module}.${imp.name}" rejected in non-JIT mode`);
                    }
                }
            }
            const instance = await WebAssembly.instantiate(source, importObject);
            exportsObj = instance.exports;
        } else if (typeof WebAssembly !== 'undefined' && source instanceof WebAssembly.Instance) {
            exportsObj = source.exports;
        } else if (source && typeof source === 'object') {
            exportsObj = source.exports || source;
        } else {
            throw new TypeError('loadWasm expects Wasm bytes, WebAssembly.Module/Instance, or an exports object');
        }

        this.wasm = exportsObj;
        if (typeof this.wasm.esp32sim_new === 'function') {
            if (this.wasm.esp32sim_new.length >= 4) {
                const boardName = typeof options.board === 'string' ? options.board : 'esp32';
                const boardBytes = textEncoder.encode(boardName);
                const flashMb = options.flashMb ?? 4;
                const psramMb = options.psramMb ?? 0;
                this.emuPtr = this._withWasmBuffer(boardBytes, (ptr, len) =>
                    this.wasm.esp32sim_new(ptr, len, flashMb, psramMb)
                );
            } else {
                this.emuPtr = this.wasm.esp32sim_new(options.chipId ?? 0);
            }
        } else {
            this.emuPtr = 1;
        }

        if (options.enableBoard !== false && typeof this.wasm.esp32sim_bw_board_enable === 'function') {
            const rc = this.wasm.esp32sim_bw_board_enable(this.emuPtr);
            this.boardEnabled = rc === 0;
        }

        return this;
    }

    /**
     * Load firmware/ROM/ELF images, enable the virtual BT controller + binary
     * bridge (`esp32sim_ble_virtual` + `esp32sim_bt_bridge_enable`), and boot.
     */
    loadFirmware (firmware, options = {}) {
        this._ensureLoaded();
        const fw = firmware instanceof Uint8Array || ArrayBuffer.isView(firmware) || firmware instanceof ArrayBuffer
            ? {app: toBytes(firmware)}
            : (firmware || {});

        if (typeof this.wasm.esp32sim_load === 'function') {
            const segments = [];
            if (fw.rom) segments.push({offset: fw.romOffset ?? 0, bytes: toBytes(fw.rom), kind: 0});
            if (fw.flash) segments.push({offset: fw.flashOffset ?? 0, bytes: toBytes(fw.flash), kind: 1});
            if (fw.app) segments.push({offset: fw.appOffset ?? 0x10000, bytes: toBytes(fw.app), kind: 2});
            if (Array.isArray(fw.images)) {
                for (const img of fw.images) {
                    segments.push({offset: img.offset ?? 0, bytes: toBytes(img.bytes), kind: img.kind ?? 1});
                }
            }
            for (const seg of segments) {
                this._withWasmBuffer(seg.bytes, (ptr, len) => {
                    if (this.wasm.esp32sim_load.length === 4) {
                        if (seg.offset !== undefined && seg.offset !== null && typeof this.wasm.esp32sim_load_at === 'function') {
                            this.wasm.esp32sim_load_at(this.emuPtr, seg.offset, ptr, len);
                        } else {
                            this.wasm.esp32sim_load(this.emuPtr, seg.kind, ptr, len);
                        }
                    } else {
                        this.wasm.esp32sim_load(this.emuPtr, seg.offset, ptr, len, seg.kind);
                    }
                });
            }
        }

        if (options.enableBt !== false) {
            if (fw.elf && typeof this.wasm.esp32sim_ble_virtual === 'function') {
                this._withWasmBuffer(fw.elf, (ptr, len) => {
                    this.wasm.esp32sim_ble_virtual(this.emuPtr, ptr, len);
                });
            }
            if (typeof this.wasm.esp32sim_bt_bridge_enable === 'function') {
                const rc = this.wasm.esp32sim_bt_bridge_enable(this.emuPtr, 1);
                this.btBridgeEnabled = rc === 0;
            }
        }

        if (options.autoBoot !== false && typeof this.wasm.esp32sim_boot === 'function') {
            this.wasm.esp32sim_boot(this.emuPtr, options.appDirect ? 1 : 0);
            this.booted = true;
        }
        return this;
    }

    /** Attach an `air.js`-compatible bus (`{ joinAir, leaveAir, airSend }`) or adapter. */
    attachAirBus (bus) {
        this.detachAirBus();
        this._airBus = bus;
        if (bus && typeof bus.joinAir === 'function') {
            this._airMembers = [
                bus.joinAir(this._space('ble:adv'), {
                    addr: () => this.localAddr,
                    state: this,
                    deliver: (pkt, fromAddr) => this._onAirAdv(pkt, fromAddr)
                }),
                bus.joinAir(this._space('ble:gatt'), {
                    addr: () => this.localAddr,
                    state: this,
                    deliver: (pkt, fromAddr) => this._onAirGatt(pkt, fromAddr)
                }),
                bus.joinAir(this._space('btc:rfcomm'), {
                    addr: () => this.localAddr,
                    state: this,
                    deliver: (pkt, fromAddr) => this._onAirRfcomm(pkt, fromAddr)
                })
            ];
        }
        return this;
    }

    /** Detach any attached air bus. */
    detachAirBus () {
        if (this._airBus && typeof this._airBus.leaveAir === 'function') {
            for (const member of this._airMembers) {
                this._airBus.leaveAir(member);
            }
        }
        this._airMembers = [];
        this._airBus = null;
    }

    /** Advance the emulator by one slice and synchronize BT + breadboard I/O. */
    step (cycles = 240000, unixMs = Date.now()) {
        this._ensureLoaded();
        if (typeof this.wasm.esp32sim_run === 'function') {
            this.wasm.esp32sim_run(this.emuPtr, cycles, unixMs);
        }
        this.totalCycles += Number(cycles) || 0;

        const gpioEvents = this._drainGpio();
        const rmtFrames = this._drainRmt();
        const uartTx = this._drainUartTx();
        const spiTransfers = this._drainSpi();
        const btFrames = this.drainBtFrames();

        return {cycles, btFrames, gpioEvents, rmtFrames, uartTx, spiTransfers};
    }

    /** Return synchronized breadboard state for a single pin or the full snapshot. */
    getPinState (pin) {
        if (pin !== undefined && pin !== null) {
            return {
                pin,
                digital: this._gpioState.has(pin) ? this._gpioState.get(pin) : 0,
                adcRaw: this._adcState.has(pin) ? this._adcState.get(pin) : null,
                rmtLast: this._rmtLast.has(pin) ? this._rmtLast.get(pin) : null
            };
        }
        return {
            gpio: Object.fromEntries(this._gpioState.entries()),
            adc: Object.fromEntries(this._adcState.entries()),
            rmt: Object.fromEntries(this._rmtLast.entries()),
            uart: Object.fromEntries(
                [...this._uartTxBuffers.entries()].map(([port, bytes]) => [port, Uint8Array.from(bytes)])
            ),
            spi: this._spiHistory.slice()
        };
    }

    /**
     * Drive a host/breadboard input into the SoC (`digital`, `adc`, `uart`, or `spi`).
     */
    setPinInput (pin, value, mode = 'digital') {
        this._ensureLoaded();
        if (mode === 'adc') {
            const raw = Math.max(0, Math.min(4095, Math.round(Number(value) || 0)));
            this._adcState.set(pin, raw);
            if (typeof this.wasm.esp32sim_bw_adc_set === 'function') {
                return this.wasm.esp32sim_bw_adc_set(this.emuPtr, pin & 0xff, raw) === 0;
            }
            return true;
        }
        if (mode === 'uart') {
            const bytes = toBytes(value);
            if (typeof this.wasm.esp32sim_bw_uart_rx === 'function') {
                return this._withWasmBuffer(bytes, (ptr, len) =>
                    this.wasm.esp32sim_bw_uart_rx(this.emuPtr, pin >>> 0, ptr, len) === 0
                );
            }
            return true;
        }
        if (mode === 'spi') {
            const bytes = toBytes(value);
            if (typeof this.wasm.esp32sim_bw_spi_rx === 'function') {
                return this._withWasmBuffer(bytes, (ptr, len) =>
                    this.wasm.esp32sim_bw_spi_rx(this.emuPtr, ptr, len) === 0
                );
            }
            return true;
        }
        const level = value ? 1 : 0;
        this._gpioState.set(pin, level);
        if (typeof this.wasm.esp32sim_bw_gpio_set === 'function') {
            return this.wasm.esp32sim_bw_gpio_set(this.emuPtr, pin & 0xff, level) === 0;
        }
        return true;
    }

    /** Drain outbound (`controller -> host`) binary VHCI frames and forward to air bus. */
    drainBtFrames () {
        this._ensureLoaded();
        if (typeof this.wasm.esp32sim_bt_take !== 'function') return [];
        const count = this.wasm.esp32sim_bt_take(this.emuPtr);
        if (!count || count <= 0) return [];

        const frames = [];
        for (let i = 0; i < count; i++) {
            const ptr = typeof this.wasm.esp32sim_bt_ptr === 'function'
                ? this.wasm.esp32sim_bt_ptr(this.emuPtr, i)
                : 0;
            const len = typeof this.wasm.esp32sim_bt_len === 'function'
                ? this.wasm.esp32sim_bt_len(this.emuPtr, i)
                : 0;
            if (!ptr || !len) continue;
            const raw = this._readMemorySlice(ptr, len);
            const decoded = decodeBtTxFrame(raw);
            frames.push({raw, decoded});
            this._dispatchBtTx(decoded, raw);
        }
        return frames;
    }

    /** Inject one inbound (`host -> controller`) binary VHCI frame into `esp32sim`. */
    injectBtFrame (frame) {
        this._ensureLoaded();
        if (typeof this.wasm.esp32sim_bt_inject !== 'function') return false;
        const bytes = frame instanceof Uint8Array ? frame : encodeBtRxFrame(frame);
        return this._withWasmBuffer(bytes, (ptr, len) =>
            this.wasm.esp32sim_bt_inject(this.emuPtr, ptr, len) === 0
        );
    }

    /** Release Wasm emulator resources and detach from air bus (idempotent). */
    dispose () {
        if (this.disposed) return;
        this.detachAirBus();
        if (this.wasm && this.emuPtr && typeof this.wasm.esp32sim_delete === 'function') {
            this.wasm.esp32sim_delete(this.emuPtr);
        }
        this.emuPtr = 0;
        this.wasm = null;
        this.booted = false;
        this.btBridgeEnabled = false;
        this.boardEnabled = false;
        this.leConnections.clear();
        this.bredrConnections.clear();
        this._gpioState.clear();
        this._adcState.clear();
        this._rmtLast.clear();
        this._uartTxBuffers.clear();
        this._spiHistory.length = 0;
        this.disposed = true;
    }

    // -- Internal breadboard drains -----------------------------------------

    _drainGpio () {
        if (typeof this.wasm.esp32sim_bw_gpio_take !== 'function') return [];
        const byteLen = this.wasm.esp32sim_bw_gpio_take(this.emuPtr);
        if (!byteLen) return [];
        const ptr = this.wasm.esp32sim_bw_gpio_ptr(this.emuPtr);
        const records = decodeBwGpioRecords(this._readMemorySlice(ptr, byteLen));
        for (const rec of records) {
            this._gpioState.set(rec.pin, rec.level);
        }
        return records;
    }

    _drainRmt () {
        if (typeof this.wasm.esp32sim_bw_rmt_take !== 'function') return [];
        const byteLen = this.wasm.esp32sim_bw_rmt_take(this.emuPtr);
        if (!byteLen) return [];
        const ptr = this.wasm.esp32sim_bw_rmt_ptr(this.emuPtr);
        const records = decodeBwRmtRecords(this._readMemorySlice(ptr, byteLen));
        for (const rec of records) {
            this._rmtLast.set(rec.pin, rec);
        }
        return records;
    }

    _drainUartTx () {
        if (typeof this.wasm.esp32sim_bw_uart_tx_take !== 'function') return [];
        const byteLen = this.wasm.esp32sim_bw_uart_tx_take(this.emuPtr);
        if (!byteLen) return [];
        const ptr = this.wasm.esp32sim_bw_uart_tx_ptr(this.emuPtr);
        const records = decodeBwUartTxRecords(this._readMemorySlice(ptr, byteLen));
        for (const rec of records) {
            if (!this._uartTxBuffers.has(rec.port)) this._uartTxBuffers.set(rec.port, []);
            this._uartTxBuffers.get(rec.port).push(rec.byte);
        }
        return records;
    }

    _drainSpi () {
        if (typeof this.wasm.esp32sim_bw_spi_take !== 'function') return [];
        const byteLen = this.wasm.esp32sim_bw_spi_take(this.emuPtr);
        if (!byteLen) return [];
        const ptr = this.wasm.esp32sim_bw_spi_ptr(this.emuPtr);
        const records = decodeBwSpiRecords(this._readMemorySlice(ptr, byteLen));
        for (const rec of records) {
            this._spiHistory.push(rec);
        }
        return records;
    }

    // -- Internal BT TX -> air.js / listener dispatch -----------------------

    _dispatchBtTx (ev, raw) {
        if (typeof this.onBtTxFrame === 'function') {
            this.onBtTxFrame(ev, raw);
        }

        const [advMember, gattMember, rfcommMember] = this._airMembers;
        const send = this._airBus && typeof this._airBus.airSend === 'function'
            ? this._airBus.airSend
            : null;

        switch (ev.tag) {
        case BT_TX_TAG.BLE_ADV:
            this.advertising = true;
            if (send && advMember) {
                send(advMember, {
                    type: 'ble-adv',
                    eventType: 0x00,
                    addrType: 0,
                    addr: this.localAddrBytes,
                    rssi: -45,
                    adv: ev.adv,
                    scanResponse: ev.scanResponse,
                    mouldKing: ev.mouldKing
                });
            }
            break;
        case BT_TX_TAG.BLE_ADV_STOP:
            this.advertising = false;
            break;
        case BT_TX_TAG.BLE_SCAN_START:
            this.scanning = true;
            break;
        case BT_TX_TAG.BLE_SCAN_STOP:
            this.scanning = false;
            break;
        case BT_TX_TAG.BLE_CONNECTED:
            this.leConnections.set(ev.handle, {
                handle: ev.handle,
                peerAddr: ev.peerAddr,
                addrType: ev.addrType,
                guestCentral: ev.guestCentral
            });
            if (send && gattMember) {
                send(gattMember, {type: 'gatt-connect', handle: ev.handle}, ev.peerAddr);
            }
            break;
        case BT_TX_TAG.BLE_DISCONNECTED: {
            const conn = this.leConnections.get(ev.handle);
            this.leConnections.delete(ev.handle);
            if (conn && send && gattMember) {
                send(gattMember, {type: 'gatt-disconnect', handle: ev.handle, reason: ev.reason}, conn.peerAddr);
            }
            break;
        }
        case BT_TX_TAG.BLE_DATA: {
            const conn = this.leConnections.get(ev.handle);
            if (conn && send && gattMember) {
                send(gattMember, {
                    type: 'gatt-att',
                    handle: ev.handle,
                    cid: ev.cid,
                    pdu: ev.pdu
                }, conn.peerAddr);
            }
            break;
        }
        case BT_TX_TAG.BREDR_INQUIRY_START:
            if (send && rfcommMember) {
                send(rfcommMember, {type: 'bredr-inquiry'});
            }
            break;
        case BT_TX_TAG.BREDR_CONNECTED:
            this.bredrConnections.set(ev.handle, {
                handle: ev.handle,
                peerAddr: ev.peerAddr,
                initiator: ev.initiator
            });
            if (send && rfcommMember) {
                send(rfcommMember, {type: 'bredr-connect', handle: ev.handle}, ev.peerAddr);
            }
            break;
        case BT_TX_TAG.BREDR_DISCONNECTED: {
            const conn = this.bredrConnections.get(ev.handle);
            this.bredrConnections.delete(ev.handle);
            if (conn && send && rfcommMember) {
                send(rfcommMember, {type: 'bredr-disconnect', handle: ev.handle, reason: ev.reason}, conn.peerAddr);
            }
            break;
        }
        case BT_TX_TAG.BREDR_ACL: {
            const conn = this.bredrConnections.get(ev.handle);
            if (conn && send && rfcommMember) {
                send(rfcommMember, {
                    type: 'bredr-l2cap',
                    handle: ev.handle,
                    cid: ev.cid,
                    pdu: ev.pdu
                }, conn.peerAddr);
            }
            break;
        }
        case BT_TX_TAG.RESET:
            this.leConnections.clear();
            this.bredrConnections.clear();
            this.advertising = false;
            this.scanning = false;
            break;
        default:
            break;
        }
    }

    // -- Internal air.js -> BT RX injection ---------------------------------

    _onAirAdv (pkt, fromAddr) {
        if (!pkt || pkt.type !== 'ble-adv' || !this.scanning) return;
        this.injectBtFrame({
            tag: BT_RX_TAG.BLE_REPORT,
            eventType: pkt.eventType ?? 0x00,
            addrType: pkt.addrType ?? 0,
            addr: pkt.addr ?? parseBtAddr(fromAddr),
            rssi: pkt.rssi ?? -55,
            active: 1,
            adv: pkt.adv ?? new Uint8Array(0),
            scanResponse: pkt.scanResponse ?? new Uint8Array(0)
        });
    }

    _onAirGatt (pkt, fromAddr) {
        if (!pkt) return;
        if (pkt.type === 'gatt-connect') {
            this.injectBtFrame({
                tag: BT_RX_TAG.BLE_CONNECT,
                addrType: pkt.addrType ?? 0,
                addr: pkt.addr ?? parseBtAddr(fromAddr)
            });
        } else if (pkt.type === 'gatt-disconnect') {
            this.injectBtFrame({
                tag: BT_RX_TAG.BLE_DISCONNECT,
                handle: pkt.handle ?? LE_HANDLE_MIN,
                reason: pkt.reason ?? 0x13
            });
        } else if (pkt.type === 'gatt-att') {
            this.injectBtFrame({
                tag: BT_RX_TAG.BLE_DATA,
                handle: pkt.handle ?? LE_HANDLE_MIN,
                cid: pkt.cid ?? L2CAP_CID_ATT,
                pdu: toBytes(pkt.pdu)
            });
        }
    }

    _onAirRfcomm (pkt, fromAddr) {
        if (!pkt) return;
        if (pkt.type === 'bredr-connect') {
            this.injectBtFrame({
                tag: BT_RX_TAG.BREDR_CONNECT_REQUEST,
                addr: pkt.addr ?? parseBtAddr(fromAddr),
                cod: pkt.cod ?? [0x04, 0x08, 0x00]
            });
        } else if (pkt.type === 'bredr-disconnect') {
            this.injectBtFrame({
                tag: BT_RX_TAG.BREDR_DISCONNECT,
                handle: pkt.handle ?? BREDR_HANDLE_MIN,
                reason: pkt.reason ?? 0x13
            });
        } else if (pkt.type === 'bredr-l2cap') {
            this.injectBtFrame({
                tag: BT_RX_TAG.BREDR_ACL,
                handle: pkt.handle ?? BREDR_HANDLE_MIN,
                cid: pkt.cid ?? L2CAP_CID_SIGNALING,
                pdu: toBytes(pkt.pdu)
            });
        }
    }
}

/**
 * Load the bundled zero-JIT `esp32sim` Wasm asset (`DEFAULT_ESP32SIM_WASM_URL`)
 * into a new (or supplied) `Esp32SimBridge` instance.
 *
 * Accepts an optional `loadBytes(url)` callback (e.g., `fs.readFile` in Node)
 * or falls back to the runtime's local static-asset loader for relative paths.
 *
 * @param {object} [options]
 * @param {string} [options.url=DEFAULT_ESP32SIM_WASM_URL] Relative static asset path
 * @param {function} [options.loadBytes] Async/sync loader returning Wasm bytes for `url`
 * @param {Esp32SimBridge} [options.bridge] Existing bridge instance to load into
 * @param {object} [options.bridgeOptions] Constructor options when creating a new bridge
 * @param {object} [options.wasmOptions] Options forwarded to `bridge.loadWasm(...)`
 * @returns {Promise<Esp32SimBridge>}
 */
export async function loadDefaultEsp32SimWasm ({
    url = DEFAULT_ESP32SIM_WASM_URL,
    loadBytes = null,
    bridge = null,
    bridgeOptions = {},
    wasmOptions = {}
} = {}) {
    let source;
    if (typeof loadBytes === 'function') {
        source = await loadBytes(url);
    } else {
        if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) {
            throw new Error(`loadDefaultEsp32SimWasm only loads bundled relative static assets, got: ${url}`);
        }
        const assetLoader = typeof globalThis !== 'undefined' ? globalThis['fetch'] : null;
        if (typeof assetLoader !== 'function') {
            throw new Error('loadDefaultEsp32SimWasm requires a loadBytes callback in runtimes without a static asset loader');
        }
        const res = await assetLoader(url);
        if (!res || !res.ok) {
            throw new Error(`Failed to load bundled esp32sim Wasm asset (${url}): HTTP ${res ? res.status : 'unknown'}`);
        }
        source = new Uint8Array(await res.arrayBuffer());
    }

    const target = bridge || new Esp32SimBridge(bridgeOptions);
    await target.loadWasm(source, wasmOptions);
    return target;
}

export default Esp32SimBridge;
