// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';

export const MICROBIT_BASIC_SOURCE_PROFILE = 'source:microbit-v2';
export const MICROBIT_BASIC_FIRMWARE_ACTION = 'bw-basic-microbit-hex';
export const MICROBIT_BASIC_RUN_ACTION = 'bw-basic-run-microbit';
export const MICROBIT_TFT_RUN_ACTION = 'bw-basic-run-microbit-tft';
export const MICROBIT_TFT_WIRED_RUN_ACTION = 'bw-basic-run-microbit-tft-wired';
export const MICROBIT_V2_LABWIRED_BOARD = 'board:microbit-v2';

export function readMicrobitP0Output (sim) {
    // The V2 SDK maps the board's edge connector P0 to nRF GPIO P0.02.
    // OUT is at +0x504 and DIR at +0x514 in the P0 peripheral.
    const bytes = sim.read_memory(0x50000504, 20);
    const registers = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const pin = 1 << 2;
    return registers.getUint32(16, true) & pin ? Boolean(registers.getUint32(0, true) & pin) : null;
}
let endpoint = null;
let bundledSimulator = false;
let tftEndpoint = null;
let tftWiredEndpoint = null;
try {
    endpoint = process.env.BW_CRISPBASIC_MICROBIT_ENDPOINT || null;
    bundledSimulator = process.env.BW_MICROBIT_BASIC_SIMULATOR === true;
    tftEndpoint = process.env.BW_CRISPBASIC_MICROBIT_TFT_ENDPOINT || null;
    tftWiredEndpoint = process.env.BW_CRISPBASIC_MICROBIT_TFT_WIRED_ENDPOINT || null;
} catch { /* Unbundled browser. */ }

export const microbitBasicFirmwareAvailable = (device, toolchains = remoteToolchainsAllowed()) =>
    device === 'microbit' && Boolean(endpoint) && toolchains;

export const microbitBasicRunAvailable = (device, toolchains) =>
    bundledSimulator && microbitBasicFirmwareAvailable(device, toolchains);

export const microbitTftRunAvailable = (device, toolchains = remoteToolchainsAllowed()) =>
    device === 'microbit' && bundledSimulator && Boolean(tftEndpoint) && toolchains;

export const microbitTftWiredRunAvailable = (device, toolchains = remoteToolchainsAllowed()) =>
    device === 'microbit' && bundledSimulator && Boolean(tftWiredEndpoint) && toolchains;

export async function microbitV2HexToElf (hex) {
    const [{hexToSegments}, {binToElf}] = await Promise.all([
        import(/* webpackChunkName: "labwired-catalog" */ 'bw-board/hex-app-region.js'),
        import(/* webpackChunkName: "labwired-catalog" */ 'bw-board/bin-to-elf.js')]);
    const [first, ...rest] = hexToSegments(hex);
    if (!first || first.addr !== 0 || first.data.length < 8) throw new Error('The image has no micro:bit V2 reset vector.');
    return binToElf(first.data, {loadAddress: 0, extraSegments: rest.map(({addr, data}) => ({address: addr, bytes: data}))});
}

export function validateMicrobitBasicHex (hex) {
    return validateBasicFirmwareHex(hex, {label: 'micro:bit V2', flashStart: 0,
        flashEnd: 0x80000, ramStart: 0x20000000, ramEnd: 0x20020000});
}

export function validateBasicFirmwareHex (hex, {label, flashStart, flashEnd, ramStart, ramEnd}) {
    const invalid = () => { throw new Error(`The compiler did not return valid ${label} Intel HEX.`); };
    if (typeof hex !== 'string' || hex.length > 2 * 1024 * 1024) invalid();
    const flash = new Int16Array(flashEnd - flashStart).fill(-1);
    let upper = 0;
    let ended = false;
    for (const line of hex.trim().split(/\r?\n/)) {
        if (ended || !/^:(?:[\da-f]{2}){5,260}$/i.test(line)) invalid();
        const record = Uint8Array.from(line.slice(1).match(/../g), octet => parseInt(octet, 16));
        const [count, high, low, type] = record;
        if (record.length !== count + 5 || (record.reduce((sum, octet) => sum + octet, 0) & 255)) invalid();
        const address = high * 256 + low;
        if (type === 0) {
            const start = upper + address - flashStart;
            if (address + count > 0x10000 || start < 0 || start + count > flash.length) invalid();
            for (let i = 0; i < count; i++) {
                if (flash[start + i] !== -1) invalid();
                flash[start + i] = record[4 + i];
            }
        } else if (type === 1 && count === 0 && address === 0) ended = true;
        else if ((type === 2 || type === 4) && count === 2 && address === 0) {
            upper = (record[4] * 256 + record[5]) * (type === 2 ? 16 : 65536);
        } else if ((type !== 3 && type !== 5) || count !== 4 || address !== 0) invalid();
    }
    const vector = flash.subarray(0, 8);
    if (!ended || vector.includes(-1)) invalid();
    const resetTable = new DataView(Uint8Array.from(vector).buffer);
    const sp = resetTable.getUint32(0, true);
    const reset = resetTable.getUint32(4, true) - flashStart;
    if ((sp & 7) || sp <= ramStart || sp > ramEnd || !(reset & 1) ||
        reset < 9 || reset >= flash.length || flash[reset - 1] < 0 || flash[reset] < 0) invalid();
    return hex;
}

/**
 * A compile service's BASIC line sites (`{file, sites}`), kept only when well
 * formed and inside the board's application flash; null when none remain.
 */
export function basicFirmwareLineSites (lines, {flashStart, flashEnd}) {
    if (!lines || lines.file !== 'editor.bas' || !Array.isArray(lines.sites)) return null;
    const sites = lines.sites.filter(site => site && [site.start, site.end, site.line].every(Number.isSafeInteger) &&
        site.start >= flashStart && site.end <= flashEnd && site.start < site.end && site.line >= 1)
        .map(({start, end, line}) => ({start, end, line}));
    return sites.length ? sites : null;
}

/**
 * Compile on the configured service. With `lines`, ask for BASIC line sites
 * too; a service from before that option refuses the extra key (HTTP 400),
 * and the build is then repeated without it, so Run never depends on it.
 */
export async function buildMicrobitBasicFirmware (source, signal, {lines = false, tft = false, url = tft === 'wired' ? tftWiredEndpoint : tft ? tftEndpoint : endpoint,
    fetcher = (...args) => fetch(...args)} = {}) {
    signal.throwIfAborted();
    const controller = new AbortController();
    const cancel = () => controller.abort(signal.reason);
    signal.addEventListener('abort', cancel, {once: true});
    const timer = setTimeout(() => controller.abort(new Error('The micro:bit compiler timed out.')), 310_000);
    const request = async withLines => {
        const response = await fetcher(url, {method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(withLines ? {source, contract: 1, lines: true} : {source, contract: 1}),
            signal: controller.signal});
        return {response, result: await response.json()};
    };
    try {
        let {response, result} = await request(lines);
        if (lines && response.status === 400) ({response, result} = await request(false));
        if (!response.ok) throw Object.assign(new Error(result.error || `micro:bit compiler HTTP ${response.status}`),
            {line: result.line, column: result.column});
        const target = tft === 'wired' ? 'microbit-v2-tft-wired' : tft ? 'microbit-v2-tft' : 'microbit-v2';
        if (result.contract !== 1 || result.target !== target) throw new Error('The compiler returned the wrong firmware target.');
        return {hex: validateMicrobitBasicHex(result.hex),
            lines: lines ? basicFirmwareLineSites(result.lines, {flashStart: 0, flashEnd: 0x80000}) : null};
    } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
    }
}

export async function buildMicrobitBasicHex (source, signal, options = {}) {
    return (await buildMicrobitBasicFirmware(source, signal, options)).hex;
}
