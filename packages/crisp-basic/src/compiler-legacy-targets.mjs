// SPDX-License-Identifier: BSD-3-Clause
// Independent C compiler routes and actual OS executable containers for the
// BK DX-DOS, Amiga CP/M-68K and Atari TOS targets. No interpreter is embedded.
import {spawn} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {access, copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const support = fileURLToPath(new URL('../compiler-platforms/legacy/', import.meta.url));
const error = (code, message, extra = {}) => Object.assign(new Error(message), {name: 'CompilerBuildError', code, ...extra});
const requireThat = (condition, message) => { if (!condition) throw error('invalid-artifact', message); };
const executable = value => value && /[\\/]/.test(value) ? path.resolve(value) : value;

function readM68000Elf(input, entry) {
    const bytes = Buffer.from(input);
    requireThat(bytes.length >= 52 && bytes.subarray(0, 4).toString('hex') === '7f454c46' && bytes[4] === 1 && bytes[5] === 2,
        '68000 conversion requires a big-endian ELF32 executable');
    requireThat(bytes.readUInt16BE(16) === 2 && bytes.readUInt16BE(18) === 4 && bytes.readUInt32BE(24) === entry,
        `68000 ELF must be an executable with entry $${entry.toString(16)}`);
    const offset = bytes.readUInt32BE(32), stride = bytes.readUInt16BE(46), count = bytes.readUInt16BE(48), stringsIndex = bytes.readUInt16BE(50);
    requireThat(stride >= 40 && count > 0 && count <= 4096 && offset + stride * count <= bytes.length && stringsIndex < count, 'Invalid ELF section table');
    const raw = index => {
        const at = offset + index * stride;
        const section = {index, nameOffset: bytes.readUInt32BE(at), type: bytes.readUInt32BE(at + 4), flags: bytes.readUInt32BE(at + 8),
            address: bytes.readUInt32BE(at + 12), offset: bytes.readUInt32BE(at + 16), size: bytes.readUInt32BE(at + 20),
            link: bytes.readUInt32BE(at + 24), info: bytes.readUInt32BE(at + 28), entrySize: bytes.readUInt32BE(at + 36)};
        if (section.type !== 8) requireThat(section.offset + section.size <= bytes.length, 'Truncated ELF section');
        return section;
    };
    const strings = raw(stringsIndex), names = bytes.subarray(strings.offset, strings.offset + strings.size);
    requireThat(strings.type === 3, 'ELF section-name table is not a string table');
    const sections = new Map(), byIndex = [];
    for (let index = 0; index < count; index++) {
        const section = raw(index), end = names.indexOf(0, section.nameOffset);
        requireThat(section.nameOffset < names.length && end >= 0, 'Invalid ELF section name');
        const name = names.subarray(section.nameOffset, end).toString('ascii'); section.name = name;
        if ((section.flags & 2) && section.size) requireThat(['.text', '.data', '.bss'].includes(name), `Unexpected allocated ELF section ${name}`);
        requireThat(!name || !sections.has(name), `Duplicate ELF section ${name}`);
        sections.set(name, section);
        byIndex.push(section);
    }
    const text = sections.get('.text');
    requireThat(text && text.type === 1 && text.address === entry && text.size > 0, 'Missing 68000 text at its required load address');
    const data = sections.get('.data') || {address: text.address + text.size, size: 0, offset: 0};
    const bss = sections.get('.bss') || {address: data.address + data.size, size: 0, type: 8};
    requireThat(data.address === text.address + text.size && bss.address === data.address + data.size && bss.type === 8,
        '68000 text, data and BSS must be contiguous');
    requireThat(text.size % 2 === 0 && data.size % 2 === 0 && bss.size % 2 === 0 &&
        (!data.size || data.type === 1), '68000 segments must have even sizes and initialized data must contain bytes');
    return {bytes, sections, byIndex, text, data, bss};
}

/** Convert a fully linked, big-endian 68000 ELF into the documented absolute
 * CP/M-68K file header and contiguous segments. ELF is retained only for debug. */
export function packCpm68kElf(input) {
    const {bytes, text, data, bss} = readM68000Elf(input, 0x500);
    requireThat(text.size + data.size + bss.size + 4096 <= 128 * 1024, 'CP/M-68K image exceeds its 128 KiB TPA and 4 KiB stack budget');
    const length = 28 + text.size + data.size, image = Buffer.alloc(Math.ceil(length / 128) * 128);
    image.writeUInt16BE(0x601a, 0); image.writeUInt32BE(text.size, 2); image.writeUInt32BE(data.size, 6); image.writeUInt32BE(bss.size, 10);
    image.writeUInt32BE(0x500, 22); image.writeUInt16BE(0xffff, 26);
    bytes.copy(image, 28, text.offset, text.offset + text.size);
    bytes.copy(image, 28 + text.size, data.offset, data.offset + data.size);
    return {bytes: image, resources: {textBytes: text.size, dataBytes: data.size, bssBytes: bss.size,
        stackBytes: 4096, memoryLimitBytes: 128 * 1024, loadAddress: 0x500, executionAddress: 0x500, cpu: '68000'}};
}

/** GEMDOS relocations fix only 32-bit absolute addresses. Retain linked ELF
 * relocations, omit already-resolved PC-relative/absolute constants, and reject
 * every kind that cannot be represented by the real TOS relocation stream. */
export function packAtariTosElf(input) {
    const {bytes, byIndex, text, data, bss} = readM68000Elf(input, 0);
    requireThat(text.size + data.size + bss.size <= 512 * 1024 && bss.size >= 4096,
        'Atari TOS image exceeds 512 KiB or lacks its 4 KiB BSS stack');
    const positions = [];
    let sawRelocations = false;
    for (const relocations of byIndex) {
        if (relocations.type !== 4 && relocations.type !== 9) continue;
        const source = byIndex[relocations.info];
        requireThat(source, 'ELF relocation section has an invalid source section');
        if (!(source.flags & 2)) continue;
        requireThat(source.name === '.text' || source.name === '.data', 'TOS relocation source must be stored text/data');
        sawRelocations = true;
        const stride = relocations.type === 4 ? 12 : 8, symbols = byIndex[relocations.link];
        requireThat(relocations.entrySize === stride && relocations.size % stride === 0 &&
            symbols && symbols.type === 2 && symbols.entrySize >= 16 && symbols.size % symbols.entrySize === 0,
            'Invalid 68000 relocation or symbol table');
        for (let at = relocations.offset; at < relocations.offset + relocations.size; at += stride) {
            const position = bytes.readUInt32BE(at), info = bytes.readUInt32BE(at + 4), type = info & 255, symbol = info >>> 8;
            if (!type) continue;
            requireThat(symbol * symbols.entrySize < symbols.size, 'ELF relocation references an invalid symbol');
            const symbolAt = symbols.offset + symbol * symbols.entrySize, sectionIndex = bytes.readUInt16BE(symbolAt + 14);
            requireThat(sectionIndex !== 0, 'TOS ELF contains an unresolved symbol');
            // SHN_ABS constants do not move when the program is loaded.
            if (sectionIndex === 0xfff1) continue;
            requireThat(byIndex[sectionIndex] && (byIndex[sectionIndex].flags & 2), 'TOS relocation references a non-program section');
            if ([4, 5, 6].includes(type)) continue; // R_68K_PC32/PC16/PC8.
            requireThat(type === 1, `TOS cannot encode absolute ELF relocation type ${type}`);
            requireThat(position > 0 && position % 2 === 0 && position >= source.address &&
                position + 4 <= source.address + source.size, 'TOS relocation is unaligned or outside its section');
            positions.push(position);
        }
    }
    requireThat(sawRelocations, 'TOS conversion requires linker --emit-relocs; silently losing fixups is unsafe');
    positions.sort((left, right) => left - right);
    const head = Buffer.alloc(4), deltas = [];
    if (positions.length) {
        head.writeUInt32BE(positions[0]);
        for (let index = 1; index < positions.length; index++) {
            let delta = positions[index] - positions[index - 1];
            requireThat(delta >= 4, 'Duplicate or overlapping TOS relocations');
            while (delta > 254) { deltas.push(1); delta -= 254; }
            deltas.push(delta);
        }
        deltas.push(0);
    }
    const image = Buffer.alloc(28 + text.size + data.size + head.length + deltas.length);
    image.writeUInt16BE(0x601a); image.writeUInt32BE(text.size, 2); image.writeUInt32BE(data.size, 6); image.writeUInt32BE(bss.size, 10);
    bytes.copy(image, 28, text.offset, text.offset + text.size);
    bytes.copy(image, 28 + text.size, data.offset, data.offset + data.size);
    head.copy(image, 28 + text.size + data.size); Buffer.from(deltas).copy(image, 32 + text.size + data.size);
    return {bytes: image, resources: {textBytes: text.size, dataBytes: data.size, bssBytes: bss.size,
        stackBytes: 4096, memoryLimitBytes: 512 * 1024, relocationCount: positions.length, cpu: '68000', os: 'GEMDOS'}};
}

/** ACK objects have a machine-independent little-endian header and section
 * table. Refuse unresolved/relocatable input and include zeroed BSS in the BIN. */
export function packBkAckOut(input) {
    const bytes = Buffer.from(input);
    requireThat(bytes.length >= 20 && bytes.readUInt16LE(0) === 0x0202, 'BK conversion requires an ACK object');
    requireThat(!(bytes.readUInt16LE(4) & 4) && bytes.readUInt16LE(8) === 0, 'BK ACK image contains unresolved references or relocations');
    const count = bytes.readUInt16LE(6);
    requireThat(count >= 4 && count <= 5 && 20 + 20 * count <= bytes.length, 'Invalid BK ACK section table');
    const sections = [];
    let end = 0x200;
    for (let index = 0; index < count; index++) {
        const at = 20 + 20 * index, section = {address: bytes.readUInt32LE(at), size: bytes.readUInt32LE(at + 4),
            offset: bytes.readUInt32LE(at + 8), fileSize: bytes.readUInt32LE(at + 12), alignment: bytes.readUInt32LE(at + 16)};
        requireThat(section.address >= end && section.fileSize <= section.size && section.offset + section.fileSize <= bytes.length,
            'BK ACK sections overlap or are truncated');
        requireThat(section.address % 2 === 0 && section.address + section.size <= 0x3c00, 'BK program must leave 1 KiB stack below the display RAM');
        if (!index) requireThat(section.address === 0x200 && section.size > 0, 'BK entry section must start at octal 1000');
        if (index === 3) requireThat(section.fileSize === 0, 'BK BSS section must be uninitialized');
        if (index === 4) requireThat(section.size === 0, 'ACK end section must be empty');
        end = section.address + section.size; sections.push(section);
    }
    const image = Buffer.alloc(4 + end - 0x200);
    image.writeUInt16LE(0x200, 0); image.writeUInt16LE(image.length - 4, 2);
    for (const section of sections) bytes.copy(image, 4 + section.address - 0x200, section.offset, section.offset + section.fileSize);
    return {bytes: image, resources: {loadAddress: 0x200, executionAddress: 0x200, imageBytes: image.length - 4,
        stackBytes: 1024, memoryLimitBytes: 0x4000 - 0x200, cpu: '1801vm1', os: 'DX-DOS',
        prerequisite: 'system EIS emulator ROM at octal 160016 (SMK selection supported)'}};
}

async function run(command, args, options, commands) {
    command = executable(command);
    if (typeof command !== 'string' || !command || command.includes('\0')) throw new TypeError('Invalid compiler executable');
    const record = {executable: command, args: [...args]}; commands.push(record);
    return new Promise((resolve, reject) => {
        const child = spawn(command, args, {cwd: options.cwd, signal: options.signal, shell: false, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32'});
        let stdout = '', stderr = '', length = 0, failure;
        const kill = () => { try { process.platform === 'win32' ? child.kill('SIGKILL') : process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } };
        const timer = setTimeout(() => { failure = error('build-timeout', 'Legacy C compiler exceeded its time limit', {command: record}); kill(); }, options.timeoutMs);
        const collect = stream => chunk => {
            length += chunk.length;
            if (length > 1024 * 1024) { failure = error('build-output-limit', 'Legacy C compiler output exceeded 1 MiB', {command: record}); kill(); }
            else if (stream === 'stdout') stdout += chunk; else stderr += chunk;
        };
        child.stdout.on('data', collect('stdout')); child.stderr.on('data', collect('stderr'));
        child.once('error', cause => { failure = error(cause.name === 'AbortError' ? 'build-cancelled' : 'toolchain-unavailable', `${command}: ${cause.message}`, {command: record}); });
        child.once('close', (status, signal) => {
            clearTimeout(timer);
            if (failure) reject(Object.assign(failure, {stdout, stderr}));
            else if (status !== 0 || signal) reject(error('build-failed', `${command} failed (${signal || status}): ${stderr}`, {command: record, stdout, stderr, exitCode: status}));
            else resolve({stdout, stderr});
        });
    });
}

async function locate(command) {
    if (/[\\/]/.test(command)) return realpath(path.resolve(command));
    for (const directory of (process.env.PATH || '').split(path.delimiter)) {
        const candidate = path.join(directory, command);
        try { await access(candidate); return realpath(candidate); } catch { }
    }
    throw error('toolchain-unavailable', `Cannot find ${command} on PATH`);
}

async function canonical(filename) {
    try { return await realpath(filename); }
    catch (cause) {
        if (cause.code !== 'ENOENT') throw cause;
        const parent = path.dirname(filename);
        if (parent === filename) throw cause;
        return path.join(await canonical(parent), path.basename(filename));
    }
}

export async function buildLegacyC({sourcePath, target, output, cc, ackRoot = process.env.ACK_ROOT, buildDirectory,
    timeoutMs = 120000, signal} = {}) {
    if (!['amigacpm', 'bk10dx', 'ataritos'].includes(target)) throw new TypeError('Unknown independent legacy target');
    if (typeof sourcePath !== 'string' || !sourcePath || typeof output !== 'string' || !output) throw new TypeError('sourcePath and output are required');
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 3600000) throw new TypeError('Invalid build timeout');
    const source = path.resolve(sourcePath), destination = path.resolve(output), cpm = target === 'amigacpm', tos = target === 'ataritos', m68k = cpm || tos;
    const extensions = cpm ? ['.68k'] : tos ? ['.tos', '.prg'] : ['.bin'];
    if (!extensions.includes(path.extname(destination))) throw new TypeError(`${target} output must use ${extensions.join(' or ')}`);
    const debug = destination.slice(0, -path.extname(destination).length) + (m68k ? '.elf' : '.ack');
    const inputInfo = await stat(source), sourceReal = await realpath(source);
    if (!inputInfo.isFile()) throw new TypeError('Generated C input must be a regular file');
    for (const filename of [destination, debug]) {
        if (await canonical(filename) === sourceReal) throw new TypeError('Legacy artifact would overwrite its C input');
        try {
            const info = await stat(filename);
            if (info.dev === inputInfo.dev && info.ino === inputInfo.ino) throw new TypeError('Legacy artifact aliases its C input');
        } catch (cause) { if (cause.code !== 'ENOENT') throw cause; }
    }
    await mkdir(path.dirname(destination), {recursive: true});
    const parent = buildDirectory ? path.resolve(buildDirectory) : path.dirname(destination);
    await mkdir(parent, {recursive: true});
    const work = await mkdtemp(path.join(parent, '.crispbasic-legacy-')), commands = [];
    const options = {cwd: work, timeoutMs, signal};
    try {
        await copyFile(source, path.join(work, 'program.c'));
        let packed, debugBytes, toolchain;
        if (m68k) {
            const compiler = cc || process.env.M68K_CC || 'm68k-linux-gnu-gcc';
            const platform = cpm ? 'cpm68k' : 'ataritos';
            await run(compiler, ['-std=c89', '-m68000', '-Os', '-ffreestanding', '-fno-builtin', '-fno-pic', '-fno-pie',
                '-ffunction-sections', '-fdata-sections', '-nostdlib', '-static', '-no-pie', '-Wl,--build-id=none', '-Wl,--gc-sections',
                ...(tos ? ['-Wl,--emit-relocs'] : []),
                `-Wl,-T,${path.join(support, platform + '.ld')}`, path.join(support, platform + '-start.S'), path.join(support, 'm68000-arithmetic.S'),
                'program.c', '-o', 'program.elf'], options, commands);
            debugBytes = await readFile(path.join(work, 'program.elf')); packed = cpm ? packCpm68kElf(debugBytes) : packAtariTosElf(debugBytes); toolchain = 'm68k-gcc-68000';
        } else {
            const compiler = cc || process.env.ACK || 'ack';
            const prefix = ackRoot ? path.resolve(ackRoot) : path.resolve(path.dirname(await locate(compiler)), '..');
            const linker = path.join(prefix, 'lib', 'ack', 'em_led'), intrinsics = path.join(prefix, 'share', 'ack', 'pdpv7', 'libem.a');
            try { await access(linker); await access(intrinsics); }
            catch { throw error('toolchain-unavailable', 'BK-DX needs an installed ACK with PDP-11 tools and libem; set ACK_ROOT to its installation prefix'); }
            await run(compiler, ['-mpdpv7', '-O', '-c', '-o', 'program.o', 'program.c'], options, commands);
            await run(compiler, ['-mpdpv7', '-c', '-o', 'startup.o', path.join(support, 'bk10dx-start.s')], options, commands);
            await run(linker, ['-b0:0x200', '-a0:2', '-a1:2', '-a2:2', '-a3:2', '-o', 'program.ack', 'startup.o', 'program.o', intrinsics], options, commands);
            debugBytes = await readFile(path.join(work, 'program.ack')); packed = packBkAckOut(debugBytes); toolchain = 'ack-pdp11';
        }
        const artifacts = [];
        for (const [filename, bytes, format] of [[destination, packed.bytes, cpm ? 'cpm68k' : tos ? 'tos' : 'bk-load-image'], [debug, debugBytes, m68k ? 'elf' : 'ack-object']]) {
            const temporary = `${filename}.${randomUUID()}.tmp`;
            try { await writeFile(temporary, bytes, {flag: 'wx'}); await rename(temporary, filename); }
            finally { await rm(temporary, {force: true}); }
            artifacts.push({path: filename, format, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')});
        }
        return {schemaVersion: 1, status: 'built', target, backend: 'crispbasic-c89', numericProfile: 'portable-integer', toolchain, artifacts, resources: packed.resources, commands,
            validation: {status: 'build-only', simulator: 'not-run', hardware: 'not-run'}};
    } finally { if (!buildDirectory) await rm(work, {recursive: true, force: true}); }
}
