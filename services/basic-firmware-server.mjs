// SPDX-License-Identifier: BSD-3-Clause
import {createServer} from 'node:http';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {Worker} from 'node:worker_threads';
import {withBasicLineMarkers} from '../overlay/scratch-gui/src/lib/basic-source-lines.js';

const LIMIT = 64 * 1024;
const BASIC_FILE = 'editor.bas';
const MACOS_EDITOR_ORIGIN = 'tauri://localhost';

function isEditorOrigin (origin) {
    if (origin === MACOS_EDITOR_ORIGIN) return true;
    return /^https?:\/\//.test(origin) && URL.parse(origin)?.origin === origin;
}

async function compileInWorker (target, compilerEntry, source, signal) {
    signal.throwIfAborted();
    const worker = new Worker(new URL('./basic-firmware-compiler-worker.mjs', import.meta.url), {
        workerData: {compilerEntry, source, target},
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
            worker.once('exit', () => reject(new Error('The BASIC compiler stopped without returning C.')));
            signal.addEventListener('abort', abort, {once: true});
        });
    } finally {
        signal.removeEventListener('abort', abort);
        await worker.terminate();
    }
}

export function createBasicFirmwareHandler ({target, origins, compilerEntry, build, buildTimeoutMs = 60_000,
    requestPaths = ['/compile/' + target]}) {
    const paths = new Set(requestPaths);
    const allowed = new Set(origins);
    if (!allowed.size || [...allowed].some(origin => !isEditorOrigin(origin))) {
        throw new Error('Configure explicit editor origins (HTTP, HTTPS, or tauri://localhost).');
    }
    const compilerUrl = pathToFileURL(resolve(compilerEntry)).href;
    let building = false;
    return async (req, res) => {
        const send = (status, body) => {
            if (res.destroyed) return;
            res.writeHead(status, {'content-type': 'application/json', 'cache-control': 'no-store'});
            res.end(body && JSON.stringify(body));
        };
        res.setHeader('vary', 'Origin');
        const origin = req.headers.origin;
        if (!allowed.has(origin)) return send(403, {error: 'This editor origin is not allowed.'});
        res.setHeader('access-control-allow-origin', origin);
        if (!paths.has(req.url)) return send(404, {error: 'Unknown compiler route.'});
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
        // `lines: true` asks for BASIC line sites beside the HEX (source debugging).
        const keys = body && typeof body === 'object' ? Object.keys(body) : [];
        const wantsLines = body?.lines === true;
        if (!body || keys.length !== (keys.includes('lines') ? 3 : 2) || (keys.includes('lines') && !wantsLines) ||
            body.contract !== 1 || typeof body.source !== 'string' || !body.source.trim()) {
            return send(400, {error: 'Expected non-empty CrispBASIC source and contract 1.'});
        }
        if (building) return send(409, {error: 'The compiler is busy.'});
        building = true;
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(new Error('The BASIC build timed out.')), buildTimeoutMs);
        const cancel = () => controller.abort();
        res.once('close', cancel);
        req.once('aborted', cancel);
        req.once('error', cancel);
        let work;
        let status, payload;
        try {
            const c = await compileInWorker(target, compilerUrl, body.source, controller.signal);
            work = await mkdtemp(join(tmpdir(), 'bw-basic-firmware-'));
            const lined = wantsLines ? withBasicLineMarkers(c, {basicPath: BASIC_FILE, cPath: 'program.c', stride: 0}) : c;
            const {hex, lines} = await build({c: lined, work, signal: controller.signal,
                ...(wantsLines ? {lines: true, basicFile: BASIC_FILE} : {})});
            status = 200;
            payload = {contract: 1, target, hex};
            if (wantsLines) {
                if (!Array.isArray(lines)) throw new Error('This compiler cannot return BASIC line information.');
                payload.lines = {file: BASIC_FILE, sites: lines};
            }
        } catch (error) {
            status = controller.signal.aborted ? 504 : 422;
            payload = {error: error.message, line: error.line, column: error.column};
        } finally {
            clearTimeout(timer);
            res.removeListener('close', cancel);
            req.removeListener('aborted', cancel);
            req.removeListener('error', cancel);
            try { if (work) await rm(work, {recursive: true, force: true}); }
            catch {
                status = 500;
                payload = {error: 'The compiler could not clean up its temporary project.'};
            }
            building = false;
        }
        send(status, payload);
    };
}

export function createBasicFirmwareServer (options) {
    return createServer({requestTimeout: 10_000, headersTimeout: 10_000, connectionsCheckingInterval: 1000},
        createBasicFirmwareHandler(options));
}
