#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createBasicFirmwareServer} from '../basic-firmware-server.mjs';
import {buildCalliopeMiniV1} from './build.mjs';

const TARGET = 'calliope-mini-v1';
const PATH = '/compile/' + TARGET;

export function createCalliopeCompilerServer (options) {
    return createBasicFirmwareServer({build: buildCalliopeMiniV1, ...options, target: TARGET});
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const compilerEntry = process.env.BW_CALLIOPE_COMPILER_ENTRY;
    if (!compilerEntry) throw new Error('Set BW_CALLIOPE_COMPILER_ENTRY to a trusted CrispBASIC compiler entry.');
    const {compileSource} = await import(pathToFileURL(resolve(compilerEntry)).href);
    compileSource('END', {target: TARGET});
    const origins = (process.env.BW_CALLIOPE_EDITOR_ORIGINS || '').split(',').map(origin => origin.trim()).filter(Boolean);
    const port = Number(process.env.BW_CALLIOPE_PORT || 8828);
    createCalliopeCompilerServer({origins, compilerEntry}).listen(port, '127.0.0.1', () => {
        console.log(`Calliope mini 1.x compiler listening on http://127.0.0.1:${port}${PATH}`);
    });
}
