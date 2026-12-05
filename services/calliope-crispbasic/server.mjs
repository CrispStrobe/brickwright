#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {createServer} from 'node:http';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Worker} from 'node:worker_threads';
import {buildCalliopeMiniV1} from './build.mjs';

const TARGET = 'calliope-mini-v1';
const PATH = '/compile/' + TARGET;
const LIMIT = 64 * 1024;
const MACOS_EDITOR_ORIGIN = 'tauri://localhost';

function isEditorOrigin (origin) {
    if (origin === MACOS_EDITOR_ORIGIN) return true;
    return /^https?:\/\//.test(origin) && URL.parse(origin)?.origin === origin;
}

async function compileInWorker (compilerEntry, source, signal) {
    signal.throwIfAborted();
    const worker = new Worker(new URL('./compile-worker.mjs', import.meta.url), {
        workerData: {compilerEntry, source, target: TARGET},
        resourceLimits: {maxOldGenerationSizeMb: 128}
    });
    let abort;
    try {
        return await new Promise((resolveResult, reject) => {
            abort = () => reject(signal.reason);
            worker.once('message', ({c, error, line, column}) => {
                if (error) reject(Object.assign(new Error(error), {line, column}));
                else resolveResult(c);
            });
            worker.once('error', reject);
            worker.once('exit', () => reject(new Error('The Calliope BASIC compiler stopped without returning C.')));
            signal.addEventListener('abort', abort, {once: true});
        });
    } finally {
        signal.removeEventListener('abort', abort);
        await worker.terminate();
    }
}

export function createCalliopeCompilerServer ({
    origins, compilerEntry, build = buildCalliopeMiniV1, buildTimeoutMs = 60_000
}) {
    const allowed = new Set(origins);
    if (!allowed.size || [...allowed].some(origin => !isEditorOrigin(origin))) {
        throw new Error('Set BW_CALLIOPE_EDITOR_ORIGINS to explicit editor origins (HTTP, HTTPS, or tauri://localhost).');
    }
    const compilerUrl = pathToFileURL(resolve(compilerEntry)).href;
    let building = false;
    return createServer({requestTimeout: 10_000, headersTimeout: 10_000, connectionsCheckingInterval: 1000}, async (req, res) => {
        const send = (status, body) => {
            if (res.destroyed) return;
            res.writeHead(status, {'content-type': 'application/json', 'cache-control': 'no-store'});
            res.end(body && JSON.stringify(body));
        };
        res.setHeader('vary', 'Origin');
        const origin = req.headers.origin;
        if (!allowed.has(origin)) return send(403, {error: 'This editor origin is not allowed.'});
        res.setHeader('access-control-allow-origin', origin);
        if (req.url !== PATH) return send(404, {error: 'Unknown compiler route.'});
        if (req.method === 'OPTIONS') {
            res.setHeader('access-control-allow-methods', 'POST');
            res.setHeader('access-control-allow-headers', 'content-type');
            return send(204);
        }
        if (req.method !== 'POST' || req.headers['content-type']?.split(';', 1)[0].trim() !== 'application/json') {
            return send(415, {error: 'Expected a JSON compile request.'});
        }
        const tooLarge = () => {
            req.resume();
            send(413, {error: 'The compile request exceeds 64 KiB.'});
        };
        if (Number(req.headers['content-length']) > LIMIT) return tooLarge();
        const chunks = [];
        let size = 0;
        try {
            for await (const chunk of req.iterator({destroyOnReturn: false})) {
                size += chunk.length;
                if (size > LIMIT) return tooLarge();
                chunks.push(chunk);
            }
        } catch { return; }
        if (res.destroyed) return;
        let body;
        try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
        catch { return send(400, {error: 'Invalid JSON.'}); }
        if (!body || Object.keys(body).length !== 2 || body.contract !== 1 ||
            typeof body.source !== 'string' || !body.source.trim()) {
            return send(400, {error: 'Expected non-empty CrispBASIC source and contract 1.'});
        }
        if (building) return send(409, {error: 'The compiler is busy.'});
        building = true;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(new Error('The Calliope BASIC build timed out.')), buildTimeoutMs);
        res.once('close', () => controller.abort());
        let work;
        let status, payload;
        try {
            const c = await compileInWorker(compilerUrl, body.source, controller.signal);
            work = await mkdtemp(join(tmpdir(), 'bw-calliope-'));
            const {hex} = await build({c, work, signal: controller.signal});
            status = 200;
            payload = {contract: 1, target: TARGET, hex};
        } catch (error) {
            status = controller.signal.aborted ? 504 : 422;
            payload = {error: error.message, line: error.line, column: error.column};
        } finally {
            clearTimeout(timer);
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
    const compilerEntry = process.env.BW_CALLIOPE_COMPILER_ENTRY;
    if (!compilerEntry) throw new Error('Set BW_CALLIOPE_COMPILER_ENTRY to a trusted CrispBASIC compiler entry.');
    const {compileSource} = await import(pathToFileURL(resolve(compilerEntry)).href);
    compileSource('END', {target: TARGET});
    const origins = (process.env.BW_CALLIOPE_EDITOR_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
    const port = Number(process.env.BW_CALLIOPE_PORT || 8828);
    createCalliopeCompilerServer({origins, compilerEntry}).listen(port, '127.0.0.1', () => {
        console.log(`Calliope mini 1.x compiler listening on http://127.0.0.1:${port}${PATH}`);
    });
}
