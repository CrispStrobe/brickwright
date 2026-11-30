// SPDX-License-Identifier: BSD-3-Clause
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {SDK_BOARDS} from './compiler/sdk-platform.mjs';

export const SDK_COMPILER_TARGETS = Object.freeze(Object.values(SDK_BOARDS).map(board => Object.freeze({
    id: board.id, aliases: [], backend: 'crispbasic-c99', numericProfile: 'binary64',
    toolchain: 'platformio-arduino', format: 'firmware-zip', extension: '.zip',
    artifactExtensions: ['.elf', '.project.zip', '.board.json'], platform: board.platform, board: board.board
})));

export async function buildSdkC({sourcePath, target, output, timeoutMs = 600000, signal,
    platformio = process.env.PLATFORMIO, python = process.env.PYTHON || 'python3', emitProject = false}) {
    if (!SDK_BOARDS[target]) throw new TypeError(`Unknown SDK compiler target ${target}`);
    const script = fileURLToPath(new URL('../scripts/build-sdk-target.py', import.meta.url));
    const args = [script, path.resolve(sourcePath), '--target', target, '-o', path.resolve(output),
        '--timeout-ms', String(timeoutMs), ...(platformio ? ['--platformio', platformio] : []), ...(emitProject ? ['--emit-project'] : [])];
    return new Promise((resolve, reject) => {
        const child = spawn(python, args, {stdio: ['ignore', 'pipe', 'pipe'], signal, shell: false});
        let stdout = '', stderr = '', length = 0;
        const timer = setTimeout(() => child.kill('SIGKILL'), timeoutMs + 10000);
        const collect = stream => chunk => {
            length += chunk.length;
            if (length > 1024 * 1024) child.kill('SIGKILL');
            else if (stream === 1) stdout += chunk; else stderr += chunk;
        };
        child.stdout.on('data', collect(1)); child.stderr.on('data', collect(2));
        child.once('error', error => { clearTimeout(timer); error.code = error.name === 'AbortError' ? 'build-cancelled' : 'toolchain-unavailable'; reject(error); });
        child.once('close', code => {
            clearTimeout(timer);
            let result; try { result = JSON.parse(stdout); } catch { /* surfaced with process failure */ }
            if (code !== 0 || !result || result.status === 'error') {
                const error = new Error(result?.error?.message || stderr || 'SDK builder failed without a valid receipt');
                error.code = result?.error?.code || 'build-failed'; reject(error);
            } else resolve(result);
        });
    });
}
