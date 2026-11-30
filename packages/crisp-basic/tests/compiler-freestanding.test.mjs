// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {link, mkdir, mkdtemp, readFile, readdir, readlink, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC, resolveCompilerTarget} from '../src/compiler-targets.mjs';
import {buildFreestandingC, inspectCompiledElf} from '../src/compiler-freestanding-targets.mjs';

const require = createRequire(import.meta.url);
const armCompiler = process.env.ARM_CC || 'arm-none-eabi-gcc';
const haveArm = spawnSync(armCompiler, ['--version'], {stdio: 'ignore'}).status === 0;
let rp2040Package, RP2040;
try {
    const root = process.env.CRISPBASIC_RP2040JS_ROOT;
    const module = root ? require(path.join(root, 'dist/cjs/index.js')) : require('rp2040js');
    rp2040Package = root ? require(path.join(root, 'package.json')) : require('rp2040js/package.json');
    RP2040 = module.RP2040;
} catch (error) {
    if (process.env.CRISPBASIC_REQUIRE_FREESTANDING === '1') throw error;
}
if (process.env.CRISPBASIC_REQUIRE_FREESTANDING === '1') {
    assert.ok(haveArm, 'ARM GCC is required');
    assert.equal(typeof RP2040, 'function', 'the RP2040 CPU model is required');
    assert.equal(rp2040Package.version, '1.3.3', 'the pinned RP2040 CPU model is required');
}
const riscvCompiler = process.env.RISCV_CC || 'riscv64-unknown-elf-gcc';
const haveRiscvLibc = Boolean(process.env.RISCV_LIBC_SPECS) || ['libc.a', 'picolibc.specs'].some(file => {
    const probe = spawnSync(riscvCompiler, ['-march=rv32imac', '-mabi=ilp32', '-print-file-name=' + file], {encoding: 'utf8'});
    return probe.status === 0 && probe.stdout.trim() !== file;
});
let RiscV32Machine;
if (process.env.BW_BOARD_ROOT) {
    const expected = JSON.parse(await readFile(new URL('../pins.json', import.meta.url), 'utf8'))['bw-board'];
    const revision = spawnSync('git', ['-C', process.env.BW_BOARD_ROOT, 'rev-parse', 'HEAD'], {encoding: 'utf8'});
    assert.equal(revision.status, 0, 'BW_BOARD_ROOT must be a git checkout');
    assert.equal(revision.stdout.trim(), expected, 'RV32 execution uses the exact repository machine pin');
    ({RiscV32Machine} = await import(pathToFileURL(path.resolve(process.env.BW_BOARD_ROOT, 'src/riscv32-machine.js'))));
}
if (process.env.CRISPBASIC_REQUIRE_RISCV === '1') {
    assert.ok(haveRiscvLibc, 'RV32 GCC with newlib/picolibc is required');
    assert.ok(RiscV32Machine, 'the pinned RV32 machine checkout is required');
}

// CI retains the exact images used by these tests, including their original
// inputs before the deliberate failed-rebuild probes overwrite working C.
// Ordinary local test runs keep their existing temporary-directory cleanup.
const artifactRoot = process.env.CRISPBASIC_FREESTANDING_ARTIFACTS
    ? path.resolve(process.env.CRISPBASIC_FREESTANDING_ARTIFACTS) : null;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const builtImages = new Map();
const json = value => JSON.stringify(value, null, 2) + '\n';

async function finalFiles(directory, relative = '') {
    const records = [];
    for (const entry of (await readdir(path.join(directory, relative), {withFileTypes: true}))
        .sort((left, right) => left.name.localeCompare(right.name))) {
        const name = path.join(relative, entry.name), fullPath = path.join(directory, name);
        if (entry.isDirectory()) records.push(...await finalFiles(directory, name));
        else if (entry.isSymbolicLink()) records.push({path: name, symlink: await readlink(fullPath)});
        else if (entry.isFile()) {
            const bytes = await readFile(fullPath);
            records.push({path: name, bytes: bytes.length, sha256: digest(bytes)});
        }
    }
    return records;
}

async function temporary(callback) {
    if (artifactRoot) await mkdir(artifactRoot, {recursive: true});
    const directory = await mkdtemp(path.join(artifactRoot || os.tmpdir(), 'crispbasic-direct-cross-'));
    let outcome = 'failed';
    try {
        const result = await callback(directory);
        outcome = 'passed';
        return result;
    } finally {
        if (artifactRoot) {
            // Written last, so this also binds the final files after negative
            // build tests and successful or deliberately failing CPU executions.
            const files = await finalFiles(directory);
            await writeFile(path.join(directory, 'final-state.json'), json({schemaVersion: 1,
                testCallback: outcome, files}));
        } else await rm(directory, {recursive: true, force: true});
    }
}

async function build(source, directory, name, target = 'rp2040-sram') {
    const generated = compileSource(source, {target, numericProfile: 'binary64'});
    assert.equal(generated.metadata.compiler, 'crispbasic-c99');
    assert.equal(generated.metadata.independentImplementation, true);
    const c = path.join(directory, name + '.c'), output = path.join(directory, name + (target === 'native' ? '' : '.elf'));
    await writeFile(c, generated.c);
    const report = await buildCompiledC({sourcePath: c, target, output, ...(target === 'rp2040-sram' ? {cc: armCompiler} : {})});
    const bytes = await readFile(output);
    if (artifactRoot) {
        await writeFile(path.join(directory, name + '.bas'), source);
        await writeFile(path.join(directory, name + '.generated.c'), generated.c);
        const artifacts = await Promise.all(report.artifacts.map(async artifact => {
            const contents = await readFile(artifact.path);
            return {path: path.relative(directory, artifact.path), format: artifact.format,
                bytes: contents.length, sha256: digest(contents)};
        }));
        await writeFile(path.join(directory, name + '.build.json'), json({schemaVersion: 1,
            target, source: {path: name + '.bas', sha256: digest(source)},
            generatedC: {path: name + '.generated.c', sha256: digest(generated.c)},
            primaryArtifact: {path: path.basename(output), sha256: digest(bytes)},
            artifacts, build: report}));
        builtImages.set(digest(bytes), {directory, name, output, executions: 0});
    }
    return {output, report, bytes};
}

function recordExecution(bytes, result, input, machine) {
    if (!artifactRoot) return;
    const elfSha256 = digest(bytes), built = builtImages.get(elfSha256);
    assert.ok(built, 'execution evidence must identify an actual retained build');
    assert.equal(digest(readFileSync(built.output)), elfSha256,
        'the retained ELF still contains the bytes supplied to the CPU');
    const stem = built.name + '.execution-' + (++built.executions);
    const stdout = Buffer.from(result.output, 'latin1');
    writeFileSync(path.join(built.directory, stem + '.stdout'), stdout);
    writeFileSync(path.join(built.directory, stem + '.json'), json({schemaVersion: 1,
        artifact: path.basename(built.output), elfSha256, machine,
        inputBytes: Buffer.byteLength(input), inputSha256: digest(Buffer.from(input)),
        stdout: {path: stem + '.stdout', bytes: stdout.length, sha256: digest(stdout)},
        ...result}));
}

function execute(bytes, {input = '', maxSteps = 20_000_000} = {}) {
    assert.equal(rp2040Package.version, '1.3.3', 'qualification uses the pinned RP2040 CPU model');
    const metadata = inspectCompiledElf(bytes, 'rp2040-sram');
    const machine = new RP2040();
    // The emulator does not derive execution frequency from clock MMIO.
    // Supply the profile frequency and separately check guest programming.
    machine.clkSys = machine.clkPeri = 12_000_000;
    machine.sram.fill(0xa5);
    for (const segment of metadata.segments)
        machine.sram.set(Buffer.from(segment.bytes, 'base64'), segment.addr - metadata.ramOrigin);
    machine.core.SP = metadata.stackBottom + 256; // Startup must restore MSP.
    machine.core.PC = metadata.entry & ~1;
    machine.onBreak = code => { throw new Error(`unexpected guest breakpoint ${code}`); };
    let output = '', minimumStack = metadata.stackTop;
    machine.uart[0].onByte = byte => {
        output += String.fromCharCode(byte);
        assert.ok(output.length <= 1024 * 1024, 'UART output limit');
    };
    for (const byte of Buffer.from(input)) machine.uart[0].feedByte(byte);
    const gpio = [];
    machine.gpio[25].addListener(state => gpio.push(state));
    let steps = 0;
    for (; steps < maxSteps && !machine.core.waiting; ++steps) {
        const cycles = machine.core.executeInstruction();
        machine.clock.tick(cycles * 1e9 / 12_000_000);
        if (steps >= 4) {
            assert.ok(machine.core.SP >= metadata.stackBottom && machine.core.SP <= metadata.stackTop,
                'actual guest stack stays in its reserved range');
            minimumStack = Math.min(minimumStack, machine.core.SP);
        }
    }
    assert.ok(machine.core.waiting, `guest failed to halt after ${steps} instructions`);
    assert.equal(machine.readUint32(metadata.statusMailbox), metadata.haltedMagic, 'completion mailbox is mandatory');
    assert.equal(machine.core.VTOR >>> 0, metadata.vectorTable);
    assert.equal(machine.readUint32(0x40024000), 0x00fabaa0);
    assert.equal(machine.readUint32(0x40008030), 2);
    assert.equal(machine.readUint32(0x4000803c), 0);
    assert.equal(machine.uart[0].baudRate, 9600);
    assert.equal(machine.uart[0].wordLength, 8);
    const result = {output, status: machine.readUint32(metadata.statusMailbox + 4), gpio,
        steps, stackBytes: metadata.stackTop - minimumStack};
    recordExecution(bytes, result, input, {target: 'rp2040-sram', name: 'rp2040js', version: rp2040Package.version});
    return result;
}

function executeRiscv(bytes) {
    const metadata = inspectCompiledElf(bytes, 'riscv32');
    // The reference console machine has 4 MiB. Do not enlarge the oracle's RAM
    // from compiler-produced metadata, which could hide an invalid target map.
    assert.equal(metadata.ramSize, 0x400000);
    assert.equal(metadata.stackTop, 0x400000);
    const machine = new RiscV32Machine({memSize: 0x400000, resetPc: metadata.entry,
        clint: false, plic: false, uart: false});
    machine.mem.fill(0xa5);
    for (const segment of metadata.segments) machine.load(Buffer.from(segment.bytes, 'base64'), segment.addr);
    let steps = 0, minimumStack = metadata.stackTop;
    for (; steps < 50_000_000 && !machine.halted; ++steps) {
        machine.step();
        const stack = machine.cpu.x[2] >>> 0;
        if (stack) {
            assert.ok(stack >= metadata.stackBottom && stack <= metadata.stackTop, 'RV32 stack remains in its reserved range');
            minimumStack = Math.min(minimumStack, stack);
        }
    }
    assert.equal(machine.halted, true, 'RV32 guest must halt within the instruction budget');
    assert.notEqual(machine.exitCode, null, 'a CPU trap is not a successful guest exit');
    assert.ok(machine.mem.subarray(0, metadata.ramOrigin).every(byte => byte === 0xa5), 'guest leaves reserved low memory intact');
    for (const segment of metadata.segments.filter(segment => segment.flags & 1)) {
        const original = Buffer.from(segment.bytes, 'base64');
        assert.deepEqual(Buffer.from(machine.mem.subarray(segment.addr, segment.addr + original.length)), original,
            'guest does not mutate its executable code');
    }
    const result = {output: machine.output, status: machine.exitCode, steps, stackBytes: metadata.stackTop - minimumStack};
    recordExecution(bytes, result, '', {target: 'riscv32', name: 'bw-board/RiscV32Machine'});
    return result;
}

test('cross target aliases select concrete C toolchains', () => {
    assert.equal(resolveCompilerTarget('rv32').id, 'riscv32');
    assert.equal(resolveCompilerTarget('linux-armv7').id, 'lxthumb2');
    assert.equal(resolveCompilerTarget('linux-powerpc').id, 'lxppc');
    assert.equal(resolveCompilerTarget('linux-m68k').id, 'lx68k');
    assert.equal(resolveCompilerTarget('rp2040-sram').backend, 'crispbasic-c99');
});

test('missing cross compiler preserves a previous artifact', async () => temporary(async directory => {
    const sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.elf');
    await writeFile(sourcePath, 'int main(void) { return 0; }\n');
    await writeFile(output, 'previous qualified output');
    await assert.rejects(buildFreestandingC({sourcePath, output, target: 'rp2040-sram',
        cc: path.join(directory, 'missing-compiler')}), error => error.code === 'toolchain-unavailable');
    assert.equal(await readFile(output, 'utf8'), 'previous qualified output');
}));

test('companion metadata cannot overwrite the source', async () => temporary(async directory => {
    const sourcePath = path.join(directory, 'program.image.json');
    await writeFile(sourcePath, 'int main(void) { return 0; }\n');
    await assert.rejects(buildFreestandingC({sourcePath, output: path.join(directory, 'program.elf'),
        target: 'rp2040-sram'}), /must not replace/);
    assert.equal(await readFile(sourcePath, 'utf8'), 'int main(void) { return 0; }\n');
}));

test('direct cross API protects sources from fixed build-directory scratch files and hard links', async () => temporary(async directory => {
    const source = 'int main(void) { return 0; }\n';
    for (const target of ['rp2040-sram', 'riscv32', 'lx386', 'lxthumb2', 'lxppc', 'lx68k']) {
        const work = path.join(directory, target);
        await mkdir(work);
        const sourcePath = path.join(work, 'program.elf');
        await writeFile(sourcePath, source);
        await assert.rejects(buildCompiledC({sourcePath, target, output: path.join(work, 'out.elf'),
            buildDirectory: work, cc: path.join(directory, 'missing-compiler')}), /must not replace.*source/);
        assert.equal(await readFile(sourcePath, 'utf8'), source);
    }
    const original = path.join(directory, 'original.c'), work = path.join(directory, 'alias');
    await mkdir(work); await writeFile(original, source);
    await link(original, path.join(work, 'program.elf'));
    await assert.rejects(buildFreestandingC({sourcePath: original, target: 'lx386',
        output: path.join(directory, 'aliased.elf'), buildDirectory: work,
        cc: path.join(directory, 'missing-compiler')}), /must not replace.*source/);
    assert.equal(await readFile(original, 'utf8'), source);
}));

test('direct cross API accepts an existing build-directory C input without replacing it', {skip: !haveArm}, async () => temporary(async directory => {
    const source = compileSource('END\n', {target: 'rp2040-sram'}).c;
    const sourcePath = path.join(directory, 'program.c');
    await writeFile(sourcePath, source);
    const alias = path.join(directory, 'input.c'); await link(sourcePath, alias);
    const result = await buildFreestandingC({sourcePath: alias, target: 'rp2040-sram',
        output: path.join(directory, 'output.elf'), buildDirectory: directory, cc: armCompiler});
    assert.equal(result.validation.status, 'build-only');
    assert.equal(await readFile(sourcePath, 'utf8'), source);
    assert.equal(await readFile(alias, 'utf8'), source);
}));

test('RP2040 binary64 C99 builds validated ELF and raw SRAM image', {skip: !haveArm}, async () => temporary(async directory => {
    const result = await build('PRINT "direct C99"\nPRINT 1.5+2.25\nEND', directory, 'image');
    assert.equal(result.report.validation.status, 'build-only');
    const metadata = inspectCompiledElf(result.bytes, 'rp2040-sram');
    assert.equal(metadata.ramOrigin, 0x20000000);
    assert.equal(metadata.stackTop, 0x20042000);
    const raw = await readFile(path.join(directory, 'image.bin'));
    for (const segment of metadata.segments) {
        const bytes = Buffer.from(segment.bytes, 'base64');
        assert.deepEqual(raw.subarray(segment.addr - metadata.ramOrigin,
            segment.addr - metadata.ramOrigin + bytes.length), bytes);
    }
    const corrupted = Buffer.from(result.bytes);
    corrupted.writeUInt16LE(243, 18);
    assert.throws(() => inspectCompiledElf(corrupted, 'rp2040-sram'), /selected architecture/);
    const badEntry = Buffer.from(result.bytes);
    badEntry.writeUInt32LE(0x20042001, 24);
    assert.throws(() => inspectCompiledElf(badEntry, 'rp2040-sram'), /entry/);
    const source = path.join(directory, 'image.c');
    await writeFile(source, 'this is not C\n');
    await assert.rejects(buildFreestandingC({sourcePath: source, output: result.output,
        target: 'rp2040-sram', cc: armCompiler}), error => error.code === 'build-failed');
    assert.deepEqual(await readFile(result.output), result.bytes, 'failed builds preserve the previous ELF');
}));

test('actual RP2040 machine code preserves strings, arrays, loops and binary64 arithmetic',
    {skip: !haveArm || !RP2040}, async () => temporary(async directory => {
        const source = 'PRINT "CrispBASIC SRAM"\nDIM A(3)\nFOR I%=0 TO 3\nA(I%)=I%*1.25\nNEXT\n' +
            'FOR I%=0 TO 3\nPRINT A(I%)\nNEXT\nA$="compiler"\nPRINT MID$(A$,2,4)\n' +
            'PRINT SQR(2)\nPRINT 0.1+0.2\nPRINT -2147483648\nEND';
        const host = await build(source, directory, 'host', 'native');
        const reference = spawnSync(host.output, [], {encoding: 'utf8'});
        assert.equal(reference.status, 0);
        const compiled = await build(source, directory, 'firmware');
        const actual = execute(compiled.bytes);
        assert.equal(actual.status, 0);
        assert.equal(actual.output, reference.stdout);
        assert.ok(actual.stackBytes < 16384);
    }));

test('actual RP2040 execution exposes GPIO writes, toggle and blocking delay',
    {skip: !haveArm || !RP2040}, async () => temporary(async directory => {
        const result = await build('PROCpinMode(25,"output")\nPROCdigitalWrite(25,1)\n' +
            'PROCdelay(10)\nPROCdigitalToggle(25)\nPRINT "GPIO complete"\nEND', directory, 'gpio');
        const actual = execute(result.bytes);
        assert.equal(actual.status, 0);
        assert.equal(actual.output, 'GPIO complete\r\n');
        assert.ok(actual.gpio.includes(1), 'actual GPIO output was driven high');
        assert.equal(actual.gpio.at(-1), 0, 'toggle drives the retained output latch low');
    }));

test('actual RP2040 bounds errors return failure instead of a successful halt',
    {skip: !haveArm || !RP2040}, async () => temporary(async directory => {
        const result = await build('DIM A(1)\nPRINT A(2)\nEND', directory, 'bounds');
        const actual = execute(result.bytes);
        assert.notEqual(actual.status, 0);
        assert.match(actual.output, /array.*(bound|range|subscript)/i);
    }));

test('RV32 C99 binary64 builds a real 4 MiB console image with checked load bounds',
    {skip: !haveRiscvLibc}, async () => temporary(async directory => {
        const result = await build('PRINT "RV32 binary64"\nPRINT SQR(2)\nEND', directory, 'rv32', 'riscv32');
        const metadata = inspectCompiledElf(result.bytes, 'riscv32');
        assert.equal(metadata.architecture, 'rv32imac');
        assert.equal(metadata.entry, 0x1000);
        assert.equal(metadata.ramSize, 4 * 1024 * 1024);
        assert.equal(metadata.stackTop - metadata.stackBottom, 32768);
        const corrupt = Buffer.from(result.bytes);
        let header = corrupt.readUInt32LE(28);
        const stop = header + corrupt.readUInt16LE(42) * corrupt.readUInt16LE(44);
        while (header < stop && corrupt.readUInt32LE(header) !== 1) header += 32;
        assert.ok(header < stop, 'real ELF must contain a load segment to corrupt');
        corrupt.writeUInt32LE(metadata.stackTop, header + 8);
        corrupt.writeUInt32LE(metadata.stackTop, header + 12);
        assert.throws(() => inspectCompiledElf(corrupt, 'riscv32'), /SRAM|stack|alignment/);
    }));

test('actual RV32 binary64 machine code matches the independent host C output',
    {skip: !haveRiscvLibc || !RiscV32Machine}, async () => temporary(async directory => {
        const source = 'PRINT "CrispBASIC RV32"\nDIM A(3)\nFOR I%=0 TO 3\nA(I%)=I%*1.25\nNEXT\n' +
            'FOR I%=0 TO 3\nPRINT A(I%)\nNEXT\nA$="compiler"\nPRINT MID$(A$,2,4)\n' +
            'PRINT SQR(2)\nPRINT 0.1+0.2\nPRINT -2147483648\nEND';
        const host = await build(source, directory, 'host', 'native');
        const reference = spawnSync(host.output, [], {encoding: 'utf8'});
        assert.equal(reference.status, 0);
        const compiled = await build(source, directory, 'rv32', 'riscv32');
        const actual = executeRiscv(compiled.bytes);
        assert.equal(actual.status, 0);
        assert.equal(actual.output, reference.stdout);
        assert.ok(actual.stackBytes < 32768);
    }));

test('actual RV32 runtime bounds failures cannot count as execution success',
    {skip: !haveRiscvLibc || !RiscV32Machine}, async () => temporary(async directory => {
        const compiled = await build('DIM A(1)\nPRINT A(2)\nEND', directory, 'bounds', 'riscv32');
        const actual = executeRiscv(compiled.bytes);
        assert.notEqual(actual.status, 0);
        assert.match(actual.output, /array.*(bound|range|subscript)/i);
    }));
