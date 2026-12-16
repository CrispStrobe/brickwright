// SPDX-License-Identifier: BSD-3-Clause
// Real AVR and standalone WASI builds; no host-executable fallback.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, mkdtemp, readFile, realpath, rename, rm, stat} from 'node:fs/promises';
import path from 'node:path';
import {isEmscriptenCommand, resolveNativeTool, resolveToolCommand} from './toolchain-command.mjs';

import {listExtendedCompilerTargets, resolveExtendedCompilerTarget} from './compiler-target-catalog.mjs';
import {guestImportArity} from './assembler/guest.mjs';
import {inspectCompiledWasmDeclarations} from './compiled-wasm.mjs';
export {listExtendedCompilerTargets, resolveExtendedCompilerTarget};

class ExtendedBuildError extends Error {
    constructor(code, message, details = {}) { super(message); this.name = 'CompilerBuildError'; this.code = code; Object.assign(this, details); }
}

async function linkerPath(value, BuildError) {
    if (!value) return null;
    try { return resolveNativeTool(value); }
    catch (error) { throw new BuildError('toolchain-unavailable', error.message); }
}
const companion = output => path.join(path.dirname(output), `${path.parse(output).name}.elf`);

async function runTool(executable, args, {cwd, timeoutMs, signal}, commands, BuildError) {
    if (typeof executable !== 'string' || !executable || executable.includes('\0')) throw new TypeError('Compiler executable must be a nonempty executable name or path');
    let command;
    try { command = resolveToolCommand(executable, args); }
    catch (error) { throw new BuildError('toolchain-unavailable', error.message); }
    commands.push(command);
    return new Promise((resolve, reject) => {
        let done = false, stdout = '', stderr = '', bytes = 0, timer;
        const finish = (error, result) => {
            if (done) return;
            done = true; clearTimeout(timer);
            error ? reject(error) : resolve(result);
        };
        let child;
        const processGroup = process.platform !== 'win32';
        try {
            child = spawn(command.executable, command.args, {
                cwd, stdio: ['ignore', 'pipe', 'pipe'], signal, shell: false, detached: processGroup
            });
        } catch (error) { finish(new BuildError('toolchain-unavailable', `${executable}: ${error.message}`, {command})); return; }
        const stopTool = () => {
            // Clang and the linker inherit the driver's process group.
            if (processGroup && child.pid) {
                try { process.kill(-child.pid, 'SIGKILL'); return; }
                catch (error) { if (error.code === 'ESRCH') return; }
            }
            child.kill('SIGKILL');
        };
        timer = setTimeout(() => {
            stopTool();
            finish(new BuildError('build-timeout', `${executable} exceeded ${timeoutMs} ms`, {command, stdout, stderr}));
        }, timeoutMs);
        const collect = stream => chunk => {
            bytes += chunk.length;
            if (bytes > 1024 * 1024) {
                stopTool();
                finish(new BuildError('build-output-limit', 'C toolchain output exceeded 1 MiB', {command}));
            } else if (stream === 'stdout') stdout += chunk;
            else stderr += chunk;
        };
        child.stdout.on('data', collect('stdout')); child.stderr.on('data', collect('stderr'));
        child.once('error', error => {
            if (error.name === 'AbortError') stopTool();
            finish(new BuildError(error.name === 'AbortError' ? 'build-cancelled' : 'toolchain-unavailable',
                `${executable}: ${error.message}`, {command, stdout, stderr}));
        });
        child.once('close', (code, signal) => code === 0 ? finish(null, {stdout, stderr}) : finish(new BuildError('build-failed',
            `${executable} failed (${signal || code})${stderr ? `\n${stderr.trim()}` : ''}`, {command, stdout, stderr, exitCode: code})));
    });
}

async function canonicalPath(filename) {
    try { return await realpath(filename); }
    catch (error) {
        if (error.code !== 'ENOENT') throw error;
        const parent = path.dirname(filename);
        if (parent === filename) throw error;
        return path.join(await canonicalPath(parent), path.basename(filename));
    }
}

async function protectSource(source, destinations) {
    const sourceCanonical = await realpath(source), sourceStat = await stat(source);
    const seen = new Set();
    for (const destination of destinations) {
        const canonical = await canonicalPath(destination);
        let destinationStat;
        try { destinationStat = await stat(destination); } catch (error) { if (error.code !== 'ENOENT') throw error; }
        if (canonical === sourceCanonical || (destinationStat && destinationStat.dev === sourceStat.dev && destinationStat.ino === sourceStat.ino))
            throw new TypeError('Compiler artifacts must not replace their generated C input');
        if (seen.has(canonical)) throw new TypeError('Compiler artifact paths must be distinct');
        seen.add(canonical);
    }
}

async function publish(source, destination, format) {
    const bytes = await readFile(source);
    if (!bytes.length) throw new ExtendedBuildError('invalid-artifact', `Compiler produced an empty ${format} artifact`);
    const temporary = `${destination}.crispbasic-${process.pid}-${Math.random().toString(16).slice(2)}`;
    try { await copyFile(source, temporary); await rename(temporary, destination); }
    finally { await rm(temporary, {force: true}); }
    return {path: destination, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), format};
}

const wasiImports = new Set(['args_get', 'args_sizes_get', 'environ_get', 'environ_sizes_get', 'clock_time_get',
    'fd_close', 'fd_fdstat_get', 'fd_read', 'fd_seek', 'fd_write', 'proc_exit']);
const brickwrightImports = new Set(['pin_mode', 'digital_write', 'digital_read',
    'digital_toggle', 'delay', 'millis']);

/** Validate both the executable WebAssembly format and the declared host ABI. */
export function verifyCompiledWasm(bytes, target, memoryBytes = 16 * 1024 * 1024) {
    if (!['wasm32-wasi', 'wasm32-brickwright'].includes(target)) throw new TypeError('Unknown WebAssembly compiler target');
    const module = new WebAssembly.Module(bytes);
    const imports = WebAssembly.Module.imports(module);
    for (const item of imports) {
        const allowed = item.kind === 'function' &&
            (guestImportArity(item) !== undefined ||
             (item.module === 'wasi_snapshot_preview1' && wasiImports.has(item.name)) ||
             (target === 'wasm32-brickwright' && item.module === 'crispbasic' && brickwrightImports.has(item.name)) ||
             (item.module === 'crispbasic_debug' && ['write', 'read_command', 'probe'].includes(item.name)) ||
             (['crispbasic_graphics', 'crispbasic_file'].includes(item.module) && item.name === 'request'));
        if (!allowed) throw new Error(`Unsupported WebAssembly import ${item.module}.${item.name}`);
    }
    const exports = WebAssembly.Module.exports(module);
    if (!exports.some(item => item.name === '_start' && item.kind === 'function') || !exports.some(item => item.name === 'memory' && item.kind === 'memory'))
        throw new Error('WebAssembly command must export memory and _start');
    const view = Buffer.from(bytes);
    let cursor = 8, end = view.length;
    const u32 = () => {
        let value = 0;
        for (let shift = 0; shift <= 28; shift += 7) {
            if (cursor >= end) throw new Error('Truncated WebAssembly section');
            const byte = view[cursor++];
            if (shift === 28 && (byte & 0xf0)) throw new Error('Invalid WebAssembly integer');
            value += (byte & 127) * 2 ** shift;
            if (!(byte & 128)) return value;
        }
        throw new Error('Invalid WebAssembly integer');
    };
    let memoryFound = false;
    while (cursor < view.length) {
        end = view.length;
        const section = view[cursor++], size = u32();
        end = cursor + size;
        if (end > view.length) throw new Error('Truncated WebAssembly section');
        if (section === 5) {
            if (memoryFound || u32() !== 1 || u32() !== 1 || u32() !== memoryBytes / 65536 || u32() !== memoryBytes / 65536 || cursor !== end)
                throw new Error('WebAssembly memory must have the requested fixed minimum and maximum');
            memoryFound = true;
        }
        cursor = end;
    }
    if (!memoryFound) throw new Error('WebAssembly command must own its fixed linear memory');
    inspectCompiledWasmDeclarations(view, memoryBytes);
    return {imports, memoryBytes};
}

function verifyAvrElf(bytes, BuildError) {
    if (bytes.length < 52 || !bytes.subarray(0, 4).equals(Buffer.from([127, 69, 76, 70])) || bytes[4] !== 1 || bytes[5] !== 1 || bytes.readUInt16LE(18) !== 83)
        throw new BuildError('invalid-artifact', 'AVR compiler did not produce a little-endian AVR ELF');
}

function verifyIntelHex(bytes, BuildError) {
    const lines = bytes.toString('ascii').trim().split(/\r?\n/);
    let ended = false;
    for (const line of lines) {
        if (ended || !/^:[0-9A-Fa-f]+$/.test(line) || line.length < 11 || line.length % 2 !== 1)
            throw new BuildError('invalid-artifact', 'Invalid Intel HEX record');
        const record = Buffer.from(line.slice(1), 'hex');
        if (record.length !== record[0] + 5 || record.reduce((sum, value) => sum + value, 0) % 256)
            throw new BuildError('invalid-artifact', 'Invalid Intel HEX length or checksum');
        if (record[3] === 1) ended = record[0] === 0 && record[1] === 0 && record[2] === 0;
    }
    if (!ended) throw new BuildError('invalid-artifact', 'Intel HEX artifact has no final EOF record');
}

export async function buildExtendedCompiledC({sourcePath, target: targetName, output, cc, buildDirectory,
    timeoutMs = 120000, signal, objcopy = process.env.AVR_OBJCOPY || 'avr-objcopy', size = process.env.AVR_SIZE || 'avr-size',
    wasiSdkPath = process.env.WASI_SDK_PATH, wasiSysroot = process.env.WASI_SYSROOT, wasmLd = process.env.WASM_LD,
    memoryBytes = 16 * 1024 * 1024, stackBytes: requestedStack, debugLines = false} = {},
    {CompilerBuildError: BuildError = ExtendedBuildError} = {}) {
    const target = resolveExtendedCompilerTarget(targetName);
    if (!target) throw new TypeError(`Unknown extended compiler target ${JSON.stringify(targetName)}`);
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 3600000) throw new TypeError('Build timeout must be an integer from 1 to 3600000 ms');
    if (typeof sourcePath !== 'string' || !sourcePath || typeof output !== 'string' || !output) throw new TypeError('sourcePath and output are required file paths');
    const source = path.resolve(sourcePath), destination = path.resolve(output), wasm = target.format === 'wasm';
    if (!destination.endsWith(wasm ? '.wasm' : '.hex')) throw new TypeError(`${target.id} output must use the ${wasm ? '.wasm' : '.hex'} extension`);
    if (!(await stat(source)).isFile()) throw new TypeError('Generated C source must be a regular file');
    const destinations = wasm ? [destination] : [destination, companion(destination)];
    await protectSource(source, destinations);
    if (wasm && requestedStack !== undefined && (!Number.isSafeInteger(requestedStack) ||
        requestedStack < 1024 || requestedStack % 16 || requestedStack >= memoryBytes))
        throw new TypeError('WASM stack must be a positive multiple of 16, at least 1024 bytes and smaller than memory');
    if (wasm && (!Number.isSafeInteger(memoryBytes) || memoryBytes < 262144 || memoryBytes > 2147483648 || memoryBytes % 65536))
        throw new TypeError('WASM memory must be 256 KiB..2 GiB in 64 KiB pages');
    await mkdir(path.dirname(destination), {recursive: true});
    const stagingRoot = buildDirectory ? path.resolve(buildDirectory) : path.dirname(destination);
    await mkdir(stagingRoot, {recursive: true});
    // Always isolate intermediates, including when a caller retains a build directory.
    const work = await mkdtemp(path.join(stagingRoot, '.crispbasic-build-'));
    const commands = [], artifacts = [], runOptions = {cwd: work, timeoutMs, signal};
    const run = (executable, args) => runTool(executable, args, runOptions, commands, BuildError);
    let resources, abi;
    try {
        const stagedSource = path.join(work, 'program.c');
        await copyFile(source, stagedSource);
        if (!wasm) {
            try {
                // debugLines: a DWARF line table in the ELF (-g adds debug sections only; the HEX is unchanged).
                await run(cc || process.env.AVR_CC || 'avr-gcc', ['-std=c99', '-Os', '-mrelax', `-mmcu=${target.mcu}`, '-DF_CPU=16000000UL',
                    '-mdouble=64', '-mlong-double=64', '-ffunction-sections', '-fdata-sections', ...(debugLines ? ['-g'] : []), 'program.c',
                    '-Wl,--gc-sections', '-Wl,-u,vfprintf', '-lprintf_flt', '-lm', '-o', 'program.elf']);
            } catch (error) {
                if (/unrecognized.*m(?:long-)?double|unknown.*m(?:long-)?double/.test(error.stderr || ''))
                    throw new BuildError('toolchain-incompatible', `${target.id} requires AVR GCC and avr-libc with binary64 (-mdouble=64 -mlong-double=64) support`, {command: error.command, stderr: error.stderr});
                throw error;
            }
            verifyAvrElf(await readFile(path.join(work, 'program.elf')), BuildError);
            const report = await run(size, ['-A', 'program.elf']);
            const sections = Object.fromEntries([...report.stdout.matchAll(/^\s*(\.\S+)\s+(\d+)\s+/gm)].map(match => [match[1], Number(match[2])]));
            if (!Object.hasOwn(sections, '.text')) throw new BuildError('invalid-size-report', 'avr-size did not report an ELF .text section');
            resources = {flashBytes: sections['.text'] + (sections['.data'] || 0),
                staticRamBytes: (sections['.data'] || 0) + (sections['.bss'] || 0) + (sections['.noinit'] || 0),
                flashLimitBytes: target.flashLimitBytes, staticRamLimitBytes: target.staticRamLimitBytes,
                reservedStackBytes: target.reservedStackBytes, numericFormat: 'binary64'};
            if (resources.flashBytes > resources.flashLimitBytes || resources.staticRamBytes > resources.staticRamLimitBytes)
                throw new BuildError('board-capacity', `${target.id} image exceeds its flash/SRAM budget (${resources.flashBytes}/${resources.flashLimitBytes} flash, ${resources.staticRamBytes}/${resources.staticRamLimitBytes} static RAM bytes)`, {resources});
            await run(objcopy, ['-O', 'ihex', '-R', '.eeprom', 'program.elf', 'program.hex']);
            verifyIntelHex(await readFile(path.join(work, 'program.hex')), BuildError);
            artifacts.push(await publish(path.join(work, 'program.hex'), destination, 'ihex'), await publish(path.join(work, 'program.elf'), companion(destination), 'elf'));
        } else {
            const compiler = cc || process.env.WASI_CC || (wasiSdkPath && path.join(wasiSdkPath, 'bin', 'clang')) || process.env.EMCC || 'emcc';
            const emscripten = isEmscriptenCommand(compiler);
            // Nested string expressions in interactive programs such as TURTLE
            // can exhaust 64 KiB. Reserve space inside the existing memory budget.
            const generated = await readFile(stagedSource, 'utf8');
            const graphics = /^#define CB_GRAPHICS_HOST 1\r?$/m.test(generated);
            const stackBytes = requestedStack ?? (graphics && memoryBytes >= 16 * 1024 * 1024 ? 1024 * 1024 : 65536);
            const flags = ['-std=c99', '-Os', '-ffunction-sections', '-fdata-sections'];
            const traps = /^#define CB_HAS_ERROR_TRAPPING 1\r?$/m.test(generated);
            if (emscripten) {
                flags.push('-sSTANDALONE_WASM=1', '-sALLOW_MEMORY_GROWTH=0', '-sABORTING_MALLOC=0',
                    `-sINITIAL_MEMORY=${memoryBytes}`, `-sSTACK_SIZE=${stackBytes}`, '-sERROR_ON_UNDEFINED_SYMBOLS=0', '-sWARN_ON_UNDEFINED_SYMBOLS=0');
                // Standalone Wasm commands have no JavaScript wrappers for setjmp/longjmp.
                if (traps) {
                    flags.push('-fwasm-exceptions', '-sSUPPORT_LONGJMP=wasm');
                }
            } else flags.push('--target=wasm32-wasi',
                ...((wasiSysroot || wasiSdkPath) ? [`--sysroot=${path.resolve(wasiSysroot || path.join(wasiSdkPath, 'share', 'wasi-sysroot'))}`] : []),
                ...(wasmLd ? [`-fuse-ld=${await linkerPath(wasmLd, BuildError)}`] : []),
                '-Wl,--allow-undefined', '-Wl,--export-memory', `-Wl,--initial-memory=${memoryBytes}`, `-Wl,--max-memory=${memoryBytes}`, `-Wl,-z,stack-size=${stackBytes}`);
            // WASI SDK implements setjmp via WebAssembly exceptions in libsetjmp.
            // Ordinary programs must not acquire an exception or library dependency.
            if (traps && !emscripten) flags.push('-mllvm', '-wasm-enable-sjlj', '-mexception-handling');
            await run(compiler, [...flags, 'program.c', '-lm', ...(traps && !emscripten ? ['-lsetjmp'] : []),
                '-o', 'program.wasm']);
            try { abi = verifyCompiledWasm(await readFile(path.join(work, 'program.wasm')), target.id, memoryBytes); }
            catch (error) { throw new BuildError('invalid-artifact', error.message); }
            resources = {linearMemoryBytes: memoryBytes, stackBytes, memoryGrowth: false, numericFormat: 'binary64'};
            artifacts.push(await publish(path.join(work, 'program.wasm'), destination, 'wasm'));
        }
        return {schemaVersion: 1, target: target.id, backend: 'c99', toolchain: target.toolchain, artifacts, resources,
            ...(abi ? {abi} : {}), commands, ...(buildDirectory ? {buildDirectory: work} : {}),
            validation: {status: 'build-only', simulator: 'not-run', hardware: 'not-run'}};
    } finally { if (!buildDirectory) await rm(work, {recursive: true, force: true}); }
}
