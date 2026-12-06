// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';
import {validateBasicFirmwareHex} from './microbit-basic-firmware.js';

export const CALLIOPE_BASIC_TARGET = 'calliope-mini-v1';
export const CALLIOPE_BASIC_PROFILE = `source:${CALLIOPE_BASIC_TARGET}`;
export const CALLIOPE_BASIC_RUN_ACTION = 'bw-basic-run-calliope';
export const CALLIOPE_BASIC_BOARD = `board:${CALLIOPE_BASIC_TARGET}`;

let endpoint;
try { endpoint = process.env.BW_CRISPBASIC_CALLIOPE_ENDPOINT; } catch { /* Unbundled browser. */ }

export const calliopeBasicRunAvailable = (device, toolchains = remoteToolchainsAllowed()) =>
    device === 'calliopemini' && Boolean(endpoint) && toolchains;

export function validateCalliopeBasicHex (hex) {
    return validateBasicFirmwareHex(hex, {label: 'Calliope mini 1.x', flashStart: 0x18000,
        flashEnd: 0x3c000, ramStart: 0x20002000, ramEnd: 0x20004000});
}

export function readCalliopeOutputs (sim) {
    const bytes = sim.read_memory(0x50000504, 20);
    const gpio = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const output = gpio.getUint32(0, true);
    const direction = gpio.getUint32(16, true);
    return Object.fromEntries([0, 1, 2, 22].map((pin, index) => {
        const mask = 1 << pin;
        return [`p${index}`, direction & mask ? Boolean(output & mask) : null];
    }));
}

const FLASH_START = 0x18000;
const FLASH_END = 0x3c000;

/** The service's BASIC line sites, kept only when well formed and inside the application flash. */
export function calliopeLineSites (lines) {
    if (!lines || lines.file !== 'editor.bas' || !Array.isArray(lines.sites)) return null;
    const sites = lines.sites.filter(site => site && [site.start, site.end, site.line].every(Number.isSafeInteger) &&
        site.start >= FLASH_START && site.end <= FLASH_END && site.start < site.end && site.line >= 1)
        .map(({start, end, line}) => ({start, end, line}));
    return sites.length ? sites : null;
}

/**
 * Compile on the configured service. With `lines`, ask for BASIC line sites
 * too; a service from before that option refuses the extra key (HTTP 400),
 * and the build is then repeated without it, so Run never depends on it.
 */
export async function buildCalliopeBasicFirmware (source, signal, {lines = false, url = endpoint,
    fetcher = (...args) => fetch(...args)} = {}) {
    signal.throwIfAborted();
    const controller = new AbortController();
    const cancel = () => controller.abort(signal.reason);
    signal.addEventListener('abort', cancel, {once: true});
    const timeout = setTimeout(() => controller.abort(new Error('The Calliope compiler timed out.')), 70_000);
    const request = async withLines => {
        const response = await fetcher(url, {method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(withLines ? {source, contract: 1, lines: true} : {source, contract: 1}),
            signal: controller.signal});
        return {response, result: await response.json()};
    };
    try {
        let {response, result} = await request(lines);
        if (lines && response.status === 400) ({response, result} = await request(false));
        if (!response.ok) throw Object.assign(new Error(result.error || `Calliope compiler HTTP ${response.status}`),
            {line: result.line, column: result.column});
        if (result.contract !== 1 || result.target !== CALLIOPE_BASIC_TARGET) {
            throw new Error('The compiler returned the wrong firmware target.');
        }
        return {hex: validateCalliopeBasicHex(result.hex), lines: lines ? calliopeLineSites(result.lines) : null};
    } finally {
        clearTimeout(timeout);
        signal.removeEventListener('abort', cancel);
    }
}

export async function buildCalliopeBasicHex (source, signal, options = {}) {
    return (await buildCalliopeBasicFirmware(source, signal, options)).hex;
}
