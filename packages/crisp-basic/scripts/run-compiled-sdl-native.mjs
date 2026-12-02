#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {parseArgs} from 'node:util';
import {resolve} from 'node:path';
import {runCompiledNativeSDL} from '../src/run-compiled-native-sdl.mjs';

const help = `Usage: node scripts/run-compiled-sdl-native.mjs [options] EXECUTABLE [-- arguments...]

Run an application compiled with --allow-native-graphics in a separate full SDL renderer.
  --runtime-pack PATH   Verified full native SDL runtime pack
  --timeout MS          Compiled application deadline (default 15000)
  --help                Show this help

Linux and macOS are supported by the native pipe runner. Build the runtime with
npm run build:sdl:native or set CRISP_BASIC_SDL_RUNTIME_PACK to an existing pack.
The compiled program remains independent of the renderer's BASIC interpreter.
`;

try {
    const {values, positionals} = parseArgs({options: {
        'runtime-pack': {type: 'string'}, timeout: {type: 'string'}, help: {type: 'boolean'}
    }, allowPositionals: true, strict: true});
    if (values.help) console.log(help);
    else {
        if (!positionals.length) throw new Error('Expected a compiled executable. Use --help.');
        const timeoutMs = values.timeout === undefined ? 15000 : Number(values.timeout);
        if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 0x7fffffff)
            throw new RangeError('--timeout must be an integer from 1 to 2147483647');
        const controller = new AbortController();
        const stop = signal => controller.abort(new Error(`Native SDL application interrupted by ${signal}`));
        const onInt = () => stop('SIGINT'), onTerm = () => stop('SIGTERM');
        process.on('SIGINT', onInt);
        process.on('SIGTERM', onTerm);
        try {
            const result = await runCompiledNativeSDL(resolve(positionals[0]), {
                args: positionals.slice(1), timeoutMs, signal: controller.signal,
                sdl: {runtimePack: values['runtime-pack'] || process.env.CRISP_BASIC_SDL_RUNTIME_PACK}
            });
            if (result.stderr.length) process.stderr.write(result.stderr);
            process.exitCode = result.exitCode ?? 1;
        } finally {
            process.off('SIGINT', onInt);
            process.off('SIGTERM', onTerm);
        }
    }
} catch (error) {
    console.error(`CrispBASIC compiled SDL: ${error.message}`);
    process.exitCode = 1;
}
