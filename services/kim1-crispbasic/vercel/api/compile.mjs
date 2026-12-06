// SPDX-License-Identifier: BSD-3-Clause
import {chmod, cp, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createKim1CompilerHandler} from '../services/kim1-crispbasic/server.mjs';

const tools = ['cl65', 'cc65', 'ca65', 'ld65'];
const bundledToolchain = fileURLToPath(new URL('../vendor/cc65/', import.meta.url));

async function stageToolchain () {
    const directory = await mkdtemp(join(tmpdir(), 'bw-kim1-cc65-'));
    try {
        await cp(bundledToolchain, directory, {recursive: true});
        await Promise.all(tools.map(tool => chmod(join(directory, 'bin', tool), 0o755)));
        return join(directory, 'bin', 'cl65');
    } catch (error) {
        await rm(directory, {recursive: true, force: true});
        throw error;
    }
}

let toolchain;
const getCompiler = () => {
    toolchain ??= stageToolchain().catch(error => {
        toolchain = undefined;
        throw error;
    });
    return toolchain;
};

let handler;
export default function compile (req, res) {
    handler ??= createKim1CompilerHandler({
        origins: (process.env.BW_KIM1_EDITOR_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean),
        requestPaths: ['/compile/kim1', '/api/compile'],
        buildTimeoutMs: 55_000,
        getCompiler
    });
    return handler(req, res);
}
