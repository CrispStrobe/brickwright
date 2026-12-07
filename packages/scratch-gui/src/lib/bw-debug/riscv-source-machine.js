// SPDX-License-Identifier: BSD-3-Clause
// The RV32 facts a source stepper needs, read from bw-board's riscv32 debug
// target, which already owns the machine. Like the Cortex-M machine, every
// call is a bounded, synchronous request made between frames.
//
// RISC-V calls are JAL/JALR with a link register (ra, or t0 as the alternate
// link) as rd, and their compressed forms C.JAL (RV32) and C.JALR. They leave
// SP alone and put the return address in the link register, so a call is
// recognised by the instruction that ran: the calling frame keeps the SP it
// had, and its return lands back at that SP. Returns are JALR x0 through a
// link register (`ret`, `jr t0`) and C.JR of one. The stack grows down.
//
// Code's RISC-V console programs run with ECALL handled by the machine (no
// trap) and no interrupt sources, so trap entry is not modelled here.

import {settleStep} from './settle-step.js';

const LINK = new Set([1, 5]); // ra, t0

/** Length in bytes of the instruction whose first halfword is `h`. */
export const riscvInstructionLength = h => ((h & 3) === 3 ? 4 : 2);

/** Length of the call instruction (`h` its first halfword, `w` the 32-bit word), or 0. */
export function riscvCallLength (h, w) {
    if ((h & 3) !== 3) {
        if ((h & 0xe003) === 0x2001) return 2; // C.JAL (RV32)
        if ((h & 0xf07f) === 0x9002 && ((h >> 7) & 31) !== 0) return 2; // C.JALR rs1 (not C.EBREAK)
        return 0;
    }
    if (w === null) return 0;
    const opcode = w & 0x7f;
    const rd = (w >>> 7) & 31;
    if (opcode === 0x6f && LINK.has(rd)) return 4; // JAL ra/t0
    if (opcode === 0x67 && ((w >>> 12) & 7) === 0 && LINK.has(rd)) return 4; // JALR ra/t0
    return 0;
}

/** Does the instruction return through a link register: `ret`, `jr t0`, C.JR ra/t0? */
export function riscvReturns (h, w) {
    if ((h & 3) !== 3) return (h & 0xf07f) === 0x8002 && LINK.has((h >> 7) & 31); // C.JR
    if (w === null) return false;
    return (w & 0x7f) === 0x67 && ((w >>> 12) & 7) === 0 && ((w >>> 7) & 31) === 0 &&
        LINK.has((w >>> 15) & 31) && (w >>> 20) === 0; // JALR x0, 0(ra/t0)
}

export function createRiscvSourceMachine (target, {sliceNs = 2_000_000} = {}) {
    const regs = () => target.regs();
    const read = (address, length) => {
        const bytes = target.readMem('mem', address >>> 0, length);
        return bytes && bytes.length === length ? bytes : null;
    };
    const instruction = address => {
        const bytes = read(address, 4);
        if (!bytes) return {h: null, w: null};
        const h = bytes[0] | (bytes[1] << 8);
        return {h, w: (h | (bytes[2] << 16) | (bytes[3] << 24)) >>> 0};
    };
    const pc = () => regs().pc >>> 0;
    const sp = () => regs().sp >>> 0;

    return Object.freeze({
        pc,
        sp,
        // BL/BLX and JAL/JALR keep the return address in LR or ra.
        linkRegisterCalls: true,
        deeper: (now, base) => now < base,
        shallower: (now, base) => now > base,
        /** Retire exactly one instruction. */
        stepInstruction () {
            const refusal = target.step('insn', 1);
            if (refusal) throw new Error(refusal.unsupported || 'the emulator refused an instruction step');
            settleStep(target);
            return undefined;
        },
        entered (prevPc, prevSp) {
            const {h, w} = instruction(prevPc);
            if (h === null) return null;
            const length = riscvCallLength(h, w);
            if (!length || pc() === prevPc + length || sp() !== prevSp) return null;
            const link = regs();
            const rd = (h & 3) === 3 ? (w >>> 7) & 31 : 1;
            const linked = (rd === 5 ? link.t0 : link.ra) >>> 0;
            return linked === prevPc + length ? {address: prevPc + length, kind: 'call'} : null;
        },
        returned (prevPc) {
            const {h, w} = instruction(prevPc);
            return h !== null && riscvReturns(h, w);
        },
        /**
         * Run natively until `address` is reached with SP back at `frameSp`. A
         * recursive activation reaching the same address deeper in the stack
         * (smaller SP) is not the return being waited for.
         */
        runUntil (address, frameSp, budget) {
            const handle = target.setBreakpoint({kind: 'code', addr: address >>> 0});
            if (typeof handle !== 'number') {
                throw new Error(handle?.unsupported || 'the emulator refused a temporary breakpoint');
            }
            let outcome = 'budget';
            let cost = 0;
            try {
                target.run();
                const slices = Math.max(1, Math.ceil(budget / 1000));
                for (let n = 0; n < slices; n++) {
                    const ran = target.runFor(sliceNs);
                    cost += 1000;
                    if (ran === 'running' || ran === 'budget') continue;
                    const nowPc = pc();
                    const nowSp = sp();
                    if (nowPc === address >>> 0 && nowSp === frameSp) { outcome = 'hit'; break; }
                    if (nowPc === address >>> 0 && nowSp < frameSp) { target.run(); continue; }
                    outcome = 'stopped';
                    break;
                }
                if (outcome === 'budget' && target.state() === 'running') target.halt();
            } finally {
                target.clearBreakpoint(handle);
            }
            return {outcome, cost};
        }
    });
}

/**
 * The text a RISC-V image's source map is checked against: entry and every
 * segment's address and bytes, so a map binds only to the exact image built
 * with it. Code and the runner compute it the same way.
 */
export function riscvImageText (image) {
    const hex = bytes => Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return [`entry ${(image.entry >>> 0).toString(16)}`,
        ...image.segments.map(({addr, bytes}) => `${(addr >>> 0).toString(16)} ${hex(bytes)}`)].join('\n') + '\n';
}
