// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';

export const ESP8266_BASIC_PROFILE = 'source:esp8266';
export const ESP8266_BASIC_RUN_ACTION = 'bw-basic-esp8266-run';
export const ESP8266_BASIC_BOOT_FORMAT = 'esp8266-open-runtime';

let endpoint;
try { endpoint = process.env.BW_CRISPBASIC_ESP8266_ENDPOINT; } catch { /* Unbundled browser. */ }

export const esp8266BasicRunAvailable = (device, toolchains = remoteToolchainsAllowed()) =>
    device === 'esp8266' && Boolean(endpoint) && toolchains;

export async function buildEsp8266BasicFirmware (source, signal) {
    signal.throwIfAborted();
    if (!esp8266BasicRunAvailable('esp8266')) throw new Error('The ESP8266 BASIC simulator compiler is unavailable.');
    const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({source, contract: 1}), signal});
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(result.error || `ESP8266 BASIC compiler HTTP ${response.status}`),
        {line: result.line, column: result.column});
    if (result.contract !== 1 || result.target !== 'esp8266' || result.bootFormat !== ESP8266_BASIC_BOOT_FORMAT ||
        typeof result.image !== 'string' || result.image.length > Math.ceil(0x100000 / 3) * 4) {
        throw new Error('The compiler did not return an ESP8266 open-runtime image.');
    }
    const bytes = Uint8Array.from(atob(result.image), char => char.charCodeAt(0));
    if (bytes.length < 8 || bytes.length > 0x100000 || bytes[0] !== 0xe9) {
        throw new Error('The compiler returned an invalid ESP8266 boot image.');
    }
    signal.throwIfAborted();
    return {format: 'firmware', target: 'esp8266', kind: 'esp8266',
        firmware: {name: 'esp8266-basic.bin', bytes, device: 'esp8266', focusController: true, clearOnStop: true}};
}
