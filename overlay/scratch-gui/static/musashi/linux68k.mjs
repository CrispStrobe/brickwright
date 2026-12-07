// SPDX-License-Identifier: MIT
import createMusashi from './musashi.mjs';

const BASE = 0x08000000;
const RAM_BYTES = 1024 * 1024;
const TOP = BASE + RAM_BYTES;
const D0 = 0;
const D1 = 1;
const D2 = 2;
const D3 = 3;

function loadElf (memory, program) {
    if (!(program instanceof Uint8Array) || program.length < 52 || program.length > RAM_BYTES ||
        program[0] !== 0x7f || program[1] !== 69 || program[2] !== 76 || program[3] !== 70 ||
        program[4] !== 1 || program[5] !== 2 || program[6] !== 1) {
        throw new Error('Expected a 32-bit big-endian ELF executable.');
    }
    const header = new DataView(program.buffer, program.byteOffset, program.byteLength);
    const word = at => header.getUint16(at);
    const long = at => header.getUint32(at);
    if (word(16) !== 2 || word(18) !== 4 || long(20) !== 1) throw new Error('Expected a static Motorola 68K ELF executable.');
    const entry = long(24), headers = long(28), count = word(44);
    if (headers < 52 || word(42) !== 32 || !count || count > 32 || headers + count * 32 > program.length) {
        throw new Error('Invalid 68K ELF program headers.');
    }
    const loaded = [];
    for (let i = 0; i < count; i++) {
        const at = headers + i * 32;
        const type = long(at);
        if (type === 2 || type === 3) throw new Error('This runner requires a statically linked executable.');
        if (type !== 1) continue;
        const offset = long(at + 4), start = long(at + 8);
        const files = long(at + 16), size = long(at + 20), end = start + size;
        if (start < BASE || end > TOP - 16384 || files > size || offset + files > program.length ||
            loaded.some(seg => start < seg.end && seg.start < end)) {
            throw new Error('68K ELF segment is outside the available RAM or overlaps another segment.');
        }
        memory.set(program.subarray(offset, offset + files), start - BASE);
        loaded.push({start, end, executable: (long(at + 24) & 1) !== 0, files});
    }
    if (entry % 2 || !loaded.some(seg => seg.executable && entry >= seg.start && entry < seg.start + seg.files)) {
        throw new Error('The 68K ELF entry point is not in executable file data.');
    }
    return {entry, limit: Math.max(...loaded.map(seg => seg.end))};
}

export async function runLinux68k (program, {cpu = 68040, maxCycles = 20_000_000, maxOutput = 256 * 1024} = {}) {
    if (cpu !== 68000 && cpu !== 68040) throw new Error('Unsupported Linux 68K CPU.');
    if (!Number.isSafeInteger(maxCycles) || maxCycles < 1 || maxCycles > 200_000_000 ||
        !Number.isSafeInteger(maxOutput) || maxOutput < 1 || maxOutput > 1024 * 1024) {
        throw new Error('Invalid 68K runner limits.');
    }
    let status = null, failure = null, cycles = 0, outputSize = 0;
    const stdout = [], stderr = [];
    const closed = new Set();
    let heapEnd = 0, heapStart = 0;
    const machine = await createMusashi({onTrap: trap => {
        if (trap !== 0) return 0;
        const reg = id => machine._bw68k_get(id) >>> 0;
        const result = value => machine._bw68k_set(D0, value);
        switch (reg(D0)) {
        case 1:
            status = reg(D1) & 255;
            machine._bw68k_yield();
            break;
        case 3:
            result(reg(D1) === 0 && !closed.has(0) ? 0 : -9);
            break;
        case 4: {
            const fd = reg(D1), pointer = reg(D2), length = reg(D3);
            if ((fd !== 1 && fd !== 2) || closed.has(fd)) { result(-9); break; }
            if (pointer < BASE || pointer + length > TOP) { result(-14); break; }
            if (length + outputSize > maxOutput) {
                failure = '68K output limit reached.';
                machine._bw68k_yield();
                break;
            }
            const bytes = memory.slice(pointer - BASE, pointer - BASE + length);
            (fd === 1 ? stdout : stderr).push(bytes);
            outputSize += length;
            result(length);
            break;
        }
        case 6: {
            const fd = reg(D1);
            if (fd > 2 || closed.has(fd)) result(-9);
            else { closed.add(fd); result(0); }
            break;
        }
        case 20: result(1); break;
        case 45: {
            const end = reg(D1);
            if (end === 0) result(heapEnd);
            else if (end < heapStart || end >= TOP - 16384) result(-12);
            else { heapEnd = end; result(0); }
            break;
        }
        case 48: result(0); break;
        case 54: result(-25); break;
        default: result(-38); break;
        }
        return 1;
    }});
    if (cpu === 68000) machine._bw68k_init_linux_68000();
    else machine._bw68k_init(1);
    const memory = machine.HEAPU8.subarray(machine._bw68k_ram(), machine._bw68k_ram() + RAM_BYTES);
    const {entry, limit} = loadElf(memory, program);
    heapEnd = heapStart = limit;
    // Linux/m68k starts with argc, argv[], and envp[] at the stack pointer.
    machine._bw68k_reset(entry, TOP - 12);
    while (status === null && !failure && cycles < maxCycles) {
        const used = machine._bw68k_run(Math.min(100000, maxCycles - cycles));
        if (used === -2) {
            const pc = (machine._bw68k_fpu_fault_pc() >>> 0).toString(16).padStart(8, '0');
            const words = (machine._bw68k_fpu_fault_words() >>> 0).toString(16).padStart(8, '0');
            throw new Error(`Unsupported 68K floating-point instruction 0x${words.slice(0, 4)} 0x${words.slice(4)} at 0x${pc}.`);
        }
        if (used === -3) throw new Error('Illegal instruction on the 68000 CPU.');
        if (used < 0) throw new Error('68K CPU accessed unmapped memory.');
        cycles += Math.max(used, 1);
    }
    if (failure) throw new Error(failure);
    if (status === null) throw new Error('68K cycle limit reached.');
    const decode = chunks => {
        const decoder = new TextDecoder();
        return chunks.map(bytes => decoder.decode(bytes, {stream: true})).join('') + decoder.decode();
    };
    return {stdout: decode(stdout), stderr: decode(stderr), exitCode: status, cycles};
}
