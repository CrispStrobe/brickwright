// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';
import {createKim1Tty} from './kim1-tty.js';

export const KIM1_BASIC_PROFILE = 'source:kim1';
export const KIM1_BASIC_RUN_ACTION = 'bw-basic-run-kim1';

let endpoint;
try { endpoint = process.env.BW_CRISPBASIC_KIM1_ENDPOINT; } catch { /* Unbundled browser. */ }

export const kim1BasicRunAvailable = (device, toolchains = remoteToolchainsAllowed()) =>
    device === 'kim1' && Boolean(endpoint) && toolchains;

export async function buildKim1BasicHex (source, signal) {
    signal.throwIfAborted();
    const controller = new AbortController();
    const abort = () => controller.abort(signal.reason);
    signal.addEventListener('abort', abort, {once: true});
    const timeout = setTimeout(() => controller.abort(new Error('The KIM-1 BASIC compiler timed out.')), 70_000);
    try {
        const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({source, contract: 1}), signal: controller.signal});
        const httpError = `KIM-1 compiler HTTP ${response.status}`;
        let result;
        try {
            result = await response.json();
        } catch (error) {
            controller.signal.throwIfAborted();
            throw new Error(response.ok ? 'The KIM-1 compiler returned an invalid response.' : httpError,
                {cause: error});
        }
        if (!response.ok) throw Object.assign(new Error(result?.error || httpError),
            {line: result?.line, column: result?.column});
        if (result?.contract !== 1 || result.target !== 'kim1') {
            throw new Error('The compiler returned the wrong firmware target.');
        }
        return result.hex;
    } finally {
        clearTimeout(timeout);
        signal.removeEventListener('abort', abort);
    }
}

export async function createKim1BasicTerminal (hex, locale = 'en') {
    const invalid = () => new Error('Expected contiguous KIM-1 Intel HEX from $2000 through at most $3BFF.');
    if (typeof hex !== 'string' || hex.length > 65536) throw invalid();
    const records = hex.trim().split(/\r?\n/);
    if (records.pop()?.toUpperCase() !== ':00000001FF' ||
        !records.every(line => /^:[0-9a-f]{6}00(?:[0-9a-f]{2})+$/i.test(line))) throw invalid();
    const {parseKim1Program} = await import(/* webpackChunkName: "bw-kim1-tty" */ 'bw-board/kim1-machine.js');
    const {image, start} = parseKim1Program(hex);
    const count = Object.keys(image).length;
    if (start !== 0x2000 || count > 0x1c00 ||
        !Array.from({length: count}, (_, index) => 0x2000 + index).every(address => Object.hasOwn(image, address))) {
        throw invalid();
    }
    return createKim1Tty({
        locale, setup: control => control('loadProgram', hex),
        boot: '2000 G', bootPrompt: /KIM>[\s\S]+\r?\nKIM>$/, commandPrompt: /(?:^|\r?\n)KIM>$/,
        title: 'KIM-1 · CrispBASIC', inputLabel: 'KIM-1 TTY'
    });
}
