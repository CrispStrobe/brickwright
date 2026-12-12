// SPDX-License-Identifier: BSD-3-Clause
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileSource} from '../../packages/crisp-basic/src/compiler/index.mjs';
import {buildCompiledC} from '../../packages/crisp-basic/src/compiler-targets.mjs';

const {commit: revision} = JSON.parse(await readFile(new URL('../../crispbasic-compiler.lock.json', import.meta.url), 'utf8'));
const targets = new Set(['wasm32-wasi', 'wasm32-brickwright']);
const sourceLimit = 128 * 1024;
const requestLimit = 6 * sourceLimit + 1024;
const artifactLimit = 2 * 1024 * 1024;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export async function buildCrispBasicWasm ({source, target, assembler, debug = false}, signal) {
    const directory = await mkdtemp(join(tmpdir(), 'bw-crispbasic-wasm-'));
    try {
        const {c} = compileSource(source, {target, assembler, debug, filename: 'editor.bas'});
        const sourcePath = join(directory, 'program.c');
        const output = join(directory, 'program.wasm');
        await writeFile(sourcePath, c);
        await buildCompiledC({target, sourcePath, output, timeoutMs: 20000, signal});
        if ((await stat(output)).size > artifactLimit) throw new Error('Artifact exceeds the Wasm build size limit.');
        return await readFile(output);
    } finally {
        await rm(directory, {force: true, recursive: true});
    }
}

async function readInput (request) {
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
    // Only the Electron debugger opts in to guest assembly. No arbitrary
    // compiler options, board descriptors or file access cross this boundary.
    if (!input || Object.keys(input).some(key => !['source', 'target', 'assembler', 'debug'].includes(key)) ||
        (Object.hasOwn(input, 'debug') && (input.debug !== true || input.assembler !== 'nmos6502')) ||
        (Object.hasOwn(input, 'assembler') && input.assembler !== 'nmos6502') ||
        typeof input.source !== 'string' || !input.source.trim() || input.source.includes('\0') ||
        !targets.has(input.target) || Buffer.byteLength(input.source) > sourceLimit) return null;
    return input;
}

export function createCrispBasicWasmServer ({origins = [], build = buildCrispBasicWasm} = {}) {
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
            res.setHeader('Access-Control-Expose-Headers', 'X-Wasm-Target, X-Wasm-Assembler, X-Wasm-Debug, X-Source-SHA256, X-Artifact-SHA256, X-CrispBASIC-Revision');
        }
        if (req.url === '/health' && req.method === 'GET') return res.writeHead(204).end();
        if (req.url !== '/compile') return reply(404, 'Unknown endpoint.');
        if (req.method === 'OPTIONS') return res.writeHead(204).end();
        if (req.method !== 'POST') return reply(405, 'Use POST with a BASIC program and target.');
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
            return reply(415, 'Use application/json.');
        }
        if (compiling) return reply(429, 'The Wasm compiler is busy.');
        let input;
        try { input = await readInput(req); }
        catch { return reply(400, 'Invalid JSON build request.'); }
        if (!input) return reply(400, 'Choose a supported Wasm target and a BASIC listing under 128 KiB.');
        // Requests can overlap while their bodies arrive.
        if (compiling) return reply(429, 'The Wasm compiler is busy.');
        compiling = true;
        const abort = new AbortController();
        const onClose = () => { if (!res.writableEnded) abort.abort(); };
        res.once('close', onClose);
        const deadline = setTimeout(() => abort.abort(), 23000);
        try {
            const artifact = await build(input, abort.signal);
            if (abort.signal.aborted) {
                if (!res.destroyed) reply(504, 'Wasm compilation timed out.');
                return;
            }
            res.writeHead(200, {
                'Content-Type': 'application/wasm',
                'Content-Length': artifact.length,
                'X-Wasm-Target': input.target,
                ...(input.assembler && {'X-Wasm-Assembler': input.assembler}),
                ...(input.debug && {'X-Wasm-Debug': 'mixed-1', 'X-CrispBASIC-Revision': revision}),
                'X-Source-SHA256': sha256(input.source),
                'X-Artifact-SHA256': sha256(artifact)
            }).end(artifact);
        } catch (error) {
            if (res.destroyed) return;
            if (abort.signal.aborted) return reply(504, 'Wasm compilation timed out.');
            // Source diagnostics have editor line numbers. Toolchain internals
            // and staging paths stay at the service.
            if (error.filename === 'editor.bas') return reply(422, error.message.slice(0, 2048));
            console.error('CrispBASIC toolchain failed:', error);
            reply(500, 'The CrispBASIC Wasm toolchain failed to link the program.');
        } finally {
            clearTimeout(deadline);
            res.off('close', onClose);
            compiling = false;
        }
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const origins = (process.env.BW_CRISPBASIC_WASM_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
    const server = createCrispBasicWasmServer({origins});
    server.listen(Number(process.env.PORT || 8087), process.env.HOST || '127.0.0.1', () => {
        console.log('CrispBASIC Wasm compiler listening on', server.address());
    });
}
