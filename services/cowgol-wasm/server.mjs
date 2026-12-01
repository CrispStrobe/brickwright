// SPDX-License-Identifier: BSD-3-Clause
import {execFileSync, spawn} from 'node:child_process';
import {mkdtemp, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {artifactLimit, createWasmCompilerServer} from '../wasm-compiler-http.mjs';

export const COWGOL_SOURCE_SHA = 'f140190f84062ab074ce036d55dd4f0ba8db9996';
const profiles = new Map([['wasm32-wasi', 'wasi'], ['wasm32-brickwright', 'brickwright']]);
const headers = new Set(['"cowgol.coh"', '"brickwright.coh"', '"malloc.coh"', '"string.coh"', '"argv.coh"']);

class SourceError extends Error {}

export function checkCowgolEditorSource (source) {
    // Match the compiler's ASCII identifiers, quoted strings/chars and # comments.
    const tokens = source.match(/#[^\r\n]*|"(?:(?:\\[^\r\n])|[^"\\\r\n])*"|'(?:\\[^\r\n]|[^'\\\r\n])'|[@A-Za-z_][A-Za-z_0-9]*|[^ \t\r\n]/g) || [];
    const code = tokens.filter(token => !token.startsWith('#'));
    if (tokens.some(token => /^#line\b/.test(token)) ||
        code.some(token => ['@asm', '@extern', 'extern'].includes(token))) {
        throw new SourceError('Inline backend code, external declarations, and line directives are unavailable in this compiler.');
    }
    for (let index = 0; index < code.length; index++) {
        if (code[index] === 'include' && (!headers.has(code[index + 1]) || code[index + 2] !== ';')) {
            throw new SourceError('Use a bundled Cowgol header: cowgol.coh, brickwright.coh, malloc.coh, string.coh or argv.coh.');
        }
    }
}

function runDriver (cwd, args, signal) {
    signal.throwIfAborted();
    return new Promise((resolve, reject) => {
        const child = spawn('python3', args, {cwd, detached: true, stdio: ['ignore', 'ignore', 'pipe']});
        let stderr = '';
        child.stderr.setEncoding('utf8');
        child.stderr.on('data', chunk => { if (stderr.length < 32768) stderr += chunk; });
        const abort = () => {
            if (child.pid) {
                try { process.kill(-child.pid, 'SIGKILL'); }
                catch (error) { if (error.code !== 'ESRCH') child.kill(); }
            }
        };
        signal.addEventListener('abort', abort, {once: true});
        child.on('error', reject);
        child.on('close', code => {
            signal.removeEventListener('abort', abort);
            if (signal.aborted) reject(signal.reason);
            else if (code === 0) resolve();
            else reject(new Error(stderr.slice(0, 32768) || `Driver exited with status ${code}`));
        });
    });
}

export function cowgolBuildFromCheckout (checkout) {
    if (!checkout) throw new Error('Set BW_COWGOL_SOURCE_DIR to the pinned Cowgol checkout.');
    const root = resolve(checkout);
    const git = (...args) => execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();
    if (git('rev-parse', 'HEAD') !== COWGOL_SOURCE_SHA || git('status', '--porcelain', '--untracked-files=no')) {
        throw new Error(`The Cowgol service requires clean tracked sources at ${COWGOL_SOURCE_SHA}.`);
    }
    return async ({source, target}, signal) => {
        const profile = profiles.get(target);
        if (!profile) throw new SourceError('Unknown Cowgol Wasm target.');
        checkCowgolEditorSource(source);
        const temporary = await mkdtemp(join(tmpdir(), 'bw-cowgol-wasm-'));
        const input = join(temporary, 'editor.cow');
        const output = join(temporary, 'program.wasm');
        try {
            await writeFile(input, source);
            try {
                await runDriver(root, ['scripts/compile-wasm.py', input, '--profile', profile, '-o', output], signal);
            } catch (error) {
                const diagnostic = error.message.split('\n').find(line =>
                    line.includes('editor.cow') && /(?:error|editor\.cow[:(]\d)/i.test(line));
                if (!signal.aborted && diagnostic) {
                    throw new SourceError(diagnostic.slice(diagnostic.indexOf('editor.cow')));
                }
                throw error;
            }
            if ((await stat(output)).size > artifactLimit) throw new Error('Artifact exceeds the Wasm build size limit.');
            return await readFile(output);
        } finally {
            await rm(temporary, {recursive: true, force: true});
        }
    };
}

export function createCowgolWasmServer ({origins, build}) {
    return createWasmCompilerServer({origins, build, targets: profiles, language: 'Cowgol',
        isSourceError: error => error instanceof SourceError});
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const origins = (process.env.BW_COWGOL_WASM_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
    const server = createCowgolWasmServer({origins, build: cowgolBuildFromCheckout(process.env.BW_COWGOL_SOURCE_DIR)});
    server.listen(Number(process.env.PORT || 8088), process.env.HOST || '127.0.0.1', () => {
        console.log('Cowgol Wasm compiler listening on', server.address());
    });
}
