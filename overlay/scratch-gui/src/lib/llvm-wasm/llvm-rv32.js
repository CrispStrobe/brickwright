// SPDX-License-Identifier: BSD-3-Clause
// LLVM-05: C for the RV32 console, compiled in the browser by the installed
// CrispLLVM pack (riscv32-console profile: rv32imac, ilp32, crt0 + console
// runtime + compiler-rt builtins) and booted like the other RV32 C routes.
import {llvmPackRecord, llvmPackIdentity, createLlvmCompiler, inspectLlvmPack} from './llvm-pack.js';
import {rv32ElfToImage} from './elf32-image.js';
import {LLVM_FILENAME, llvmProblemValue} from './llvm-route.js';

export const RV32_LLVM_TARGET = 'riscv32-console';

export class LlvmRv32Error extends Error {
    constructor (message, {reason, result = null} = {}) {
        super(message);
        this.name = 'LlvmRv32Error';
        this.reason = reason;          // 'source' | 'transport' | 'image'
        this.result = result;          // the build result, for Problems
    }
}

/** True when this build pins a pack that declares the RV32 console target. */
export const llvmRv32Available = (record = llvmPackRecord()) =>
    Boolean(record && Array.isArray(record.targets) && record.targets.includes(RV32_LLVM_TARGET));

let shared = null; // one compiler (one Worker) for the page; jobs are serialized inside it

const firstError = result => {
    const d = (result.diagnostics || []).find(x => x.severity === 'error');
    if (!d) return result.log || 'the build failed';
    const where = d.file ? `${d.file}${d.line ? `:${d.line}${d.column ? `:${d.column}` : ''}` : ''}: ` : '';
    return `${where}${d.message}${d.symbol && !String(d.message).includes(d.symbol) ? ` (${d.symbol})` : ''}`;
};

export async function compileRiscvWithLlvm (source, {signal, opt = '-O2', record = llvmPackRecord(),
    createCompiler = createLlvmCompiler, inspect = inspectLlvmPack} = {}) {
    if (!llvmRv32Available(record)) {
        throw new LlvmRv32Error('this build pins no Clang pack with the RV32 console target', {reason: 'transport'});
    }
    const state = await inspect({record});
    if (!state.complete) {
        throw new LlvmRv32Error('the Clang pack is not installed; download it in Settings → Toolchains',
            {reason: 'transport'});
    }
    signal?.throwIfAborted();
    if (!shared) shared = createCompiler({record});
    const {compiler} = await shared;
    const job = compiler.submit({target: RV32_LLVM_TARGET, opt, units: [LLVM_FILENAME], exports: [],
        files: {[LLVM_FILENAME]: String(source)}, package: {manifestSha256: llvmPackIdentity(record).manifestSha256}});
    const onAbort = () => job.cancel();
    signal?.addEventListener('abort', onAbort, {once: true});
    let result;
    try {
        result = await job.result;
    } catch (error) {
        if (error?.code === 'cancelled') throw Object.assign(new Error('aborted'), {name: 'AbortError'});
        throw new LlvmRv32Error(error.message, {reason: 'transport'});
    } finally {
        signal?.removeEventListener('abort', onAbort);
    }
    if (!result.ok) throw new LlvmRv32Error(firstError(result), {reason: 'source', result});
    let image;
    try {
        image = rv32ElfToImage(result.artifact);
    } catch (error) {
        throw new LlvmRv32Error(`the linked program cannot run on the RV32 console: ${error.message}`, {reason: 'image', result});
    }
    return {image, log: result.log, sha256: result.sha256, bytes: result.artifact.byteLength,
        problems: llvmProblemValue(result)};
}

/** Drop the shared compiler (tests, or after removing the pack). */
export function disposeRiscvLlvmCompiler () {
    const current = shared;
    shared = null;
    current?.then(({compiler}) => compiler.dispose(), () => {});
}
