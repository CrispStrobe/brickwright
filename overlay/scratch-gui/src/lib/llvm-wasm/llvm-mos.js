// SPDX-License-Identifier: BSD-3-Clause
// The W65C02 backend has its own source lock and IndexedDB installation.
import inventory from '../runtime-package-inventory.mjs';
import {createLlvmCompiler, inspectLlvmPack} from './llvm-pack.js';

export const MOS_ID = 'crispllvm-mos-eater';
export const MOS_TARGET = 'mos-eater-w65c02';
export const mosPackRecord = (source = inventory) =>
    source?.packages?.find(entry => entry.id === MOS_ID) || null;
export const llvmMosAvailable = (device, record = mosPackRecord()) =>
    Boolean(device === 'eater6502' && record?.id === MOS_ID &&
        Array.isArray(record.targets) && record.targets.includes(MOS_TARGET));

function checkedRom (rom) {
    if (!(rom instanceof Uint8Array) || rom.length !== 0x8000) throw new Error('Expected a 32 KiB Eater ROM');
    const view = new DataView(rom.buffer, rom.byteOffset, rom.length);
    for (const offset of [0x7ffa, 0x7ffc, 0x7ffe]) {
        const pc = view.getUint16(offset, true);
        if (pc < 0x8000 || pc >= 0xfffa) throw new Error('Invalid Eater ROM vector');
    }
    return rom;
}

export async function mosEaterDetail (built) {
    const rom = checkedRom(built.rom);
    // The SDK linker script fixes RAM, ROM, VIA and ACIA addresses. A circuit
    // left open in the Designer may share the serial address but differ elsewhere.
    const {EATER6502} = await import('bw-board/m6502-machine.js');
    return {target: 'eater6502', profile: 'eater', rom, origin: 0x8000, listing: null, machineConfig6502: EATER6502};
}

export async function compileMosWithLlvm (source, {record = mosPackRecord(), signal,
    createCompiler = createLlvmCompiler, inspect = inspectLlvmPack, opt = '-Os', lto = false} = {}) {
    if (!llvmMosAvailable('eater6502', record)) throw new Error('Eater W65C02 pack unavailable');
    if (!['-O0', '-Os'].includes(opt) || typeof lto !== 'boolean' || (lto && opt !== '-Os')) {
        throw new Error('Unsupported LLVM-MOS build mode');
    }
    signal?.throwIfAborted();
    const files = typeof source === 'string' ? {'editor.c': source} : {...source};
    const state = await inspect({record});
    signal?.throwIfAborted();
    if (!state.complete) throw Object.assign(new Error('Install the LLVM-MOS pack in Settings → Toolchains'),
        {code: 'missing-mos-pack'});
    const {compiler} = await createCompiler({record, limits: {timeLimitMs: 60000}});
    let disposed = false;
    const cancel = () => {
        if (!disposed) compiler.dispose();
        disposed = true;
    };
    try {
        signal?.throwIfAborted();
        signal?.addEventListener('abort', cancel, {once: true});
        const {rom, stats} = await compiler.compile(files, {opt, lto});
        signal?.throwIfAborted();
        return {rom: checkedRom(rom), stats, compiler: `LLVM-MOS ${record.version}`, bytes: rom.byteLength};
    } catch (error) {
        signal?.throwIfAborted();
        throw error;
    } finally {
        signal?.removeEventListener('abort', cancel);
        cancel();
    }
}
