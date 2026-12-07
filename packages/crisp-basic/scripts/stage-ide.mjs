#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {stageIDEResources} from '../src/ide-resources.mjs';

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
    console.log('Usage: node scripts/stage-ide.mjs --upstream BBCSDL_CHECKOUT --runtime-pack SDL_PACK --output NEW_DIRECTORY\n' +
        'Copies the verified runtime and unchanged pinned SDLIDE resources into a new development stage.\n' +
        'Reads locked Git objects; a partial Git clone may acquire missing objects from its remote.\n' +
        'Source files and the input runtime are preserved; an existing output is refused.\n' +
        'GUI/distribution qualification is separate.');
} else {
    try {
        const options = {}, names = {'--upstream': 'upstream', '--runtime-pack': 'runtimePack', '--output': 'output'};
        for (let i = 0; i < args.length; i += 2) {
            const name = names[args[i]], value = args[i + 1];
            if (!name || options[name] !== undefined || !value || value.startsWith('--'))
                throw new Error('Expected each of --upstream, --runtime-pack and --output exactly once; see --help');
            options[name] = value;
        }
        if (Object.keys(options).length !== 3)
            throw new Error('--upstream, --runtime-pack and --output are required; see --help');
        console.log(JSON.stringify(await stageIDEResources(options), null, 2));
    } catch (error) {
        console.error('stage-ide: ' + error.message);
        process.exitCode = 1;
    }
}
