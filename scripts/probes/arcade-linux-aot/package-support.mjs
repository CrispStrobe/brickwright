// SPDX-License-Identifier: BSD-3-Clause
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {access, lstat, readFile, realpath} from 'node:fs/promises';
import {constants} from 'node:fs';
import {basename, delimiter, isAbsolute, join, resolve} from 'node:path';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const sorted = items => [...new Set(items)].sort();
export const run = (command, args) => execFileSync(command, args, {
    encoding: 'utf8', timeout: 30000, maxBuffer: 8 * 1024 * 1024,
    env: Object.fromEntries(Object.entries({...process.env, LC_ALL: 'C', LANG: 'C'})
        .filter(([name]) => !/^(?:LD_|DYLD_)/.test(name) && !['TAR_OPTIONS', 'POSIXLY_CORRECT'].includes(name)))
});

export async function fileIdentity (path) {
    const bytes = await readFile(path);
    return {sha256: sha256(bytes), bytes: bytes.length};
}

export async function toolIdentity (command) {
    const candidates = command.includes('/') ? [resolve(command)] :
        (process.env.PATH || '').split(delimiter).map(directory => resolve(directory || '.', command));
    for (const candidate of candidates) {
        try {
            await access(candidate, constants.X_OK);
            const path = await realpath(candidate);
            if (!(await lstat(path)).isFile()) continue;
            return {
                executable: basename(path), ...await fileIdentity(path),
                version: run(command, ['--version']).split('\n')[0].trim()
            };
        } catch (error) {
            if (!['ENOENT', 'EACCES', 'ENOTDIR'].includes(error.code)) throw error;
        }
    }
    throw new Error(`Build tool is unavailable: ${basename(command)}`);
}

export async function compilerIdentity (command) {
    return {...await toolIdentity(command), target: run(command, ['-dumpmachine']).trim()};
}

// Match build.mjs's documented invocation and ask the real preprocessor which
// headers it uses. Basenames plus content hashes avoid embedding private SDK
// locations. This is a header-content inventory, not a hermetic sysroot lock.
export async function captureBuildInputs (cc, hostDirectory, sourcePath) {
    const prefix = process.env.BW_ARCADE_PROBE_SDL_PREFIX;
    const sdl = prefix ? ['-I' + join(prefix, 'usr/include/SDL2'),
        '-I' + join(prefix, 'usr/include', run(cc, ['-dumpmachine']).trim()), '-l:libSDL2-2.0.so.0'] :
        run('pkg-config', ['--cflags', '--libs', 'sdl2']).trim().split(/\s+/);
    const flags = ['-std=c11', '-O2', '-Wall', '-Wextra', '-Werror', '-I' + hostDirectory];
    const sourceFiles = [sourcePath, join(hostDirectory, 'host.c')];
    const excluded = new Set(await Promise.all(sourceFiles.map(path => realpath(path))));
    const headerPaths = new Set();
    for (const unit of sourceFiles) {
        const output = run(cc, [...flags, ...sdl, '-M', '-MT', 'headers', unit]).replace(/\\\r?\n/g, '');
        const colon = output.indexOf(':');
        if (colon < 0) throw new Error('Compiler did not report preprocessor dependencies.');
        let token = '', escaped = false;
        const tokens = [];
        for (const character of output.slice(colon + 1) + ' ') {
            if (escaped) { token += character; escaped = false; }
            else if (character === '\\') escaped = true;
            else if (/\s/.test(character)) { if (token) tokens.push(token.replace(/\$\$/g, '$')); token = ''; }
            else token += character;
        }
        for (const path of tokens) {
            const resolved = await realpath(path);
            if (!excluded.has(resolved)) headerPaths.add(resolved);
        }
    }
    const headers = new Map();
    let sdlHeaders;
    for (const path of headerPaths) {
        const bytes = await readFile(path), name = basename(path), hash = sha256(bytes);
        headers.set(`${name}:${hash}`, {name, sha256: hash, bytes: bytes.length});
        if (name === 'SDL_version.h') {
            const text = bytes.toString('utf8');
            const parts = ['MAJOR', 'MINOR', 'PATCHLEVEL'].map(part =>
                text.match(new RegExp(`^#define\\s+SDL_${part === 'PATCHLEVEL' ? part : part + '_VERSION'}\\s+(\\d+)`, 'm'))?.[1]);
            if (parts.some(part => part === undefined) || parts[0] !== '2') throw new Error('Expected versioned SDL2 headers.');
            sdlHeaders = {name: 'SDL2', version: parts.join('.'), versionHeaderSha256: hash};
        }
    }
    if (!sdlHeaders) throw new Error('Compiler dependencies omitted SDL_version.h.');
    const normalize = argument => {
        let text = argument.replaceAll(hostDirectory, '$RUNTIME');
        if (prefix) text = text.replaceAll(prefix, '$SDL_PREFIX');
        return text;
    };
    return {
        scope: 'source-headers-and-tool-drivers',
        arguments: [...flags.map(normalize), 'generated/game.c', 'runtime/host.c', ...sdl.map(normalize),
            '-lm', '-o', 'arcade-probe'],
        headers: [...headers].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([, item]) => item), sdlHeaders,
        linker: await toolIdentity(run(cc, ['-print-prog-name=ld']).trim()),
        assembler: await toolIdentity(run(cc, ['-print-prog-name=as']).trim()),
        notInventoried: ['compiler-internal-resources', 'linker-startup-objects-and-static-libraries']
    };
}

// Inspect bytes before running a format reader. In particular, a shared object
// or a truncated ELF header cannot stand in for the requested linked program.
export function inspectElf (bytes) {
    const fail = () => { throw new Error('Expected a complete Linux x86_64 ELF64 executable.'); };
    if (bytes.length < 64 || !bytes.subarray(0, 4).equals(Buffer.from([127, 69, 76, 70])) ||
        bytes[4] !== 2 || bytes[5] !== 1 || bytes[6] !== 1 || ![0, 3].includes(bytes[7]) ||
        ![2, 3].includes(bytes.readUInt16LE(16)) || bytes.readUInt16LE(18) !== 62 ||
        bytes.readUInt32LE(20) !== 1 || bytes.readUInt16LE(52) !== 64 ||
        bytes.readUInt16LE(54) !== 56) fail();
    const number = offset => {
        const value = bytes.readBigUInt64LE(offset);
        if (value > BigInt(Number.MAX_SAFE_INTEGER)) fail();
        return Number(value);
    };
    const entry = number(24), offset = number(32), count = bytes.readUInt16LE(56);
    if (!entry || !count || offset < 64 || offset + count * 56 > bytes.length) fail();
    let interpreter, executableEntry = false;
    for (let index = 0; index < count; index++) {
        const position = offset + index * 56;
        const type = bytes.readUInt32LE(position), flags = bytes.readUInt32LE(position + 4);
        const start = number(position + 8), address = number(position + 16);
        const size = number(position + 32), memory = number(position + 40);
        if (start + size > bytes.length || (type === 1 && memory < size)) fail();
        if (type === 1 && flags & 1 && size && entry >= address && entry < address + size) executableEntry = true;
        if (type === 3) {
            if (interpreter || size < 2 || size > 4096 || bytes[start + size - 1] !== 0) fail();
            interpreter = bytes.subarray(start, start + size - 1).toString('utf8');
            if (!/^\/[A-Za-z0-9_./+-]+$/.test(interpreter)) fail();
        }
    }
    if (!executableEntry || !interpreter) fail();
    return {format: 'elf', os: 'linux', architecture: 'x86_64', interpreter};
}

export function versionRequirements (path) {
    const result = [];
    let needs = false, current;
    for (const line of run('readelf', ['--wide', '--version-info', '--', path]).split('\n')) {
        if (/^Version .* section/.test(line)) needs = line.startsWith('Version needs section');
        if (!needs) continue;
        const library = line.match(/\bFile:\s+(\S+)\s+Cnt:/);
        const version = line.match(/\bName:\s+(\S+)\s+Flags:/);
        if (library) {
            current = {library: library[1], versions: []};
            result.push(current);
        } else if (version && current) current.versions.push(version[1]);
    }
    return result.map(item => ({...item, versions: sorted(item.versions)}))
        .sort((a, b) => a.library < b.library ? -1 : a.library > b.library ? 1 : 0);
}

function neededLibraries (path, program = false) {
    const dynamic = run('readelf', ['--wide', '--dynamic', '--', path]);
    if (program && /\((?:RPATH|RUNPATH)\)/.test(dynamic)) {
        throw new Error('The system-library package cannot carry an ELF RPATH or RUNPATH.');
    }
    const directDependencies = sorted(Array.from(dynamic.matchAll(/\(NEEDED\).*?\[([^\]]+)\]/g), match => match[1]));
    if ((program && !directDependencies.length) || directDependencies.some(name => !/^[A-Za-z0-9_.+-]+$/.test(name))) {
        throw new Error('ELF runtime dependencies must be system library names.');
    }
    return directDependencies;
}

export async function elfMetadata (path) {
    const metadata = inspectElf(await readFile(path));
    const directDependencies = neededLibraries(path, true);
    return {...metadata, directDependencies, versionRequirements: versionRequirements(path)};
}

export function glibcRequirement (requirements) {
    const versions = requirements.flatMap(item => item.versions)
        .map(name => /^GLIBC_(\d+(?:\.\d+)+)$/.exec(name)?.[1]).filter(Boolean);
    return versions.sort((a, b) => {
        const left = a.split('.').map(Number), right = b.split('.').map(Number);
        for (let i = 0; i < Math.max(left.length, right.length); i++) {
            const diff = (left[i] || 0) - (right[i] || 0);
            if (diff) return diff;
        }
        return 0;
    }).at(-1) || null;
}

// Only call this on our freshly compiled executable. ldd asks its dynamic
// loader to resolve dependencies; it is deliberately absent from the package
// verifier, which can inspect a package without loading its executable.
export async function inspectLinuxDependencies (elfPath) {
    const path = resolve(elfPath);
    const metadata = await elfMetadata(path);
    const dependencies = new Map();
    const output = run('ldd', ['--', path]);
    for (const raw of output.split('\n')) {
        const line = raw.trim();
        if (!line || /^linux-vdso\.so\.\d+\s+\(0x[0-9a-f]+\)$/.test(line)) continue;
        if (/=>\s+not found\b/.test(line)) throw new Error(`Missing system runtime dependency: ${line.split(/\s/)[0]}`);
        const linked = line.match(/^([^\s/]+)\s+=>\s+(\/.+)\s+\(0x[0-9a-f]+\)$/);
        const loader = line.match(/^(\/.+)\s+\(0x[0-9a-f]+\)$/);
        if (!linked && !loader) throw new Error(`Cannot inventory dynamic loader output: ${line}`);
        const libraryPath = (linked ? linked[2] : loader[1]).trim();
        const soname = linked ? linked[1] : basename(libraryPath);
        if (!isAbsolute(libraryPath) || dependencies.has(soname)) {
            throw new Error(`Ambiguous system dependency: ${soname}`);
        }
        dependencies.set(soname, libraryPath);
    }
    for (const name of [...metadata.directDependencies, basename(metadata.interpreter)]) {
        if (!dependencies.has(name)) throw new Error(`Missing system runtime dependency: ${name}`);
    }
    const systemLibraries = [];
    for (const soname of sorted(dependencies.keys())) {
        const libraryPath = dependencies.get(soname);
        systemLibraries.push({soname, ...await fileIdentity(libraryPath), needed: neededLibraries(libraryPath),
            versionRequirements: versionRequirements(libraryPath)});
    }
    return {
        ...metadata, systemLibraries,
        glibcVersionFromElf: glibcRequirement(metadata.versionRequirements),
        observedClosureGlibcVersion: glibcRequirement(systemLibraries.flatMap(item => item.versionRequirements)),
        scope: 'observed-dynamic-loader-closure', optionalDynamicModules: 'not-inventoried',
        distribution: 'system-provided'
    };
}
