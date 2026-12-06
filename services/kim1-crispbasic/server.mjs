#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createBasicFirmwareHandler, createBasicFirmwareServer} from '../basic-firmware-server.mjs';
import {buildCompactC} from '../../packages/crisp-basic/src/compiler-compact-targets.mjs';

const target = 'kim1';
const compilerEntry = fileURLToPath(new URL('../../packages/crisp-basic/src/compiler/index.mjs', import.meta.url));

async function buildKim1 ({c, work, signal}, cc) {
    const sourcePath = join(work, 'program.c');
    const output = join(work, 'program.hex');
    await writeFile(sourcePath, c);
    await buildCompactC({sourcePath, target, output, cc, signal, timeoutMs: 30_000});
    return {hex: await readFile(output, 'ascii')};
}

function kim1Options ({getCompiler = () => process.env.CL65, ...options}) {
    return {compilerEntry, build: async input => buildKim1(input, await getCompiler()), ...options, target};
}

export function createKim1CompilerServer (options) {
    return createBasicFirmwareServer(kim1Options(options));
}

export function createKim1CompilerHandler (options) {
    return createBasicFirmwareHandler(kim1Options(options));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const origins = (process.env.BW_KIM1_EDITOR_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean);
    const port = Number(process.env.BW_KIM1_PORT || 8838);
    createKim1CompilerServer({origins}).listen(port, '127.0.0.1', () => {
        console.log(`KIM-1 BASIC compiler listening on http://127.0.0.1:${port}/compile/${target}`);
    });
}
