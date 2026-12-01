#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Build a public parameter fixture and cold-execute its actual RV32IMAC image.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {inspectCompiledElf} from '../src/compiler-freestanding-targets.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const fixtures = Object.freeze({
    'array-parameters': '1,1,12:abc!:4\r\n',
    'return-parameters': '8:go!:10\r\n8:2\r\n'
});
const machineFiles = ['riscv32-machine.js', 'riscv32.js', 'riscv32-clint.js',
    'riscv32-uart.js', 'riscv32-plic.js', 'riscv32-virtio-blk.js'];
const compilerFiles = ['src/compiler/index.mjs', 'src/compiler/runtime.mjs',
    'src/compiler/platform.mjs', 'src/compiler/freestanding-platforms.mjs',
    'src/compiler-targets.mjs', 'src/compiler-target-catalog.mjs', 'src/compiler-freestanding-targets.mjs',
    'compiler-platforms/riscv32/start.S', 'compiler-platforms/riscv32/board.c',
    'compiler-platforms/riscv32/memory.ld', 'compiler-platforms/libc-console.c',
    'scripts/verify-riscv32.mjs'];

function run(executable, args, cwd = root) {
    const result = spawnSync(executable, args, {cwd, encoding: 'utf8', timeout: 30000});
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.trim();
}
async function identity(file, relativeTo = root) {
    const bytes = await readFile(file);
    return {path: path.relative(relativeTo, file), bytes: bytes.length, sha256: sha256(bytes)};
}
async function identities(base, files) {
    return Promise.all(files.map(file => identity(path.join(base, file), base)));
}

function execute(RiscV32Machine, metadata, imageSha256, boot) {
    // Keep the independent machine contract fixed, never derived from the ELF.
    assert.equal(metadata.architecture, 'rv32imac');
    assert.equal(metadata.ramOrigin, 0x1000);
    assert.equal(metadata.entry, 0x1000);
    assert.equal(metadata.ramSize, 0x400000);
    assert.equal(metadata.stackTop, 0x400000);
    assert.equal(metadata.stackTop - metadata.stackBottom, 32768);
    const machine = new RiscV32Machine({memSize: 0x400000, resetPc: metadata.entry,
        clint: false, plic: false, uart: false}, {onSerial() {
        assert.ok(machine.output.length <= 1024 * 1024, 'RV32 output remains within 1 MiB');
    }});
    machine.mem.fill(0xa5);
    for (const segment of metadata.segments)
        machine.load(Buffer.from(segment.bytes, 'base64'), segment.addr);
    let steps = 0, minimumStack = metadata.stackTop;
    for (; steps < 50_000_000 && !machine.halted; ++steps) {
        machine.step();
        const stack = machine.cpu.x[2] >>> 0;
        if (stack) {
            assert.ok(stack >= metadata.stackBottom && stack <= metadata.stackTop,
                'RV32 stack remains in its reserved range');
            minimumStack = Math.min(minimumStack, stack);
        }
    }
    assert.equal(machine.halted, true, 'RV32 guest must halt within the instruction budget');
    assert.notEqual(machine.exitCode, null, 'a CPU trap is not a successful guest exit');
    assert.equal(machine.exitCode, 0, 'the public parameter fixture must exit successfully');
    assert.ok(machine.mem.subarray(0, metadata.ramOrigin).every(byte => byte === 0xa5),
        'guest leaves reserved low memory intact');
    for (const segment of metadata.segments.filter(segment => segment.flags & 1)) {
        const original = Buffer.from(segment.bytes, 'base64');
        assert.deepEqual(Buffer.from(machine.mem.subarray(segment.addr, segment.addr + original.length)), original,
            'guest does not mutate its executable code');
    }
    const stdout = Buffer.from(machine.output, 'latin1');
    assert.deepEqual(stdout, expected, 'actual RV32 bytes must match the fixed independent output anchor');
    return {boot, imageSha256, coldStart: true, initialMemoryByte: 0xa5,
        status: machine.exitCode, instructions: steps, instructionBudget: 50_000_000,
        stackBytes: metadata.stackTop - minimumStack, minimumStack,
        stackBoundsChecked: true, reservedLowMemoryIntact: true, executableBytesUnchanged: true,
        output: machine.output, outputBase64: stdout.toString('base64'),
        outputBytes: stdout.length, outputSha256: sha256(stdout)};
}

const options = {boardRoot: process.env.BW_BOARD_ROOT, cc: process.env.RISCV_CC,
    output: path.join(root, '.build/direct/riscv32'), fixture: 'array-parameters'};
const names = {'--board-root': 'boardRoot', '--cc': 'cc', '--output': 'output',
    '--toolchain-provenance': 'provenance', '--fixture': 'fixture'};
for (let index = 2; index < process.argv.length; ++index) {
    const name = names[process.argv[index]];
    if (!name || !process.argv[index + 1]) throw new Error('Usage: verify-riscv32.mjs --toolchain-provenance FILE [--board-root DIR] [--cc GCC] [--output DIR] [--fixture array-parameters|return-parameters]');
    options[name] = process.argv[++index];
}
assert.ok(Object.hasOwn(fixtures, options.fixture), 'unsupported public RV32 fixture');
const expected = Buffer.from(fixtures[options.fixture], 'latin1');
assert.ok(options.boardRoot, 'BW_BOARD_ROOT or --board-root is required');
assert.ok(options.cc, 'RISCV_CC or --cc is required');
assert.ok(options.provenance, '--toolchain-provenance is required');
const boardRoot = path.resolve(options.boardRoot), output = path.resolve(options.output);
const pin = JSON.parse(await readFile(path.join(root, 'pins.json'), 'utf8'))['bw-board'];
assert.equal(run('git', ['rev-parse', 'HEAD'], boardRoot), pin, 'the exact bw-board pin is mandatory');
assert.equal(run('git', ['status', '--porcelain', '--untracked-files=no'], boardRoot), '', 'the machine checkout must have no tracked changes');
const provenance = JSON.parse(await readFile(options.provenance, 'utf8'));
assert.equal(provenance.sha256, 'aaaa8060c914851a3e5ee1ba82cc3d6f80972f90638a05c6e823a37557a33758');
assert.equal(provenance.version, '15.2.0-1');
const compilerPath = path.resolve(options.cc);
assert.equal(sha256(await readFile(compilerPath)), provenance.compiler.sha256, 'compiler matches installed toolchain receipt');
assert.equal(run(compilerPath, ['--version']), provenance.compilerVersion);
for (const [name, library] of Object.entries(provenance.libraries)) {
    const selected = run(compilerPath, ['-march=rv32imac', '-mabi=ilp32', '-print-file-name=' + name]);
    assert.equal(sha256(await readFile(selected)), library.sha256, 'selected RV32 library matches installation: ' + name);
}
const {RiscV32Machine} = await import(pathToFileURL(path.join(boardRoot, 'src/riscv32-machine.js')));
await mkdir(output, {recursive: true});
const savedProvenance = path.join(output, 'toolchain-provenance.json');
if (path.resolve(options.provenance) !== savedProvenance) await copyFile(options.provenance, savedProvenance);
const fixturePath = `examples/compiler/${options.fixture}.bas`;
const sourceFile = path.join(root, fixturePath);
const source = await readFile(sourceFile);
const generated = compileSource(source.toString('utf8'), {target: 'riscv32', filename: fixturePath});
assert.equal(generated.metadata.compiler, 'crispbasic-c99');
assert.equal(generated.metadata.independentImplementation, true);
assert.equal(generated.metadata.interpreterEmbedded, false);
const stem = path.join(output, `riscv32-${options.fixture}`);
await writeFile(stem + '.c', generated.c);
const build = await buildCompiledC({sourcePath: stem + '.c', target: 'riscv32', output: stem + '.elf', cc: compilerPath});
const elf = await readFile(stem + '.elf'), metadata = inspectCompiledElf(elf, 'riscv32');
assert.deepEqual(JSON.parse(await readFile(stem + '.image.json', 'utf8')), metadata);
const populated = metadata.segments.filter(segment => segment.bytes.length);
const top = Math.max(...populated.map(segment => segment.addr + Buffer.from(segment.bytes, 'base64').length));
const raw = Buffer.alloc(top - metadata.ramOrigin);
for (const segment of populated) Buffer.from(segment.bytes, 'base64').copy(raw, segment.addr - metadata.ramOrigin);
assert.deepEqual(await readFile(stem + '.bin'), raw, 'complete raw image matches every ELF load segment and gap');
const boots = [];
for (let boot = 1; boot <= 2; ++boot) {
    const receipt = execute(RiscV32Machine, metadata, sha256(elf), boot);
    boots.push(receipt);
    await writeFile(path.join(output, `cold-boot-${boot}.json`), JSON.stringify(receipt, null, 2) + '\n');
    await writeFile(path.join(output, `cold-boot-${boot}.stdout`), Buffer.from(receipt.outputBase64, 'base64'));
}
assert.equal(boots[0].instructions, boots[1].instructions, 'cold boots repeat deterministic instruction counts');
assert.equal(boots[0].stackBytes, boots[1].stackBytes, 'cold boots repeat observed peak stack');
const report = {schemaVersion: 1, target: 'riscv32', fixture: await identity(sourceFile),
    compiler: {revision: run('git', ['rev-parse', 'HEAD']),
        trackedChanges: run('git', ['status', '--porcelain', '--untracked-files=no']),
        sources: await identities(root, compilerFiles), metadata: generated.metadata},
    toolchain: provenance,
    simulator: {name: 'RiscV32Machine', repository: 'https://github.com/CrispStrobe/bw-board', revision: pin,
        memSize: 0x400000, clint: false, plic: false, uart: false,
        sources: await identities(path.join(boardRoot, 'src'), machineFiles)},
    expectedOutput: {text: expected.toString('latin1'), bytes: expected.length, sha256: sha256(expected)},
    build, image: metadata, boots,
    artifacts: await Promise.all(['.c', '.elf', '.bin', '.image.json'].map(extension => identity(stem + extension, output))),
    validation: {status: 'cpu-execution-passed', coldBoots: 2, simulator: 'RiscV32Machine', hardware: 'not-run'}};
await writeFile(path.join(output, 'receipt.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({target: report.target, validation: report.validation,
    instructions: boots.map(boot => boot.instructions), stackBytes: boots.map(boot => boot.stackBytes),
    receipt: path.join(output, 'receipt.json')}, null, 2));
