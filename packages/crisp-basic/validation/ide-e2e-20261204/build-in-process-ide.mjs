#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Build local native IDE previews from a fresh build-ide.mjs output.
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {promisify} from 'node:util';
import {prepareSource} from '../../src/source.mjs';
import {inProcessDispatchSource, inProcessLibraryName} from './in-process-dispatch.mjs';

const [build, output, only] = process.argv.slice(2);
const windows = process.platform === 'win32';
const macOS = process.platform === 'darwin';
const linux = process.platform === 'linux';
if (!(windows || macOS || linux) || !build || !output)
    throw new Error('Usage on macOS, Linux or Windows: build-in-process-ide.mjs BUILD_DIR NEW_OUTPUT_DIR [SDLIDE|touchide]');
const names = ['SDLIDE', 'touchide'];
if (only && !names.includes(only)) throw new Error('IDE must be SDLIDE or touchide');
const directory = resolve(output), buildDirectory = resolve(build);
const execute = promisify(execFile), cc = process.env.CC || (windows ? 'gcc' : 'cc');
const cache = process.env.CMAKE_C_COMPILER_LAUNCHER;
const compile = args => cache ? execute(cache, [cc, ...args]) : execute(cc, args);
const source = inProcessDispatchSource();
const buildReceipt = JSON.parse(await readFile(join(buildDirectory, 'build.json')));
if (buildReceipt.platform !== process.platform || !['arm64', 'x64'].includes(buildReceipt.arch))
    throw new Error('Use an editor build receipt matching this platform for arm64 or x64');
const architecture = buildReceipt.arch === 'x64' ? 'x86_64' : 'arm64';
if (!macOS && buildReceipt.arch !== process.arch)
    throw new Error('Use the native toolchain for the requested architecture');
const archFlags = macOS ? ['-arch', architecture] : [];
const picFlags = linux ? ['-fPIC'] : [];
const library = inProcessLibraryName();
const exitFlags = windows ? ['-include', join(import.meta.dirname, 'in-process-worker.h')] : ['-Dexit=crispbasic_sdl_worker_exit'];
const libraryFlags = macOS ? ['-dynamiclib', '-undefined', 'dynamic_lookup'] :
    ['-shared', windows ? '-static-libgcc' : '-pthread'];
const receipt = {commit: buildReceipt.commit, platform: process.platform, arch: buildReceipt.arch, mode: 'in-process', programs: []};
const digest = value => createHash('sha256').update(value).digest('hex');
await mkdir(directory);

for (const name of only ? [only] : names) {
    const app = join(directory, name);
    await mkdir(app);
    const entry = buildReceipt.programs.find(({path}) => basename(path, '.bbc') === name);
    if (!entry || digest(await readFile(join(buildDirectory, name + '.c'))) !== entry.cSha256)
        throw new Error('In-process IDE input does not match the compiler receipt: ' + name);
    const object = join(app, 'editor.o');
    // Optimize the interpreter runtime calls without inlining them into
    // the large generated editor procedures.
    await compile([...archFlags, ...picFlags, '-std=c99', '-O1', '-fno-inline-functions', '-c', '-Dmain=crispbasic_sdl_editor',
        ...exitFlags, '-DCRISPBASIC_SDL_IN_PROCESS', join(buildDirectory, name + '.c'), '-o', object]);
    await execute(cc, [...archFlags, ...picFlags, '-std=c99', '-Os', '-Wall', '-Wextra', ...libraryFlags,
        object, join(import.meta.dirname, 'in-process-bridge.c'), '-lm', '-o', join(app, library)]);
    const dispatcher = join(app, 'dispatcher.bas');
    await writeFile(dispatcher, prepareSource(source, {filename: dispatcher}).numberedSource, 'latin1');
    for (const {path, sha256} of entry.companions ?? []) {
        const bytes = await readFile(join(buildDirectory, path));
        if (digest(bytes) !== sha256) throw new Error('IDE companion SHA-256 mismatch: ' + path);
        await writeFile(join(app, path), bytes);
    }
    await copyFile(new URL('./fixtures/hello.bbc.bin', import.meta.url), join(app, 'hello.bbc'));
    const files = await Promise.all([library, 'dispatcher.bas'].map(async path =>
        ({path, sha256: digest(await readFile(join(app, path)))})));
    receipt.programs.push({...entry, status: 0, files});
    console.log(dispatcher);
}
await writeFile(join(directory, 'build.json'), JSON.stringify(receipt, null, 2) + '\n');
