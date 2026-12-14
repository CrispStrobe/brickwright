// SPDX-License-Identifier: BSD-3-Clause
// Select the current authored Code document from a bounded saved project.
// Scratch media and the bundle are archive context, never native runtime assets.
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {
    APPLICATION_SOURCE_LIMITS, APPLICATION_SOURCE_ORIGIN_LIMITS, APPLICATION_SOURCE_ORIGIN_SCHEMA,
    applicationAssetPath, createApplicationSnapshot
} from '../overlay/scratch-gui/src/lib/bw-app/source.js';

const require = createRequire(import.meta.url);
const STATE_PATH = 'brickwright/state.json';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const problem = (code, message, path) => Object.assign(new Error(message), {
    diagnostics: [{code, message, ...(path ? {path} : {})}]
});
const requireArchive = (condition, message, path) => {
    if (!condition) throw problem('app-archive-invalid', message, path);
};
const decode = (bytes, path) => {
    try { return new TextDecoder('utf-8', {fatal: true}).decode(bytes); }
    catch { throw problem('app-archive-invalid', 'Archive names and JSON must use valid UTF-8.', path); }
};
const parse = (bytes, path) => {
    try { return JSON.parse(decode(bytes, path)); }
    catch (error) {
        if (error.diagnostics) throw error;
        throw problem('app-json-invalid', `Invalid ${path}: ${error.message}`, path);
    }
};

// Check names before JSZip normalizes paths or replaces duplicate members.
// Only ordinary single-disk ZIP32, STORE and DEFLATE are needed by SB3 saves.
function archiveDirectory (bytes) {
    let end = -1;
    for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 65557); at--) {
        if (bytes.readUInt32LE(at) === 0x06054b50 && at + 22 + bytes.readUInt16LE(at + 20) === bytes.length) {
            end = at;
            break;
        }
    }
    requireArchive(end >= 0, 'Expected a complete ZIP end record.');
    const count = bytes.readUInt16LE(end + 10);
    const start = bytes.readUInt32LE(end + 16);
    requireArchive(bytes.readUInt16LE(end + 4) === 0 && bytes.readUInt16LE(end + 6) === 0 &&
        bytes.readUInt16LE(end + 8) === count, 'Only single-disk ZIP archives are supported.');
    requireArchive(count > 0 && count <= APPLICATION_SOURCE_LIMITS.files + 1,
        'Archive must contain a bounded number of members.');
    requireArchive(start + bytes.readUInt32LE(end + 12) === end, 'Invalid ZIP directory extent.');
    const entries = [];
    const names = new Set();
    let at = start, total = 0;
    for (let index = 0; index < count; index++) {
        requireArchive(at + 46 <= end && bytes.readUInt32LE(at) === 0x02014b50,
            'Truncated ZIP directory member.');
        const flags = bytes.readUInt16LE(at + 8), method = bytes.readUInt16LE(at + 10);
        const crc = bytes.readUInt32LE(at + 16), compressed = bytes.readUInt32LE(at + 20);
        const size = bytes.readUInt32LE(at + 24), length = bytes.readUInt16LE(at + 28);
        const extra = bytes.readUInt16LE(at + 30), comment = bytes.readUInt16LE(at + 32);
        const local = bytes.readUInt32LE(at + 42), attrs = bytes.readUInt32LE(at + 38);
        requireArchive(length > 0 && at + 46 + length + extra + comment <= end,
            'Invalid ZIP member name extent.');
        const rawName = bytes.subarray(at + 46, at + 46 + length);
        const name = decode(rawName, 'archive member name');
        const directory = name.endsWith('/'), portable = directory ? name.slice(0, -1) : name;
        if (!applicationAssetPath(portable)) throw problem('app-asset-path',
            'Archive contains an unsafe or normalized path.', name);
        requireArchive(!names.has(portable), 'Archive member names must be unique.', name);
        names.add(portable);
        requireArchive((flags & ~0x080e) === 0 && [0, 8].includes(method) &&
            bytes.readUInt16LE(at + 34) === 0 && local !== 0xffffffff &&
            compressed !== 0xffffffff && size !== 0xffffffff,
        'Encrypted, multi-disk, ZIP64 or unsupported compression is not admitted.', name);
        const mode = (attrs >>> 16) & 0xf000;
        requireArchive((mode === 0 || mode === (directory ? 0x4000 : 0x8000)) &&
            (!(attrs & 0x10) || directory), 'Archive members must be regular files or directories.', name);
        requireArchive(!directory || (size === 0 && compressed === 0 && crc === 0),
            'Archive directories cannot contain payloads.', name);
        total += size;
        if (total > APPLICATION_SOURCE_LIMITS.assetBytes) throw problem('app-archive-size',
            'Archive exceeds the source byte budget.', name);
        const jsonLimit = name === 'project.json' ? APPLICATION_SOURCE_ORIGIN_LIMITS.projectBytes :
            name === STATE_PATH ? APPLICATION_SOURCE_ORIGIN_LIMITS.documentBytes : null;
        if (jsonLimit && size > jsonLimit) throw problem('app-file-limit',
            `${name} exceeds its JSON byte budget.`, name);
        requireArchive(local + 30 <= start && bytes.readUInt32LE(local) === 0x04034b50,
            'Archive member has no matching local header.', name);
        const localLength = bytes.readUInt16LE(local + 26), localExtra = bytes.readUInt16LE(local + 28);
        const data = local + 30 + localLength + localExtra;
        requireArchive(data <= start && bytes.readUInt16LE(local + 6) === flags &&
            bytes.readUInt16LE(local + 8) === method &&
            bytes.subarray(local + 30, local + 30 + localLength).equals(rawName),
        'Local and central ZIP member identities differ.', name);
        for (const [offset, expected] of [[14, crc], [18, compressed], [22, size]]) {
            const actual = bytes.readUInt32LE(local + offset);
            requireArchive(actual === expected || ((flags & 8) && actual === 0),
                'Local and central ZIP member sizes or checksums differ.', name);
        }
        let last = data + compressed;
        requireArchive(last <= start, 'Compressed member overlaps the ZIP directory.', name);
        if (flags & 8) {
            let descriptor = last;
            if (descriptor + 4 <= start && bytes.readUInt32LE(descriptor) === 0x08074b50) descriptor += 4;
            requireArchive(descriptor + 12 <= start && bytes.readUInt32LE(descriptor) === crc &&
                bytes.readUInt32LE(descriptor + 4) === compressed && bytes.readUInt32LE(descriptor + 8) === size,
            'ZIP data descriptor does not match its member.', name);
            last = descriptor + 12;
        }
        entries.push({name, directory, size, crc, local, last});
        at += 46 + length + extra + comment;
    }
    requireArchive(at === end, 'ZIP directory contains unaccounted records.');
    let previous = 0;
    for (const entry of [...entries].sort((a, b) => a.local - b.local)) {
        requireArchive(entry.local === previous, 'ZIP member extents overlap or contain unaccounted data.', entry.name);
        previous = entry.last;
    }
    requireArchive(previous === start, 'ZIP member payloads do not end at the directory.');
    const fileNames = new Set(entries.filter(entry => !entry.directory).map(entry => entry.name));
    for (const {name} of entries) {
        const components = name.split('/');
        for (let length = 1; length < components.length; length++) requireArchive(
            !fileNames.has(components.slice(0, length).join('/')), 'An archive file also names a parent directory.', name);
    }
    return entries;
}

async function memberBytes (entry, expected, crc32) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let count = 0, stopped = false;
        const stream = entry.internalStream('uint8array');
        stream.on('data', chunk => {
            if (stopped) return;
            count += chunk.byteLength;
            if (count > expected.size) {
                stopped = true;
                stream.pause();
                chunks.length = 0;
                reject(problem('app-archive-size', 'Inflated member exceeds its declared byte budget.', expected.name));
            } else chunks.push(Buffer.from(chunk));
        });
        stream.on('error', error => {
            if (!stopped) reject(problem('app-archive-invalid', `Cannot read archive member: ${error.message}`, expected.name));
        });
        stream.on('end', () => {
            if (stopped) return;
            const result = Buffer.concat(chunks, count);
            if (count !== expected.size || (crc32(result) >>> 0) !== expected.crc) {
                reject(problem('app-archive-invalid', 'Archive member size or CRC does not match.', expected.name));
            } else resolve(result);
        });
        stream.resume();
    });
}

export async function authoredArchiveSource (input) {
    if (!(input instanceof Uint8Array) || input.byteLength > APPLICATION_SOURCE_ORIGIN_LIMITS.archiveBytes) {
        throw problem('app-archive-size', 'Expected a bounded SB3 archive.');
    }
    const bytes = Buffer.from(input);
    const entries = archiveDirectory(bytes);
    // createRequire also supports the native job's explicitly locked NODE_PATH.
    const JSZip = require('jszip');
    const crc32 = require('jszip/lib/crc32.js');
    let zip;
    try { zip = await JSZip.loadAsync(bytes, {createFolders: false}); }
    catch (error) { throw problem('app-archive-invalid', `Cannot read SB3 archive: ${error.message}`); }
    requireArchive(Object.keys(zip.files).length === entries.length, 'Archive names changed during decoding.');
    const files = Object.create(null);
    for (const expected of entries) {
        const entry = zip.files[expected.name];
        requireArchive(entry && entry.name === expected.name && entry.dir === expected.directory &&
            (entry.unsafeOriginalName === undefined || entry.unsafeOriginalName === expected.name),
        'Archive member identity changed during decoding.', expected.name);
        if (!entry.dir) files[expected.name] = await memberBytes(entry, expected, crc32);
    }
    if (!files['project.json']) throw problem('app-project-missing', 'SB3 archive is missing project.json.');
    if (!files[STATE_PATH]) throw problem('app-authored-document-missing',
        'Save a project containing its selected authored Code document before building.', STATE_PATH);
    const projectBytes = files['project.json'], stateBytes = files[STATE_PATH];
    const project = parse(projectBytes, 'project.json'), bundle = parse(stateBytes, STATE_PATH);
    if (!record(bundle) || bundle.format !== 'brickwright-state' || bundle.version !== 2 ||
        Object.keys(bundle).sort().join(',') !== 'format,savedAt,state,version' ||
        typeof bundle.savedAt !== 'string' || !Number.isFinite(Date.parse(bundle.savedAt)) || !record(bundle.state)) {
        throw problem('app-project-bundle', 'Authored SB3 input requires the current version 2 project bundle.', STATE_PATH);
    }
    if (!Object.hasOwn(bundle.state, 'code')) throw problem('app-authored-document-missing',
        'The saved project has no authored Code document.', `${STATE_PATH}:state.code`);
    for (const [section, value] of Object.entries(bundle.state)) {
        if (section === 'code') continue;
        // The GUI collector saves even its empty Controller. It contributes no
        // input widgets or bindings; retain its bytes in the archive identity.
        if (section === 'controller' && record(value) && value.version === 1 &&
            ['edit', 'play'].includes(value.mode) && Array.isArray(value.widgets) && !value.widgets.length &&
            Object.keys(value).sort().join(',') === 'mode,version,widgets') continue;
        throw problem('app-project-section', 'This authored Arcade adapter does not export other project surfaces.',
            `${STATE_PATH}:state.${section}`);
    }
    const document = bundle.state.code;
    if (Buffer.byteLength(JSON.stringify(document)) > 512 * 1024) throw problem('app-file-limit',
        'The saved Code document exceeds the project-bundle section limit.', `${STATE_PATH}:state.code`);
    const {snapshot} = await createApplicationSnapshot({kind: 'authored', document});
    if (document.lang !== 'javascript' || document.runtime !== 'javascript' || document.target !== 'arcade') {
        throw problem('app-archive-profile', 'This saved-project adapter requires authored JavaScript targeting Arcade.',
            `${STATE_PATH}:state.code`);
    }
    delete files['project.json'];
    // Validate the saved graph and all media references without using its code.
    await createApplicationSnapshot({kind: 'blocks', project, files});
    const context = new Set([STATE_PATH]);
    for (const target of project.targets) for (const type of ['costumes', 'sounds']) {
        for (const asset of target[type] || []) context.add(asset.md5ext || `${asset.assetId}.${asset.dataFormat}`);
    }
    for (const name of Object.keys(files)) if (!context.has(name)) throw problem('app-project-resource',
        'Archive resource needs an explicit authored-source adapter.', name);
    const member = (path, data) => ({path, bytes: data.byteLength, sha256: hash(data)});
    return {kind: 'authored', document, origin: {
        schema: APPLICATION_SOURCE_ORIGIN_SCHEMA,
        archive: {bytes: bytes.byteLength, sha256: hash(bytes)},
        project: member('project.json', projectBytes),
        document: {...member(STATE_PATH, stateBytes), section: 'state.code', sourceSha256: snapshot.sourceSha256}
    }};
}
