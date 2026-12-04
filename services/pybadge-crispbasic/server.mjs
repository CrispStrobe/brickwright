#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {createServer} from 'node:http';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildPybadgeFirmware} from './build.mjs';

const LIMIT = 64 * 1024;

export function createPybadgeCompilerServer ({origins, build = buildPybadgeFirmware}) {
    const allowed = new Set(origins);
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
        if (req.url !== '/compile') return send(404, {error: 'Unknown PyBadge compiler route.'});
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
        if (!body || Object.keys(body).length !== 2 || body.contract !== 1 ||
            typeof body.source !== 'string' || !body.source.trim()) {
            return send(400, {error: 'Expected non-empty CrispBASIC source and contract 1.'});
        }
        if (building) return send(409, {error: 'The PyBadge compiler is busy.'});
        building = true;
        const controller = new AbortController();
        res.once('close', () => controller.abort());
        let work;
        let status, payload;
        try {
            work = await mkdtemp(join(tmpdir(), 'bw-pybadge-'));
            const elf = await build({source: body.source, work, signal: controller.signal});
            status = 200;
            payload = {contract: 1, elf: elf.toString('base64')};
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
    createPybadgeCompilerServer({origins}).listen(port, '127.0.0.1', () => {
        console.log(`PyBadge compiler listening at http://127.0.0.1:${port}/compile`);
    });
}
