#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {stageReferenceFonts} from '../src/sdl-reference-fonts.mjs';

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') {
    console.log('Usage: node scripts/stage-sdl-fonts.mjs --upstream BBCSDL_CHECKOUT --runtime-pack SDL_PACK --output NEW_DIRECTORY\n' +
        'Copies a verified SDL runtime pack and adds the fonts of the pinned BBCSDL lib/ folder\n' +
        '(sdl/reference-fonts.lock.json), each with the notice embedded in the font itself.\n' +
        'The output is a runtime pack whose @lib$ holds the fonts the reference installation has.\n' +
        'GNU FreeFont and Unifont are copyleft: this layer is opt-in and never part of build:sdl:native.\n' +
        'Inputs are preserved; an existing output is refused.');
} else {
    try {
        const options = {}, names = {'--upstream': 'upstream', '--runtime-pack': 'runtimePack', '--output': 'output'};
        for (let i = 0; i < args.length; i += 2) {
            const name = names[args[i]], value = args[i + 1];
            if (!name || options[name] !== undefined || !value || value.startsWith('--'))
                throw new Error('Expected each of --upstream, --runtime-pack and --output exactly once; see --help');
            options[name] = value;
        }
        if (Object.keys(options).length !== 3) throw new Error('--upstream, --runtime-pack and --output are required; see --help');
        console.log(JSON.stringify(await stageReferenceFonts(options), null, 2));
    } catch (error) {
        console.error('stage-sdl-fonts: ' + error.message);
        process.exitCode = 1;
    }
}
