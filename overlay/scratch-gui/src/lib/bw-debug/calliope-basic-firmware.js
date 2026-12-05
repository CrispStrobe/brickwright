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

export async function buildCalliopeBasicHex (source, signal) {
    signal.throwIfAborted();
    const controller = new AbortController();
    const cancel = () => controller.abort(signal.reason);
    signal.addEventListener('abort', cancel, {once: true});
    const timeout = setTimeout(() => controller.abort(new Error('The Calliope compiler timed out.')), 70_000);
    try {
        const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({source, contract: 1}), signal: controller.signal});
        const result = await response.json();
        if (!response.ok) throw Object.assign(new Error(result.error || `Calliope compiler HTTP ${response.status}`),
            {line: result.line, column: result.column});
        if (result.contract !== 1 || result.target !== CALLIOPE_BASIC_TARGET) {
            throw new Error('The compiler returned the wrong firmware target.');
        }
        return validateCalliopeBasicHex(result.hex);
    } finally {
        clearTimeout(timeout);
        signal.removeEventListener('abort', cancel);
    }
}
