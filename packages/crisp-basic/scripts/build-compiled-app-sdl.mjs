#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {resolve} from 'node:path';
import {buildCompiledAppSDL} from './compiled-app-sdl-build.mjs';

const args = process.argv.slice(2);
const usage = 'Usage: node scripts/build-compiled-app-sdl.mjs descriptor.json --output NEW_DIRECTORY [--upstream BBCSDL] [--cc cc]';
try {
    if (args.includes('--help') || args.includes('-h')) { console.log(usage); process.exitCode = 0; }
    else {
        const descriptor = args.shift();
        if (!descriptor || descriptor.startsWith('-')) throw new Error(usage);
        const options = {};
        let output;
        while (args.length) {
            const flag = args.shift(), value = args.shift();
            if (!['--output', '--upstream', '--cc'].includes(flag) || !value || value.startsWith('--')) throw new Error(usage);
            if (flag === '--output') output = value;
            else options[flag.slice(2)] = flag === '--upstream' ? resolve(value) : value;
        }
        if (!output) throw new Error(usage);
        const result = await buildCompiledAppSDL(resolve(descriptor), resolve(output), options);
        console.log(JSON.stringify({executable: result.executable, receipt: result.outputDirectory + '/build-receipt.json',
            profile: result.profile, provider: result.provider, readiness: result.readiness}, null, 2));
    }
} catch (error) {
    console.error(JSON.stringify(typeof error.toJSON === 'function' ? error.toJSON() : {message: error.message}, null, 2));
    process.exitCode = 1;
}
