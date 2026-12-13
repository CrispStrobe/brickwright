#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {createServer} from 'node:http';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildAvrFirmware, buildMicrobitFirmware, buildPybadgeFirmware} from './build.mjs';
import {AVR_BASIC_DEVICES} from '../../overlay/scratch-gui/src/lib/bw-debug/avr-basic-firmware.js';

import {buildEsp8266Basic} from '../esp8266-crispbasic/build.mjs';
import {ESP8266_BASIC_BOOT_FORMAT} from '../../overlay/scratch-gui/src/lib/bw-debug/esp8266-basic-firmware.js';

const LIMIT = 64 * 1024;

export function createPybadgeCompilerServer ({origins, build = buildPybadgeFirmware, buildMicrobit = null, buildMicrobitTft = null, buildMicrobitTftWired = null, buildAvr = null, buildEsp8266 = null}) {
    const allowed = new Set(origins);
    const microbitRoutes = new Map([
        ['/compile/microbit-v2', buildMicrobit],
        ['/compile/microbit-v2-tft', buildMicrobitTft],
        ['/compile/microbit-v2-tft-wired', buildMicrobitTftWired]
    ]);
    let building = false;
    return createServer(async (req, res) => {
        const origin = req.headers.origin;
        const send = (status, body) => {
            if (res.destroyed) return;
            res.writeHead(status, {'content-type': 'application/json', 'cache-control': 'no-store'});
            res.end(body && JSON.stringify(body));
        };
        if (!allowed.has(origin)) return send(403, {error: 'This editor origin is not allowed.'});
        res.setHeader('access-control-allow-origin', origin);
        res.setHeader('vary', 'Origin');
        const microbit = microbitRoutes.get(req.url);
        const microbitTarget = microbit && req.url.slice('/compile/'.length);
        const esp8266 = req.url === '/compile/esp8266-simulator' && buildEsp8266;
        const avrTarget = buildAvr && AVR_BASIC_DEVICES.find(target => req.url === `/compile/avr/${target}`);
        if (req.url !== '/compile' && !microbit && !avrTarget && !esp8266) return send(404, {error: 'Unknown compiler route.'});
        if (req.method === 'OPTIONS') {
            res.setHeader('access-control-allow-methods', 'POST');
            res.setHeader('access-control-allow-headers', 'content-type');
            return send(204);
        }
        if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
            return send(415, {error: 'Expected a JSON compile request.'});
        }
        let raw = '';
        req.setEncoding('utf8');
        try {
            for await (const chunk of req.iterator({destroyOnReturn: false})) {
                raw += chunk;
                if (Buffer.byteLength(raw) > LIMIT) {
                    send(413, {error: 'The compile request exceeds 64 KiB.'});
                    req.resume();
                    return;
                }
            }
        } catch { return; }
        if (res.writableEnded || res.destroyed) return;
        let body;
        try { body = JSON.parse(raw); } catch { return send(400, {error: 'Invalid JSON.'}); }
        // The micro:bit and AVR board routes can also return BASIC line sites (`lines: true`).
        const keys = body && typeof body === 'object' ? Object.keys(body) : [];
        const wantsLines = Boolean(microbit || avrTarget) && keys.includes('lines');
        const wantsTft = req.url === '/compile' && keys.includes('tft');
        if (!body || keys.length !== (wantsLines || wantsTft ? 3 : 2) || (wantsTft && body.tft !== true) || (wantsLines && body.lines !== true) ||
            body.contract !== 1 || typeof body.source !== 'string' || !body.source.trim()) {
            return send(400, {error: 'Expected non-empty CrispBASIC source and contract 1.'});
        }
        if (building) return send(409, {error: 'The compiler is busy.'});
        building = true;
        const controller = new AbortController();
        res.once('close', () => controller.abort());
        let work;
        let status, payload;
        try {
            work = await mkdtemp(join(tmpdir(), 'bw-pybadge-'));
            const request = {source: body.source, work, signal: controller.signal};
            if (avrTarget && wantsLines) {
                const {hex, lines} = await buildAvr({...request, target: avrTarget, lines: true});
                if (!Array.isArray(lines)) throw new Error('This compiler cannot return BASIC line information.');
                payload = {contract: 1, target: avrTarget, hex, lines: {file: 'editor.bas', sites: lines}};
            } else if (avrTarget) {
                const hex = await buildAvr({...request, target: avrTarget});
                payload = {contract: 1, target: avrTarget, hex};
            } else if (microbit) {
                if (wantsLines) {
                    const {hex, lines} = await microbit({...request, lines: true});
                    if (!Array.isArray(lines)) throw new Error('This compiler cannot return BASIC line information.');
                    payload = {contract: 1, target: microbitTarget, hex, lines: {file: 'editor.bas', sites: lines}};
                } else {
                    payload = {contract: 1, target: microbitTarget, hex: await microbit(request)};
                }
            } else if (esp8266) {
                const image = await buildEsp8266(request);
                payload = {contract: 1, target: 'esp8266', bootFormat: ESP8266_BASIC_BOOT_FORMAT, image: image.toString('base64')};
            } else {
                const elf = await build({...request, ...(wantsTft && {tft: true})});
                payload = {contract: 1, elf: elf.toString('base64')};
            }
            status = 200;
        } catch (error) {
            status = 422;
            payload = {error: error.message, line: error.line, column: error.column};
        } finally {
            try { if (work) await rm(work, {recursive: true, force: true}); }
            catch {
                status = 500;
                payload = {error: 'The compiler could not clean up its temporary project.'};
            }
            building = false;
        }
        send(status, payload);
    });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const origins = (process.env.BW_PYBADGE_EDITOR_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
    if (!origins.length || origins.includes('*') || origins.includes('null')) {
        throw new Error('Set BW_PYBADGE_EDITOR_ORIGINS to explicit editor origins.');
    }
    const port = Number(process.env.BW_PYBADGE_PORT || 8788);
    const buildMicrobit = process.env.BW_ENABLE_MICROBIT_BASIC === '1' ? buildMicrobitFirmware : null;
    const buildMicrobitTft = process.env.BW_ENABLE_MICROBIT_BASIC_TFT === '1' ?
        request => buildMicrobitFirmware({...request, tft: true}) : null;
    const buildMicrobitTftWired = process.env.BW_ENABLE_MICROBIT_BASIC_TFT_WIRED === '1' ?
        request => buildMicrobitFirmware({...request, tft: 'wired'}) : null;
    const buildAvr = process.env.BW_ENABLE_AVR_BASIC === '1' ? buildAvrFirmware : null;
    const buildEsp8266 = process.env.BW_ENABLE_ESP8266_BASIC === '1' ? buildEsp8266Basic : null;
    createPybadgeCompilerServer({origins, buildMicrobit, buildMicrobitTft, buildMicrobitTftWired, buildAvr, buildEsp8266}).listen(port, '127.0.0.1', () => {
        console.log(`CrispBASIC compiler listening on http://127.0.0.1:${port}`);
    });
}
