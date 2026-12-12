// SPDX-License-Identifier: BSD-3-Clause
// LLVM-07: integer C for ATmega328P boards, compiled in the browser by the
// installed CrispLLVM pack (atmega328p-console profile: vectors + crt0, USART0
// console, CrispLLVM's 32-bit helpers + compiler-rt builtins). The result is an
// Intel HEX delivered exactly like a built sketch (sketchFirmware / avr-sketch).
import {llvmPackRecord, llvmPackIdentity, createLlvmCompiler, inspectLlvmPack} from './llvm-pack.js';
import {LLVM_FILENAME, llvmProblemValue} from './llvm-route.js';
import {sketchBoardFor, hexImageBytes} from '../bw-debug/arduino-sketch.js';

export const AVR_LLVM_TARGET = 'atmega328p-console';
export const AVR_LLVM_DEVICES = Object.freeze(['arduino-uno', 'arduino-nano', 'atmega328p']);
const FLASH_BYTES = 32 * 1024;

export class LlvmAvrError extends Error {
    constructor (message, {reason, result = null} = {}) {
        super(message);
        this.name = 'LlvmAvrError';
        this.reason = reason;          // 'source' | 'transport'
        this.result = result;
    }
}

export const llvmAvrAvailable = (device, record = llvmPackRecord()) =>
    AVR_LLVM_DEVICES.includes(device) &&
    Boolean(record && Array.isArray(record.targets) && record.targets.includes(AVR_LLVM_TARGET));

let shared = null;

const firstError = result => {
    const d = (result.diagnostics || []).find(x => x.severity === 'error');
    if (!d) return result.log || 'the build failed';
    const where = d.file ? `${d.file}${d.line ? `:${d.line}${d.column ? `:${d.column}` : ''}` : ''}: ` : '';
    return `${where}${d.message}${d.symbol && !String(d.message).includes(d.symbol) ? ` (${d.symbol})` : ''}`;
};

/** Build like requestSketchBuild: returns the `built` shape sketchFirmware() takes. */
export async function compileAvrWithLlvm (source, {device, signal, opt = '-Os', record = llvmPackRecord(),
    createCompiler = createLlvmCompiler, inspect = inspectLlvmPack} = {}) {
    if (!llvmAvrAvailable(device, record)) {
        throw new LlvmAvrError(`no Clang pack with the ATmega328P target for ${device}`, {reason: 'transport'});
    }
    const board = sketchBoardFor(device);
    const state = await inspect({record});
    if (!state.complete) {
        throw new LlvmAvrError('the Clang pack is not installed; download it in Settings → Toolchains', {reason: 'transport'});
    }
    signal?.throwIfAborted();
    if (!shared) shared = createCompiler({record});
    const {compiler} = await shared;
    const job = compiler.submit({target: AVR_LLVM_TARGET, opt, units: [LLVM_FILENAME], exports: [],
        files: {[LLVM_FILENAME]: String(source)}, package: {manifestSha256: llvmPackIdentity(record).manifestSha256}});
    const onAbort = () => job.cancel();
    signal?.addEventListener('abort', onAbort, {once: true});
    let result;
    try {
        result = await job.result;
    } catch (error) {
        if (error?.code === 'cancelled') throw Object.assign(new Error('aborted'), {name: 'AbortError'});
        throw new LlvmAvrError(error.message, {reason: 'transport'});
    } finally {
        signal?.removeEventListener('abort', onAbort);
    }
    if (!result.ok) throw new LlvmAvrError(firstError(result), {reason: 'source', result});
    if (typeof result.hex !== 'string') throw new LlvmAvrError('the pack returned no Intel HEX for this target', {reason: 'transport', result});
    const bytes = hexImageBytes(result.hex);
    if (bytes > FLASH_BYTES) {
        throw new LlvmAvrError(`the program needs ${bytes} bytes of flash; the ATmega328P has ${FLASH_BYTES}`, {reason: 'source', result});
    }
    return {hex: result.hex, bytes, clockHz: board.clockHz, builtForHz: board.clockHz, kind: board.kind, target: board.target,
        prototypes: [], libraries: [], log: result.log, memory: '', symbols: null, compiler: 'clang (CrispLLVM)',
        problems: llvmProblemValue(result)};
}

export function disposeAvrLlvmCompiler () {
    const current = shared;
    shared = null;
    current?.then(({compiler}) => compiler.dispose(), () => {});
}
