// SPDX-License-Identifier: BSD-3-Clause
// Store-only ZIP32 with explicit POSIX modes. No host zip program is required.
import {chmod, lstat, mkdir, mkdtemp, readFile, readlink, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {macOSSigningConfiguration, macOSSigningArguments, macOSNotaryArguments,
    runMacOSSigningTool, verifyMacOSDeveloperID} from './sdl-macos-signing.mjs';
const table = Uint32Array.from({length: 256}, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ value >>> 1 : value >>> 1;
    return value >>> 0;
});
function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = table[(crc ^ byte) & 255] ^ crc >>> 8;
    return (crc ^ 0xffffffff) >>> 0;
}
function validateEntries(entries) {
    if (!Array.isArray(entries) || entries.length > 10000) throw new Error('SDL application exceeds ZIP entry limit');
    const paths = new Map();
    for (const entry of entries) {
        if (typeof entry?.path !== 'string' || !entry.path || entry.path.startsWith('/') ||
            /[\\\x00-\x1f\x7f]/.test(entry.path) ||
            entry.path.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Invalid app archive path');
        const path = entry.path.normalize('NFC').toLowerCase();
        if (paths.has(path)) throw new Error('Duplicate app archive path: ' + entry.path);
        for (const existing of paths.keys()) if (existing.startsWith(path + '/') || path.startsWith(existing + '/'))
            throw new Error('Conflicting app archive file and directory paths: ' + entry.path);
        paths.set(path, entry);
    }
    for (const entry of entries) if (Object.hasOwn(entry, 'symlink')) {
        // This is the one generated compatibility link for unchanged SDLIDE.
        // Never accept symlinks from a runtime receipt or user asset. Real
        // executable bytes stay in MacOS; SDL's bundled base path is Resources.
        const prefix = /^([^/]+\.app\/Contents\/)Resources\/bbcsdl$/.exec(entry.path)?.[1];
        const target = prefix && paths.get((prefix + 'MacOS/bbcsdl').normalize('NFC').toLowerCase());
        if (!prefix || entry.symlink !== '../MacOS/bbcsdl' || Object.hasOwn(entry, 'bytes') ||
            Object.hasOwn(entry, 'executable') || !target || target.path !== prefix + 'MacOS/bbcsdl' ||
            Object.hasOwn(target, 'symlink') || target.executable !== true)
            throw new Error('Invalid internal SDL runtime symlink: ' + entry.path);
    }
}
const entryBytes = entry => Buffer.from(Object.hasOwn(entry, 'symlink') ? entry.symlink : entry.bytes);
async function readEntry(root, entry) {
    const path = join(root, entry.path), info = await lstat(path);
    if (Object.hasOwn(entry, 'symlink')) {
        if (!info.isSymbolicLink()) throw new Error('macOS runtime symlink was replaced: ' + entry.path);
        return Buffer.from(await readlink(path));
    }
    if (!info.isFile() || info.isSymbolicLink()) throw new Error('macOS app file type changed: ' + entry.path);
    return readFile(path);
}
export function createMacAppZip(entries) {
    const chunks = [], directory = []; let offset = 0, centralSize = 0;
    validateEntries(entries);
    for (const entry of entries) {
        const path = Buffer.from(entry.path), data = entryBytes(entry);
        if (path.length > 65535 || data.length > 512 * 1024 * 1024 || offset + data.length > 512 * 1024 * 1024)
            throw new Error('SDL application exceeds ZIP size limit');
        const crc = crc32(data), header = Buffer.alloc(30), central = Buffer.alloc(46);
        header.writeUInt32LE(0x04034b50); header.writeUInt16LE(20, 4); header.writeUInt16LE(0x800, 6);
        header.writeUInt16LE(0x21, 12); // Fixed 1980-01-01 timestamp.
        header.writeUInt32LE(crc, 14); header.writeUInt32LE(data.length, 18); header.writeUInt32LE(data.length, 22);
        header.writeUInt16LE(path.length, 26);
        central.writeUInt32LE(0x02014b50); central.writeUInt16LE(0x0314, 4); central.writeUInt16LE(20, 6);
        central.writeUInt16LE(0x800, 8); central.writeUInt16LE(0x21, 14); central.writeUInt32LE(crc, 16);
        central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24); central.writeUInt16LE(path.length, 28);
        const mode = Object.hasOwn(entry, 'symlink') ? 0o120777 : entry.executable ? 0o100755 : 0o100644;
        central.writeUInt32LE((mode << 16) >>> 0, 38);
        central.writeUInt32LE(offset, 42);
        chunks.push(header, path, data); directory.push(central, path);
        offset += header.length + path.length + data.length; centralSize += central.length + path.length;
    }
    const footer = Buffer.alloc(22); footer.writeUInt32LE(0x06054b50); footer.writeUInt16LE(entries.length, 8);
    footer.writeUInt16LE(entries.length, 10); footer.writeUInt32LE(centralSize, 12); footer.writeUInt32LE(offset, 16);
    return Buffer.concat([...chunks, ...directory, footer]);
}

/** Seal the actual completed app, not the standalone launcher. Native signing
 * changes the main Mach-O signature and adds CodeResources. All other input
 * bytes (including the independently signed runtime) must survive intact. */
export async function createSignedMacAppDistribution(entries, {configuration = macOSSigningConfiguration()} = {}) {
    if (process.platform !== 'darwin') throw new Error('Signing the macOS app requires macOS');
    // Validate archive bounds and paths before creating staging files.
    createMacAppZip(entries);
    const prefix = 'CrispBASIC.app/Contents/';
    const main = prefix + 'MacOS/launcher', seal = prefix + '_CodeSignature/CodeResources';
    const staging = await mkdtemp(join(tmpdir(), 'crispbasic-sign-'));
    const app = join(staging, 'CrispBASIC.app');
    const sign = args => runMacOSSigningTool('/usr/bin/codesign', args);
    try {
        for (const entry of entries) {
            if (!entry.path.startsWith(prefix) || entry.path.startsWith(prefix + '_CodeSignature/'))
                throw new Error('Invalid unsigned macOS app entry');
            const path = join(staging, entry.path);
            await mkdir(dirname(path), {recursive: true});
            if (Object.hasOwn(entry, 'symlink')) await symlink(entry.symlink, path);
            else {
                await writeFile(path, entry.bytes, {flag: 'wx', mode: entry.executable ? 0o755 : 0o644});
                await chmod(path, entry.executable ? 0o755 : 0o644);
            }
        }
        sign(['--verify', '--strict', join(app, 'Contents/MacOS/bbcsdl')]);
        if (configuration.mode === 'developer-id') verifyMacOSDeveloperID(join(app, 'Contents/MacOS/bbcsdl'));
        // The helper runtime has its own signature; do not recursively re-sign
        // it. Seal the main launcher and all resources in the assembled app.
        sign(macOSSigningArguments(app, configuration));
        sign(['--verify', '--strict', '--deep', app]);
        if (configuration.mode === 'developer-id') verifyMacOSDeveloperID(app);
        const signed = [];
        for (const entry of entries) {
            const bytes = await readEntry(staging, entry);
            if (entry.path !== main && !bytes.equals(entryBytes(entry)))
                throw new Error('macOS signing altered an unexpected payload: ' + entry.path);
            signed.push(Object.hasOwn(entry, 'symlink') ? {...entry} : {...entry, bytes});
        }
        const sealBytes = await readFile(join(staging, seal));
        if (!sealBytes.length) throw new Error('macOS resource signature is missing');
        signed.push({path: seal, bytes: sealBytes});
        let bytes = createMacAppZip(signed), notarization = null;
        const distribution = join(staging, 'distribution.zip');
        if (configuration.notarizationProfile) {
            const submission = join(staging, 'submission.zip');
            await writeFile(submission, bytes, {flag: 'wx'});
            const response = runMacOSSigningTool('/usr/bin/xcrun', macOSNotaryArguments('submit', submission, configuration), {timeout: 21 * 60 * 1000});
            const accepted = JSON.parse(response.stdout.toString('utf8'));
            if (accepted.status !== 'Accepted' || !/^[a-f0-9-]{36}$/i.test(accepted.id ?? ''))
                throw new Error('Apple notarization did not return an Accepted submission');
            const log = runMacOSSigningTool('/usr/bin/xcrun', macOSNotaryArguments('log', accepted.id, configuration)).stdout.toString('utf8');
            runMacOSSigningTool('/usr/bin/xcrun', ['stapler', 'staple', app]);
            runMacOSSigningTool('/usr/bin/xcrun', ['stapler', 'validate', app]);
            sign(['--verify', '--strict', '--deep', app]);
            // Apple tickets may use extended filesystem metadata. ditto keeps
            // that metadata; the deterministic ZIP writer deliberately does not.
            runMacOSSigningTool('/usr/bin/ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', app, distribution]);
            bytes = await readFile(distribution);
            if (bytes.length > 512 * 1024 * 1024) throw new Error('Notarized SDL application exceeds ZIP size limit');
            notarization = {id: accepted.id, status: accepted.status, stapled: true, log};
        } else await writeFile(distribution, bytes, {flag: 'wx'});
        // Verify the exact archive bytes that will be delivered. A valid
        // staging app alone does not establish that its resource seal or
        // extended-metadata ticket survived ZIP creation and extraction.
        const extracted = join(staging, 'archive-verification');
        await mkdir(extracted);
        runMacOSSigningTool('/usr/bin/ditto', ['-x', '-k', distribution, extracted]);
        const restoredApp = join(extracted, 'CrispBASIC.app');
        sign(['--verify', '--strict', '--deep', restoredApp]);
        if (configuration.mode === 'developer-id') verifyMacOSDeveloperID(restoredApp);
        for (const entry of signed) {
            if (!(await readEntry(extracted, entry)).equals(entryBytes(entry)))
                throw new Error('macOS distribution archive altered a signed payload: ' + entry.path);
        }
        if (notarization) runMacOSSigningTool('/usr/bin/xcrun', ['stapler', 'validate', restoredApp]);
        return {bytes, signing: {mode: configuration.mode, hardenedRuntime: configuration.mode === 'developer-id',
            secureTimestamp: configuration.mode === 'developer-id'}, notarization,
            archiveVerification: {signatureVerified: true, payloadBytesVerified: true,
                stapledTicketVerified: Boolean(notarization)}};
    } finally { await rm(staging, {recursive: true, force: true}); }
}

export async function createSignedMacAppZip(entries, options) {
    return (await createSignedMacAppDistribution(entries, options)).bytes;
}
