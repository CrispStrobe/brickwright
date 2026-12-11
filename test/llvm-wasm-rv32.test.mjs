import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rv32ElfToImage, ElfImageError} from '../overlay/scratch-gui/src/lib/llvm-wasm/elf32-image.js';
import {compileRiscvWithLlvm, llvmRv32Available, LlvmRv32Error, disposeRiscvLlvmCompiler}
    from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-rv32.js';
import {execElfToImage} from '../node_modules/bw-board/scripts/riscv-elf.mjs';
import {RiscV32Machine} from '../node_modules/bw-board/src/riscv32-machine.js';

// CrispLLVM fixtures/rv32 (main.c + calc.c), riscv32-console profile at -O2, linked
// with the CrispLLVM runtime (crt0, link.ld, console library, compiler-rt builtins).
const fixture = new Uint8Array(readFileSync(new URL('fixtures/llvm/rv32-console-fixture.elf', import.meta.url)));
const mutate = (edit) => { const copy = fixture.slice(); edit(new DataView(copy.buffer)); return copy; };

test('the image equals bw-board execElfToImage and runs on the RV32 console machine', () => {
    const image = rv32ElfToImage(fixture);
    const reference = execElfToImage(fixture);
    assert.equal(image.entry, reference.entry);
    assert.deepEqual(image.segments.map(s => [s.addr, [...s.bytes]]), reference.segments.map(s => [s.addr, [...s.bytes]]));
    const machine = new RiscV32Machine({memSize: 8 << 20});
    machine.mem.fill(0xa5); // .bss must be zeroed by the image and start-up, not by luck
    machine.loadImage(image);
    machine.run(10_000_000);
    assert.equal(machine.output, 'sum=7\nscaled=-42\nratio=-1285714285714\ntally=1\n');
    assert.equal(machine.exitCode, 42);
});

test('images the console cannot run as intended are refused', () => {
    const refused = (elf, pattern, options) => assert.throws(() => rv32ElfToImage(elf, options), e => e instanceof ElfImageError && pattern.test(e.message));
    refused(mutate(v => v.setUint16(18, 62, true)), /not a RISC-V executable/);
    refused(mutate(v => v.setUint32(36, v.getUint32(36, true) | 0x4, true)), /hardware-float ABI/);
    refused(mutate(v => v.setUint32(36, v.getUint32(36, true) | 0x8, true)), /RV32E/);
    refused(mutate(v => v.setUint16(16, 1, true)), /ET_EXEC/);
    refused(fixture, /outside the console's/, {ramBytes: 0x1800});
    refused(mutate(v => v.setUint32(24, 0x7fff0, true)), /not in executable code/);
    refused(fixture.subarray(0, 40), /not an ELF/);
});

const record = {cacheName: 'bw-llvm-wasm-v1', targets: ['wasm32-unknown-unknown', 'riscv32-console'],
    integrity: {manifest: {sha256: 'c'.repeat(64)}}, version: '0.2.0', id: 'crispllvm-wasm'};
const installed = async () => ({complete: true});
const compilerWith = (result, seen = []) => async () => ({compiler: {dispose () {}, submit: request => {
    seen.push(request);
    return {result: typeof result === 'function' ? result() : Promise.resolve(result), cancel () { seen.push('cancel'); }};
}}});

test('the RV32 route needs a pack with the target, installed', async () => {
    disposeRiscvLlvmCompiler();
    assert.equal(llvmRv32Available({...record, targets: ['wasm32-unknown-unknown']}), false);
    assert.equal(llvmRv32Available(record), true);
    await assert.rejects(compileRiscvWithLlvm('int main(void){return 0;}', {record: {...record, targets: []}}),
        e => e instanceof LlvmRv32Error && e.reason === 'transport');
    await assert.rejects(compileRiscvWithLlvm('int main(void){return 0;}', {record, inspect: async () => ({complete: false})}),
        e => e.reason === 'transport' && /Toolchains/.test(e.message));
});

test('compile errors are source errors with a located first message; success boots a checked image', async () => {
    disposeRiscvLlvmCompiler();
    const failing = {ok: false, stage: 'compile', artifact: null, log: 'x', diagnostics: [
        {stage: 'compile', severity: 'error', code: 'compile-error', file: 'editor.c', line: 3, column: 5, message: "expected ';'"}]};
    await assert.rejects(compileRiscvWithLlvm('bad', {record, inspect: installed, createCompiler: compilerWith(failing)}),
        e => e.reason === 'source' && e.message === "editor.c:3:5: expected ';'" && e.result === failing);
    disposeRiscvLlvmCompiler();
    const seen = [];
    const ok = await compileRiscvWithLlvm('int main(void){return 42;}', {record, inspect: installed,
        createCompiler: compilerWith({ok: true, artifact: fixture, sha256: 's', log: '', diagnostics: []}, seen)});
    assert.equal(ok.image.entry, rv32ElfToImage(fixture).entry);
    assert.deepEqual({...seen[0], files: undefined}, {target: 'riscv32-console', opt: '-O2', units: ['editor.c'], exports: [],
        files: undefined, package: {manifestSha256: 'c'.repeat(64)}});
    disposeRiscvLlvmCompiler();
    const wrongMachine = mutate(v => v.setUint16(18, 62, true));
    await assert.rejects(compileRiscvWithLlvm('x', {record, inspect: installed,
        createCompiler: compilerWith({ok: true, artifact: wrongMachine, diagnostics: []})}), e => e.reason === 'image');
    disposeRiscvLlvmCompiler();
});

test('aborting the build cancels the job', async () => {
    disposeRiscvLlvmCompiler();
    const controller = new AbortController();
    const seen = [];
    let reject;
    const pending = compileRiscvWithLlvm('x', {record, inspect: installed, signal: controller.signal,
        createCompiler: async () => ({compiler: {dispose () {}, submit: () => ({
            result: new Promise((_, r) => { reject = r; }),
            cancel () { seen.push('cancel'); reject(Object.assign(new Error('cancelled'), {code: 'cancelled'})); }
        })}})});
    await new Promise(resolve => setTimeout(resolve, 0));
    controller.abort();
    await assert.rejects(pending, e => e.name === 'AbortError');
    assert.deepEqual(seen, ['cancel']);
    disposeRiscvLlvmCompiler();
});
