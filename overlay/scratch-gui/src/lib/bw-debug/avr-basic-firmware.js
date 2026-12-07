// SPDX-License-Identifier: BSD-3-Clause
import {remoteToolchainsAllowed} from '../distribution-policy.js';
import {sketchBoardFor} from './arduino-sketch.js';
import {basicFirmwareLineSites} from './microbit-basic-firmware.js';

// Physical simulator address bounds. The compiler reserves bootloader space separately.
const flashBytes = Object.freeze({'arduino-nano': 32 * 1024, 'arduino-mega': 256 * 1024, atmega168p: 16 * 1024});
export const AVR_BASIC_DEVICES = Object.freeze(Object.keys(flashBytes));
export const AVR_BASIC_RUN_ACTION = 'bw-basic-avr-board-run';

let endpoint;
try { endpoint = process.env.BW_CRISPBASIC_AVR_BOARD_ENDPOINT; } catch { /* Unbundled browser. */ }

export const avrBasicRunAvailable = (device, toolchains = remoteToolchainsAllowed()) =>
    AVR_BASIC_DEVICES.includes(device) && Boolean(endpoint) && toolchains;

/**
 * Compile on the configured service. With `lines`, ask for BASIC line sites
 * too (returned as `lines` beside the delivery detail); a service from before
 * that option refuses the extra key (HTTP 400), and the build is then repeated
 * without it, so Run never depends on it.
 */
export async function buildAvrBasicFirmware (source, device, signal, {lines = false, url = endpoint,
    fetcher = (...args) => fetch(...args), available = avrBasicRunAvailable} = {}) {
    signal.throwIfAborted();
    if (!available(device)) throw new Error('The board BASIC compiler is unavailable.');
    const board = sketchBoardFor(device);
    const flashLimitBytes = flashBytes[device];
    const request = async withLines => {
        const response = await fetcher(`${url.replace(/\/$/, '')}/${device}`, {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(withLines ? {source, contract: 1, lines: true} : {source, contract: 1}), signal
        });
        return {response, result: await response.json()};
    };
    let {response, result} = await request(lines);
    if (lines && response.status === 400) ({response, result} = await request(false));
    if (!response.ok) throw Object.assign(new Error(result.error || `AVR BASIC compiler HTTP ${response.status}`),
        {line: result.line, column: result.column});
    if (result.contract !== 1 || result.target !== device || typeof result.hex !== 'string' ||
        result.hex.length > flashLimitBytes * 3 || !/^:00000001FF$/i.test(result.hex.trim().split(/\r?\n/).at(-1))) {
        throw new Error('The compiler did not return a complete HEX image for the selected AVR board.');
    }
    const {hexToSegments} = await import(/* webpackChunkName: "labwired-catalog" */ 'bw-board/hex-app-region.js');
    const segments = hexToSegments(result.hex);
    if (!segments.length || segments[0].addr !== 0 || segments[0].data.length < 2 ||
        segments.some(({addr, data}) => addr + data.length > flashLimitBytes)) {
        throw new Error('The AVR BASIC image must contain a reset vector and fit in application flash.');
    }
    signal.throwIfAborted();
    return {format: 'avr-sketch', target: board.target, kind: board.kind,
        firmware: {name: `${device}-basic.hex`, text: result.hex, fCpu: board.clockHz, device, focusController: true, clearOnStop: true},
        lines: lines ? basicFirmwareLineSites(result.lines, {flashStart: 0, flashEnd: flashLimitBytes}) : null};
}
