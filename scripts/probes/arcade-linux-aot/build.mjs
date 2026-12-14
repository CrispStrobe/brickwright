// SPDX-License-Identifier: BSD-3-Clause
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {lowerArcadeProbe} from './lower.mjs';
import {readArcadeProbeProject} from './project.mjs';

export const hostDirectory = dirname(fileURLToPath(import.meta.url));

export async function buildArcadeProbe (source, outputDirectory, filename, projectFiles) {
    if (process.platform !== 'linux') throw new Error('This probe builds Linux executables.');
    const c = lowerArcadeProbe(source, filename, projectFiles);
    const work = resolve(outputDirectory);
    await mkdir(work);
    const cPath = join(work, 'game.c');
    const elfPath = join(work, 'arcade-probe');
    await writeFile(cPath, c);

    const cc = process.env.BW_ARCADE_PROBE_CC || 'cc';
    const prefix = process.env.BW_ARCADE_PROBE_SDL_PREFIX;
    const sdlArgs = prefix ? [
        '-I' + join(prefix, 'usr/include/SDL2'),
        '-I' + join(prefix, 'usr/include', execFileSync(cc, ['-dumpmachine'], {encoding: 'utf8'}).trim()),
        '-l:libSDL2-2.0.so.0'
    ] : execFileSync('pkg-config', ['--cflags', '--libs', 'sdl2'], {encoding: 'utf8'}).trim().split(/\s+/);
    execFileSync(cc, ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-I' + hostDirectory,
        cPath, join(hostDirectory, 'host.c'), ...sdlArgs, '-lm', '-o', elfPath]);
    return {c, elfPath, cc, work};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const [input, output] = process.argv.slice(2);
    if (!input || !output || process.argv.length !== 4) {
        console.error('Usage: node build.mjs <input.ts|pxt.json> output-directory');
        process.exitCode = 2;
    } else {
        try {
            const projectFiles = basename(input) === 'pxt.json' ? await readArcadeProbeProject(input) : null;
            const source = projectFiles ? projectFiles['main.ts'] : await readFile(input, 'utf8');
            const filename = projectFiles ? join(dirname(input), 'main.ts') : input;
            const result = await buildArcadeProbe(source, output, filename, projectFiles);
            console.log(result.elfPath);
        } catch (error) {
            console.error(error.message);
            process.exitCode = 1;
        }
    }
}
