// SPDX-License-Identifier: BSD-3-Clause
import {execFileSync} from 'node:child_process';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {lowerArcadeProbe} from './lower.mjs';
import {readArcadeProbeProject} from './project.mjs';

export const hostDirectory = dirname(fileURLToPath(import.meta.url));

function compilerConfig () {
    if (process.platform !== 'linux') throw new Error('This probe builds Linux executables.');
    const cc = process.env.BW_ARCADE_PROBE_CC || 'cc';
    const prefix = process.env.BW_ARCADE_PROBE_SDL_PREFIX;
    const sdlFlags = kind => execFileSync('pkg-config', [kind, 'sdl2'], {encoding: 'utf8'}).trim().split(/\s+/).filter(Boolean);
    const triplet = prefix ? execFileSync(cc, ['-dumpmachine'], {encoding: 'utf8'}).trim() : '';
    // Debian places SDL's configuration header under its multiarch triplet.
    // Clang can report an additional vendor component in the equivalent target.
    const multiarch = triplet.replace(/-(?:pc|unknown)(?=-linux)/, '');
    const includes = prefix ? [
        '-I' + join(prefix, 'usr/include/SDL2'),
        ...[...new Set([triplet, multiarch])].map(target => '-I' + join(prefix, 'usr/include', target))
    ] : sdlFlags('--cflags');
    const libraries = prefix ? ['-l:libSDL2-2.0.so.0'] : sdlFlags('--libs');
    return {cc, flags: ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-I' + hostDirectory, ...includes], libraries};
}

const hostSource = join(hostDirectory, 'host.c');

export function compileArcadeProbeHost (object) {
    const config = compilerConfig();
    execFileSync(config.cc, [...config.flags, '-c', hostSource, '-o', object]);
    return {...config, object};
}

export async function buildArcadeProbe (source, outputDirectory, filename, projectFiles, preparedHost) {
    return compileArcadeProbeProgram(lowerArcadeProbe(source, filename, projectFiles), outputDirectory, preparedHost);
}

export async function compileArcadeProbeProgram (c, outputDirectory, preparedHost) {
    const {cc, flags, libraries} = preparedHost || compilerConfig();
    const work = resolve(outputDirectory);
    await mkdir(work);
    const cPath = join(work, 'game.c');
    const elfPath = join(work, 'arcade-probe');
    await writeFile(cPath, c);

    execFileSync(cc, [...flags, cPath, preparedHost?.object || hostSource, ...libraries, '-lm', '-o', elfPath]);
    return {c, elfPath, cc, work};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const [input, output] = process.argv.slice(2);
    if (!input || !output || process.argv.length !== 4) {
        console.error('Usage: node build.mjs <input.ts|input.py|pxt.json> output-directory');
        process.exitCode = 2;
    } else {
        try {
            let projectFiles;
            let filename = input;
            if (basename(input) === 'pxt.json') {
                projectFiles = await readArcadeProbeProject(input);
                filename = join(dirname(input), 'main.ts');
            } else if (extname(input) === '.py') {
                const manifestPath = join(dirname(input), 'pxt.json');
                const manifest = JSON.stringify({name: 'arcade-python', dependencies: {device: '*'},
                    files: ['main.py'], preferredEditor: 'pyprj'});
                projectFiles = await readArcadeProbeProject(manifestPath, path => path === manifestPath ? manifest : readFile(input, 'utf8'));
            }
            const source = projectFiles ? projectFiles['main.ts'] : await readFile(input, 'utf8');
            const result = await buildArcadeProbe(source, output, filename, projectFiles);
            console.log(result.elfPath);
        } catch (error) {
            console.error(error.message);
            process.exitCode = 1;
        }
    }
}
