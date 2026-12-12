// SPDX-License-Identifier: MIT
/**
 * A bounded Z80 subroutine call on caller-owned RAM. No ROM, ports, events,
 * interrupts or host memory are mapped into the guest. The language frontend
 * supplies register pairs, argument descriptors and executable allocations.
 */
import {Z80} from './z80.js';
import {Z80_FORMS} from './z80-asm.js';
import {disasmZ80} from './z80-disasm.js';

const FRAME = 0xfffc;
const RETURN_PC = 0x0300;
const hex = value => '$' + value.toString(16).toUpperCase().padStart(4, '0');
const io = new Set(['IN', 'OUT', 'INI', 'IND', 'INIR', 'INDR', 'OUTI', 'OUTD', 'OTIR', 'OTDR']);

export class Z80CallError extends Error {
    constructor(code, message, pc = null, steps = 0) {
        super(pc === null ? message : `${message} at ${hex(pc)} after ${steps} instructions`);
        this.name = 'Z80CallError';
        this.code = code;
        this.pc = pc;
        this.steps = steps;
    }
}

// The full machine supports undocumented opcodes and ignored prefixes. Build
// a stricter decoder from the documented templates. A wildcard consumes one
// operand byte, including the displacement BEFORE a DD CB / FD CB opcode.
const decoder = {};
function insert(node, bytes, i, leaf) {
    if (i === bytes.length) {
        node.leaf = leaf;
        return;
    }
    const part = bytes[i];
    if (typeof part === 'string') {
        insert(node.any ??= {}, bytes, i + 1, leaf);
    } else {
        for (const byte of Array.isArray(part) ? part : [part]) {
            insert(node[byte] ??= {}, bytes, i + 1, leaf);
        }
    }
}
for (const [mnemonic, modes] of Object.entries(Z80_FORMS)) {
    for (const [mode, {bytes}] of Object.entries(modes)) insert(decoder, bytes, 0, {mnemonic, mode});
}

function codeBounds(executable) {
    const invalid = () => new Z80CallError('RANGES', 'Expected disjoint executable [start,end) ranges outside the return frame');
    if (!Array.isArray(executable) || !executable.length || executable.length > 65536) throw invalid();
    const ranges = Array.from(executable, range => {
        if (!Array.isArray(range) || range.length !== 2) throw invalid();
        const [start, end] = range;
        if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 65536 || start >= end ||
            (start < FRAME + 2 && end > FRAME)) throw invalid();
        return [start, end];
    }).sort((a, b) => a[0] - b[0]);
    if (ranges.some(([start], i) => i && ranges[i - 1][1] > start)) throw invalid();
    return address => {
        let low = 0, high = ranges.length;
        while (low < high) {
            const mid = (low + high) >>> 1;
            const [start, end] = ranges[mid];
            if (address < start) high = mid;
            else if (address >= end) low = mid + 1;
            else return end - address;
        }
        return 0;
    };
}

function taken(condition, flags) {
    if (!condition) return true;
    const mask = {NZ: 0x40, Z: 0x40, NC: 1, C: 1, PO: 4, PE: 4, P: 0x80, M: 0x80}[condition];
    return Boolean(flags & mask) === ['Z', 'C', 'PE', 'M'].includes(condition);
}

/**
 * Register inputs are 16-bit pairs. A trailing underscore selects a shadow
 * pair. USR returns signed main HL : shadow HL. RAM and all writes survive
 * return and faults. The synthetic CALL itself is outside the cycle budget.
 */
export function createZ80Call({
    memory, pc, executable = [[0x2000, 0x8000]], maxInstructions = 100000,
    af = 0, bc = 0, de = 0, hl = 0, af_ = 0, bc_ = 0, de_ = 0, hl_ = 0, ix = 0, iy = pc
} = {}) {
    if (!(memory instanceof Uint8Array) || memory.length !== 65536 ||
        (typeof SharedArrayBuffer !== 'undefined' && memory.buffer instanceof SharedArrayBuffer)) {
        throw new Z80CallError('MEMORY', 'Expected a private 65536-byte Uint8Array for guest RAM');
    }
    if (!Number.isInteger(pc) || pc < 0 || pc > 65535) throw new Z80CallError('ENTRY', 'Expected a 16-bit entry address');
    const pairs = {af, bc, de, hl, af_, bc_, de_, hl_, ix, iy};
    if (!Object.values(pairs).every(Number.isSafeInteger)) {
        throw new Z80CallError('REGISTER', 'Expected integer register pairs', pc);
    }
    if (!Number.isInteger(maxInstructions) || maxInstructions < 1 || maxInstructions > 1000000) {
        throw new Z80CallError('BUDGET', 'Expected an instruction limit from 1 to 1000000', pc);
    }
    const remaining = codeBounds(executable);
    if (!remaining(pc)) throw new Z80CallError('ENTRY', 'Entry outside executable guest RAM', pc);

    let steps = 0, done = false, writes = null;
    const read = address => memory[address];
    const cpu = new Z80({read, write(address, value) {
        if (writes) writes.push({address, previous: memory[address], value: value & 255});
        memory[address] = value;
    }});
    for (const [name, value] of Object.entries(pairs)) cpu[name] = value & 65535;
    cpu.pc = pc;
    cpu.sp = FRAME;
    memory[FRAME] = RETURN_PC & 255;
    memory[FRAME + 1] = RETURN_PC >> 8;

    function snapshot() {
        const {pc, sp, a, f, b, c, d, e, h, l, af, bc, de, hl, af_, bc_, de_, hl_,
            ix, iy, i, r, im, iff1, iff2, cycles} = cpu;
        const result = done ? (hl << 16) | hl_ : null;
        return {pc, sp, a, f, b, c, d, e, h, l, af, bc, de, hl, af_, bc_, de_, hl_,
            ix, iy, i, r, im, iff1, iff2, cycles, steps, done, result};
    }

    function retire(trace) {
        const {pc, sp} = cpu;
        const fault = (code, message) => new Z80CallError(code, message, pc, steps);
        if (done) throw fault('RETURNED', 'Guest call already returned');
        if (steps >= maxInstructions) throw fault('LIMIT', 'Guest instruction limit reached');
        if (memory.length !== 65536) throw fault('MEMORY', 'Guest RAM changed size during the call');
        const available = remaining(pc);
        if (!available) throw fault('FETCH', 'PC outside executable guest RAM');
        let node = decoder;
        for (let offset = 0; !node.leaf; offset++) {
            if (offset >= available) throw fault('FETCH', 'Instruction crosses the executable range boundary');
            node = node.any ?? node[read(pc + offset)];
            if (!node) throw fault('OPCODE', 'Unsupported Z80 opcode or prefix');
        }
        const {mnemonic, mode} = node.leaf;
        if (mnemonic === 'HALT') throw fault('HALT', 'HALT requires an interrupt source');
        if (mnemonic === 'RETI' || mnemonic === 'RETN') throw fault('INTERRUPT', 'No interrupt frame for ' + mnemonic);
        if (io.has(mnemonic)) throw fault('IO', 'No port bus for ' + mnemonic);
        if (mnemonic === 'RST') {
            const vector = read(pc) & 0x38;
            if (!remaining(vector)) throw fault('RST', 'No executable restart vector at ' + hex(vector));
        }
        const ret = mnemonic === 'RET' && taken(mode, cpu.f);
        const returning = ret && sp === FRAME;
        const invalidFrame = returning && (read(FRAME) | (read(FRAME + 1) << 8)) !== RETURN_PC;
        if (invalidFrame || (ret && !returning && sp > FRAME - 2)) {
            throw fault('RETURN', 'Invalid guest RET stack frame');
        }

        const before = trace && snapshot();
        const decoded = trace && disasmZ80(read, pc);
        writes = trace ? [] : null;
        cpu.step();
        steps++;
        done = returning && cpu.pc === RETURN_PC && cpu.sp === FRAME + 2;
        if (trace) return {...decoded, before, after: snapshot(), writes};
    }

    return {
        snapshot,
        step: () => retire(true),
        run(onStep) {
            if (onStep !== undefined && typeof onStep !== 'function') throw new TypeError('Expected an onStep function');
            while (!done) {
                if (onStep) onStep(retire(true));
                else retire(false);
            }
            return snapshot();
        }
    };
}
