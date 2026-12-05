// SPDX-License-Identifier: BSD-3-Clause
// Package the exact, bounded SDLIDE development closure. This never prepares
// or recompiles BASIC and does not broaden the independent compiler profile.
import {createHash} from 'node:crypto';
import {lstat, readFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';
import {packageSDLApplication, validateSDLAssetPath} from './bundle-sdl.mjs';
import {isTokenizedBbc} from './file-source.mjs';
import {validateIDEResourceLock} from './ide-resources.mjs';
import {sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifestPath = 'notices/ide/resources.lock.json';
const baseReceiptPath = 'notices/ide/base-runtime.json';
function executable(entry) {
    if (Object.hasOwn(entry, 'executable') && typeof entry.executable !== 'boolean')
        throw new Error('Invalid executable flag in IDE runtime inventory: ' + entry.path);
    return entry.executable === true;
}

async function ordinaryFile(pack, path) {
    validateSDLAssetPath(path);
    let input = pack;
    const parts = path.split('/');
    for (let index = 0; index < parts.length; index++) {
        input = join(input, parts[index]);
        const info = await lstat(input);
        if (info.isSymbolicLink() || (index === parts.length - 1 ? !info.isFile() : !info.isDirectory()))
            throw new Error('IDE packages require ordinary staged files without symlinks: ' + path);
        if (index === parts.length - 1 && info.size > 512 * 1024 * 1024)
            throw new Error('IDE package input exceeds 512 MiB: ' + path);
    }
    return readFile(input);
}

/** Bundle a stage produced by stage:ide using the checked-in resource lock.
 * Custom inventories can still be staged but need their own package contract.
 * Runtime and BASIC bytes are checked again by the shared package writer. */
export async function bundleSDLIDE({runtimePack, output, target, overwrite = false, macosSigning} = {}) {
    if (typeof runtimePack !== 'string' || !runtimePack) throw new TypeError('runtimePack must name a staged SDLIDE directory');
    const pack = resolve(runtimePack);
    if (!(await lstat(pack)).isDirectory()) throw new Error('IDE runtime pack must be an ordinary directory');
    const receiptBytes = await ordinaryFile(pack, 'runtime.json');
    if (receiptBytes.length > 8 * 1024 * 1024) throw new Error('IDE runtime receipt exceeds 8 MiB');
    const receipt = JSON.parse(receiptBytes.toString('utf8'));
    const lockBytes = await readFile(join(root, 'ide/resources.lock.json'));
    const lock = validateIDEResourceLock(JSON.parse(lockBytes.toString('utf8')));
    const staged = receipt.ideResources;
    if (receipt.schemaVersion !== 1 || receipt.format !== 'crispbasic-sdl-runtime' ||
        receipt.profile !== 'bbcsdl-full-native' || !Array.isArray(receipt.files) || receipt.files.length > 9000 ||
        receipt.upstreamCommit !== lock.bbcSDL.commit || staged?.schemaVersion !== 1 ||
        staged.format !== lock.format || staged.profile !== lock.profile ||
        staged.entryPoint !== lock.entryPoint || staged.upstreamCommit !== lock.bbcSDL.commit ||
        staged.manifest?.path !== manifestPath || staged.manifest.sha256 !== digest(lockBytes) ||
        staged.baseRuntimeReceipt?.path !== baseReceiptPath ||
        !isDeepStrictEqual(staged.scope, lock.scope) || !isDeepStrictEqual(staged.excludedFeatures, lock.excludedFeatures))
        throw new Error('IDE packaging requires the unchanged checked-in SDLIDE resource stage');
    target ??= receipt.target;
    const configuration = sdlNativeTarget(target);
    if (receipt.target !== target) throw new Error('IDE runtime target does not match the requested package');
    if (receipt.launcher?.programEntry !== 'crispbasic-sdl-entry-v1')
        throw new Error('SDLIDE packaging requires a rebuilt runtime with the native program-entry launcher contract');
    const embeddedLock = await ordinaryFile(pack, manifestPath);
    if (!embeddedLock.equals(lockBytes)) throw new Error('IDE resource manifest does not match the checked-in lock');
    const baseBytes = await ordinaryFile(pack, baseReceiptPath);
    if (digest(baseBytes) !== staged.baseRuntimeReceipt.sha256) throw new Error('IDE base runtime receipt SHA-256 mismatch');
    const base = JSON.parse(baseBytes.toString('utf8'));
    const {files: baseFiles, ...baseFields} = base;
    const {files: stageFiles, ideResources, ...stageFields} = receipt;
    if (!Array.isArray(baseFiles) || !isDeepStrictEqual(baseFields, stageFields))
        throw new Error('IDE runtime metadata differs from its original runtime receipt');
    const expected = new Map();
    const add = entry => {
        validateSDLAssetPath(entry.path);
        if (expected.has(entry.path)) {
            const previous = expected.get(entry.path);
            if (previous.sha256 !== entry.sha256 || previous.bytes !== entry.bytes ||
                executable(previous) !== executable(entry))
                throw new Error('IDE resource conflicts with its original runtime: ' + entry.path);
            return;
        }
        executable(entry);
        expected.set(entry.path, entry);
    };
    for (const entry of baseFiles) add(entry);
    for (const entry of [...lock.files, ...lock.embeddedNotices]) add({...entry, executable: false});
    add({path: manifestPath, sha256: digest(lockBytes), bytes: lockBytes.length, executable: false});
    add({path: baseReceiptPath, sha256: digest(baseBytes), bytes: baseBytes.length, executable: false});
    if (stageFiles.length !== expected.size) throw new Error('IDE runtime inventory differs from the locked stage');
    const seen = new Set();
    for (const entry of stageFiles) {
        const original = expected.get(entry.path);
        if (!original || seen.has(entry.path) || entry.sha256 !== original.sha256 || entry.bytes !== original.bytes ||
            executable(entry) !== executable(original))
            throw new Error('IDE runtime inventory mismatch: ' + entry.path);
        seen.add(entry.path);
        const bytes = await ordinaryFile(pack, entry.path);
        if (bytes.length !== entry.bytes || digest(bytes) !== entry.sha256) throw new Error('IDE runtime SHA-256/size mismatch: ' + entry.path);
    }
    await ordinaryFile(pack, receipt.launcher.path);
    const filename = join(pack, lock.entryPoint), program = await ordinaryFile(pack, lock.entryPoint);
    if (!isTokenizedBbc(program)) throw new Error('The locked SDLIDE entry is not a tokenized BBC program');
    return packageSDLApplication({program, runtimeEntry: lock.entryPoint, expectedReceiptSha256: digest(receiptBytes),
        ideResources: {manifestSha256: digest(lockBytes), entryPoint: lock.entryPoint, scope: lock.scope,
            excludedFeatures: lock.excludedFeatures,
            qualification: 'Interpreter-backed development package; platform interaction, optional tools and release distribution require separate evidence'}},
    {filename, output: output ?? resolve('CrispBASIC-IDE' + configuration.extension), target, runtimePack: pack,
        title: 'CrispBASIC IDE', overwrite, macosSigning});
}
