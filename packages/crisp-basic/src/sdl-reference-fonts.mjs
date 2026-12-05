// SPDX-License-Identifier: BSD-3-Clause
// Opt-in renderer layer: copy a verified SDL runtime pack into a new directory
// and add every font file the reference BBCSDL installation has in lib/ (its
// @lib$), read from the pinned commit and checked against
// sdl/reference-fonts.lock.json. Each font's own embedded notice is written
// beside it. The default runtime pack stays free of these copyleft fonts.
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chmod, lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {promisify} from 'node:util';
import {validateSDLAssetPath} from './bundle-sdl.mjs';
import {sdlNativeTarget, verifySDLNativeBinary} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const execute = promisify(execFile);
const digest = value => createHash('sha256').update(value).digest('hex');
const maximum = 512 * 1024 * 1024;
export const REFERENCE_FONT_LOCK = join(root, 'sdl/reference-fonts.lock.json');
const manifestName = 'notices/fonts/reference-fonts.lock.json';
const inside = (parent, child) => {
    const path = relative(parent, child);
    return path === '' || (path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path));
};
function checked(bytes, file, label) {
    if (!Number.isSafeInteger(file?.bytes) || !/^[0-9a-f]{64}$/.test(file?.sha256 ?? ''))
        throw new Error('Invalid size or SHA-256 in ' + label);
    if (bytes.length !== file.bytes || digest(bytes) !== file.sha256) throw new Error('Reference font SHA-256/size mismatch: ' + label);
    return bytes;
}

/** Validate the font inventory: lib/ fonts only, each with exactly one
 * notice taken from its own name table (ID 13 licence, else ID 0 copyright). */
export function validateReferenceFontLock(lock) {
    if (lock?.schemaVersion !== 1 || lock.format !== 'crispbasic-sdl-reference-fonts' || lock.profile !== 'bbcsdl-lib-fonts' ||
        !/^[0-9a-f]{40}$/.test(lock.bbcSDL?.commit ?? '') || typeof lock.bbcSDL.repository !== 'string' ||
        !Array.isArray(lock.files) || !lock.files.length || lock.files.length > 64 || !Array.isArray(lock.embeddedNotices))
        throw new Error('Invalid reference font lock');
    const paths = new Set();
    for (const file of lock.files) {
        validateSDLAssetPath(file.path); validateSDLAssetPath(file.sourcePath);
        if (!/^lib\/[^/]+\.(?:ttf|otf)$/i.test(file.path) || file.path !== file.sourcePath || typeof file.license !== 'string')
            throw new Error('Reference fonts must be upstream lib/ fonts installed at the same path: ' + file.path);
        if (!Number.isSafeInteger(file.bytes) || file.bytes < 1 || file.bytes > maximum || !/^[0-9a-f]{64}$/.test(file.sha256))
            throw new Error('Invalid size or SHA-256 in ' + file.path);
        if (paths.has(file.path)) throw new Error('Duplicate reference font: ' + file.path);
        paths.add(file.path);
    }
    const noticed = new Set();
    for (const notice of lock.embeddedNotices) {
        validateSDLAssetPath(notice.path);
        if (!notice.path.startsWith('notices/fonts/') || !paths.has(notice.sourcePath) || noticed.has(notice.sourcePath) ||
            ![0, 13].includes(notice.sourceNameId) || notice.encoding !== 'utf-8' || typeof notice.text !== 'string' || !notice.text)
            throw new Error('Invalid embedded font notice: ' + notice.path);
        checked(Buffer.from(notice.text, 'utf8'), notice, notice.path);
        if (paths.has(notice.path) || notice.path === manifestName) throw new Error('Duplicate reference font path: ' + notice.path);
        paths.add(notice.path); noticed.add(notice.sourcePath);
    }
    for (const file of lock.files) if (!noticed.has(file.path)) throw new Error('Reference font without its notice: ' + file.path);
    return lock;
}

async function ordinaryFile(directory, path) {
    let input = directory;
    const parts = path.split('/');
    for (let i = 0; i < parts.length; i++) {
        input = join(input, parts[i]);
        const info = await lstat(input);
        if (info.isSymbolicLink() || (i === parts.length - 1 ? !info.isFile() : !info.isDirectory()))
            throw new Error('Reference font staging requires ordinary runtime files without symlinks: ' + path);
        if (i === parts.length - 1) {
            if (info.size > maximum) throw new Error('Runtime file exceeds 512 MiB: ' + path);
            return {bytes: await readFile(input), mode: info.mode & 0o777};
        }
    }
}

/** Copy runtimePack and the locked fonts into the new directory output. The
 * inputs are unchanged; an existing output is refused. The result is a
 * runtime pack (runtime.json lists every file) usable as a renderer pack, as
 * stage:ide input, or with CRISP_BASIC_SDL_RUNTIME_PACK. */
export async function stageReferenceFonts({upstream, runtimePack, output, fontLock = REFERENCE_FONT_LOCK} = {}) {
    for (const [name, value] of Object.entries({upstream, runtimePack, output}))
        if (typeof value !== 'string' || !value) throw new TypeError(name + ' must name a directory');
    const destination = resolve(output), pack = resolve(runtimePack), repository = resolve(upstream);
    try { await lstat(destination); throw new Error('Reference font output already exists: ' + destination); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    await mkdir(dirname(destination), {recursive: true});
    const parent = await realpath(dirname(destination));
    for (const input of [pack, repository]) {
        if (!(await lstat(input)).isDirectory()) throw new Error('Reference font inputs must be ordinary directories');
        const canonical = await realpath(input), target = join(parent, basename(destination));
        if (inside(canonical, target) || inside(target, canonical)) throw new Error('Reference font output must not overlap its inputs');
    }
    const lockBytes = await readFile(fontLock);
    const lock = validateReferenceFontLock(JSON.parse(lockBytes.toString('utf8')));
    const {bytes: receiptBytes} = await ordinaryFile(pack, 'runtime.json');
    const receipt = JSON.parse(receiptBytes.toString('utf8'));
    if (receipt?.schemaVersion !== 1 || receipt.format !== 'crispbasic-sdl-runtime' || receipt.profile !== 'bbcsdl-full-native' ||
        !Array.isArray(receipt.files) || receipt.files.length > 9000 || receipt.upstreamCommit !== lock.bbcSDL.commit || receipt.referenceFonts)
        throw new Error('Invalid, mismatched or already font-staged SDL runtime receipt');
    const configuration = sdlNativeTarget(receipt.target);
    const files = new Map(), names = new Map();
    const fold = path => configuration.platform === 'linux' ? path : path.normalize('NFC').toLowerCase();
    const add = (file, identicalAllowed = false) => {
        validateSDLAssetPath(file.path, {windows: configuration.platform === 'win32'});
        const name = fold(file.path);
        if (name === 'runtime.json' || name.startsWith('runtime.json/')) throw new Error('Reserved runtime receipt path: ' + file.path);
        if (names.has(name)) {
            const existing = files.get(names.get(name));
            // An IDE stage may already carry the same upstream DejaVu bytes.
            if (identicalAllowed && existing.path === file.path && existing.bytes.equals(file.bytes)) return;
            throw new Error('Conflicting reference font path: ' + file.path);
        }
        for (const existing of names.keys())
            if (existing.startsWith(name + '/') || name.startsWith(existing + '/')) throw new Error('Conflicting file/directory path: ' + file.path);
        names.set(name, file.path); files.set(file.path, file);
    };
    const launcherPath = receipt.launcher?.path;
    if (launcherPath !== configuration.launcher) throw new Error('Invalid SDL launcher identity');
    const launcher = await ordinaryFile(pack, launcherPath);
    if (digest(launcher.bytes) !== receipt.launcher.sha256) throw new Error('SDL launcher SHA-256 mismatch');
    verifySDLNativeBinary(launcher.bytes, configuration);
    add({path: launcherPath, ...launcher});
    for (const file of receipt.files) {
        const input = await ordinaryFile(pack, file.path);
        checked(input.bytes, file, file.path);
        if (file.path === configuration.runtime) verifySDLNativeBinary(input.bytes, configuration);
        add({path: file.path, ...input});
    }
    const gitEnv = {...process.env, GIT_NO_REPLACE_OBJECTS: '1'};
    for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE']) delete gitEnv[name];
    const git = args => execute('git', ['-C', repository, ...args], {encoding: 'buffer', maxBuffer: 64 * 1024 * 1024, env: gitEnv});
    await git(['cat-file', '-e', lock.bbcSDL.commit + '^{commit}']);
    for (const file of lock.files) {
        const {stdout} = await git(['show', lock.bbcSDL.commit + ':' + file.sourcePath]);
        add({path: file.path, bytes: checked(stdout, file, file.sourcePath), mode: 0o644}, true);
    }
    for (const notice of lock.embeddedNotices) add({path: notice.path, bytes: Buffer.from(notice.text, 'utf8'), mode: 0o644});
    add({path: manifestName, bytes: lockBytes, mode: 0o644});
    const original = new Set(receipt.files.map(file => file.path));
    const additions = [...files.values()].filter(file => file.path !== launcherPath && !original.has(file.path))
        .map(file => ({path: file.path, bytes: file.bytes.length, sha256: digest(file.bytes), executable: false}));
    const staged = {...receipt, files: [...receipt.files, ...additions], referenceFonts: {
        schemaVersion: 1, format: lock.format, profile: lock.profile, upstreamCommit: lock.bbcSDL.commit,
        manifest: {path: manifestName, sha256: digest(lockBytes)}, baseRuntimeReceiptSha256: digest(receiptBytes),
        fonts: lock.files.map(({path, license}) => ({path, license})), scope: lock.scope}};
    const temporary = await mkdtemp(join(parent, '.' + basename(destination) + '-fonts-'));
    try {
        for (const file of files.values()) {
            const path = join(temporary, file.path);
            await mkdir(dirname(path), {recursive: true});
            await writeFile(path, file.bytes, {flag: 'wx', mode: file.mode});
            await chmod(path, file.mode);
        }
        await writeFile(join(temporary, 'runtime.json'), JSON.stringify(staged, null, 2) + '\n', {flag: 'wx', mode: 0o644});
        try { await lstat(destination); throw new Error('Reference font output already exists: ' + destination); }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
        await rename(temporary, destination);
    } finally {
        await rm(temporary, {recursive: true, force: true});
    }
    return {path: destination, target: receipt.target, manifestSha256: digest(lockBytes), fonts: lock.files.length,
        notices: lock.embeddedNotices.length, runtimeFiles: staged.files.length};
}
