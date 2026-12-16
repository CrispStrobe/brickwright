#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Package both compiled editors, a matching SDL runtime and the runner's Node distribution.
import {createHash} from 'node:crypto';
import {copyFile, cp, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, join, resolve} from 'node:path';
import {verifyNativeCompiledExecutable} from '../../src/compiler-targets.mjs';
import {validateSDLAssetPath} from '../../src/bundle-sdl.mjs';
import {isFileWithinDirectory} from '../../src/bundle-paths.mjs';
import {sdlNativeTarget, verifySDLNativeBinary} from '../../scripts/sdl-native-targets.mjs';
import {arm64DesktopDebugger} from './sdl-debug-arm64.mjs';

const [buildPath, runtimePath, outputPath] = process.argv.slice(2);
if (process.platform !== 'linux' || !buildPath || !runtimePath || !outputPath)
    throw new Error('Usage on Linux: bundle-linux.mjs BUILD_DIR RUNTIME_PACK NEW_OUTPUT_DIR');
if (Number(process.versions.node.split('.')[0]) < 22) throw new Error('Use Node.js 22 or later');
const root = resolve(import.meta.dirname, '../..');
const output = resolve(outputPath);
const build = JSON.parse(await readFile(join(buildPath, 'build.json')));
const runtimeReceipt = await readFile(join(runtimePath, 'runtime.json'));
const runtime = JSON.parse(runtimeReceipt);
const inProcess = build.mode === 'in-process';
if (build.platform !== 'linux' || build.arch !== process.arch || runtime.target !== 'linux-' + process.arch ||
    runtime.upstreamCommit !== build.commit || !runtime.ideResources || !runtime.referenceFonts)
    throw new Error('Use matching Linux IDE builds and a runtime staged with both reference fonts and IDE resources');

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
async function copyInProcessRuntime(destination) {
    const pack = await realpath(runtimePath);
    const target = sdlNativeTarget(runtime.target);
    const libraries = ['libstb.so', 'libSDL2-2.0.so.0', 'libSDL2_ttf-2.0.so.0', 'libSDL2_net-2.0.so.0'];
    const debuggerPath = 'lib/sdldebug.bbc';
    const adjustDebugger = build.arch === 'arm64';
    if (!Array.isArray(runtime.files) ||
        !runtime.files.some(file => file.path === 'bbcsdl' && file.executable === true) ||
        !libraries.every(path => runtime.files.some(file => file.path === path)))
        throw new Error('Incomplete Linux SDL runtime pack');
    let debuggerEntry;
    for (const file of runtime.files) {
        const path = validateSDLAssetPath(file.path);
        const input = await realpath(join(pack, path));
        if (!isFileWithinDirectory(pack, input)) throw new Error('SDL runtime file escapes its pack: ' + path);
        let bytes = await readFile(input);
        if (digest(bytes) !== file.sha256 || bytes.length !== file.bytes)
            throw new Error('SDL runtime SHA-256/size mismatch: ' + path);
        if (path === 'bbcsdl' || libraries.includes(path)) verifySDLNativeBinary(bytes, target);
        if (adjustDebugger && path === debuggerPath) {
            bytes = arm64DesktopDebugger(bytes);
            debuggerEntry = {...file, bytes: bytes.length, sha256: digest(bytes)};
        }
        const outputFile = join(destination, path);
        await mkdir(dirname(outputFile), {recursive: true});
        await writeFile(outputFile, bytes, {flag: 'wx', mode: file.executable ? 0o755 : 0o644});
    }
    if (adjustDebugger && !debuggerEntry) throw new Error('Missing ARM64 SDL debugger module');
    const packagedReceipt = debuggerEntry ? JSON.stringify({...runtime,
        files: runtime.files.map(file => file.path === debuggerPath ? debuggerEntry : file),
        previewAdjustments: [{path: debuggerPath, description: 'Apply the ARM64 desktop debugger callback fixes'}]
    }, null, 2) + '\n' : runtimeReceipt;
    await writeFile(join(destination, 'runtime.json'), packagedReceipt, {flag: 'wx'});
}

await mkdir(dirname(output), {recursive: true});
const scratch = await mkdtemp(join(dirname(output), '.linux-ide-preview-'));
try {
    const resources = join(scratch, 'Resources'), driver = join(resources, 'driver');
    await mkdir(join(driver, inProcess ? 'scripts' : 'sdl'), {recursive: true});
    if (inProcess) await mkdir(join(driver, 'src'));
    await Promise.all([
        copyFile(join(root, 'LICENSE'), join(resources, 'CrispBASIC-LICENSE.txt')),
        copyFile(join(root, 'THIRD-PARTY-NOTICES.md'), join(resources, 'THIRD-PARTY-NOTICES.md')),
        copyFile(join(dirname(process.execPath), '..', 'LICENSE'), join(resources, 'Node-LICENSE.txt')),
        copyFile(process.execPath, join(resources, 'node')),
        copyFile(join(import.meta.dirname, 'fixtures/hello.bbc.bin'), join(resources, 'hello.bbc')),
        inProcess ? copyInProcessRuntime(join(resources, 'runtime')) : cp(runtimePath, join(resources, 'runtime'), {recursive: true}),
        copyFile(join(import.meta.dirname, inProcess ? 'launch-linux-in-process.mjs' : 'launch-compiled-ide.mjs'),
            join(driver, 'launch.mjs')),
        ...(inProcess ? [
            copyFile(join(root, 'scripts/ide-process-lifecycle.mjs'), join(driver, 'scripts/ide-process-lifecycle.mjs')),
            copyFile(join(root, 'src/sdlide-document.mjs'), join(driver, 'src/sdlide-document.mjs'))
        ] : [
            copyFile(join(root, 'sdl/upstream.lock.json'), join(driver, 'sdl/upstream.lock.json')),
            cp(join(root, 'src'), join(driver, 'src'), {recursive: true}),
            cp(join(root, 'scripts'), join(driver, 'scripts'), {recursive: true})
        ])
    ]);
    for (const [name, label] of [['SDLIDE', 'SDLIDE'], ['touchide', 'TouchIDE']]) {
        const entry = build.programs.find(({path}) => basename(path, '.bbc') === name);
        if (entry?.status !== 0) throw new Error('Missing successful native build of ' + name);
        const files = inProcess ? entry.files : [{path: name, sha256: entry.binarySha256}];
        if (inProcess && (!Array.isArray(files) || files.length !== 2 ||
            !['dispatcher.bas', 'editor.so'].every(path => files.some(file => file.path === path))))
            throw new Error('Missing in-process dispatcher or editor library for ' + name);
        const program = join(resources, 'program', name);
        await mkdir(program, {recursive: true});
        for (const file of [...files, ...(entry.companions ?? [])]) {
            if (basename(file.path) !== file.path) throw new Error('Invalid compiled IDE file: ' + file.path);
            const bytes = await readFile(join(inProcess ? join(buildPath, name) : buildPath, file.path));
            if (digest(bytes) !== file.sha256)
                throw new Error('Compiled IDE SHA-256 mismatch: ' + file.path);
            if (inProcess && file.path === 'editor.so') {
                verifySDLNativeBinary(bytes, sdlNativeTarget(runtime.target));
                if (bytes.readUInt16LE(16) !== 3) throw new Error('Expected an ELF shared library for ' + name);
            }
            if (file.path === name) verifyNativeCompiledExecutable(bytes);
            await writeFile(join(program, file.path), bytes, {flag: 'wx', mode: file.path === name ? 0o755 : 0o644});
        }
        await writeFile(join(scratch, 'CrispBASIC ' + label), '#!/bin/sh\n' +
            'resources=$(CDPATH= cd -- "$(dirname -- "$0")/Resources" && pwd) || exit 1\n' +
            `exec "$resources/node" "$resources/driver/launch.mjs" ${name} "$@"\n`, {mode: 0o755});
    }
    await writeFile(join(scratch, 'About.txt'), 'SDLIDE and TouchIDE by R. T. Russell.\n' +
        'Compiled and packaged by CrispBASIC.\n\n' +
        (inProcess ? 'This preview runs the compiled IDE in the SDL runtime process.\n' : '') +
        'Extract the whole package and start either of the two launchers.\n' +
        'To open a document in SDLIDE, pass its path as the first argument.\n' +
        'The SDL system libraries for your Linux distribution are required.\n' +
        'See Resources/THIRD-PARTY-NOTICES.md and Resources/runtime/notices for third-party notices.\n');
    await rename(scratch, output);
} finally { await rm(scratch, {recursive: true, force: true}); }
console.log(output);
