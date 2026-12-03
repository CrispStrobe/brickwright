// SPDX-License-Identifier: BSD-3-Clause
// Direct C toolchains for CrispBASIC's independent, bounded C89 profile.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash, randomUUID} from 'node:crypto';
import {copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, stat, writeFile} from 'node:fs/promises';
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
        try { child = spawn(command, args, {cwd: options.cwd, shell: false, signal: options.signal,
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

export function decodeIntelHex(text, {minimum = 0, maximum = 0x10000} = {}) {
    const memory = new Map();
    let upper = 0, ended = false;
    for (const line of text.trim().split(/\r?\n/)) {
        assert.ok(!ended && /^:[0-9a-f]+$/i.test(line), 'Invalid Intel HEX record');
        const data = Buffer.from(line.slice(1), 'hex'), count = data[0];
        assert.equal(data.length, count + 5, 'Invalid Intel HEX record length');
        assert.equal([...data].reduce((sum, value) => sum + value, 0) & 255, 0, 'Intel HEX checksum mismatch');
        const address = data.readUInt16BE(1), type = data[3];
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

export function validateCompactArtifact(targetName, bytes) {
    const target = resolveCompactCompilerTarget(targetName);
    assert.ok(bytes.length > 0, 'Toolchain produced an empty artifact');
    const info = {format: target.format, bytes: bytes.length, sha256: digest(bytes)};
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
    } else if (target.format === 'em-load') {
        // ACK em_ass load image: magic 0x0EAD, then version, word and pointer sizes.
        assert.ok(bytes.length >= 12 && bytes.readUInt16LE(0) === 0x0ead, 'EM44 image lacks the EM load-file magic');
        assert.equal(bytes.readUInt16LE(8), 4, 'EM44 image must use 4-byte words');
        assert.equal(bytes.readUInt16LE(10), 4, 'EM44 image must use 4-byte pointers');
        return {...info, emModel: 'em44', wordBytes: 4, pointerBytes: 4};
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

export async function buildCompactC({sourcePath, target: name, output, cc, buildDirectory, ackRoot,
    timeoutMs = 120000, signal, assembler} = {}) {
    const target = resolveCompactCompilerTarget(typeof name === 'string' ? name : name?.id);
    if (['amigacpm', 'ataritos', 'bk10dx'].includes(target.id)) {
        const {buildLegacyC} = await import('./compiler-legacy-targets.mjs');
        return buildLegacyC({sourcePath, target: target.id, output, cc, buildDirectory, ackRoot, timeoutMs, signal});
    }
    assert.ok(Number.isSafeInteger(timeoutMs) && timeoutMs > 0 && timeoutMs <= 3600000, 'Invalid build timeout');
    const source = path.resolve(sourcePath), destination = path.resolve(output);
    await protectSource(source, destination);
    assert.ok(destination.endsWith(target.extension), target.id + ' output must use ' + target.extension);
    await mkdir(path.dirname(destination), {recursive: true});
    const parent = buildDirectory ? path.resolve(buildDirectory) : path.dirname(destination);
    await mkdir(parent, {recursive: true});
    const work = await mkdtemp(path.join(parent, '.crispbasic-compact-'));
    const commands = [], companions = [], options = {cwd: work, timeoutMs, signal};
    const cfile = path.join(work, 'program.c'), binary = path.join(work, 'program' + target.extension);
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
        } else if (target.id === 'eater6502') {
            const compiler = cc || executable(process.env.CL65) || 'cl65';
            const startup = path.join(work, 'crt0.s');
            await copyFile(path.join(support, 'eater6502-crt0.s'), startup);
            await run(compiler, [...await cc65Paths(compiler), '-t', 'none', '--cpu', '65c02', '-O',
                '-C', path.join(support, 'eater6502.cfg'), startup,
                cfile, '-o', binary], options, commands);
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
        } else if (target.id === 'em44') {
            // Export readable EM first, then link that exported module as external EM
            // with an explicitly selected C runtime (ACK doc/EXTERNAL-EM.md).
            const ack = cc || executable(process.env.ACK_EM) || executable(process.env.ACK) || 'ack';
            const exported = path.join(work, 'program.e');
            await run(ack, ['-mem44', '-ansi', '-O', '-c.e', cfile, '-o', exported], options, commands);
            companions.push([exported, '.e', validateExportedEm(await readFile(exported))]);
            await run(ack, ['-mem44', '-.c', exported, '-o', binary], options, commands);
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
        for (const [file, target_path] of published) {
            const temporary = target_path + '.' + randomUUID() + '.tmp';
            try { await copyFile(file, temporary); await rename(temporary, target_path); }
            finally { await rm(temporary, {force: true}); }
        }
        return {schemaVersion: 1, status: 'built', target: target.id, backend: 'crispbasic-c89',
            numericProfile: 'portable-integer', toolchain: target.toolchain,
            artifacts: published.map(([, file, info]) => ({path: file, ...info})), commands,
            ...(buildDirectory ? {buildDirectory: work} : {}),
            validation: {status: 'build-only', simulator: 'not-run', hardware: 'not-run'}};
    } finally { if (!buildDirectory) await rm(work, {recursive: true, force: true}); }
}

export const buildCompactCompiledC = buildCompactC;
