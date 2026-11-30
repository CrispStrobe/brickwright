// SPDX-License-Identifier: BSD-3-Clause
// Direct C99 cross compilation. No other language compiler/runtime is used.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, mkdtemp, readFile, rename, rm, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const supportRoot = fileURLToPath(new URL('../compiler-platforms/', import.meta.url));
export const FREESTANDING_COMPILER_TARGETS = Object.freeze([
    {id: 'rp2040-sram', aliases: ['rp2040-sram-loader'], toolchain: 'arm-none-eabi-gcc', format: 'elf',
        machine: 40, endian: 1, origin: 0x20000000, memoryEnd: 0x20042000, stackBytes: 16384,
        flags: ['-mcpu=cortex-m0plus', '-mthumb', '-mfloat-abi=soft'], bareMetal: true},
    {id: 'riscv32', aliases: ['rv32', 'rv32imac'], toolchain: 'riscv64-unknown-elf-gcc', format: 'elf',
        machine: 243, endian: 1, origin: 0x1000, memoryEnd: 0x400000, stackBytes: 32768,
        flags: ['-march=rv32imac', '-mabi=ilp32', '-msmall-data-limit=0'], bareMetal: true},
    {id: 'lx386', aliases: ['linux-i386', 'linux-x86'], toolchain: 'i686-linux-gnu-gcc', format: 'elf',
        machine: 3, endian: 1, flags: ['-m32', '-march=i386'], bareMetal: false},
    {id: 'lxthumb2', aliases: ['linux-armv7', 'linux-armhf'], toolchain: 'arm-linux-gnueabihf-gcc', format: 'elf',
        machine: 40, endian: 1, flags: ['-march=armv7-a', '-mthumb', '-mfloat-abi=hard', '-mfpu=vfpv3-d16'], bareMetal: false},
    {id: 'lxppc', aliases: ['linux-ppc', 'linux-powerpc'], toolchain: 'powerpc-linux-gnu-gcc', format: 'elf',
        machine: 20, endian: 2, flags: ['-m32', '-mbig-endian'], bareMetal: false},
    {id: 'lx68k', aliases: ['linux-m68k'], toolchain: 'm68k-linux-gnu-gcc', format: 'elf',
        // Linux m68k libc uses FP0 for floating return values. A soft-float
        // caller silently misreads those returns even when linking succeeds.
        machine: 4, endian: 2, flags: ['-m68020', '-m68881'], bareMetal: false}
].map(target => Object.freeze({...target, numericProfile: 'binary64', extension: '.elf',
    artifactExtensions: Object.freeze(target.bareMetal ? ['.image.json', '.bin'] : ['.image.json']),
    aliases: Object.freeze(target.aliases), flags: Object.freeze(target.flags)})));

export function resolveFreestandingTarget(name) {
    if (typeof name !== 'string') return null;
    const normalized = name.toLowerCase();
    return FREESTANDING_COMPILER_TARGETS.find(target => target.id === normalized || target.aliases.includes(normalized)) || null;
}

export class FreestandingBuildError extends Error {
    constructor(code, message, details = {}) {
        super(message); this.name = 'CompilerBuildError'; this.code = code;
        Object.assign(this, details);
    }
}

function executablePath(name) { return name && /[\\/]/.test(name) ? path.resolve(name) : name; }

async function run(executable, args, {cwd, timeoutMs, signal}, commands) {
    const command = {executable, args: [...args]};
    commands.push(command);
    return new Promise((resolve, reject) => {
        const child = spawn(executable, args, {cwd, signal, shell: false, stdio: ['ignore', 'pipe', 'pipe']});
        let stdout = '', stderr = '', length = 0, settled = false;
        const finish = (error, result) => {
            if (settled) return;
            settled = true; clearTimeout(timer);
            error ? reject(error) : resolve(result);
        };
        const timer = setTimeout(() => {
            child.kill('SIGKILL');
            finish(new FreestandingBuildError('build-timeout', `${executable} exceeded ${timeoutMs} ms`, {command, stdout, stderr}));
        }, timeoutMs);
        const collect = which => chunk => {
            length += chunk.length;
            if (length > 1024 * 1024) {
                child.kill('SIGKILL');
                finish(new FreestandingBuildError('build-output-limit', 'Cross compiler output exceeded 1 MiB', {command}));
                return;
            }
            if (which === 'stdout') stdout += chunk; else stderr += chunk;
        };
        child.stdout.on('data', collect('stdout'));
        child.stderr.on('data', collect('stderr'));
        child.once('error', error => finish(new FreestandingBuildError(
            error.name === 'AbortError' ? 'build-cancelled' : 'toolchain-unavailable', `${executable}: ${error.message}`, {command})));
        child.once('close', (code, signalName) => {
            command.exitCode = code;
            if (code) finish(new FreestandingBuildError('build-failed',
                `${executable} failed (${signalName || code})${stderr ? `\n${stderr.trim()}` : ''}`, {command, stdout, stderr, exitCode: code}));
            else if (signalName) finish(new FreestandingBuildError('build-cancelled', `${executable} terminated by ${signalName}`, {command}));
            else finish(null, {stdout, stderr});
        });
    });
}

/** Validate architecture, real file-backed entry, load bounds and SRAM vectors.
 * A parsed ELF does not establish successful execution on a target CPU. */
export function inspectCompiledElf(bytes, targetOrName) {
    const target = typeof targetOrName === 'string' ? resolveFreestandingTarget(targetOrName) : targetOrName;
    if (!target) throw new TypeError('Unknown cross compiler target');
    const data = Buffer.from(bytes);
    const fail = message => { throw new FreestandingBuildError('invalid-artifact', `${target.id}: ${message}`); };
    if (data.length < 52 || !data.subarray(0, 4).equals(Buffer.from([0x7f, 69, 76, 70])) ||
        data[4] !== 1 || data[5] !== target.endian || data[6] !== 1) fail('expected target-endian ELF32');
    const u16 = offset => target.endian === 1 ? data.readUInt16LE(offset) : data.readUInt16BE(offset);
    const u32 = offset => target.endian === 1 ? data.readUInt32LE(offset) : data.readUInt32BE(offset);
    if (u16(16) !== 2 || u16(18) !== target.machine || u32(20) !== 1) fail('ELF is not an executable for the selected architecture');
    const entry = u32(24), headers = u32(28), elfFlags = u32(36), width = u16(42), count = u16(44);
    if (u16(40) !== 52 || width !== 32 || count < 1 || count > 128 || headers < 52 || headers + width * count > data.length)
        fail('invalid ELF program header bounds');
    if (target.id === 'riscv32' && (elfFlags & ~1)) fail('RV32IMAC requires the soft-float ILP32 ABI');
    if (target.id === 'rp2040-sram' && elfFlags !== 0x05000000 && elfFlags !== 0x05000200)
        fail('RP2040 SRAM requires soft-float ARM EABI5');
    if (target.id === 'lxthumb2' && !(elfFlags & 0x400)) fail('Linux ARMv7 requires the hard-float ARM EABI');
    const stackBottom = target.bareMetal ? target.memoryEnd - target.stackBytes : null;
    const staticEnd = target.id === 'rp2040-sram' ? stackBottom - 16 : stackBottom;
    const segments = [], occupied = [];
    let executableEntry = false;
    for (let index = 0; index < count; ++index) {
        const base = headers + index * width;
        if (u32(base) !== 1) continue;
        const offset = u32(base + 4), address = u32(base + 8), physical = u32(base + 12);
        const fileSize = u32(base + 16), memSize = u32(base + 20), flags = u32(base + 24), alignment = u32(base + 28);
        if (!memSize) continue;
        if (fileSize > memSize || offset + fileSize > data.length || address + memSize > 0x100000000 ||
            flags & ~7 || !(flags & 4)) fail('invalid load segment');
        if (alignment > 1 && ((alignment & (alignment - 1)) || (address - offset) % alignment)) fail('invalid segment alignment');
        if (occupied.some(([first, last]) => address < last && first < address + memSize)) fail('overlapping load segments');
        if (target.bareMetal && (physical !== address || address < target.origin || address + memSize > staticEnd))
            fail('load segment exceeds SRAM or overlaps the reserved stack');
        const actualEntry = target.machine === 40 ? entry & ~1 : entry;
        if ((flags & 1) && address <= actualEntry && actualEntry < address + fileSize) executableEntry = true;
        occupied.push([address, address + memSize]);
        segments.push({addr: address, bytes: data.subarray(offset, offset + fileSize).toString('base64'), memSize, flags});
    }
    if (!segments.length || !executableEntry) fail('entry is not in file-backed executable code');
    if (target.id === 'riscv32' && entry !== target.origin) fail('console-machine entry must be 0x1000');
    if (target.id === 'rp2040-sram') {
        const first = segments.find(segment => segment.addr === target.origin);
        const vectors = first ? Buffer.from(first.bytes, 'base64') : Buffer.alloc(0);
        if (vectors.length < 192 || vectors.readUInt32LE(0) !== target.memoryEnd || vectors.readUInt32LE(4) !== entry || !(entry & 1))
            fail('SRAM vector table does not match the ELF entry and initial stack');
    }
    const architecture = {40: target.bareMetal ? 'armv6-m' : 'armv7-a', 243: 'rv32imac', 3: 'i386', 20: 'powerpc', 4: 'm68k'}[target.machine];
    return {schemaVersion: 1, target: target.id, architecture, elfMachine: target.machine, elfFlags, entry,
        ...(target.bareMetal ? {ramOrigin: target.origin, ramEnd: target.memoryEnd,
            ramSize: target.id === 'riscv32' ? target.memoryEnd : target.memoryEnd - target.origin, stackBottom,
            stackTop: target.memoryEnd, staticEnd,
            ...(target.id === 'rp2040-sram' ? {vectorTable: target.origin, statusMailbox: staticEnd,
                haltedMagic: 0x43524953, loadMode: 'sram', clockHz: 12000000, console: 'uart0', baud: 9600} :
                {console: 'ecall-write-64', exitCall: 93, input: 'unavailable', clock: 'logical-milliseconds'})} : {}),
        segments: segments.sort((a, b) => a.addr - b.addr)};
}

async function aliasesSource(source, destination) {
    if (source === destination) return true;
    const [left, right] = await Promise.all([stat(source), stat(destination).catch(error => {
        if (error.code === 'ENOENT') return null; throw error;
    })]);
    return right && left.dev === right.dev && left.ino === right.ino;
}

function companion(destination, extension) {
    const parsed = path.parse(destination);
    return path.join(parsed.dir, parsed.name + extension);
}

/** Cross compile already-generated CrispBASIC C99 with an actual C toolchain.
 * Bare-metal targets require a matching newlib/picolibc with binary64 math.
 * Linux targets use the selected cross compiler's static libc and libm. */
export async function buildFreestandingC({sourcePath, target: name, output, cc, objcopy,
    timeoutMs = 120000, signal, buildDirectory, libcSpecs, cFlags = []} = {}) {
    const target = resolveFreestandingTarget(name);
    if (!target) throw new TypeError(`Unknown direct C cross target ${JSON.stringify(name)}`);
    if (typeof sourcePath !== 'string' || !sourcePath || typeof output !== 'string' || !output)
        throw new TypeError('sourcePath and output are required file paths');
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 3600000)
        throw new TypeError('Build timeout must be an integer from 1 to 3600000 ms');
    if (!Array.isArray(cFlags) || cFlags.some(flag => typeof flag !== 'string' || flag.includes('\0')))
        throw new TypeError('cFlags must be an array of compiler arguments');
    const source = path.resolve(sourcePath), destination = path.resolve(output);
    if (target.bareMetal && !destination.endsWith('.elf')) throw new TypeError(`${target.id} output must use .elf`);
    const destinations = [destination, companion(destination, '.image.json'),
        ...(target.bareMetal ? [companion(destination, '.bin')] : [])];
    for (const pathName of destinations) if (await aliasesSource(source, pathName))
        throw new TypeError('Compiler artifacts must not replace the generated C source');
    if (buildDirectory && await aliasesSource(source, path.join(path.resolve(buildDirectory), 'program.elf')))
        throw new TypeError('Compiler build directory must not replace the generated C source');
    if (new Set(destinations).size !== destinations.length) throw new TypeError('Compiler artifact paths must be distinct');
    const executable = executablePath(cc || process.env[target.id === 'riscv32' ? 'RISCV_CC' : target.id === 'rp2040-sram' ? 'ARM_CC' : 'CROSS_CC'] || target.toolchain);
    await mkdir(path.dirname(destination), {recursive: true});
    const work = buildDirectory ? path.resolve(buildDirectory) : await mkdtemp(path.join(path.dirname(destination), '.crispbasic-cross-'));
    if (buildDirectory) await mkdir(work, {recursive: true});
    const options = {cwd: work, timeoutMs, signal}, commands = [];
    try {
        const generated = path.join(work, 'program.c');
        if (!await aliasesSource(source, generated)) await copyFile(source, generated);
        const selectedSpecs = libcSpecs || process.env[target.id === 'riscv32' ? 'RISCV_LIBC_SPECS' : 'ARM_LIBC_SPECS'];
        let specs = selectedSpecs ? [`--specs=${executablePath(selectedSpecs)}`] : [];
        if (target.id === 'riscv32' && !specs.length) {
            const probe = await run(executable, [...target.flags, '-print-file-name=picolibc.specs'], options, commands);
            const found = probe.stdout.trim();
            if (found && found !== 'picolibc.specs') specs = [`--specs=${found}`];
        }
        if (specs.length && process.env.PICOLIBC_PREFIX)
            specs.push(`--picolibc-prefix=${path.resolve(process.env.PICOLIBC_PREFIX)}`);
        if (target.bareMetal && !specs.length) {
            const probe = await run(executable, [...target.flags, ...specs, '-print-file-name=libc.a'], options, commands);
            if (!probe.stdout.trim() || probe.stdout.trim() === 'libc.a') throw new FreestandingBuildError(
                'toolchain-incompatible', `${target.id} requires target libc and binary64 libm; install matching newlib or picolibc for ${target.toolchain}. No host-libc or reduced-precision fallback is used.`);
        }
        const flags = ['-std=c99', '-Os', '-ffunction-sections', '-fdata-sections', '-fno-strict-aliasing',
            '-fno-pie', ...target.flags, ...specs, ...cFlags];
        let inputs = [generated];
        if (target.bareMetal) {
            const support = path.join(supportRoot, target.id);
            flags.push('-ffreestanding', '-fno-unwind-tables', '-fno-asynchronous-unwind-tables',
                '-nostartfiles', '-T', path.join(support, 'memory.ld'));
            inputs.push(path.join(support, 'start.S'), path.join(support, 'board.c'), path.join(supportRoot, 'libc-console.c'));
        }
        const elf = path.join(work, 'program.elf');
        await run(executable, [...flags, ...inputs, '-static', '-Wl,--gc-sections', '-Wl,--build-id=none',
            '-Wl,--start-group', '-lm', '-lc', '-lgcc', '-Wl,--end-group', '-o', elf], options, commands);
        const bytes = await readFile(elf), metadata = inspectCompiledElf(bytes, target);
        const products = [{bytes, path: destination, format: 'elf'},
            {bytes: Buffer.from(JSON.stringify(metadata, null, 2) + '\n'), path: destinations[1], format: 'image-metadata'}];
        if (target.bareMetal) {
            const populated = metadata.segments.filter(segment => segment.bytes.length);
            const top = Math.max(...populated.map(segment => segment.addr + Buffer.from(segment.bytes, 'base64').length));
            const raw = Buffer.alloc(top - target.origin);
            for (const segment of populated) Buffer.from(segment.bytes, 'base64').copy(raw, segment.addr - target.origin);
            products.push({bytes: raw, path: destinations[2], format: 'binary'});
        }
        // Every compiler and artifact validation gate has passed before any
        // requested path is replaced. Failed builds preserve previous outputs.
        const {writeFile} = await import('node:fs/promises');
        const artifacts = [];
        for (const product of products) {
            const stage = `${product.path}.crispbasic-${process.pid}-${Math.random().toString(16).slice(2)}`;
            try {
                await writeFile(stage, product.bytes, {mode: product.format === 'elf' && !target.bareMetal ? 0o755 : 0o644});
                await rename(stage, product.path);
            } finally { await rm(stage, {force: true}); }
            artifacts.push({path: product.path, format: product.format, bytes: product.bytes.length,
                sha256: createHash('sha256').update(product.bytes).digest('hex')});
        }
        return {schemaVersion: 1, target: target.id, toolchain: target.toolchain, artifacts, commands,
            validation: {status: 'build-only', simulator: 'not-run', hardware: 'not-run'}};
    } finally { if (!buildDirectory) await rm(work, {recursive: true, force: true}); }
}
