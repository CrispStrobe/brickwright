// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import {createHash} from 'node:crypto';
import {lstat, readFile, readlink, realpath} from 'node:fs/promises';
import {join, posix, resolve} from 'node:path';

const MAX_FILE_BYTES = 128 * 1024 * 1024;
const MAX_TOTAL_BYTES = 256 * 1024 * 1024;
const MAX_OBJECTS = 512;
const NAME = /^[A-Za-z0-9_.+-]+$/;
const VERSION = /^(?:0|[1-9]\d{0,5})(?:\.(?:0|[1-9]\d{0,5})){1,3}$/;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const sorted = items => [...new Set(items)].sort();
const TAG = {
    NEEDED: 1, STRTAB: 5, STRSZ: 10, SONAME: 14, RPATH: 15, RUNPATH: 29,
    VERDEF: 0x6ffffffc, VERDEFNUM: 0x6ffffffd, VERNEED: 0x6ffffffe, VERNEEDNUM: 0x6fffffff,
    FLAGS1: 0x6ffffffb
};

export class LinuxDeploymentError extends Error {
    constructor (code, message) {
        super(message);
        this.name = 'LinuxDeploymentError';
        this.code = code;
    }
}
const fail = (code, message) => { throw new LinuxDeploymentError(code, message); };

export function compareVersions (left, right) {
    if (typeof left !== 'string' || typeof right !== 'string' || !VERSION.test(left) || !VERSION.test(right)) {
        fail('invalid-version', 'Expected a dotted numeric ABI version.');
    }
    const a = left.split('.').map(Number), b = right.split('.').map(Number);
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const difference = (a[i] || 0) - (b[i] || 0);
        if (difference) return difference;
    }
    return 0;
}

// GLIBC_ABI_DT_RELR is a capability marker, not a sortable release string.
// GNU glibc added DT_RELR in 2.36; GNU ld binds this marker to libc.so.6.
// https://sourceware.org/pipermail/glibc-cvs/2022q3/079946.html
const glibcMaximum = requirements => requirements.flatMap(item => item.versions.map(version =>
    /^GLIBC_(\d+(?:\.\d+)+)$/.exec(version)?.[1] ||
    (item.library === 'libc.so.6' && version === 'GLIBC_ABI_DT_RELR' ? '2.36' : null))).filter(Boolean)
    .sort(compareVersions).at(-1) || null;

function versionHash (name) {
    let hash = 0;
    for (const byte of Buffer.from(name)) {
        hash = ((hash << 4) + byte) >>> 0;
        const high = hash & 0xf0000000;
        if (high) hash ^= high >>> 24;
        hash = (hash & ~high) >>> 0;
    }
    return hash;
}

// Read the tables the dynamic loader uses, through file-backed PT_LOAD ranges.
// Section headers are intentionally irrelevant: an ELF stripped of section
// headers still contains the exact same dynamic dependency/version contract.
export function inspectElfDependencies (bytes, {executable = false} = {}) {
    const invalid = message => fail('invalid-elf', message);
    const range = (offset, size) => {
        if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(size) || offset < 0 || size < 0 ||
            offset > bytes.length - size) invalid('ELF metadata points outside its file bytes.');
        return offset;
    };
    const u16 = offset => bytes.readUInt16LE(range(offset, 2));
    const u32 = offset => bytes.readUInt32LE(range(offset, 4));
    const u64 = offset => {
        const value = bytes.readBigUInt64LE(range(offset, 8));
        if (value > BigInt(Number.MAX_SAFE_INTEGER)) invalid('ELF address exceeds the supported exact integer range.');
        return Number(value);
    };
    if (!Buffer.isBuffer(bytes) || bytes.length < 64 || !bytes.subarray(0, 4).equals(Buffer.from([127, 69, 76, 70]))) {
        invalid('Expected a complete ELF header.');
    }
    if (bytes[4] !== 2 || bytes[5] !== 1 || u16(18) !== 62) {
        fail('elf-architecture', 'Expected little-endian Linux x86_64 ELF64.');
    }
    if (bytes[6] !== 1 || ![0, 3].includes(bytes[7]) || u32(20) !== 1 || u16(52) !== 64 ||
        ![2, 3].includes(u16(16)) || (!executable && u16(16) !== 3)) invalid('Unsupported ELF header or object type.');
    const entry = u64(24), phoff = u64(32), phsize = u16(54), phcount = u16(56);
    if (phsize !== 56 || !phcount || phcount === 0xffff || phoff < 64) invalid('Unsupported ELF program header table.');
    range(phoff, phsize * phcount);
    const loads = [];
    let dynamic, interpreter = null, executableEntry = false;
    for (let index = 0; index < phcount; index++) {
        const at = phoff + phsize * index;
        const type = u32(at), flags = u32(at + 4), offset = u64(at + 8), address = u64(at + 16);
        const size = u64(at + 32), memory = u64(at + 40);
        range(offset, size);
        if (type === 1) {
            if (size > memory || !Number.isSafeInteger(address + memory)) invalid('Invalid ELF load segment.');
            loads.push({offset, address, size});
            if ((flags & 1) && entry >= address && entry < address + size) executableEntry = true;
        }
        if (type === 2) {
            if (dynamic || !size || size > 65536 || size % 16) invalid('Invalid or duplicate ELF dynamic segment.');
            dynamic = {offset, address, size};
        }
        if (type === 3) {
            if (interpreter !== null || size < 2 || size > 4096 || bytes[offset + size - 1] !== 0) invalid('Invalid ELF interpreter.');
            interpreter = bytes.subarray(offset, offset + size - 1).toString('utf8');
            if (!/^\/[A-Za-z0-9_./+-]+$/.test(interpreter)) invalid('Unsupported ELF interpreter path.');
        }
    }
    if (!dynamic || !loads.length || (executable && (!entry || !executableEntry || !interpreter))) {
        invalid('Expected a dynamically linked ELF with a mapped executable entry and interpreter.');
    }
    const mapped = (address, size) => {
        const matching = loads.filter(load => address >= load.address && size <= load.size &&
            address - load.address <= load.size - size);
        const offsets = sorted(matching.map(load => load.offset + address - load.address));
        if (offsets.length !== 1) invalid('ELF dynamic metadata is unmapped or has ambiguous load mappings.');
        return range(Number(offsets[0]), size);
    };
    if (mapped(dynamic.address, dynamic.size) !== dynamic.offset) invalid('ELF dynamic segment disagrees with its load mapping.');
    const tags = new Map();
    let terminated = false;
    for (let at = dynamic.offset; at < dynamic.offset + dynamic.size; at += 16) {
        const tag = u64(at), value = u64(at + 8);
        if (!tag) { terminated = true; break; }
        if (!tags.has(tag)) tags.set(tag, []);
        tags.get(tag).push(value);
    }
    if (!terminated) invalid('ELF dynamic table has no terminator.');
    const single = (tag, required = false) => {
        const values = tags.get(tag) || [];
        if (values.length > 1 || (required && values.length !== 1)) invalid('Missing or duplicate ELF dynamic metadata.');
        return values[0];
    };
    if (!executable && ((single(TAG.FLAGS1) || 0) & 0x08000000)) {
        invalid('A position-independent executable cannot serve as a shared library.');
    }
    const stringSize = single(TAG.STRSZ, true), stringAddress = single(TAG.STRTAB, true);
    if (!stringSize) invalid('Empty ELF dynamic string table.');
    const stringOffset = mapped(stringAddress, stringSize);
    const string = offset => {
        if (!Number.isSafeInteger(offset) || offset < 0 || offset >= stringSize) invalid('Invalid ELF string offset.');
        const start = stringOffset + offset, end = bytes.indexOf(0, start);
        if (end < 0 || end >= stringOffset + stringSize) invalid('Unterminated ELF dynamic string.');
        try { return new TextDecoder('utf-8', {fatal: true}).decode(bytes.subarray(start, end)); }
        catch { invalid('ELF dynamic string is not UTF-8.'); }
    };
    const named = offset => {
        const value = string(offset);
        if (!NAME.test(value) || value === '.' || value === '..') invalid('Unsupported ELF library or ABI version name.');
        return value;
    };
    const needed = (tags.get(TAG.NEEDED) || []).map(named);
    if (new Set(needed).size !== needed.length) invalid('Duplicate ELF DT_NEEDED entry.');
    const sonameValue = single(TAG.SONAME);
    const runpathValue = single(TAG.RUNPATH), rpathValue = single(TAG.RPATH);
    const versionRequirements = [], versionDefinitions = [];
    const visitTable = (addressTag, countTag, size, visit) => {
        const address = single(addressTag), count = single(countTag);
        if (address === undefined && count === undefined) return;
        if (!address || !count || count > 4096) invalid('Invalid ELF version table count.');
        let current = address;
        const visited = new Set();
        for (let index = 0; index < count; index++) {
            if (visited.has(current)) invalid('Cyclic ELF version table.');
            visited.add(current);
            const at = mapped(current, size);
            const next = visit(at, current);
            if (index + 1 === count ? next !== 0 : next < size) invalid('ELF version table count does not match its links.');
            current += next;
        }
    };
    const auxiliaries = (address, count, size, visit) => {
        if (!count || count > 4096) invalid('Invalid ELF auxiliary version count.');
        let current = address;
        for (let index = 0; index < count; index++) {
            const next = visit(mapped(current, size), index);
            if (index + 1 === count ? next !== 0 : next < size) invalid('ELF version auxiliary count does not match its links.');
            current += next;
        }
    };
    visitTable(TAG.VERNEED, TAG.VERNEEDNUM, 16, (at, address) => {
        if (u16(at) !== 1 || u32(at + 8) < 16) invalid('Unsupported ELF version requirement table.');
        const library = named(u32(at + 4)), versions = [];
        if (!needed.includes(library) || versionRequirements.some(item => item.library === library)) {
            invalid('ELF version requirement duplicates or names a library absent from DT_NEEDED.');
        }
        auxiliaries(address + u32(at + 8), u16(at + 2), 16, aux => {
            const name = named(u32(aux + 8));
            if (u32(aux) !== versionHash(name) || (u16(aux + 4) & ~2) || (u16(aux + 6) & 0x7fff) < 2) {
                invalid('Invalid ELF version requirement hash, flags or index.');
            }
            versions.push(name);
            return u32(aux + 12);
        });
        versionRequirements.push({library, versions: sorted(versions)});
        return u32(at + 12);
    });
    const definitionIndexes = new Set();
    visitTable(TAG.VERDEF, TAG.VERDEFNUM, 20, (at, address) => {
        if (u16(at) !== 1 || u32(at + 12) < 20) invalid('Unsupported ELF version definition table.');
        const index = u16(at + 4);
        if (!index || index > 0x7fff || definitionIndexes.has(index) || (u16(at + 2) & ~3)) {
            invalid('Invalid ELF version definition flags or index.');
        }
        definitionIndexes.add(index);
        auxiliaries(address + u32(at + 12), u16(at + 6), 8, (aux, index) => {
            const name = named(u32(aux));
            if (!index) {
                if (u32(at + 8) !== versionHash(name) || versionDefinitions.includes(name)) {
                    invalid('Invalid or duplicate ELF version definition hash/name.');
                }
                versionDefinitions.push(name);
            }
            return u32(aux + 4);
        });
        return u32(at + 16);
    });
    const unsupportedTags = [0x6ffffefa, 0x6ffffefb, 0x6ffffefc, 0x7ffffffd, 0x7fffffff, 0x6ffffdfd]
        .filter(tag => tags.has(tag)).map(tag => `0x${tag.toString(16)}`);
    if ((single(TAG.FLAGS1) || 0) & 0x800) unsupportedTags.push('DF_1_NODEFLIB');
    return {
        format: 'elf', architecture: 'x86_64', interpreter,
        soname: sonameValue === undefined ? null : named(sonameValue), needed,
        runpath: runpathValue === undefined ? [] : string(runpathValue).split(':'),
        rpath: rpathValue === undefined ? null : string(rpathValue),
        versionRequirements: versionRequirements.sort((a, b) => a.library < b.library ? -1 : a.library > b.library ? 1 : 0),
        versionDefinitions: sorted(versionDefinitions),
        glibcRequirement: glibcMaximum(versionRequirements), unsupportedTags
    };
}

function exactKeys (value, keys) {
    return value !== null && typeof value === 'object' && !Array.isArray(value) &&
        Object.keys(value).sort().join('\0') === [...keys].sort().join('\0');
}

const canonicalAbsolute = path => typeof path === 'string' && /^\/[A-Za-z0-9_./+-]+$/.test(path) &&
    path !== '/' && posix.normalize(path) === path;

export function validateLinuxDeploymentPolicy (policy) {
    if (!exactKeys(policy, ['version', 'architecture', 'glibcMax', 'interpreter', 'systemLibraryDirectories']) ||
        policy.version !== 1 || policy.architecture !== 'x86_64' || typeof policy.glibcMax !== 'string' ||
        !VERSION.test(policy.glibcMax) || !canonicalAbsolute(policy.interpreter) ||
        !Array.isArray(policy.systemLibraryDirectories) || !policy.systemLibraryDirectories.length ||
        policy.systemLibraryDirectories.length > 32 || !policy.systemLibraryDirectories.every(canonicalAbsolute) ||
        new Set(policy.systemLibraryDirectories).size !== policy.systemLibraryDirectories.length) {
        fail('invalid-policy', 'Expected policy v1, architecture x86_64, numeric glibcMax, an absolute interpreter, and unique absolute system library directories.');
    }
    return JSON.parse(JSON.stringify(policy));
}

const relativePath = path => typeof path === 'string' && path.length > 0 && !path.includes('\\') &&
    !/[\x00-\x1f\x7f]/.test(path) && !posix.isAbsolute(path) && posix.normalize(path) === path &&
    path !== '.' && path !== '..' && !path.startsWith('../');

// Follow system symlinks in the target root. An absolute symlink target must
// never select a library from the machine running this audit. Package symlinks
// are outside the first admitted layout, including symlinked directories.
async function targetFile (root, path, scope) {
    let pending = path.split('/').filter(Boolean), parts = [], links = 0;
    while (pending.length) {
        const part = pending.shift();
        if (part === '.') continue;
        if (part === '..') {
            if (!parts.length) fail('path-escape', 'A library path escapes its declared root.');
            parts.pop();
            continue;
        }
        const candidate = join(root, ...parts, part);
        let info;
        try { info = await lstat(candidate); }
        catch (error) {
            if (['ENOENT', 'ENOTDIR'].includes(error.code)) return null;
            fail('file-read', `Cannot inspect ${scope} file ${path}.`);
        }
        if (info.isSymbolicLink()) {
            if (scope === 'package') fail('package-symlink', `Package library path ${path} contains a symlink.`);
            if (++links > 40) fail('symlink-cycle', `Too many symlinks resolving ${path}.`);
            const target = await readlink(candidate);
            if (target.includes('\\') || /[\x00-\x1f\x7f]/.test(target)) fail('invalid-path', 'Unsupported system symlink target.');
            if (posix.isAbsolute(target)) parts = [];
            pending = [...target.split('/').filter(Boolean), ...pending];
        } else {
            parts.push(part);
            if (pending.length && !info.isDirectory()) return null;
            if (!pending.length) {
                if (!info.isFile()) fail('not-regular-file', `${scope} path ${path} is not a regular file.`);
                return {absolute: join(root, ...parts), path: parts.join('/'), size: info.size, mode: info.mode};
            }
        }
    }
    fail('invalid-path', 'A library path resolved to a directory.');
}

function packageSearchPaths (object) {
    return object.runpath.map(path => {
        if (!/^(?:\$ORIGIN|\$\{ORIGIN\})(?:\/[^\x00-\x1f\x7f]*)?$/.test(path) || path.includes('\\')) {
            fail('unsupported-runpath', 'Package RUNPATH entries must start with $ORIGIN and stay inside the package.');
        }
        const suffix = path.replace(/^(?:\$ORIGIN|\$\{ORIGIN\})/, '');
        if (suffix.includes('$')) fail('unsupported-runpath', 'Only the $ORIGIN dynamic token is admitted.');
        const directory = posix.normalize(posix.dirname(object.path) + '/' + suffix.replace(/^\//, ''));
        if (directory === '..' || directory.startsWith('../') || posix.isAbsolute(directory)) {
            fail('path-escape', 'Package RUNPATH escapes the package directory.');
        }
        return directory;
    });
}

export async function auditLinuxDeployment ({root, program, sysroot, policy}) {
    const checkedPolicy = validateLinuxDeploymentPolicy(policy);
    if (typeof root !== 'string' || typeof sysroot !== 'string' || !relativePath(program)) {
        fail('invalid-input', 'Supply package root, recipient sysroot, and a canonical package-relative program path.');
    }
    let packageRoot, systemRoot;
    try {
        packageRoot = await realpath(resolve(root));
        systemRoot = await realpath(resolve(sysroot));
        if (!(await lstat(packageRoot)).isDirectory() || !(await lstat(systemRoot)).isDirectory()) throw new Error();
    } catch { fail('invalid-root', 'Package root and recipient sysroot must be existing directories.'); }
    const report = {
        version: 1, status: 'failed', policy: checkedPolicy, program,
        objects: [], dependencies: [], glibcRequirement: null, diagnostics: [], executed: false,
        limitations: [
            'No target execution, graphics, audio, kernel or CPU instruction-set qualification.',
            'No dynamic-symbol binding, relocation, symbol-interposition, dlopen, plugin or environment-override qualification.',
            'Explicit sysroot search directories; loader caches, hwcaps variants and inherited RPATH are not modeled.',
            'Passing records this byte-bound closure and policy; it does not establish a Linux distribution support floor.'
        ]
    };
    const diagnose = (error, path) => report.diagnostics.push({code: error.code || 'audit-error', path, message: error.message});
    const objects = new Map(), bindings = new Map(), queue = [];
    let totalBytes = 0;
    const load = async (file, scope, executable = false) => {
        const id = `${scope}:${file.path}`;
        if (objects.has(id)) return objects.get(id);
        if (objects.size >= MAX_OBJECTS || file.size > MAX_FILE_BYTES || totalBytes + file.size > MAX_TOTAL_BYTES) {
            fail('audit-limit', 'ELF dependency inventory exceeds its object or byte limit.');
        }
        let bytes;
        try { bytes = await readFile(file.absolute); }
        catch { fail('file-read', `Cannot read ${id}.`); }
        if (bytes.length > MAX_FILE_BYTES || totalBytes + bytes.length > MAX_TOTAL_BYTES) fail('audit-limit', 'ELF byte limit exceeded.');
        totalBytes += bytes.length;
        let metadata;
        try { metadata = inspectElfDependencies(bytes, {executable}); }
        catch (error) { throw new LinuxDeploymentError(error.code || 'invalid-elf', `${id}: ${error.message}`); }
        const object = {id, scope, path: file.path, bytes: bytes.length, sha256: sha256(bytes),
            mode: (file.mode & 0o7777).toString(8).padStart(4, '0'), ...metadata};
        objects.set(id, object);
        report.objects.push(object);
        queue.push(object);
        if (metadata.rpath !== null) diagnose(new LinuxDeploymentError('unsupported-rpath', 'DT_RPATH inheritance is outside the admitted deployment policy.'), id);
        if (metadata.unsupportedTags.length) diagnose(new LinuxDeploymentError('unsupported-loader-feature',
            `Unsupported dynamic loading metadata: ${metadata.unsupportedTags.join(', ')}.`), id);
        if (metadata.glibcRequirement && compareVersions(metadata.glibcRequirement, checkedPolicy.glibcMax) > 0) {
            diagnose(new LinuxDeploymentError('glibc-floor', `Requires GLIBC_${metadata.glibcRequirement}, above policy ${checkedPolicy.glibcMax}.`), id);
        }
        return object;
    };
    try {
        const file = await targetFile(packageRoot, program, 'package');
        if (!file) fail('missing-program', `Program ${program} is absent from the package.`);
        if (!(file.mode & 0o100)) fail('executable-mode', `Program ${program} is missing owner-execute permission.`);
        const entry = await load(file, 'package', true);
        if (entry.soname !== null) fail('unsupported-program-soname', 'A program declaring DT_SONAME requires a separate process-global resolution policy.');
        if (entry.interpreter !== checkedPolicy.interpreter) fail('interpreter-mismatch',
            `ELF interpreter ${entry.interpreter} differs from policy ${checkedPolicy.interpreter}.`);
        const loaderFile = await targetFile(systemRoot, checkedPolicy.interpreter, 'sysroot');
        if (!loaderFile) fail('missing-interpreter', `Recipient sysroot has no ${checkedPolicy.interpreter}.`);
        if (!(loaderFile.mode & 0o100)) fail('executable-mode', `Interpreter ${checkedPolicy.interpreter} is missing owner-execute permission.`);
        const loader = await load(loaderFile, 'sysroot');
        if (!loader.soname) fail('soname-mismatch', 'The selected interpreter must declare its library SONAME.');
        for (const name of [posix.basename(checkedPolicy.interpreter), loader.soname]) {
            if (bindings.has(name) && bindings.get(name) !== loader.id) fail('ambiguous-dependency', `Interpreter identity conflicts for ${name}.`);
            bindings.set(name, loader.id);
        }
        report.dependencies.push({from: entry.id, name: checkedPolicy.interpreter, to: loader.id, requiredVersions: [], kind: 'interpreter'});
    } catch (error) { diagnose(error, `package:${program}`); }
    for (let index = 0; index < queue.length; index++) {
        const importer = queue[index];
        let search = [];
        try {
            if (importer.scope === 'package') search = packageSearchPaths(importer);
            else search = importer.runpath.map(directory => {
                if (!canonicalAbsolute(directory)) fail('unsupported-runpath',
                    'Sysroot RUNPATH entries must be canonical absolute target directories without dynamic tokens.');
                return directory;
            });
        }
        catch (error) { diagnose(error, importer.id); continue; }
        for (const name of importer.needed) {
            const requiredVersions = importer.versionRequirements.find(item => item.library === name)?.versions || [];
            try {
                let file = null, scope = importer.scope;
                for (const directory of search) {
                    file = await targetFile(scope === 'package' ? packageRoot : systemRoot,
                        posix.join(directory, name), scope);
                    if (file) break;
                }
                if (!file) {
                    scope = 'sysroot';
                    for (const directory of checkedPolicy.systemLibraryDirectories) {
                        file = await targetFile(systemRoot, posix.join(directory, name), 'sysroot');
                        if (file) break;
                    }
                }
                if (!file) fail('missing-dependency', `Cannot resolve ${name} using this object's RUNPATH and the explicit sysroot directories.`);
                const dependency = await load(file, scope);
                if (dependency.soname !== name) fail('soname-mismatch', `Requested ${name}; resolved object declares ${dependency.soname || 'no SONAME'}.`);
                if (bindings.has(name) && bindings.get(name) !== dependency.id) {
                    fail('ambiguous-dependency', `${name} resolves to different objects; process-global library reuse is not admitted for this layout.`);
                }
                bindings.set(name, dependency.id);
                report.dependencies.push({from: importer.id, name, to: dependency.id, requiredVersions, kind: 'needed'});
                for (const version of requiredVersions) {
                    if (!dependency.versionDefinitions.includes(version)) diagnose(new LinuxDeploymentError('missing-symbol-version',
                        `${name} does not define required ABI version ${version}.`), importer.id);
                    if (version.startsWith('GLIBC_') && !/^GLIBC_\d+(?:\.\d+)+$/.test(version) &&
                        !(version === 'GLIBC_ABI_DT_RELR' && name === 'libc.so.6') &&
                        !(version === 'GLIBC_PRIVATE' && importer.scope === 'sysroot' && scope === 'sysroot')) {
                        diagnose(new LinuxDeploymentError('unsupported-glibc-version',
                            `${version} cannot be represented by the admitted numeric GLIBC floor policy.`), importer.id);
                    }
                }
            } catch (error) { diagnose(error, importer.id); }
        }
    }
    report.glibcRequirement = glibcMaximum(report.objects.flatMap(object => object.versionRequirements));
    report.objects.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    report.dependencies.sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    report.diagnostics.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : a.code < b.code ? -1 : a.code > b.code ? 1 : a.message < b.message ? -1 : a.message > b.message ? 1 : 0);
    report.status = report.diagnostics.length ? 'failed' : 'passed';
    return report;
}
