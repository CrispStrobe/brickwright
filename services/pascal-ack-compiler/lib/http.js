// Shared parsing, limits and responses for Node HTTP and the function adapter.
import {ackEnv, compileResponse, LANGUAGES, LIMITS, PLATFORMS, RequestError} from './compile-ack.js';

export const corsHeaders = (env = process.env) => ({
    'access-control-allow-origin': env.CORS_ORIGIN || '*',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type'
});

function parseBody (value) {
    let raw;
    if (Buffer.isBuffer(value)) {
        if (value.length > LIMITS.bodyBytes) throw new RequestError('request body too large', 413);
        try { raw = new TextDecoder('utf-8', {fatal: true}).decode(value); }
        catch { throw new RequestError('body must contain valid UTF-8 JSON'); }
    } else {
        // A defined function-host body is already parsed JSON. In particular,
        // a string containing object-shaped JSON is still a top-level string:
        // decoding it again would admit requests the raw HTTP server rejects.
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
            throw new RequestError('body must be a JSON object with a source string');
        }
        // Apply the same aggregate bound to parsed objects in addition to the
        // core's UTF-8 source limit. Raw function-host bodies must be Buffers.
        try { raw = JSON.stringify(value); }
        catch { throw new RequestError('body must be a JSON object with a source string'); }
    }
    if (Buffer.byteLength(raw, 'utf8') > LIMITS.bodyBytes) throw new RequestError('request body too large', 413);
    let parsed;
    try { parsed = JSON.parse(raw || '{}'); }
    catch { throw new RequestError('body must be valid JSON with a source string'); }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new RequestError('body must be a JSON object with a source string');
    }
    return parsed;
}

async function readBody (req) {
    const length = req.headers?.['content-length'];
    if (length && Number(length) > LIMITS.bodyBytes) {
        req.resume?.();
        throw new RequestError('request body too large', 413);
    }
    if (req.body !== undefined) return parseBody(req.body);
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0, failed = false;
        const fail = error => {
            if (!failed) { failed = true; reject(error); }
        };
        req.on('data', chunk => {
            if (failed) return;
            const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            size += bytes.length;
            if (size > LIMITS.bodyBytes) fail(new RequestError('request body too large', 413));
            else chunks.push(bytes);
        });
        req.on('end', () => {
            if (failed) return;
            try { resolve(parseBody(Buffer.concat(chunks))); }
            catch (error) { fail(error); }
        });
        req.on('aborted', () => fail(new RequestError('request body was interrupted')));
        req.on('error', () => fail(new RequestError('could not read request body')));
    });
}

export async function handleRequest (req, opts = {}) {
    if (req.method === 'OPTIONS') return {status: 204, body: null};
    if (req.method === 'GET') return {status: 200, body: {
        ok: true, ack: ackEnv(opts.env).ackBin, stage: 'configuration', executionVerified: false,
        languages: Object.keys(LANGUAGES), platforms: PLATFORMS, limits: LIMITS
    }};
    if (req.method !== 'POST') return {status: 405, body: {success: false, error: 'POST source to /compile'}};
    try { return await compileResponse(await readBody(req), opts); }
    catch (error) {
        return {status: error instanceof RequestError ? error.status : 500,
            body: {success: false, error: error.message}};
    }
}
