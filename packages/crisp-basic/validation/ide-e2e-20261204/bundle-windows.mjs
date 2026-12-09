// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import {basename, join, resolve} from 'node:path';
import {verifyNativeCompiledExecutable} from '../../src/compiler-targets.mjs';
import {validateSDLAssetPath} from '../../src/bundle-sdl.mjs';
import {arm64DesktopDebugger} from './sdl-debug-arm64.mjs';

const [nativePath, runtimePath, outputPath] = process.argv.slice(2);
assert.ok(process.platform === 'win32' && nativePath && runtimePath && outputPath,
    'Usage on Windows: bundle-windows.mjs NATIVE_DIR STAGED_RUNTIME NEW_OUTPUT_DIR');
const root = resolve(import.meta.dirname, '../..');
const output = resolve(outputPath), resources = join(output, 'Resources');
const native = JSON.parse(await readFile(join(nativePath, 'build.json')));
const runtime = JSON.parse(await readFile(join(runtimePath, 'runtime.json')));
assert.equal(native.platform, process.platform);
assert.equal(native.arch, process.arch);
assert.equal(native.mode, 'in-process');
assert.equal(runtime.target, 'windows-' + native.arch);
assert.equal(runtime.upstreamCommit, native.commit);
assert.ok(runtime.ideResources && runtime.referenceFonts);
const digest = value => createHash('sha256').update(value).digest('hex');
async function copyVerified(from, to, {path, sha256, bytes}) {
    const relative = validateSDLAssetPath(path, {windows: true});
    const contents = await readFile(join(from, relative));
    assert.equal(digest(contents), sha256, 'SHA-256 mismatch for ' + relative);
    if (bytes !== undefined) assert.equal(contents.length, bytes, 'Size mismatch for ' + relative);
    const destination = join(to, relative);
    await mkdir(resolve(destination, '..'), {recursive: true});
    await writeFile(destination, contents);
}
await mkdir(output);
await mkdir(resources);
// The packaged editors use DejaVu. The remaining reference fonts are
// available through the existing optional stage and stay out of public ZIPs.
function usedRuntimeFile({path}) {
    if (/\.(?:otf|ttf)$/i.test(path)) return /^lib\/DejaVuSans(?:Mono|-Oblique)?\.ttf$/.test(path);
    if (path.startsWith('notices/fonts/')) return /^notices\/fonts\/DejaVuSans(?:Mono|-Oblique)?-LICENSE\.txt$/.test(path);
    return true;
}
for (const file of runtime.files.filter(usedRuntimeFile))
    await copyVerified(runtimePath, join(resources, 'runtime'), file);
if (native.arch === 'arm64') {
    const debuggerModule = join(resources, 'runtime/lib/sdldebug.bbc');
    await writeFile(debuggerModule, arm64DesktopDebugger(await readFile(debuggerModule)));
}
await copyFile(join(root, 'LICENSE'), join(resources, 'CrispBASIC-LICENSE.txt'));
await copyFile(join(root, 'THIRD-PARTY-NOTICES.md'), join(resources, 'THIRD-PARTY-NOTICES.md'));
await copyFile(join(import.meta.dirname, 'fixtures/hello.bbc.bin'), join(resources, 'hello.bbc'));
const cc = process.env.CC || 'gcc';
for (const [name, label] of [['SDLIDE', 'SDLIDE'], ['touchide', 'TouchIDE']]) {
    const editor = native.programs.find(({path}) => basename(path, '.bbc') === name);
    assert.ok(editor?.status === 0);
    for (const file of [...editor.files, ...(editor.companions ?? [])])
        await copyVerified(join(nativePath, name), join(resources, 'program', name), file);
    const launcher = join(output, 'CrispBASIC ' + label + '.exe');
    execFileSync(cc, ['-std=c99', '-Os', '-municode', '-mwindows', '-static-libgcc', '-Wl,--stack,4194304', '-DCRISPBASIC_EDITOR_PREVIEW',
        ...(name === 'SDLIDE' ? ['-DCRISPBASIC_EDITOR_SDLIDE'] : []),
        join(root, 'sdl/launcher-windows.c'), '-ladvapi32', '-lbcrypt', '-o', launcher], {stdio: 'inherit'});
    verifyNativeCompiledExecutable(await readFile(launcher));
}
await writeFile(join(output, 'About.txt'), 'SDLIDE and TouchIDE by R. T. Russell.\n' +
    'Compiled and packaged by CrispBASIC.\n\nExtract the whole ZIP before opening either application.\n' +
    'Keep both applications beside the Resources directory.\n');
