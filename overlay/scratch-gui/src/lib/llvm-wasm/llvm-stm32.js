// SPDX-License-Identifier: BSD-3-Clause
// LLVM-06: C for the STM32F103 (Blue Pill), compiled in the browser by the
// installed CrispLLVM pack (stm32f103-console profile: Cortex-M3 vector table +
// reset, USART1 console at 115200, compiler-rt arm EABI builtins). The ELF runs
// on the Debug panel's LabWired chip path (labwiredChip 'stm32f103'), the same
// hand-off a user's own F103 ELF takes; its USART1 output is the panel's Serial.
import {llvmPackRecord, llvmPackIdentity, createLlvmCompiler, inspectLlvmPack} from './llvm-pack.js';
import {LLVM_FILENAME, llvmProblemValue} from './llvm-route.js';

export const STM32_LLVM_TARGET = 'stm32f103-console';
export const STM32_LLVM_ROUTE = 'llvm-stm32';
export const STM32_LABWIRED_CHIP = 'stm32f103';

export class LlvmStm32Error extends Error {
    constructor (message, {reason, result = null} = {}) {
        super(message);
        this.name = 'LlvmStm32Error';
        this.reason = reason;          // 'source' | 'transport'
        this.result = result;
    }
}

export const llvmStm32Available = (record = llvmPackRecord()) =>
    Boolean(record && Array.isArray(record.targets) && record.targets.includes(STM32_LLVM_TARGET));

let shared = null;

const firstError = result => {
    const d = (result.diagnostics || []).find(x => x.severity === 'error');
    if (!d) return result.log || 'the build failed';
    const where = d.file ? `${d.file}${d.line ? `:${d.line}${d.column ? `:${d.column}` : ''}` : ''}: ` : '';
    return `${where}${d.message}${d.symbol && !String(d.message).includes(d.symbol) ? ` (${d.symbol})` : ''}`;
};

const isElf32Arm = bytes => bytes instanceof Uint8Array && bytes.length > 52 &&
    bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46 &&
    bytes[4] === 1 && bytes[5] === 1 && (bytes[18] | (bytes[19] << 8)) === 40;   // ELFCLASS32, LSB, EM_ARM

/** C source -> {elf, bytes, problems, compiler}; throws LlvmStm32Error. */
export async function compileStm32WithLlvm (source, {signal, debug = false, opt = debug ? '-O0' : '-O2', record = llvmPackRecord(),
    createCompiler = createLlvmCompiler, inspect = inspectLlvmPack} = {}) {
    if (!llvmStm32Available(record)) {
        throw new LlvmStm32Error('no Clang pack with the STM32F103 target', {reason: 'transport'});
    }
    const state = await inspect({record});
    if (!state.complete) {
        throw new LlvmStm32Error('the Clang pack is not installed; download it in Settings → Toolchains', {reason: 'transport'});
    }
    signal?.throwIfAborted();
    if (!shared) {
        const ready = shared = createCompiler({record});
        ready.catch(() => { if (shared === ready) shared = null; });
    }
    const {compiler} = await shared;
    signal?.throwIfAborted();
    const job = compiler.submit({target: STM32_LLVM_TARGET, opt, ...(debug ? {debug: true} : {}),
        units: [LLVM_FILENAME], exports: [],
        files: {[LLVM_FILENAME]: String(source)}, package: {manifestSha256: llvmPackIdentity(record).manifestSha256}});
    const onAbort = () => job.cancel();
    signal?.addEventListener('abort', onAbort, {once: true});
    let result;
    try {
        result = await job.result;
    } catch (error) {
        if (error?.code === 'cancelled') throw Object.assign(new Error('aborted'), {name: 'AbortError'});
        throw new LlvmStm32Error(error.message, {reason: 'transport'});
    } finally {
        signal?.removeEventListener('abort', onAbort);
    }
    if (!result.ok) throw new LlvmStm32Error(firstError(result), {reason: 'source', result});
    const elf = result.artifact instanceof Uint8Array ? result.artifact : new Uint8Array(result.artifact || []);
    if (!isElf32Arm(elf)) throw new LlvmStm32Error('the pack returned no ARM ELF for this target', {reason: 'transport', result});
    return {elf, bytes: elf.length, compiler: 'clang (CrispLLVM)', problems: llvmProblemValue(result), log: result.log};
}

/** The deliverAssembly detail for the Debug panel's LabWired chip path. */
export const stm32LabwiredDetail = (elf, codeRoute = null) => ({format: 'firmware', target: STM32_LABWIRED_CHIP, kind: 'labwired',
    labwiredChip: STM32_LABWIRED_CHIP, codeRoute,
    firmware: {name: 'program.elf', bytes: elf, device: STM32_LABWIRED_CHIP, focusController: true}});

export function disposeStm32LlvmCompiler () {
    const current = shared;
    shared = null;
    current?.then(({compiler}) => compiler.dispose(), () => {});
}
