// SPDX-License-Identifier: BSD-3-Clause
// Integrity checks package a real locked IDE stage without running its GUI.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync} from 'node:fs';
import {lstat, mkdir, mkdtemp, readFile, rename, rm, symlink, unlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {bundleSDLIDE} from '../src/bundle-ide.mjs';
import {bundleSDL} from '../src/bundle-sdl.mjs';
import {sdlBundleExecutable} from './helpers/sdl-bundle-executable.mjs';
import {stageIDEResources} from '../src/ide-resources.mjs';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = sdlNativeTarget(process.env.CRISP_BASIC_TEST_NATIVE_TARGET || hostSDLTarget());
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', target.name, 'runtime'));
const upstream = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
const digest = value => createHash('sha256').update(value).digest('hex');

test('locked IDE package refuses corrupted staging without replacing an existing output', {timeout: 120000}, async t => {
    assert.ok(existsSync(join(pack, 'runtime.json')), 'Build the native SDL runtime or set CRISP_BASIC_SDL_RUNTIME_PACK');
    assert.ok(existsSync(upstream), 'Acquire pinned BBCSDL or set CRISP_BASIC_UPSTREAM');
    const directory = await mkdtemp(join(tmpdir(), 'crisp-ide-integrity-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const stage = await stageIDEResources({upstream, runtimePack: pack, output: join(directory, 'stage')});
    const receiptPath = join(stage.path, 'runtime.json'), originalReceipt = await readFile(receiptPath);
    const receipt = JSON.parse(originalReceipt), editorBytes = await readFile(stage.entryPoint);
    const output = join(directory, 'preserve-output' + target.extension);
    const sentinel = Buffer.from('existing-output-must-survive\0\xff', 'latin1');
    const control = await bundleSDLIDE({runtimePack: stage.path, output, target: target.name});
    assert.equal(control.metadata.sourceSha256, digest(editorBytes));
    assert.equal(control.metadata.programEntry.encoding, 'tokenized-bbc');
    assert.equal(control.metadata.filename, 'SDLIDE.bbc');
    assert.equal(control.metadata.ideResources.manifestSha256, receipt.ideResources.manifest.sha256);

    if (target.platform === 'darwin' && process.platform === 'darwin') {
        await t.test('a source bundle preserves the staged IDE keyword database beside lib/', async () => {
            const bundle = await bundleSDL('END', {runtimePack: stage.path, target: target.name,
                output: join(directory, 'renderer.app.zip')});
            const resources = join(dirname(sdlBundleExecutable(bundle)), '../Resources');
            assert.deepEqual(await readFile(join(resources, 'examples/keywords.txt')),
                await readFile(join(stage.path, 'examples/keywords.txt')));
        });
    }

    async function refusal(name, mutate, restore) {
        await t.test(name, async () => {
            await writeFile(output, sentinel);
            try {
                await mutate();
                await assert.rejects(bundleSDLIDE({runtimePack: stage.path, output, target: target.name, overwrite: true}));
                assert.deepEqual(await readFile(output), sentinel, 'Refusal must preserve previous output bytes');
            } finally { await restore(); }
        });
    }
    for (const value of ['yes', 1, 'false', 0, null]) {
        await refusal('nonboolean executable flag ' + JSON.stringify(value), async () => {
            const changed = JSON.parse(originalReceipt);
            changed.files.find(file => file.path === target.runtime).executable = value;
            await writeFile(receiptPath, JSON.stringify(changed));
        }, () => writeFile(receiptPath, originalReceipt));
    }
    await refusal('missing locked editor inventory entry', async () => {
        const changed = JSON.parse(originalReceipt);
        changed.files = changed.files.filter(file => file.path !== receipt.ideResources.entryPoint);
        await writeFile(receiptPath, JSON.stringify(changed));
    }, () => writeFile(receiptPath, originalReceipt));
    await refusal('extra unqualified inventory entry', async () => {
        const changed = JSON.parse(originalReceipt);
        changed.files.push({path: 'unexpected.txt', bytes: 0, sha256: digest(Buffer.alloc(0)), executable: false});
        await writeFile(receiptPath, JSON.stringify(changed));
    }, () => writeFile(receiptPath, originalReceipt));
    await refusal('altered editor bytes', () => writeFile(stage.entryPoint, Buffer.concat([editorBytes, Buffer.from([1])])),
        () => writeFile(stage.entryPoint, editorBytes));
    const manifest = join(stage.path, receipt.ideResources.manifest.path), manifestBytes = await readFile(manifest);
    await refusal('altered locked resource manifest', () => writeFile(manifest, Buffer.concat([manifestBytes, Buffer.from(' ')])),
        () => writeFile(manifest, manifestBytes));
    const displaced = join(directory, 'unchanged-editor.bbc');
    await refusal('missing editor file', () => rename(stage.entryPoint, displaced), () => rename(displaced, stage.entryPoint));
    if (process.platform !== 'win32') {
        await refusal('editor replaced by a link to identical bytes', async () => {
            await rename(stage.entryPoint, displaced);
            await symlink(displaced, stage.entryPoint);
        }, async () => {
            if ((await lstat(stage.entryPoint)).isSymbolicLink()) await unlink(stage.entryPoint);
            await rename(displaced, stage.entryPoint);
        });
    }
    assert.deepEqual(await readFile(receiptPath), originalReceipt);
    assert.deepEqual(await readFile(stage.entryPoint), editorBytes);
});
