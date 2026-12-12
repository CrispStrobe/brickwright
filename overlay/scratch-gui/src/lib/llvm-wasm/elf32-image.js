// SPDX-License-Identifier: BSD-3-Clause
// LLVM-05: a linked RV32 ELF from the CrispLLVM riscv32-console profile, turned
// into the {entry, segments} image the RV32 console boots — the same result as
// bw-board's execElfToImage (PT_LOAD segments, .bss zero-filled to p_memsz) —
// after refusing anything the console cannot run as intended: another machine,
// endianness or ELF type, a hardware-float or RVE ABI, a segment outside RAM,
// or an entry point outside executable code.

export const RV32_CONSOLE_RAM = 8 << 20;       // bw-board riscv32-adapter DEFAULT_RISCV_MEM
const EM_RISCV = 243;
const ET_EXEC = 2;
const PT_LOAD = 1;
const PF_X = 1;
const EF_RISCV_FLOAT_ABI = 0x6;
const EF_RISCV_RVE = 0x8;

export class ElfImageError extends Error {
    constructor (message) { super(message); this.name = 'ElfImageError'; }
}

export function rv32ElfToImage (elf, {ramBytes = RV32_CONSOLE_RAM} = {}) {
    if (!(elf instanceof Uint8Array) || elf.byteLength < 52) throw new ElfImageError('not an ELF file');
    const dv = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
    if (dv.getUint32(0, false) !== 0x7f454c46) throw new ElfImageError('not an ELF file');
    if (elf[4] !== 1 || elf[5] !== 1) throw new ElfImageError('not a little-endian ELF32 file');
    if (dv.getUint16(16, true) !== ET_EXEC) throw new ElfImageError('not a linked executable (ET_EXEC)');
    if (dv.getUint16(18, true) !== EM_RISCV) throw new ElfImageError('not a RISC-V executable');
    const flags = dv.getUint32(36, true);
    if (flags & EF_RISCV_FLOAT_ABI) throw new ElfImageError('hardware-float ABI; the console runs ilp32 soft-float');
    if (flags & EF_RISCV_RVE) throw new ElfImageError('RV32E ABI; the console runs RV32I');
    const entry = dv.getUint32(24, true) >>> 0;
    const phoff = dv.getUint32(28, true);
    const phentsize = dv.getUint16(42, true);
    const phnum = dv.getUint16(44, true);
    if (phoff + phnum * phentsize > elf.byteLength) throw new ElfImageError('truncated program headers');
    const segments = [];
    let entryExecutable = false;
    for (let i = 0; i < phnum; i++) {
        const p = phoff + i * phentsize;
        if (dv.getUint32(p, true) !== PT_LOAD) continue;
        const offset = dv.getUint32(p + 4, true);
        const vaddr = dv.getUint32(p + 8, true) >>> 0;
        const filesz = dv.getUint32(p + 16, true);
        const memsz = dv.getUint32(p + 20, true);
        const pflags = dv.getUint32(p + 24, true);
        if (filesz > memsz || offset + filesz > elf.byteLength) throw new ElfImageError(`segment ${i} is truncated`);
        if (vaddr + memsz > ramBytes) {
            throw new ElfImageError(`segment at 0x${vaddr.toString(16)} (${memsz} bytes) is outside the console's ${ramBytes >> 20} MiB RAM`);
        }
        const bytes = new Uint8Array(memsz);
        bytes.set(elf.subarray(offset, offset + filesz));
        segments.push({addr: vaddr, bytes});
        if ((pflags & PF_X) && entry >= vaddr && entry < vaddr + memsz) entryExecutable = true;
    }
    if (!segments.length) throw new ElfImageError('no loadable segments');
    if (!entryExecutable) throw new ElfImageError(`entry 0x${entry.toString(16)} is not in executable code`);
    return {entry, segments};
}
