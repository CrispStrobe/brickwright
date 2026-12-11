#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Package the two compiled IDE preview apps with their SDL runtime.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmod, copyFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {validateSDLAssetPath} from '../../src/bundle-sdl.mjs';
import {arm64DesktopDebugger} from './sdl-debug-arm64.mjs';
import {runMacOSSigningTool} from '../../src/sdl-macos-signing.mjs';

const [buildPath, runtimePath, launcherOption, outputPath, only] = process.argv.slice(2);
if (process.platform !== 'darwin' || !buildPath || !runtimePath || !launcherOption || !outputPath)
    throw new Error('Usage on macOS: bundle-macos.mjs BUILD_DIR RUNTIME_PACK --output OUTPUT_DIR [SDLIDE|touchide]\n' +
        'Pipe-renderer previews use NODE_DISTRIBUTION in place of --output.');
const root = resolve(import.meta.dirname, '../..');
const digest = value => createHash('sha256').update(value).digest('hex');
const output = resolve(outputPath);
const build = JSON.parse(await readFile(join(buildPath, 'build.json')));
const runtime = JSON.parse(await readFile(join(runtimePath, 'runtime.json')));
const architecture = build.arch;
const machoArchitecture = architecture === 'x64' ? 'x86_64' : 'arm64';
const inProcess = build.mode === 'in-process';

function deploymentMinimum(file) {
    const commands = execFileSync('/usr/bin/otool', ['-arch', machoArchitecture, '-l', file], {encoding: 'utf8'});
    const minimum = commands.match(/^\s*minos (\d+(?:\.\d+){1,2})$/m)?.[1] ??
        commands.match(/^\s*cmd LC_VERSION_MIN_MACOSX\n\s*cmdsize \d+\n\s*version (\d+(?:\.\d+){1,2})$/m)?.[1];
    if (!minimum) throw new Error('Cannot read the macOS deployment minimum of ' + file);
    const [major, minor, patch = 0] = minimum.split('.').map(Number);
    return {minimum, order: major * 65536 + minor * 256 + patch};
}
if (build.platform !== 'darwin' || !['arm64', 'x64'].includes(architecture) || runtime.target !== 'macos-' + architecture ||
    runtime.upstreamCommit !== build.commit || !runtime.ideResources || !runtime.referenceFonts)
    throw new Error('Use matching macOS IDE builds and a runtime staged with both reference fonts and IDE resources');
if (inProcess) {
    for (const file of ['sdl/patch-upstream.mjs', 'sdl/launcher.c']) {
        const expected = digest(await readFile(join(root, file)));
        if (runtime.localInputs?.[file] !== expected)
            throw new Error('Rebuild and restage the macOS SDL runtime for the in-process IDE. Runtime source differs: ' + file);
    }
}
let nodePath, node, nodeVersion;
if (!inProcess) {
    if (launcherOption === '--output') throw new Error('Pipe-renderer previews need a standalone Node distribution');
    nodePath = resolve(launcherOption);
    node = join(nodePath, 'bin/node');
    const dependencies = execFileSync('/usr/bin/otool', ['-L', node], {encoding: 'utf8'}).split('\n').slice(1).filter(Boolean);
    if (!dependencies.length || dependencies.some(line => !/^\s*(\/usr\/lib\/|\/System\/Library\/)/.test(line)))
        throw new Error('Use a standalone macOS Node distribution with system-only dependencies');
    nodeVersion = execFileSync(node, ['--version'], {encoding: 'utf8'}).trim();
    if (Number(nodeVersion.match(/^v(\d+)/)?.[1]) < 22) throw new Error('The preview requires Node.js 22 or later');
}

await mkdir(output, {recursive: true});
const existing = new Set(await readdir(output));
if (only && !['SDLIDE', 'touchide'].includes(only)) throw new Error('Unknown IDE: ' + only);
for (const [name, label] of [['SDLIDE', 'CrispBASIC SDLIDE'], ['touchide', 'CrispBASIC TouchIDE']]) {
    if (only && only !== name) continue;
    const entry = build.programs.find(entry => basename(entry.path, '.bbc') === name);
    if (entry?.status !== 0) throw new Error('Missing successful native build of ' + name);
    const contrast = entry.sourceAdjustments?.includes('explicit SDLIDE menu text colours') ?? false;
    const title = !inProcess && contrast ? label + ' Contrast' : label;
    const editorLabel = label.slice('CrispBASIC '.length);
    const credit = `${editorLabel} by R. T. Russell. Compiled and packaged by CrispBASIC.`;
    const destination = join(output, title + '.app');
    if (existing.has(basename(destination))) throw new Error('App already exists: ' + destination);
    const scratch = await mkdtemp(join(output, '.ide-preview-'));
    try {
        const app = join(scratch, title + '.app'), contents = join(app, 'Contents');
        const macos = join(contents, 'MacOS'), resources = join(contents, 'Resources');
        const program = join(resources, 'program'), launcher = join(macos, 'launch');
        await Promise.all([macos, program].map(path => mkdir(path, {recursive: true})));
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
            copyFile(join(root, 'LICENSE'), join(resources, 'CrispBASIC-LICENSE.txt')),
            copyFile(join(root, 'THIRD-PARTY-NOTICES.md'), join(resources, 'THIRD-PARTY-NOTICES.md')),
            writeFile(join(resources, 'About.txt'), `${title}\n${credit}\n`),
            copyFile(join(import.meta.dirname, 'fixtures/hello.bbc.bin'), join(resources, 'hello.bbc')),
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
            const modified = arm64DesktopDebugger(await readFile(debuggerModule), {macOS: true});
            await writeFile(debuggerModule, modified);
            const receipt = {...runtime, files: runtime.files.map(file => file.path === 'lib/sdldebug.bbc' ?
                {...file, bytes: modified.length, sha256: digest(modified)} : file),
            previewAdjustments: [{path: 'lib/sdldebug.bbc', description: 'Map Apple silicon debugger callbacks read-execute'}]};
            await writeFile(join(resources, 'runtime/runtime.json'), JSON.stringify(receipt, null, 2) + '\n');
        }
        const nativeComponents = [join(resources, 'runtime/bbcsdl')];
        if (inProcess) {
            const compiler = process.env.CC || 'cc', cache = process.env.CMAKE_C_COMPILER_LAUNCHER;
            nativeComponents.push(launcher, join(program, 'editor.dylib'));
            const flags = ['-Wall', '-Wextra', '-fobjc-arc', '-Os', '-arch', machoArchitecture,
                '-framework', 'Foundation', join(import.meta.dirname, 'launch-in-process.m'), '-o', launcher];
            execFileSync(cache || compiler, cache ? [compiler, ...flags] : flags, {stdio: 'inherit'});
        } else {
            // The pipe launcher is a shell script. Its native helper sets the floor.
            const driver = join(resources, 'driver'), helpers = join(contents, 'Helpers');
            const embeddedNode = join(helpers, 'node');
            nativeComponents.push(embeddedNode, join(program, name));
            await Promise.all([mkdir(join(driver, 'sdl'), {recursive: true}), mkdir(helpers)]);
            await Promise.all([
                copyFile(node, embeddedNode),
                copyFile(join(nodePath, 'LICENSE'), join(resources, 'Node-LICENSE.txt')),
                copyFile(join(import.meta.dirname, 'launch-compiled-ide.mjs'), join(driver, 'launch.mjs')),
                copyFile(join(root, 'sdl/upstream.lock.json'), join(driver, 'sdl/upstream.lock.json')),
                cp(join(root, 'src'), join(driver, 'src'), {recursive: true}),
                cp(join(root, 'scripts'), join(driver, 'scripts'), {recursive: true})
            ]);
            await chmod(embeddedNode, 0o755);
            await writeFile(launcher, '#!/bin/sh\n' +
                'contents=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd) || exit 1\n' +
                'exec "$contents/Helpers/node" "$contents/Resources/driver/launch.mjs"\n', {mode: 0o755});
        }
        const [{minimum: minimumMacOS}] = nativeComponents.map(deploymentMinimum).sort((a, b) => b.order - a.order);
        await writeFile(join(resources, 'program.json'), JSON.stringify({name, nodeVersion, contrast, inProcess}));
        await writeFile(join(contents, 'Info.plist'), '<?xml version="1.0" encoding="UTF-8"?>\n' +
            '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
            '<plist version="1.0"><dict><key>CFBundleExecutable</key><string>launch</string>' +
            '<key>CFBundleIdentifier</key><string>org.crispbasic.ide.preview.' + name.toLowerCase() +
            (inProcess ? '.inprocess' : contrast ? '.contrast' : '') + '</string>' +
            '<key>CFBundleName</key><string>' + title + '</string>' +
            '<key>CFBundleDisplayName</key><string>' + title + '</string>' +
            '<key>NSHumanReadableCopyright</key><string>' + credit + '</string>' +
            '<key>CFBundlePackageType</key><string>APPL</string><key>CFBundleVersion</key><string>1</string>' +
            '<key>CFBundleShortVersionString</key><string>1.0</string><key>LSUIElement</key><true/>' +
            '<key>LSMinimumSystemVersion</key><string>' + minimumMacOS + '</string>' +
            '<key>NSHighResolutionCapable</key><true/></dict></plist>\n');
        runMacOSSigningTool('/usr/bin/plutil', ['-lint', join(contents, 'Info.plist')]);
        runMacOSSigningTool('/usr/bin/codesign', ['--force', '--sign', '-', '--timestamp=none', app]);
        runMacOSSigningTool('/usr/bin/codesign', ['--verify', '--deep', '--strict', app]);
        await rename(app, destination);
        console.log(destination);
    } finally { await rm(scratch, {recursive: true, force: true}); }
}
