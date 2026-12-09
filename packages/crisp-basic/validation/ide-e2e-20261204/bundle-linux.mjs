#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Package both compiled editors, a matching SDL runtime and the runner's Node distribution.
import {createHash} from 'node:crypto';
import {copyFile, cp, mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, join, resolve} from 'node:path';
import {verifyNativeCompiledExecutable} from '../../src/compiler-targets.mjs';

const [buildPath, runtimePath, outputPath] = process.argv.slice(2);
if (process.platform !== 'linux' || !buildPath || !runtimePath || !outputPath)
    throw new Error('Usage on Linux: bundle-linux.mjs BUILD_DIR RUNTIME_PACK NEW_OUTPUT_DIR');
if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('Use Node.js 22 or later');
const root = resolve(import.meta.dirname, '../..');
const output = resolve(outputPath);
const build = JSON.parse(await readFile(join(buildPath, 'build.json')));
const runtime = JSON.parse(await readFile(join(runtimePath, 'runtime.json')));
if (build.platform !== 'linux' || build.arch !== process.arch || runtime.target !== 'linux-' + process.arch ||
    runtime.upstreamCommit !== build.commit || !runtime.ideResources || !runtime.referenceFonts)
    throw new Error('Use matching Linux IDE builds and a runtime staged with both reference fonts and IDE resources');

await mkdir(dirname(output), {recursive: true});
const scratch = await mkdtemp(join(dirname(output), '.linux-ide-preview-'));
try {
    const resources = join(scratch, 'Resources'), driver = join(resources, 'driver');
    await mkdir(join(driver, 'sdl'), {recursive: true});
    await Promise.all([
        copyFile(join(root, 'LICENSE'), join(resources, 'CrispBASIC-LICENSE.txt')),
        copyFile(join(root, 'THIRD-PARTY-NOTICES.md'), join(resources, 'THIRD-PARTY-NOTICES.md')),
        copyFile(join(dirname(process.execPath), '..', 'LICENSE'), join(resources, 'Node-LICENSE.txt')),
        copyFile(process.execPath, join(resources, 'node')),
        copyFile(join(import.meta.dirname, 'fixtures/hello.bbc.bin'), join(resources, 'hello.bbc')),
        cp(runtimePath, join(resources, 'runtime'), {recursive: true}),
        copyFile(join(import.meta.dirname, 'launch-compiled-ide.mjs'), join(driver, 'launch.mjs')),
        copyFile(join(root, 'sdl/upstream.lock.json'), join(driver, 'sdl/upstream.lock.json')),
        cp(join(root, 'src'), join(driver, 'src'), {recursive: true}),
        cp(join(root, 'scripts'), join(driver, 'scripts'), {recursive: true})
    ]);
    for (const [name, label] of [['SDLIDE', 'SDLIDE'], ['touchide', 'TouchIDE']]) {
        const entry = build.programs.find(({path}) => basename(path, '.bbc') === name);
        if (entry?.status !== 0) throw new Error('Missing successful native build of ' + name);
        const program = join(resources, 'program', name);
        await mkdir(program, {recursive: true});
        for (const file of [{path: name, sha256: entry.binarySha256}, ...(entry.companions ?? [])]) {
            if (basename(file.path) !== file.path) throw new Error('Invalid compiled IDE file: ' + file.path);
            const bytes = await readFile(join(buildPath, file.path));
            if (createHash('sha256').update(bytes).digest('hex') !== file.sha256)
                throw new Error('Compiled IDE SHA-256 mismatch: ' + file.path);
            if (file.path === name) verifyNativeCompiledExecutable(bytes);
            await writeFile(join(program, file.path), bytes, {mode: file.path === name ? 0o755 : 0o644});
        }
        await writeFile(join(scratch, 'CrispBASIC ' + label), '#!/bin/sh\n' +
            'resources=$(CDPATH= cd -- "$(dirname -- "$0")/Resources" && pwd) || exit 1\n' +
            `exec "$resources/node" "$resources/driver/launch.mjs" ${name}\n`, {mode: 0o755});
    }
    await writeFile(join(scratch, 'About.txt'), 'SDLIDE and TouchIDE by R. T. Russell.\n' +
        'Compiled and packaged by CrispBASIC.\n\n' +
        'Extract the whole package and start either of the two launchers.\n' +
        'The SDL system libraries for your Linux distribution are required.\n' +
        'See Resources/THIRD-PARTY-NOTICES.md and Resources/runtime/notices for third-party notices.\n');
    await rename(scratch, output);
} finally { await rm(scratch, {recursive: true, force: true}); }
console.log(output);
