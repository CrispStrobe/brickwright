// SPDX-License-Identifier: BSD-3-Clause
// Stage unchanged, locked IDE resources beside an authenticated SDL runtime.
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmod, lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, rmdir, writeFile} from 'node:fs/promises';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {validateSDLAssetPath} from './bundle-sdl.mjs';
import {sdlNativeTarget, verifySDLNativeBinary} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const execute = promisify(execFile);
const digest = value => createHash('sha256').update(value).digest('hex');
const maximum = 512 * 1024 * 1024;
const manifestName = 'notices/ide/resources.lock.json';
const baseReceiptName = 'notices/ide/base-runtime.json';
const has = (parent, child) => {
    const path = relative(parent, child);
    return path === '' || (path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path));
};
function identity(file, label) {
    if (!file || !Number.isSafeInteger(file.bytes) || file.bytes < 0 || file.bytes > maximum ||
        typeof file.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(file.sha256))
        throw new Error('Invalid size or SHA-256 in ' + label);
}
function checked(bytes, file, label) {
    identity(file, label);
    if (bytes.length !== file.bytes || digest(bytes) !== file.sha256)
        throw new Error('IDE staging SHA-256/size mismatch: ' + label);
    return bytes;
}
async function absent(path) {
    try { await lstat(path); }
    catch (error) { if (error.code === 'ENOENT') return; throw error; }
    throw new Error('IDE staging output already exists: ' + path);
}
async function futureCanonical(path) {
    try { return await realpath(path); }
    catch (error) {
        if (error.code !== 'ENOENT') throw error;
        const parent = dirname(path);
        if (parent === path) throw error;
        return join(await futureCanonical(parent), basename(path));
    }
}
async function ordinaryFile(directory, path) {
    let input = directory;
    const parts = path.split('/');
    for (let i = 0; i < parts.length; i++) {
        input = join(input, parts[i]);
        const info = await lstat(input);
        if (info.isSymbolicLink() || (i === parts.length - 1 ? !info.isFile() : !info.isDirectory()))
            throw new Error('IDE staging requires ordinary runtime files without symlinks: ' + path);
        if (i === parts.length - 1) {
            if (info.size > maximum) throw new Error('IDE runtime file exceeds 512 MiB: ' + path);
            return {bytes: await readFile(input), mode: info.mode & 0o777};
        }
    }
}

/** Validate a resource inventory. The locked bytes remain upstream inputs,
 * never source for the independent compiler. Custom locks are recorded by
 * digest and do not inherit qualification from the checked-in inventory. */
export function validateIDEResourceLock(lock) {
    if (lock?.schemaVersion !== 1 || lock.format !== 'crispbasic-sdlide-resources' ||
        lock.profile !== 'sdlide-development' || !/^[0-9a-f]{40}$/.test(lock.bbcSDL?.commit ?? '') ||
        typeof lock.bbcSDL.repository !== 'string' || !lock.bbcSDL.repository ||
        !Array.isArray(lock.files) || !lock.files.length || lock.files.length > 9000 ||
        !Array.isArray(lock.embeddedNotices) || !Array.isArray(lock.excludedFeatures))
        throw new Error('Invalid IDE resource lock');
    validateSDLAssetPath(lock.entryPoint);
    const paths = new Set(), sources = new Set();
    for (const file of lock.files) {
        validateSDLAssetPath(file.path); validateSDLAssetPath(file.sourcePath);
        identity(file, file.path);
        if (paths.has(file.path)) throw new Error('Duplicate IDE resource path: ' + file.path);
        paths.add(file.path); sources.add(file.sourcePath);
    }
    if (!paths.has(lock.entryPoint)) throw new Error('IDE entry point is absent from resource lock');
    for (const notice of lock.embeddedNotices) {
        validateSDLAssetPath(notice.path);
        if (!sources.has(notice.sourcePath) || notice.sourceNameId !== 13 ||
            notice.encoding !== 'utf-8' || typeof notice.text !== 'string' || !notice.text)
            throw new Error('Invalid embedded font notice: ' + notice.path);
        checked(Buffer.from(notice.text, 'utf8'), notice, notice.path);
        if (paths.has(notice.path)) throw new Error('Duplicate IDE resource path: ' + notice.path);
        paths.add(notice.path);
    }
    return lock;
}

/** Copy a verified SDL pack and the pinned IDE resource closure into a new
 * directory. Nothing in either input directory is changed. The result is a
 * development stage, not a qualified installed IDE or release. */
export async function stageIDEResources({upstream, runtimePack, output,
    resourceLock = join(root, 'ide/resources.lock.json')} = {}) {
    for (const [name, value] of Object.entries({upstream, runtimePack, output}))
        if (typeof value !== 'string' || !value) throw new TypeError(name + ' must name a directory');
    const destination = resolve(output), pack = resolve(runtimePack), repository = resolve(upstream);
    await absent(destination);
    const canonicalDestination = await futureCanonical(destination);
    for (const input of [pack, repository]) {
        if (!(await lstat(input)).isDirectory()) throw new Error('IDE staging inputs must be ordinary directories');
        const canonicalInput = await realpath(input);
        if (has(canonicalInput, canonicalDestination) || has(canonicalDestination, canonicalInput))
            throw new Error('IDE staging output must not overlap runtime or upstream inputs');
    }
    const lockBytes = await readFile(resourceLock);
    if (lockBytes.length > 8 * 1024 * 1024) throw new Error('IDE resource lock exceeds 8 MiB');
    const lock = validateIDEResourceLock(JSON.parse(lockBytes.toString('utf8')));
    const {bytes: receiptBytes} = await ordinaryFile(pack, 'runtime.json');
    const receipt = JSON.parse(receiptBytes.toString('utf8'));
    if (receipt?.schemaVersion !== 1 || receipt.format !== 'crispbasic-sdl-runtime' ||
        receipt.profile !== 'bbcsdl-full-native' || !Array.isArray(receipt.files) || receipt.files.length > 9000 ||
        typeof receipt.target !== 'string' || !receipt.target ||
        receipt.upstreamCommit !== lock.bbcSDL.commit || receipt.ideResources)
        throw new Error('Invalid, mismatched or already staged SDL runtime receipt');
    const configuration = sdlNativeTarget(receipt.target);
    if (configuration.platform !== 'linux' && receipt.linkage !== 'static')
        throw new Error('Desktop SDL packs require their statically linked dependency closure');
    const validate = path => validateSDLAssetPath(path, {windows: configuration.platform === 'win32'});
    const files = new Map(), names = new Map();
    let total = 0;
    const add = (file, allowIdentical = false) => {
        validate(file.path);
        const name = configuration.platform === 'linux' ? file.path : file.path.normalize('NFC').toLowerCase();
        // runtime.json is generated after the inventory is copied. Reserve
        // its target-filesystem spelling and directory prefix now, including
        // when a Windows/macOS stage is built on a case-sensitive host.
        if (name === 'runtime.json' || name.startsWith('runtime.json/'))
            throw new Error('IDE resources cannot replace or contain the runtime receipt path: ' + file.path);
        if (names.has(name)) {
            const existing = files.get(names.get(name));
            if (allowIdentical && existing.path === file.path && existing.bytes.equals(file.bytes)) return;
            throw new Error('Conflicting IDE staging path: ' + file.path);
        }
        for (const existing of names.keys())
            if (existing.startsWith(name + '/') || name.startsWith(existing + '/'))
                throw new Error('Conflicting IDE file/directory path: ' + file.path);
        total += file.bytes.length;
        if (total > maximum || files.size >= 10000) throw new Error('IDE staged pack exceeds resource budget');
        names.set(name, file.path); files.set(file.path, file);
    };
    const launcherPath = validate(receipt.launcher?.path);
    if (launcherPath !== configuration.launcher || !/^[0-9a-f]{64}$/.test(receipt.launcher?.sha256 ?? ''))
        throw new Error('Invalid SDL launcher identity');
    const launcher = await ordinaryFile(pack, launcherPath);
    if (digest(launcher.bytes) !== receipt.launcher.sha256) throw new Error('SDL launcher SHA-256 mismatch');
    verifySDLNativeBinary(launcher.bytes, configuration);
    add({path: launcherPath, ...launcher});
    for (const file of receipt.files) {
        const path = validate(file.path), input = await ordinaryFile(pack, path);
        checked(input.bytes, file, path);
        if (path === configuration.runtime || path === 'libstb.so' || path.endsWith('.so.0'))
            verifySDLNativeBinary(input.bytes, configuration);
        add({path, ...input});
    }
    const required = receipt.linkage === 'static' ? [configuration.runtime, 'notices/BBCSDL-LICENSE.txt', 'notices/dependencies.json'] :
        ['bbcsdl', 'libstb.so', 'libSDL2-2.0.so.0', 'libSDL2_ttf-2.0.so.0', 'libSDL2_net-2.0.so.0', 'notices/BBCSDL-LICENSE.txt'];
    for (const path of required) if (!files.has(path)) throw new Error('Incomplete SDL runtime pack: ' + path);
    const gitEnv = {...process.env, GIT_NO_REPLACE_OBJECTS: '1'};
    for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete gitEnv[name];
    const git = args => execute('git', ['-C', repository, ...args], {encoding: 'buffer', maxBuffer: 16 * 1024 * 1024, env: gitEnv});
    await git(['cat-file', '-e', lock.bbcSDL.commit + '^{commit}']);
    for (const file of lock.files) {
        const {stdout: bytes} = await git(['show', lock.bbcSDL.commit + ':' + file.sourcePath]);
        checked(bytes, file, file.sourcePath);
        add({path: file.path, bytes, mode: 0o644}, true);
    }
    for (const notice of lock.embeddedNotices)
        add({path: notice.path, bytes: Buffer.from(notice.text, 'utf8'), mode: 0o644}, true);
    add({path: manifestName, bytes: lockBytes, mode: 0o644});
    add({path: baseReceiptName, bytes: receiptBytes, mode: 0o644});
    const originalNames = new Set(receipt.files.map(file => file.path));
    const additions = [...files.values()].filter(file => file.path !== launcherPath && !originalNames.has(file.path))
        .map(file => ({path: file.path, bytes: file.bytes.length, sha256: digest(file.bytes), executable: false}));
    const stagedReceipt = {...receipt, files: [...receipt.files, ...additions], ideResources: {
        schemaVersion: 1, format: lock.format, profile: lock.profile, upstreamCommit: lock.bbcSDL.commit,
        manifest: {path: manifestName, sha256: digest(lockBytes)},
        baseRuntimeReceipt: {path: baseReceiptName, sha256: digest(receiptBytes)},
        entryPoint: lock.entryPoint, scope: lock.scope, excludedFeatures: lock.excludedFeatures,
        qualification: 'Resource integrity only; GUI workflows, installed packages and releases remain separate gates'
    }};
    const stagedReceiptBytes = Buffer.from(JSON.stringify(stagedReceipt, null, 2) + '\n');
    if (stagedReceiptBytes.length > 8 * 1024 * 1024) throw new Error('IDE runtime receipt exceeds 8 MiB');
    await mkdir(dirname(destination), {recursive: true});
    const temporary = await mkdtemp(join(dirname(destination), '.' + basename(destination) + '-stage-'));
    const publicationLock = destination + '.stage-lock';
    let locked = false;
    try {
        for (const file of files.values()) {
            const path = join(temporary, file.path);
            await mkdir(dirname(path), {recursive: true});
            await writeFile(path, file.bytes, {flag: 'wx', mode: file.mode});
            await chmod(path, file.mode);
        }
        await writeFile(join(temporary, 'runtime.json'), stagedReceiptBytes, {flag: 'wx', mode: 0o644});
        // Serialize cooperating publishers without replacing an existing
        // output. The completed directory is renamed only after all inputs
        // and files have passed verification. Keep the destination absent
        // until rename so the same publication works on Windows and POSIX.
        await mkdir(publicationLock, {mode: 0o700});
        locked = true;
        await absent(destination);
        await rename(temporary, destination);
    } finally {
        await rm(temporary, {recursive: true, force: true});
        if (locked) await rmdir(publicationLock);
    }
    return {path: destination, target: receipt.target, entryPoint: join(destination, lock.entryPoint),
        manifestSha256: digest(lockBytes), receiptSha256: digest(stagedReceiptBytes),
        resourceFiles: lock.files.length + lock.embeddedNotices.length, runtimeFiles: stagedReceipt.files.length,
        qualification: stagedReceipt.ideResources.qualification};
}
