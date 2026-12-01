// SPDX-License-Identifier: BSD-3-Clause
// Store-only ZIP32 with explicit POSIX modes. No host zip program is required.
import {execFileSync} from 'node:child_process';
import {chmod, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
const table = Uint32Array.from({length: 256}, (_, value) => {
    for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ value >>> 1 : value >>> 1;
    return value >>> 0;
});
function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = table[(crc ^ byte) & 255] ^ crc >>> 8;
    return (crc ^ 0xffffffff) >>> 0;
}
export function createMacAppZip(entries) {
    const chunks = [], directory = []; let offset = 0, centralSize = 0;
    if (entries.length > 10000) throw new Error('SDL application exceeds ZIP entry limit');
    for (const entry of entries) {
        if (!entry.path || entry.path.startsWith('/') || entry.path.includes('\\') ||
            entry.path.split('/').some(part => !part || part === '.' || part === '..')) throw new Error('Invalid app archive path');
        const path = Buffer.from(entry.path), data = Buffer.from(entry.bytes);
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
        central.writeUInt32LE(((entry.executable ? 0o100755 : 0o100644) << 16) >>> 0, 38);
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
export async function createSignedMacAppZip(entries) {
    if (process.platform !== 'darwin') throw new Error('Signing the macOS app requires macOS');
    // Validate archive bounds and paths before creating staging files.
    createMacAppZip(entries);
    const prefix = 'CrispBASIC.app/Contents/';
    const main = prefix + 'MacOS/launcher', seal = prefix + '_CodeSignature/CodeResources';
    const staging = await mkdtemp(join(tmpdir(), 'crispbasic-sign-'));
    const app = join(staging, 'CrispBASIC.app');
    const sign = args => execFileSync('/usr/bin/codesign', args, {stdio: ['ignore', 'pipe', 'pipe']});
    try {
        for (const entry of entries) {
            if (!entry.path.startsWith(prefix) || entry.path.startsWith(prefix + '_CodeSignature/'))
                throw new Error('Invalid unsigned macOS app entry');
            const path = join(staging, entry.path);
            await mkdir(dirname(path), {recursive: true});
            await writeFile(path, entry.bytes, {flag: 'wx', mode: entry.executable ? 0o755 : 0o644});
            await chmod(path, entry.executable ? 0o755 : 0o644);
        }
        sign(['--verify', '--strict', join(app, 'Contents/MacOS/bbcsdl')]);
        // The helper runtime has its own signature; do not recursively re-sign
        // it. Seal the main launcher and all resources in the assembled app.
        sign(['--force', '--sign', '-', '--timestamp=none', app]);
        sign(['--verify', '--strict', '--deep', app]);
        const signed = [];
        for (const entry of entries) {
            const bytes = await readFile(join(staging, entry.path));
            if (entry.path !== main && !bytes.equals(Buffer.from(entry.bytes)))
                throw new Error('macOS signing altered an unexpected payload: ' + entry.path);
            signed.push({...entry, bytes});
        }
        const sealBytes = await readFile(join(staging, seal));
        if (!sealBytes.length) throw new Error('macOS resource signature is missing');
        signed.push({path: seal, bytes: sealBytes});
        return createMacAppZip(signed);
    } finally { await rm(staging, {recursive: true, force: true}); }
}
