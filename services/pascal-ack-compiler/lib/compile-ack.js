// The host ACK compiler produces guest binaries. Successful compilation does
// not establish that a particular DOS/CP/M runtime can execute the program.
import {spawn} from 'node:child_process';
import {constants} from 'node:fs';
import {mkdtemp, writeFile, open, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export const LIMITS = Object.freeze({
    sourceBytes: 512 * 1024,
    bodyBytes: 1024 * 1024,
    diagnosticBytes: 64 * 1024,
    // Both selected COM loaders start at 0x100 in a 64 KiB address space.
    artifactBytes: 0xff00,
    timeoutMs: 20000
});
export const LANGUAGES = Object.freeze({c: '.c', pascal: '.pas', modula2: '.mod', basic: '.bas'});
export const PLATFORMS = Object.freeze({
    msdos86: Object.freeze({cpu: 'i8086', abi: 'dos'}),
    cpm: Object.freeze({cpu: 'i8080', abi: 'cpm'}),
    z80bench: Object.freeze({cpu: 'i8080', abi: 'z80bench'})
});
const SOURCE_KEYS = ['source', 'pascal', 'code', 'src'];
const REQUEST_KEYS = new Set([...SOURCE_KEYS, 'language', 'platform']);

export class RequestError extends Error {
    constructor (message, status = 400) {
        super(message);
        this.name = 'RequestError';
        this.status = status;
    }
}

export function ackEnv (env = process.env) {
    const ackDir = env.ACKDIR || '';
    return {ackDir, ackBin: env.ACK_BIN || (ackDir ? join(ackDir, 'bin', 'ack') : 'ack')};
}

/** Only this closed request vocabulary can influence compiler arguments. */
export function normalizeRequest (input) {
    const request = typeof input === 'string' ? {source: input} : input;
    if (!request || typeof request !== 'object' || Array.isArray(request)) {
        throw new RequestError('body must be a JSON object with a source string');
    }
    for (const key of Object.keys(request)) {
        if (!REQUEST_KEYS.has(key)) throw new RequestError(`unsupported request field: ${key.slice(0, 80)}`);
    }
    const language = Object.hasOwn(request, 'language') ? request.language : 'pascal';
    const platform = Object.hasOwn(request, 'platform') ? request.platform : 'msdos86';
    if (typeof language !== 'string' || !Object.hasOwn(LANGUAGES, language)) {
        throw new RequestError('language must be one of c, pascal, modula2, basic');
    }
    if (typeof platform !== 'string' || !Object.hasOwn(PLATFORMS, platform)) {
        throw new RequestError(`platform must be one of ${Object.keys(PLATFORMS).join(', ')}`);
    }
    // Retain the legacy nullish alias fallback, but never choose silently
    // between two different source buffers.
    const supplied = SOURCE_KEYS.filter(key => Object.hasOwn(request, key) && request[key] != null);
    if (!supplied.length || supplied.some(key => typeof request[key] !== 'string')) {
        throw new RequestError('source must be a nonempty string');
    }
    const source = request[supplied[0]];
    if (supplied.some(key => request[key] !== source)) {
        throw new RequestError('source aliases disagree; provide one source string');
    }
    if (!supplied.includes('source') && (language !== 'pascal' || platform !== 'msdos86')) {
        throw new RequestError('legacy source aliases select Pascal/DOS; use source for an explicit profile');
    }
    if (Buffer.byteLength(source, 'utf8') > LIMITS.sourceBytes) {
        throw new RequestError(`source exceeds ${LIMITS.sourceBytes} UTF-8 bytes`, 413);
    }
    if (!source.trim()) throw new RequestError('source must be a nonempty string');
    if (source.includes('\0')) throw new RequestError('source must not contain NUL characters');
    return {source, language, platform, ...PLATFORMS[platform]};
}

const metadata = profile => ({
    language: profile.language, platform: profile.platform,
    cpu: profile.cpu, abi: profile.abi,
    stage: 'compile', executionVerified: false
});

function positiveInteger (value, name) {
    if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer`);
    return value;
}

/** Trusted host options are deliberately separate from the HTTP request. */
export async function compileAckArtifact (input, opts = {}) {
    const profile = normalizeRequest(input);
    const format = profile.platform === 'z80bench' ? 'bin' : 'com';
    const limit = format === 'bin' ? 0x8000 : LIMITS.artifactBytes;
    const artifactLabel = format === 'bin' ? 'ROM' : 'COM';
    const timeoutMs = positiveInteger(opts.timeoutMs ?? LIMITS.timeoutMs, 'timeoutMs');
    const diagnosticBytes = positiveInteger(opts.diagnosticBytes ?? LIMITS.diagnosticBytes, 'diagnosticBytes');
    const {ackBin, ackDir} = ackEnv(opts.env);
    const dir = await mkdtemp(join(opts.tempRoot || tmpdir(), 'ack-compile-'));
    const sourcePath = join(dir, `prog${LANGUAGES[profile.language]}`);
    const outputPath = join(dir, `prog.${format}`);
    try {
        await writeFile(sourcePath, profile.source, 'utf8');
        const args = [`-m${profile.platform}`];
        if (profile.language === 'c') args.push('-ansi');
        if (opts.optimize !== false) args.push('-O');
        args.push('-o', outputPath, sourcePath);
        const env = {...(opts.env || process.env)};
        if (ackDir) env.ACKDIR = ackDir;
        const result = await run(ackBin, args, {env, cwd: dir, timeoutMs, diagnosticBytes});
        const diagnostics = [result.stderr.trim(), result.stdout.trim()].filter(Boolean).join('\n');
        if (result.code !== 0) return {ok: false, stderr: diagnostics, code: result.code, ...metadata(profile)};

        // ACK reporting success without a usable output is a service fault,
        // not a learner syntax error. Inspect size before allocating a buffer.
        let file;
        try {
            // A successful driver could still leave a FIFO or device. Open
            // without waiting for a peer, then reject nonregular artifacts.
            file = await open(outputPath, constants.O_RDONLY |
                (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0));
            const stat = await file.stat();
            if (!stat.isFile() || stat.size === 0 || stat.size > limit) {
                throw new Error(`ACK output must be a nonempty ${artifactLabel} file of at most ${limit} bytes`);
            }
            const buffer = Buffer.alloc(limit + 1);
            let length = 0;
            while (length < buffer.length) {
                const {bytesRead} = await file.read(buffer, length, buffer.length - length, length);
                if (!bytesRead) break;
                length += bytesRead;
            }
            if (length !== stat.size) throw new Error('ACK output changed while reading');
            return {ok: true, format, artifact: new Uint8Array(buffer.subarray(0, length)), stderr: diagnostics, ...metadata(profile)};
        } catch (error) {
            if (error.code === 'ENOENT') throw new Error(`ACK returned success without a ${artifactLabel} artifact`);
            throw error;
        } finally {
            if (file) await file.close();
        }
    } finally {
        // run() waits for close after killing the process group on POSIX, so
        // compiler children cannot retain inherited pipes past this cleanup.
        await rm(dir, {recursive: true, force: true});
    }
}

export async function compileAckToCom (input, opts = {}) {
    if (normalizeRequest(input).platform === 'z80bench') throw new RequestError('Request a ROM through compileAckArtifact');
    const {artifact, format, ...result} = await compileAckArtifact(input, opts);
    return artifact ? {...result, com: artifact} : result;
}

function run (bin, args, {env, cwd, timeoutMs, diagnosticBytes}) {
    return new Promise((resolve, reject) => {
        const grouped = process.platform !== 'win32';
        let child;
        try {
            child = spawn(bin, args, {env, cwd, detached: grouped, stdio: ['ignore', 'pipe', 'pipe']});
        } catch (error) {
            reject(new Error(`cannot run ACK: ${error.message}`));
            return;
        }
        const stdout = [], stderr = [];
        let size = 0, failure = null, settled = false;
        const kill = () => {
            if (!child.pid) return;
            try {
                if (grouped) process.kill(-child.pid, 'SIGKILL');
                else child.kill('SIGKILL');
            } catch (error) {
                if (error.code !== 'ESRCH' && !failure) failure = new Error(`cannot stop ACK: ${error.message}`);
            }
        };
        const stop = error => {
            if (!failure) failure = error;
            kill();
        };
        const timer = setTimeout(() => stop(new Error(`ACK timed out after ${timeoutMs} ms`)), timeoutMs);
        const capture = chunks => chunk => {
            if (failure) return;
            size += chunk.length;
            if (size > diagnosticBytes) {
                stop(new Error(`ACK diagnostics exceeded ${diagnosticBytes} bytes`));
            } else chunks.push(chunk);
        };
        child.stdout.on('data', capture(stdout));
        child.stderr.on('data', capture(stderr));
        child.on('error', error => {
            if (!failure) failure = new Error(`cannot run ACK: ${error.message}`);
            // A spawn error is followed by close. Settlement and temp cleanup
            // stay on that boundary rather than racing another compiler child.
        });
        child.on('close', (code, signal) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            // Clear any descendants left behind by a prematurely exited driver.
            kill();
            if (failure) reject(failure);
            else if (signal || code === null) reject(new Error(`ACK terminated abnormally${signal ? ` (${signal})` : ''}`));
            else resolve({code, stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8')});
        });
    });
}

export async function compileResponse (input, opts = {}) {
    try {
        const result = await compileAckArtifact(input, opts);
        const profile = metadata(result);
        if (!result.ok) return {status: 200, body: {
            success: false, ...profile,
            errors: parseAckErrors(result.stderr), error: result.stderr || 'compilation failed'
        }};
        return {status: 200, body: {
            success: true, format: result.format, bytes: result.artifact.length,
            base64: Buffer.from(result.artifact).toString('base64'),
            warnings: result.stderr ? [result.stderr] : [], ...profile
        }};
    } catch (error) {
        return {status: error instanceof RequestError ? error.status : 500,
            body: {success: false, error: error.message}};
    }
}

export function parseAckErrors (stderr) {
    const out = [];
    for (const raw of String(stderr || '').split('\n')) {
        const line = raw.trim();
        if (!line) continue;
        if (out.length === 128) {
            out.push({message: 'Additional diagnostics are included in error.'});
            break;
        }
        const match = line.match(/(?:"?[^",]+\.[A-Za-z0-9]+"?\s*[:,]?\s*(?:line\s+)?|\bline\s+)(\d+)\s*[:,]\s*(.*)$/i);
        if (match) out.push({line: Number(match[1]), message: match[2].trim() || line});
        else out.push({message: line});
    }
    return out.length ? out : [{message: 'compilation failed'}];
}
