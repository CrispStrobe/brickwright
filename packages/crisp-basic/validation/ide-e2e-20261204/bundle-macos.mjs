#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Package the two compiled IDE preview apps with their SDL pack and standalone Node.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmod, copyFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {validateSDLAssetPath} from '../../src/bundle-sdl.mjs';
import {macOSArm64Debugger} from './sdl-debug-macos.mjs';
import {runMacOSSigningTool} from '../../src/sdl-macos-signing.mjs';

const [buildPath, runtimePath, nodePath, outputPath, only] = process.argv.slice(2);
if (process.platform !== 'darwin' || !buildPath || !runtimePath || !nodePath || !outputPath)
    throw new Error('Usage on macOS: bundle-macos.mjs BUILD_DIR RUNTIME_PACK NODE_DISTRIBUTION OUTPUT_DIR [SDLIDE|touchide]');
const root = resolve(import.meta.dirname, '../..');
const output = resolve(outputPath), node = join(resolve(nodePath), 'bin/node');
const build = JSON.parse(await readFile(join(buildPath, 'build.json')));
const runtime = JSON.parse(await readFile(join(runtimePath, 'runtime.json')));
const architecture = process.arch;
const inProcess = build.mode === 'in-process';
if (build.platform !== 'darwin' || build.arch !== architecture || runtime.target !== 'macos-' + architecture ||
    runtime.upstreamCommit !== build.commit || !runtime.ideResources || !runtime.referenceFonts)
    throw new Error('Use matching macOS IDE builds and a runtime staged with both reference fonts and IDE resources');
const dependencies = execFileSync('/usr/bin/otool', ['-L', node], {encoding: 'utf8'}).split('\n').slice(1).filter(Boolean);
if (!dependencies.length || dependencies.some(line => !/^\s*(\/usr\/lib\/|\/System\/Library\/)/.test(line)))
    throw new Error('Use a standalone macOS Node distribution with system-only dependencies');
const nodeVersion = execFileSync(node, ['--version'], {encoding: 'utf8'}).trim();
if (Number(nodeVersion.match(/^v(\d+)/)?.[1]) < 22) throw new Error('The preview requires Node.js 22 or later');

await mkdir(output, {recursive: true});
const existing = new Set(await readdir(output));
const digest = value => createHash('sha256').update(value).digest('hex');
if (only && !['SDLIDE', 'touchide'].includes(only)) throw new Error('Unknown IDE: ' + only);
for (const [name, label] of [['SDLIDE', 'CrispBASIC SDLIDE'], ['touchide', 'CrispBASIC TouchIDE']]) {
    if (only && only !== name) continue;
    const entry = build.programs.find(entry => basename(entry.path, '.bbc') === name);
    if (entry?.status !== 0) throw new Error('Missing successful native build of ' + name);
    const contrast = entry.sourceAdjustments?.includes('explicit SDLIDE menu text colours') ?? false;
    const title = inProcess ? label + ' In Process' : contrast ? label + ' Contrast' : label;
    const destination = join(output, title + '.app');
    if (existing.has(basename(destination))) throw new Error('App already exists: ' + destination);
    const scratch = await mkdtemp(join(output, '.ide-preview-'));
    try {
        const app = join(scratch, title + '.app'), contents = join(app, 'Contents');
        const macos = join(contents, 'MacOS'), resources = join(contents, 'Resources');
        const program = join(resources, 'program'), driver = join(resources, 'driver');
        const helpers = join(contents, 'Helpers'), embeddedNode = join(helpers, 'node');
        await Promise.all([macos, program, driver, helpers].map(path => mkdir(path, {recursive: true})));
        const executables = inProcess ? entry.files : [{path: name, sha256: entry.binarySha256}];
        if (inProcess && (executables?.length !== 2 ||
            !executables.some(({path}) => path === 'editor.dylib') || !executables.some(({path}) => path === 'dispatcher.bas')))
            throw new Error('Missing in-process IDE library or dispatcher for ' + name);
        const input = inProcess ? join(buildPath, name) : buildPath;
        for (const file of [...executables, ...(entry.companions ?? [])]) {
            if (basename(file.path) !== file.path) throw new Error('Invalid compiled IDE file: ' + file.path);
            const bytes = await readFile(join(input, file.path));
            if (digest(bytes) !== file.sha256) throw new Error('Compiled IDE SHA-256 mismatch: ' + file.path);
            await writeFile(join(program, file.path), bytes, {mode: file.path === name ? 0o755 : 0o644});
        }
        await Promise.all([
            copyFile(node, embeddedNode),
            copyFile(join(nodePath, 'LICENSE'), join(resources, 'Node-LICENSE.txt')),
            copyFile(join(root, 'LICENSE'), join(resources, 'CrispBASIC-LICENSE.txt')),
            copyFile(join(import.meta.dirname, 'launch-macos.mjs'), join(driver, 'launch.mjs')),
            copyFile(join(import.meta.dirname, 'fixtures/hello.bbc.bin'), join(resources, 'hello.bbc')),
            cp(join(root, 'src'), join(driver, 'src'), {recursive: true}),
            cp(join(root, 'scripts'), join(driver, 'scripts'), {recursive: true}),
            cp(runtimePath, join(resources, 'runtime'), {recursive: true})
        ]);
        if (inProcess) {
            if (!runtime.files.some(({path, executable}) => path === 'bbcsdl' && executable === true))
                throw new Error('The in-process app requires the runtime executable');
            for (const {path, sha256, bytes: size} of runtime.files) {
                const file = join(resources, 'runtime', validateSDLAssetPath(path));
                const info = await lstat(file);
                if (!info.isFile() || info.size !== size || digest(await readFile(file)) !== sha256)
                    throw new Error('In-process IDE runtime SHA-256/size mismatch: ' + path);
            }
        }
        if (inProcess && name === 'SDLIDE' && architecture === 'arm64') {
            const debuggerModule = join(resources, 'runtime/lib/sdldebug.bbc');
            const modified = macOSArm64Debugger(await readFile(debuggerModule));
            await writeFile(debuggerModule, modified);
            const receipt = {...runtime, files: runtime.files.map(file => file.path === 'lib/sdldebug.bbc' ?
                {...file, bytes: modified.length, sha256: digest(modified)} : file),
            previewAdjustments: [{path: 'lib/sdldebug.bbc', description: 'Map Apple silicon debugger callbacks read-execute'}]};
            await writeFile(join(resources, 'runtime/runtime.json'), JSON.stringify(receipt, null, 2) + '\n');
        }
        await mkdir(join(driver, 'sdl'));
        await copyFile(join(root, 'sdl/upstream.lock.json'), join(driver, 'sdl/upstream.lock.json'));
        await chmod(embeddedNode, 0o755);
        await writeFile(join(resources, 'program.json'), JSON.stringify({name, nodeVersion, contrast, inProcess}));
        await writeFile(join(macos, 'launch'), '#!/bin/sh\n' +
            'contents=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd) || exit 1\n' +
            'exec "$contents/Helpers/node" "$contents/Resources/driver/launch.mjs"\n', {mode: 0o755});
        await writeFile(join(contents, 'Info.plist'), '<?xml version="1.0" encoding="UTF-8"?>\n' +
            '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
            '<plist version="1.0"><dict><key>CFBundleExecutable</key><string>launch</string>' +
            '<key>CFBundleIdentifier</key><string>org.crispbasic.ide.preview.' + name.toLowerCase() +
            (inProcess ? '.inprocess' : contrast ? '.contrast' : '') + '</string>' +
            '<key>CFBundleName</key><string>' + title + '</string>' +
            '<key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string>' +
            '<key>CFBundleShortVersionString</key><string>1.0</string><key>LSUIElement</key><true/>' +
            '<key>NSHighResolutionCapable</key><true/></dict></plist>\n');
        runMacOSSigningTool('/usr/bin/plutil', ['-lint', join(contents, 'Info.plist')]);
        runMacOSSigningTool('/usr/bin/codesign', ['--force', '--sign', '-', '--timestamp=none', app]);
        runMacOSSigningTool('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
        await rename(app, destination);
        console.log(destination);
    } finally { await rm(scratch, {recursive: true, force: true}); }
}
