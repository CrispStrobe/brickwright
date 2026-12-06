// SPDX-License-Identifier: BSD-3-Clause
// Direct C toolchains for CrispBASIC's independent, bounded C89 profile.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {chmod, copyFile, lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, symlink, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {COMPACT_COMPILER_TARGETS} from './compiler/compact-platforms.mjs';
import {packDosAckOut, validateDosMz} from './compiler-mz.mjs';

export {COMPACT_COMPILER_TARGETS};
const support = fileURLToPath(new URL('../compiler-platforms/retro/', import.meta.url));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export function listCompactCompilerTargets() { return [...COMPACT_COMPILER_TARGETS]; }
export function resolveCompactCompilerTarget(name) {
    const target = COMPACT_COMPILER_TARGETS.find(item => item.id === name);
    if (!target) throw new TypeError('Unknown compact compiler target ' + JSON.stringify(name));
    return target;
}

function failure(code, message, details = {}) {
    return Object.assign(new Error(message), {name: 'CompilerBuildError', code, ...details});
}
function executable(value) { return value && /[\\/]/.test(value) ? path.resolve(value) : value; }

async function cc65Paths(compiler) {
    if (!/[\\/]/.test(compiler)) return [];
    const candidate = path.resolve(path.dirname(compiler), '../share/cc65');
    try {
        await stat(path.join(candidate, 'include/limits.h'));
        return ['-I', path.join(candidate, 'include'), '--cfg-path', path.join(candidate, 'cfg'),
            '--lib-path', path.join(candidate, 'lib'), '--asm-include-dir', path.join(candidate, 'asminc')];
    } catch (error) { if (error.code !== 'ENOENT') throw error; return []; }
}

async function run(command, args, options, commands) {
    assert.ok(typeof command === 'string' && command.length && !command.includes('\0'), 'Invalid tool executable');
    const record = {executable: command, args: [...args]};
    commands.push(record);
    return new Promise((resolve, reject) => {
        let child;
        try { child = spawn(command, args, {cwd: options.cwd, shell: false, signal: options.signal, env: options.env,
            detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe']}); }
        catch (error) { reject(failure('toolchain-unavailable', error.message, {command: record})); return; }
        let stdout = '', stderr = '', count = 0, error;
        const kill = () => {
            try { process.platform === 'win32' ? child.kill('SIGKILL') : process.kill(-child.pid, 'SIGKILL'); }
            catch { child.kill('SIGKILL'); }
        };
        const timer = setTimeout(() => { error = failure('build-timeout', 'C toolchain timed out', {command: record}); kill(); }, options.timeoutMs);
        const collect = stream => bytes => {
            count += bytes.length;
            if (count > 2 * 1024 * 1024) { error = failure('build-output-limit', 'C toolchain output exceeded 2 MiB', {command: record}); kill(); }
            else if (stream === 'stdout') stdout += bytes; else stderr += bytes;
        };
        child.stdout.on('data', collect('stdout')); child.stderr.on('data', collect('stderr'));
        child.once('error', cause => { error = failure(cause.name === 'AbortError' ? 'build-cancelled' : 'toolchain-unavailable',
            command + ': ' + cause.message, {command: record}); });
        child.once('close', (exitCode, signal) => {
            clearTimeout(timer);
            if (error) reject(Object.assign(error, {stdout, stderr}));
            else if (exitCode !== 0 || signal) reject(failure('build-failed',
                command + ' failed (' + (signal || exitCode) + '): ' + stderr.trim(), {command: record, stdout, stderr, exitCode, signal}));
            else resolve({stdout, stderr});
        });
    });
}

const kim1LoadAddress = 0x2000;
const kim1ImageEnd = 0x3c00;

function encodeKim1Hex(bytes) {
    const records = [];
    for (let offset = 0; offset < bytes.length; offset += 16) {
        const address = kim1LoadAddress + offset;
        const payload = bytes.subarray(offset, offset + 16);
        const record = Buffer.concat([Buffer.from([payload.length, address >>> 8, address & 255, 0]), payload]);
        const sum = record.reduce((total, byte) => total + byte, 0);
        records.push(':' + record.toString('hex') + ((-sum) & 255).toString(16).padStart(2, '0'));
    }
    records.push(':00000001ff');
    return records.join('\n').toUpperCase() + '\n';
}

export function decodeIntelHex(text, {minimum = 0, maximum = 0x10000, allowExtended = true} = {}) {
    const memory = new Map();
    let upper = 0, ended = false;
    for (const line of text.trim().split(/\r?\n/)) {
        assert.ok(!ended && /^:[0-9a-f]+$/i.test(line), 'Invalid Intel HEX record');
        const data = Buffer.from(line.slice(1), 'hex'), count = data[0];
        assert.equal(data.length, count + 5, 'Invalid Intel HEX record length');
        assert.equal([...data].reduce((sum, value) => sum + value, 0) & 255, 0, 'Intel HEX checksum mismatch');
        const address = data.readUInt16BE(1), type = data[3];
        assert.ok(allowExtended || type === 0 || type === 1, 'Expected only Intel HEX data and EOF records');
        if (type === 0) {
            for (let i = 0; i < count; i++) {
                const location = upper + address + i;
                assert.ok(location >= minimum && location < maximum, 'Intel HEX address outside target memory');
                assert.ok(!memory.has(location), 'Overlapping Intel HEX records');
                memory.set(location, data[4 + i]);
            }
        } else if (type === 1) {
            assert.equal(count, 0); assert.equal(address, 0); ended = true;
        } else if (type === 2 || type === 4) {
            assert.equal(count, 2); assert.equal(address, 0);
            upper = data.readUInt16BE(4) * (type === 2 ? 16 : 65536);
        } else if (type === 3 || type === 5) assert.equal(count, 4);
        else throw new Error('Unsupported Intel HEX record type ' + type);
    }
    assert.ok(ended && memory.size, 'Intel HEX requires data and a terminator');
    return memory;
}

/** Readable EM exported by ACK's C frontend: the first statement declares the model. */
export function validateExportedEm(bytes, {word = 4, pointer = 4} = {}) {
    const text = Buffer.from(bytes).toString('latin1');
    const first = text.split('\n').find(line => line.trim() && !line.trim().startsWith('#'));
    const match = first && first.match(/^\s*mes\s+2\s*,\s*(\d+)\s*,\s*(\d+)\s*$/);
    assert.ok(match, 'Exported EM must start with mes 2,<word>,<pointer>');
    assert.deepEqual([Number(match[1]), Number(match[2])], [word, pointer], 'Exported EM has the wrong word/pointer model');
    assert.match(text, /^ exp \$main$/m, 'Exported EM must export $main');
    return {format: 'em-text', bytes: bytes.length, sha256: digest(bytes), emModel: 'em' + word + pointer};
}

// Original structural reader for the pinned ACK load-file v3 contract
// (13eee468: util/ass/assrl.c, util/int/read.c and util/int/proctab.c).
// This validates encoded sections and their sizes, not executable opcodes or
// runtime behavior; those require the independent em_int execution gate.
// The first eight header fields are always 16-bit; the second eight, data
// repetition counts and both procedure-table fields are pointer-sized, while
// uninitialized and word initializers are word-sized. em_int's data address
// limit is the signed 32-bit range for 4-byte pointers and 0xfffd (the last
// word-aligned 16-bit address) for 2-byte pointers.
const EM_LOAD_MODELS = Object.freeze({
    'em-load': Object.freeze({emModel: 'em44', label: 'EM44', word: 4, pointer: 4, addressLimit: 0x7fffffff}),
    'em22-load': Object.freeze({emModel: 'em22', label: 'EM22', word: 2, pointer: 2, addressLimit: 0xfffe})
});

function validateEmImage(bytes, {emModel, label, word, pointer, addressLimit}) {
    const headerBytes = 16 + 8 * pointer;
    const readPointer = offset => pointer === 2 ? bytes.readUInt16LE(offset) : bytes.readUInt32LE(offset);
    assert.ok(bytes.length >= headerBytes, label + ' image has a truncated load-file header');
    assert.equal(bytes.readUInt16LE(0), 0x0ead, label + ' image lacks the EM load-file magic');
    const flags = bytes.readUInt16LE(2);
    assert.equal(flags & ~0x3f, 0, label + ' image has unsupported header flags');
    assert.equal(bytes.readUInt16LE(4), 0, label + ' image contains unresolved references');
    assert.equal(bytes.readUInt16LE(6), 3, label + ' image has an unsupported load-file version');
    assert.equal(bytes.readUInt16LE(8), word, label + ' image must use ' + word + '-byte words');
    assert.equal(bytes.readUInt16LE(10), pointer, label + ' image must use ' + pointer + '-byte pointers');
    for (const offset of [12, 14]) assert.equal(bytes.readUInt16LE(offset), 0, label + ' image has nonzero reserved header fields');
    for (const field of [6, 7]) assert.equal(readPointer(16 + field * pointer), 0, label + ' image has nonzero reserved model fields');
    const field = index => readPointer(16 + index * pointer);
    const textBytes = field(0), dataDescriptors = field(1), procedures = field(2), entryProcedure = field(3);
    const sourceLines = field(4), dataBytes = field(5), entryBytes = 2 * pointer;
    assert.ok(textBytes > 0 && textBytes % word === 0 && textBytes <= bytes.length - headerBytes,
        label + ' image has invalid or truncated text');
    assert.ok(dataBytes <= addressLimit, label + ' data exceeds the interpreter address space');
    assert.ok(procedures > 0 && procedures <= Math.floor((bytes.length - headerBytes - textBytes) / entryBytes),
        label + ' image has an invalid or truncated procedure table');
    assert.ok(entryProcedure < procedures, label + ' image has an invalid entry procedure');
    const tableOffset = bytes.length - procedures * entryBytes;
    assert.ok(dataDescriptors <= Math.floor((tableOffset - headerBytes - textBytes) / 2),
        label + ' image has truncated data descriptors');
    let cursor = headerBytes + textBytes, initialized = 0, previousSize = null;
    const need = length => assert.ok(length <= tableOffset - cursor, label + ' image has truncated data initializers');
    const extend = length => {
        assert.ok(length <= dataBytes - initialized, label + ' data initializers exceed the declared data size');
        initialized += length;
    };
    for (let index = 0; index < dataDescriptors; index++) {
        need(1);
        const type = bytes[cursor++];
        if (type === 0) {
            need(pointer);
            const count = readPointer(cursor); cursor += pointer;
            assert.notEqual(previousSize, null, label + ' repetition requires a preceding non-repetition initializer');
            // Bound before multiplication: an untrusted count must never
            // expand data or overflow JavaScript's exact integer range.
            assert.ok(previousSize === 0 || count <= Math.floor((dataBytes - initialized) / previousSize),
                label + ' repeated data exceeds the declared data size');
            extend(count * previousSize);
            previousSize = null;
            continue;
        }
        need(1);
        const count = bytes[cursor++];
        let payload = 0, size = 0;
        if (type === 1) size = count * word;
        else if (type === 2) payload = size = count;
        else if (type === 3) payload = size = count * word;
        else if (type === 4 || type === 5) payload = size = count * pointer;
        else if (type === 6 || type === 7) {
            assert.ok([1, 2, 4].includes(count), label + ' integer initializer has an unsupported width');
            payload = size = count;
        } else if (type === 8) {
            assert.ok(count === 4 || count === 8, label + ' float initializer has an unsupported width');
            const end = bytes.indexOf(0, cursor);
            assert.ok(end >= cursor && end < tableOffset && end - cursor < 128,
                label + ' float initializer is unterminated or too long');
            payload = end - cursor + 1; size = count;
        } else assert.fail(label + ' image has an unknown data initializer type');
        need(payload); cursor += payload;
        extend(size); previousSize = size;
    }
    assert.equal(initialized, dataBytes, label + ' initialized data disagrees with the declared data size');
    assert.equal(cursor, tableOffset, label + ' image has trailing data or an inconsistent section length');
    for (let index = 0; index < procedures; index++) {
        const locals = readPointer(cursor), address = readPointer(cursor + pointer);
        assert.ok(locals <= addressLimit, label + ' procedure locals exceed the interpreter address space');
        assert.ok(address < textBytes, label + ' procedure entry is outside the text section');
        cursor += entryBytes;
    }
    return {emModel, emVersion: 3, wordBytes: word, pointerBytes: pointer,
        flags, textBytes, dataBytes, dataDescriptors, procedures, entryProcedure, sourceLines};
}

export function validateCompactArtifact(targetName, bytes) {
    const target = resolveCompactCompilerTarget(targetName);
    assert.ok(bytes.length > 0, 'Toolchain produced an empty artifact');
    const info = {format: target.format, bytes: bytes.length, sha256: digest(bytes)};
    if (target.format === 'kim1-ihex') {
        const memory = decodeIntelHex(bytes.toString('ascii'), {
            minimum: kim1LoadAddress, maximum: kim1ImageEnd, allowExtended: false
        });
        for (let address = kim1LoadAddress; address < kim1LoadAddress + memory.size; address++) {
            assert.ok(memory.has(address), 'KIM-1 image must be contiguous from $2000');
        }
        return {...info, loadAddress: kim1LoadAddress, executionAddress: kim1LoadAddress,
            imageBytes: memory.size, stackBytes: 1024};
    }
    if (target.format === 'ihex') {
        const memory = decodeIntelHex(bytes.toString('ascii'), {maximum: 8192});
        assert.ok(memory.has(0), '8051 firmware must include its reset vector');
        return {...info, flashBytes: memory.size, flashLimitBytes: 8192};
    }
    assert.notEqual(bytes.subarray(0, 4).toString('hex'), '7f454c46', 'A target OS image must not be an unconverted ELF');
    if (target.format === 'com') {
        assert.ok(bytes.length < 0xff00, 'CP/M COM image exceeds its address space');
        assert.notEqual(bytes.subarray(0, 2).toString(), 'MZ', 'CP/M expects a COM image, not DOS EXE');
        return {...info, loadAddress: 0x100};
    }
    if (target.format === 'mz') {
        return {...info, ...validateDosMz(bytes)};
    } else if (target.format === 'rom') {
        assert.equal(bytes.length, 32768, 'Eater ROM must cover $8000..$ffff');
        const resetVector = bytes.readUInt16LE(0x7ffc);
        assert.ok(resetVector >= 0x8000 && resetVector < 0xfffa, 'Eater reset vector points outside ROM code');
        return {...info, loadAddress: 0x8000, resetVector, stackBytes: 1024};
    } else if (target.format === 'spectrum-rom') {
        assert.equal(bytes.length, 0x4000, 'Spectrum ROM must cover $0000..$3fff');
        assert.equal(bytes[0], 0xc3, 'Spectrum ROM must jump from reset');
        const resetVector = bytes.readUInt16LE(1);
        assert.ok(resetVector >= 3 && resetVector < 0x4000, 'Spectrum reset jump points outside ROM');
        assert.notEqual(bytes[resetVector], 0xff, 'Spectrum reset jump points into ROM padding');
        return {...info, loadAddress: 0, resetVector, flashLimitBytes: 0x4000, stackBytes: 4096};
    } else if (target.format === 'bbc-tube') {
        assert.ok(bytes.length <= 0x6a00, 'BBC MOS image exceeds the configured load region');
        return {...info, loadAddress: 0x0e00, executionAddress: 0x0e00, stackBytes: 2048};
    } else if (target.format === 'aout') {
        assert.ok(bytes.length >= 16 && [0x107, 0x108, 0x109].includes(bytes.readUInt16LE(0)), 'Invalid PDP-11 a.out header');
    } else if (target.format === 'tos' || target.format === 'cpm68k') {
        assert.ok(bytes.length >= 28 && bytes.readUInt16BE(0) === 0x601a, 'Invalid 68000 OS executable header');
        assert.ok(28 + bytes.readUInt32BE(2) + bytes.readUInt32BE(6) <= bytes.length, 'Truncated 68000 executable sections');
    } else if (target.format === 'fuzix') {
        assert.ok(bytes.length >= 18 && bytes.readUInt16BE(0) === 0x80a8 && bytes[2] === 2, 'Invalid FUZIX 6800-family executable header');
        assert.equal(bytes[3], 3, 'FUZIX image must declare its 6303 instruction requirements');
        assert.equal(bytes[4], 1, 'FUZIX image must load at $0100');
        const textBytes = bytes.readUInt16BE(6), dataBytes = bytes.readUInt16BE(8), bssBytes = bytes.readUInt16BE(10);
        assert.equal(textBytes + dataBytes, bytes.length, 'FUZIX section sizes disagree with the file');
        assert.ok(bytes[12] >= 18 && bytes[12] < textBytes, 'FUZIX entry offset outside text');
        assert.ok(0x100 + textBytes + dataBytes + bssBytes <= 0xf000, 'FUZIX image leaves no stack/kernel space');
        return {...info, loadAddress: 0x100, executionAddress: 0x100 + bytes[12], textBytes, dataBytes, bssBytes};
    } else if (Object.hasOwn(EM_LOAD_MODELS, target.format)) {
        return {...info, ...validateEmImage(bytes, EM_LOAD_MODELS[target.format])};
    } else if (target.format === 'bk-load-image') {
        assert.ok(bytes.length >= 6 && bytes.readUInt16LE(2) === bytes.length - 4, 'Invalid BK load-image length');
    }
    return info;
}

async function protectSource(source, output) {
    assert.notEqual(path.resolve(source), path.resolve(output), 'Output must not overwrite its C source');
    try {
        const [input, destination] = await Promise.all([stat(source), stat(output)]);
        assert.ok(input.dev !== destination.dev || input.ino !== destination.ino, 'Output aliases its C source');
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    try { assert.notEqual(await realpath(source), await realpath(output), 'Output aliases its C source'); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
}

async function outputState(file) {
    try {
        const current = await lstat(file);
        assert.ok(current.isFile(), 'Compact output must be a regular file: ' + file);
        return current;
    } catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}

// Two pathnames cannot be replaced by one filesystem rename. Stage both files
// first, keep the exact originals until both replacements succeed, and restore
// them on a publication failure. Publish the primary image last. This is a
// rollback transaction, not a crash-safe or concurrent-writer filesystem lock.
async function publishCompanions(published, signal) {
    const records = published.map(([source, destination]) => ({source, destination,
        staged: destination + '.' + randomUUID() + '.tmp', backup: destination + '.' + randomUUID() + '.bak'}));
    const cancelled = () => {
        if (signal?.aborted) throw failure('build-cancelled', 'Build cancelled before output publication completed');
    };
    try {
        for (const item of records) {
            cancelled();
            item.original = await outputState(item.destination);
            await copyFile(item.source, item.staged);
            if (item.original) await chmod(item.staged, item.original.mode & 0o777);
        }
        for (const item of [...records.slice(1), records[0]]) {
            cancelled();
            // Repeat the type check after staging and before changing outputs.
            await outputState(item.destination);
            if (item.original) {
                await rename(item.destination, item.backup);
                item.backedUp = true;
            }
            await rename(item.staged, item.destination);
            item.published = true;
        }
        cancelled();
    } catch (error) {
        const rollbackErrors = [];
        for (const item of [...records].reverse()) {
            try {
                if (item.backedUp) {
                    await rename(item.backup, item.destination);
                    item.backedUp = false;
                } else if (item.published) await rm(item.destination);
            } catch (cause) { rollbackErrors.push({path: item.destination, backup: item.backup, message: cause.message}); }
        }
        if (rollbackErrors.length) throw failure('output-rollback-failed',
            'Output publication failed and some originals could not be restored; backup files were retained',
            {cause: error, rollbackErrors});
        throw error;
    } finally {
        for (const item of records) await rm(item.staged, {force: true}).catch(() => {});
    }
    // Cleanup failure does not turn a successfully committed pair into a failed
    // build. Retain the backup and report its path for explicit later cleanup.
    const retainedBackups = [];
    for (const item of records) if (item.backedUp) {
        try { await rm(item.backup); }
        catch { retainedBackups.push(item.backup); }
    }
    return retainedBackups;
}

export async function buildCompactC({sourcePath, target: name, output, cc, buildDirectory, ackRoot, ackEmPackage,
    timeoutMs = 120000, signal, assembler} = {}) {
    const target = resolveCompactCompilerTarget(typeof name === 'string' ? name : name?.id);
    if (ackEmPackage !== undefined && (!['em44', 'em22'].includes(target.id) || !ackEmPackage || cc !== undefined))
        throw new TypeError('ackEmPackage requires an em44 or em22 build with a package directory and no cc override');
    if (['amigacpm', 'ataritos', 'bk10dx'].includes(target.id)) {
        const {buildLegacyC} = await import('./compiler-legacy-targets.mjs');
        return buildLegacyC({sourcePath, target: target.id, output, cc, buildDirectory, ackRoot, timeoutMs, signal});
    }
    assert.ok(Number.isSafeInteger(timeoutMs) && timeoutMs > 0 && timeoutMs <= 3600000, 'Invalid build timeout');
    const source = path.resolve(sourcePath), destination = path.resolve(output);
    await protectSource(source, destination);
    assert.ok(destination.endsWith(target.extension), target.id + ' output must use ' + target.extension);
    if (target.toolchain === 'ack-em') {
        const companion = destination.slice(0, -target.extension.length) + '.e';
        await protectSource(source, companion);
        await outputState(destination); await outputState(companion);
    }
    await mkdir(path.dirname(destination), {recursive: true});
    const parent = buildDirectory ? path.resolve(buildDirectory) : path.dirname(destination);
    await mkdir(parent, {recursive: true});
    const work = await mkdtemp(path.join(parent, '.crispbasic-compact-'));
    const commands = [], companions = [], options = {cwd: work, timeoutMs, signal};
    const cfile = path.join(work, 'program.c'), binary = path.join(work, 'program' + target.extension);
    let provider;
    cc = executable(cc);
    try {
        await copyFile(source, cfile);
        if (target.id === 'stc89c52rc') {
            await run(cc || executable(process.env.SDCC) || 'sdcc', ['-mmcs51', '--model-large', '--std-c89',
                '--opt-code-size', '--xram-loc', '8', '--xram-size', '248', '--iram-size', '256',
                '--code-size', '8192', '--stack-size', '128', cfile, '-o', binary], options, commands);
        } else if (target.id === 'cpmz80') {
            const compiler = cc || executable(process.env.SDCC) || 'sdcc';
            const as = executable(assembler || process.env.SDASZ80) ||
                (/[\\/]/.test(compiler) ? path.join(path.dirname(compiler), 'sdasz80') : 'sdasz80');
            const startup = path.join(work, 'crt0.s');
            await copyFile(path.join(support, 'cpm-z80-crt0.s'), startup);
            await run(as, ['-plosgff', '-o', 'crt0.rel', 'crt0.s'], options, commands);
            const ihex = path.join(work, 'program.ihx');
            const flags = ['-mz80', '--std-c89', '--opt-code-size', '--no-std-crt0',
                '--code-loc', '0x110', '--data-loc', '0x8000'];
            await run(compiler, [...flags, 'crt0.rel', cfile, '-o', ihex], options, commands);
            // SDCC otherwise places library HOME code after fixed-address DATA.
            // Read the real linker sizes, then place HOME directly after CODE.
            const map = await readFile(path.join(work, 'program.map'), 'utf8');
            const codeSize = map.match(/^\s*([0-9a-f]+)\s+l__CODE\s*$/mi);
            assert.ok(codeSize, 'SDCC map lacks its CODE size');
            const homeAddress = 0x110 + Number.parseInt(codeSize[1], 16);
            const sizes = Object.fromEntries([...map.matchAll(/^\s*([0-9a-f]+)\s+l__([A-Z]+)\s*$/gmi)]
                .map(match => [match[2], Number.parseInt(match[1], 16)]));
            assert.ok((sizes.DATA || 0) + (sizes.INITIALIZED || 0) + (sizes.BSS || 0) <= 0x4000,
                'CP/M static storage exceeds the $8000..$bfff region');
            await run(compiler, [...flags, '-Wl-b_HOME=0x' + homeAddress.toString(16),
                'crt0.rel', cfile, '-o', ihex], options, commands);
            const memory = decodeIntelHex(await readFile(ihex, 'ascii'), {minimum: 0x100, maximum: 0x8000});
            assert.ok(memory.has(0x100), 'CP/M image lacks its entry at 0100h');
            const image = Buffer.alloc(Math.max(...memory.keys()) - 0x100 + 1);
            for (const [location, value] of memory) image[location - 0x100] = value;
            await writeFile(binary, image);
        } else if (target.id === 'zx-spectrum-rom') {
            const ihex = path.join(work, 'program.ihx');
            await run(cc || executable(process.env.SDCC) || 'sdcc', ['-mz80', '--std-c89',
                '--opt-code-size', '--code-loc', '0x0200', '--data-loc', '0x8000', cfile, '-o', ihex],
                options, commands);
            const map = await readFile(path.join(work, 'program.map'), 'utf8');
            const sizes = Object.fromEntries([...map.matchAll(/^\s*([0-9a-f]+)\s+l__([A-Z]+)\s*$/gmi)]
                .map(match => [match[2], Number.parseInt(match[1], 16)]));
            assert.ok(Number.isInteger(sizes.DATA) && sizes.DATA + (sizes.INITIALIZED || 0) +
                (sizes.BSS || 0) <= 0x7000, 'Spectrum static storage must fit in $8000..$efff');
            const memory = decodeIntelHex(await readFile(ihex, 'ascii'), {maximum: 0x4000});
            assert.ok(memory.has(0), 'Spectrum ROM lacks its reset instruction');
            const image = Buffer.alloc(0x4000, 0xff);
            for (const [location, value] of memory) image[location] = value;
            await writeFile(binary, image);
        } else if (target.id === 'eater6502') {
            const compiler = cc || executable(process.env.CL65) || 'cl65';
            const startup = path.join(work, 'crt0.s');
            await copyFile(path.join(support, 'eater6502-crt0.s'), startup);
            await run(compiler, [...await cc65Paths(compiler), '-t', 'none', '--cpu', '65c02', '-O',
                '-C', path.join(support, 'eater6502.cfg'), startup,
                cfile, '-o', binary], options, commands);
        } else if (target.id === 'kim1') {
            const compiler = cc || executable(process.env.CL65) || 'cl65';
            const startup = path.join(work, 'crt0.s');
            const rawImage = path.join(work, 'kim1.bin');
            await copyFile(path.join(support, 'kim1-crt0.s'), startup);
            await run(compiler, [...await cc65Paths(compiler), '-t', 'none', '--cpu', '6502', '-O',
                '-C', path.join(support, 'kim1.cfg'), startup, cfile, '-o', rawImage], options, commands);
            await writeFile(binary, encodeKim1Hex(await readFile(rawImage)));
        } else if (['bbct', 'bbctiny', 'bbct6502'].includes(target.id)) {
            const compiler = cc || executable(process.env.CL65) || 'cl65';
            const startup = path.join(work, 'crt0.s');
            await copyFile(path.join(support, 'bbc-mos-crt0.s'), startup);
            await run(compiler, [...await cc65Paths(compiler), '-t', 'none', '--cpu',
                target.id === 'bbct6502' ? '6502' : '65c02', '-O', '-C',
                path.join(support, 'bbc-mos.cfg'), startup, cfile, '-o', binary], options, commands);
        } else if (target.id === 'msdos') {
            const linked = path.join(work, 'program.out');
            await run(cc || executable(process.env.ACK) || 'ack', ['-mmsdos86', '-ansi', '-O',
                '-c.out', cfile, '-o', linked], options, commands);
            await writeFile(binary, packDosAckOut(await readFile(linked)).bytes);
        } else if (['cpm8080', 'unixv7'].includes(target.id)) {
            const platform = {cpm8080: 'cpm', unixv7: 'pdpv7'}[target.id];
            await run(cc || executable(process.env.ACK) || 'ack', ['-m' + platform, '-ansi', '-O',
                cfile, '-o', binary], options, commands);
        } else if (target.id === 'em44' || target.id === 'em22') {
            // Export readable EM first, then link that exported module as external EM
            // with an explicitly selected C runtime (ACK doc/EXTERNAL-EM.md).
            // em22 has 2-byte words and pointers (16-bit int, 32-bit long).
            let ack = cc || executable(process.env.ACK_EM) || executable(process.env.ACK) || 'ack';
            const exported = path.join(work, 'program.e'), model = '-m' + target.id;
            const size = target.id === 'em22' ? 2 : 4;
            if (ackEmPackage !== undefined) {
                const {verifyEm44Package, verifyEm22Package} = await import('./ack-em44-package.mjs');
                const verify = target.id === 'em22' ? verifyEm22Package : verifyEm44Package;
                const verified = await verify(ackEmPackage);
                ack = verified.driver;
                // ACK splits the descriptor's include and library paths at spaces.
                // Its private working directory gives the verified root a stable, space-free name.
                await symlink(verified.root, path.join(work, 'ack-sdk'), 'dir');
                options.env = {ACKDIR: './ack-sdk', TMPDIR: '.'};
                provider = {manifestSha256: verified.manifestSha256};
            }
            // The input spelling appears in the exported EM's source records.
            const sourceArgument = provider ? 'program.c' : cfile;
            await run(ack, [model, '-ansi', '-O', '-c.e', sourceArgument, '-o', exported], options, commands);
            companions.push([exported, '.e', validateExportedEm(await readFile(exported), {word: size, pointer: size})]);
            await run(ack, [model, '-.c', exported, '-o', binary], options, commands);
        } else if (target.id === 'fuzix6303') {
            const startup = path.join(work, 'crt0.s');
            await copyFile(path.join(support, 'fuzix6303-crt0.s'), startup);
            const raw = path.join(work, 'program.raw');
            await run(cc || executable(process.env.FUZIX_CC) || 'fcc',
                ['-m6303', '-s', '-tnone', '-Os', '-M', '-I' + path.join(support, 'fcc-include'),
                    startup, cfile, '-o', raw], options, commands);
            // FCC's absolute linker emits a memory image including page zero.
            // FUZIX loads the file at $0100; its text includes FCC's literal area.
            const image = (await readFile(raw)).subarray(0x100);
            assert.ok(image.length >= 18 && image.readUInt16BE(0) === 0x80a8, 'FCC image lacks the FUZIX header at $0100');
            const map = await readFile(raw + '.map', 'utf8');
            const address = symbol => {
                const match = map.match(new RegExp('^([0-9a-f]+) [A-Z] ' + symbol + '$', 'mi'));
                assert.ok(match, 'FCC linker map lacks ' + symbol);
                return Number.parseInt(match[1], 16);
            };
            assert.equal(address('__code'), 0x100, 'FCC code load address changed');
            assert.equal(address('__bss'), 0x100 + image.length, 'FCC image and BSS addresses disagree');
            image.writeUInt16BE(address('__data') - 0x100, 6);
            await writeFile(binary, image);
        } else {
            throw failure('toolchain-unavailable', 'No direct C toolchain recipe exists for ' + target.id);
        }
        const bytes = await readFile(binary), resources = validateCompactArtifact(target.id, bytes);
        const published = [[binary, destination, resources],
            ...companions.map(([file, extension, info]) => [file, destination.slice(0, -target.extension.length) + extension, info])];
        for (const [, file] of published.slice(1)) await protectSource(source, file);
        let retainedBackups = [];
        if (companions.length) retainedBackups = await publishCompanions(published, signal);
        else {
            const temporary = destination + '.' + randomUUID() + '.tmp';
            try { await copyFile(binary, temporary); await rename(temporary, destination); }
            finally { await rm(temporary, {force: true}); }
        }
        return {schemaVersion: 1, status: 'built', target: target.id, backend: 'crispbasic-c89',
            numericProfile: 'portable-integer', toolchain: target.toolchain,
            ...(provider ? {provider} : {}),
            artifacts: published.map(([, file, info]) => ({path: file, ...info})), commands,
            ...(retainedBackups.length ? {retainedOutputBackups: retainedBackups} : {}),
            ...(buildDirectory ? {buildDirectory: work} : {}),
            validation: {status: 'build-only', simulator: 'not-run', hardware: 'not-run'}};
    } finally { if (!buildDirectory) await rm(work, {recursive: true, force: true}); }
}

export const buildCompactCompiledC = buildCompactC;
