#!/usr/bin/env node
// Direct-source counterpart to the full SDL bundler.
import {spawn} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareSource, SourceError} from '../src/source.mjs';
import {sourceFromFileBytes} from '../src/file-source.mjs';
import {hostSDLTarget, sdlNativeTarget} from './sdl-native-targets.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
if (!args.length || args[0] === '--help') {
    console.log('Usage: node scripts/run-sdl-native.mjs PROGRAM.bas|PROGRAM.bbc [program arguments...]\n' +
        'Set CRISP_BASIC_SDL_RUNTIME_PACK to select a built runtime pack.\n' +
        'PRINT renders in the SDL window. Set CRISP_BASIC_VDU_STDOUT=1 for byte-exact stdout capture.');
    process.exitCode = args.length ? 0 : 2;
} else {
    const filename = resolve(args.shift());
    const input = sourceFromFileBytes(await readFile(filename));
    // The full native host already loads BBCSDL records. Keep their literal
    // bytes and original record numbers intact, including UTF-8 bytes in
    // quoted strings. Text still uses the shared strict Latin-1 preparation;
    // neither source policy nor the independent compiler accepts raw tokens.
    const binary = input instanceof Uint8Array;
    if (binary) {
        prepareSource('', {filename}); // Retain the common filename checks.
        if (input.byteLength > 4 * 1024 * 1024) {
            throw new SourceError('tokenized source exceeds the 4 MiB limit', {filename, code: 'source-too-large'});
        }
        // The original native argv loader keeps at most 255 UTF-8 bytes.
        // Refuse truncation rather than load a different file or enter a REPL.
        if (Buffer.byteLength(filename) > 255) {
            throw new SourceError('tokenized program path exceeds the native SDL 255-byte limit', {filename, code: 'invalid-filename'});
        }
    }
    const source = binary ? null : prepareSource(input, {filename});
    const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', process.env.CRISP_BASIC_TARGET || hostSDLTarget(), 'runtime'));
    const runner = process.env.CRISP_BASIC_SDL_RUNNER ? JSON.parse(process.env.CRISP_BASIC_SDL_RUNNER) : undefined;
    if (runner && (typeof runner.executable !== 'string' || !runner.executable ||
        (runner.args !== undefined && (!Array.isArray(runner.args) || runner.args.some(arg => typeof arg !== 'string'))))) {
        throw new TypeError('CRISP_BASIC_SDL_RUNNER must be {"executable":"...","args":["..."]}');
    }
    const directory = binary ? null : await mkdtemp(join(resolve(tmpdir()), 'crispbasic-sdl-source-'));
    try {
        const env = {...process.env,
            LD_LIBRARY_PATH: pack + (process.env.LD_LIBRARY_PATH ? ':' + process.env.LD_LIBRARY_PATH : ''),
            CRISP_BASIC_PROGRAM_PATH: filename, CRISP_BASIC_CWD: process.cwd(), CRISP_BASIC_BATCH: '1'};
        // A caller's text override must not replace the selected binary.
        delete env.CRISP_BASIC_SOURCE;
        if (source) {
            const numbered = join(directory, 'source.bas');
            await writeFile(numbered, source.numberedSource, 'latin1');
            env.CRISP_BASIC_SOURCE = numbered;
        }
        const executable = join(pack, sdlNativeTarget(process.env.CRISP_BASIC_TARGET || hostSDLTarget()).runtime);
        const child = spawn(runner?.executable || executable, runner ? [...(runner.args || []), executable, filename, ...args] : [filename, ...args], {stdio: 'inherit', env});
        const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'];
        const handlers = signals.map(signal => { const handler = () => child.kill(signal); process.on(signal, handler); return handler; });
        try {
            process.exitCode = await new Promise((resolveStatus, reject) => {
                child.once('error', reject);
                child.once('exit', (code, signal) => resolveStatus(code ?? ({SIGINT: 130, SIGTERM: 143, SIGHUP: 129}[signal] || 1)));
            });
        } finally { signals.forEach((signal, i) => process.off(signal, handlers[i])); }
    } finally { if (directory) await rm(directory, {recursive: true, force: true}); }
}
