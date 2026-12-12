// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';

export const PYBADGE_BASIC_PROFILE = 'source:pybadge';
export const PYBADGE_BASIC_RUN_ACTION = 'bw-basic-run-pybadge';
export const PYBADGE_TFT_RUN_ACTION = 'bw-basic-run-pybadge-tft';
export const PYBADGE_UART_SIM = 'software:pybadge-crispbasic-uart';
let endpoint = null;
try { endpoint = process.env.BW_CRISPBASIC_PYBADGE_ENDPOINT || null; } catch { /* Unbundled browser. */ }

export const pybadgeBasicRunAvailable = (device, toolchains = remoteToolchainsAllowed()) =>
    device === 'pybadge' && Boolean(endpoint) && toolchains;

export async function buildPybadgeBasic (source, signal, {tft = false} = {}) {
    const controller = new AbortController();
    const stop = () => controller.abort(signal.reason);
    if (signal.aborted) stop();
    else signal.addEventListener('abort', stop, {once: true});
    const timer = setTimeout(() => controller.abort(new Error('The PyBadge compiler timed out.')), 310_000);
    let response, result;
    try {
        response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({contract: 1, source, ...(tft && {tft: true})}), signal: controller.signal});
        result = await response.json();
    } finally {
        clearTimeout(timer);
        signal.removeEventListener('abort', stop);
    }
    if (!response.ok) throw Object.assign(new Error(result.error || `PyBadge compiler HTTP ${response.status}`),
        {line: result.line, column: result.column});
    if (result.contract !== 1 || typeof result.elf !== 'string' || result.elf.length > 1024 * 1024) {
        throw new Error('The PyBadge compiler returned an invalid response.');
    }
    const bytes = Uint8Array.from(atob(result.elf), char => char.charCodeAt(0));
    if (bytes.length < 52 || bytes[0] !== 0x7f || bytes[1] !== 0x45 || bytes[2] !== 0x4c || bytes[3] !== 0x46 ||
        bytes[4] !== 1 || bytes[5] !== 1 || bytes[18] !== 40 || bytes[19] !== 0) {
        throw new Error('The PyBadge compiler did not return an ARM ELF.');
    }
    return bytes;
}
