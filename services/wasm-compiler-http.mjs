// SPDX-License-Identifier: BSD-3-Clause
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';

const sourceLimit = 128 * 1024;
const requestLimit = 6 * sourceLimit + 1024;
export const artifactLimit = 2 * 1024 * 1024;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

async function readInput (request, targets) {
    const chunks = [];
    let size = 0;
    for await (const chunk of request.iterator({destroyOnReturn: false})) {
        size += chunk.length;
        if (size > requestLimit) {
            request.resume();
            return null;
        }
        chunks.push(chunk);
    }
    const input = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(Buffer.concat(chunks)));
    if (!input || Object.keys(input).length !== 2 ||
        typeof input.source !== 'string' || !input.source.trim() || input.source.includes('\0') ||
        !targets.has(input.target) || Buffer.byteLength(input.source) > sourceLimit) return null;
    return input;
}

export function createWasmCompilerServer ({origins = [], build, targets, language, isSourceError}) {
    const allowedOrigins = new Set(origins);
    let compiling = false;
    return createServer({requestTimeout: 25000}, async (req, res) => {
        const reply = (status, error) => res.writeHead(status, {'Content-Type': 'application/json'})
            .end(JSON.stringify({error}));
        const origin = req.headers.origin;
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Vary', 'Origin');
        if (origin && !allowedOrigins.has(origin)) return reply(403, 'The requesting origin is not allowed.');
        if (origin) {
            res.setHeader('Access-Control-Allow-Origin', origin);
            res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
            res.setHeader('Access-Control-Expose-Headers', 'X-Wasm-Target, X-Source-SHA256, X-Artifact-SHA256');
        }
        if (req.url === '/health' && req.method === 'GET') return res.writeHead(204).end();
        if (req.url !== '/compile') return reply(404, 'Unknown endpoint.');
        if (req.method === 'OPTIONS') return res.writeHead(204).end();
        if (req.method !== 'POST') return reply(405, `Use POST with a ${language} program and target.`);
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
            return reply(415, 'Use application/json.');
        }
        if (compiling) return reply(429, 'The Wasm compiler is busy.');
        let input;
        try { input = await readInput(req, targets); }
        catch { return reply(400, 'Invalid JSON build request.'); }
        if (!input) return reply(400, `Choose a supported Wasm target and a ${language} listing under 128 KiB.`);
        // Requests can overlap while their bodies arrive.
        if (compiling) return reply(429, 'The Wasm compiler is busy.');
        compiling = true;
        const abort = new AbortController();
        const onClose = () => { if (!res.writableEnded) abort.abort(); };
        res.once('close', onClose);
        const deadline = setTimeout(() => abort.abort(), 23000);
        try {
            const artifact = await build(input, abort.signal);
            if (artifact.length > artifactLimit) throw new Error('Artifact exceeds the Wasm build size limit.');
            if (abort.signal.aborted) {
                if (!res.destroyed) reply(504, 'Wasm compilation timed out.');
                return;
            }
            res.writeHead(200, {
                'Content-Type': 'application/wasm',
                'Content-Length': artifact.length,
                'X-Wasm-Target': input.target,
                'X-Source-SHA256': sha256(input.source),
                'X-Artifact-SHA256': sha256(artifact)
            }).end(artifact);
        } catch (error) {
            if (res.destroyed) return;
            if (abort.signal.aborted) return reply(504, 'Wasm compilation timed out.');
            // Source diagnostics have editor line numbers. Toolchain internals
            // and staging paths stay at the service.
            if (isSourceError(error)) return reply(422, error.message.slice(0, 2048));
            console.error(`${language} toolchain failed:`, error);
            reply(500, `The ${language} Wasm toolchain failed to link the program.`);
        } finally {
            clearTimeout(deadline);
            res.off('close', onClose);
            compiling = false;
        }
    });
}
