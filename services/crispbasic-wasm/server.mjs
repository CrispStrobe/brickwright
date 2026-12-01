// SPDX-License-Identifier: BSD-3-Clause
import {mkdtemp, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {artifactLimit, createWasmCompilerServer} from '../wasm-compiler-http.mjs';
import {compileSource} from '../../packages/crisp-basic/src/compiler/index.mjs';
import {buildCompiledC} from '../../packages/crisp-basic/src/compiler-targets.mjs';

const targets = new Set(['wasm32-wasi', 'wasm32-brickwright']);
export async function buildCrispBasicWasm ({source, target}, signal) {
    const directory = await mkdtemp(join(tmpdir(), 'bw-crispbasic-wasm-'));
    try {
        const {c} = compileSource(source, {target, filename: 'editor.bas'});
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

export function createCrispBasicWasmServer ({origins, build = buildCrispBasicWasm} = {}) {
    return createWasmCompilerServer({origins, build, targets, language: 'BASIC',
        isSourceError: error => error.filename === 'editor.bas'});
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const origins = (process.env.BW_CRISPBASIC_WASM_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
    const server = createCrispBasicWasmServer({origins});
    server.listen(Number(process.env.PORT || 8087), process.env.HOST || '127.0.0.1', () => {
        console.log('CrispBASIC Wasm compiler listening on', server.address());
    });
}
