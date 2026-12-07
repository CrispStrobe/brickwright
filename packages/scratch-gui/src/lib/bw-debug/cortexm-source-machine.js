// SPDX-License-Identifier: BSD-3-Clause
// The Cortex-M (Thumb) facts a source stepper needs, read from the LabWired
// debug target that already owns the machine. Like the 8051 machine, every
// call is a bounded, synchronous request made between frames.
//
// Cortex-M stack: full descending, so a deeper frame has a SMALLER SP.
// BL/BLX put the return address in LR and leave SP alone, so a call is
// recognised by the instruction that ran, not by a stack change: the frame
// that made the call has the SP it had before the BL, and its return lands
// back at that SP. Exception entry pushes eight words (R0-R3, R12, LR, PC,
// xPSR; nine with alignment padding) and loads an EXC_RETURN value into LR;
// the interrupted PC is the sixth stacked word.

import {settleStep} from './settle-step.js';

const isExcReturn = value => (value >>> 0) >= 0xfffffff0;

/** Length of the call instruction at `at` (BL: 4, BLX/BL register: 2), or 0. */
export function thumbCallLength (hw1, hw2) {
    if ((hw1 & 0xff87) === 0x4780) return 2; // BLX Rm
    if ((hw1 & 0xf800) === 0xf000 && hw2 !== null && (hw2 & 0xd000) === 0xd000) return 4; // BL imm
    return 0;
}

/** Does the instruction leave a frame: BX LR, POP {..., PC}, or a 32-bit POP/LDM with PC? */
export function thumbReturns (hw1, hw2) {
    if (hw1 === 0x4770) return true; // BX LR
    if ((hw1 & 0xff00) === 0xbd00) return true; // POP {..., PC}
    if (hw1 === 0xe8bd && hw2 !== null && (hw2 & 0x8000)) return true; // POP.W {..., PC}
    if (hw1 === 0xf85d && hw2 === 0xfb04) return true; // LDR.W PC, [SP], #4
    return false;
}

export function createCortexMSourceMachine (target, {sliceNs = 2_000_000} = {}) {
    const regs = () => target.regs();
    const halfword = address => {
        const bytes = target.readMem('code', address >>> 0, 2);
        return bytes && typeof bytes.length === 'number' && bytes.length === 2 ? bytes[0] | (bytes[1] << 8) : null;
    };
    const word = address => {
        const bytes = target.readMem('sram', address >>> 0, 4);
        return bytes && bytes.length === 4 ?
            (bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24)) >>> 0 : null;
    };
    const pc = () => (regs().pc >>> 0) & ~1;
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
            const here = pc();
            const now = regs();
            // Exception entry: eight or nine words stacked and EXC_RETURN in LR.
            const pushed = (prevSp - sp()) >>> 0;
            if ((pushed === 32 || pushed === 36) && isExcReturn(now.lr)) {
                const stacked = word(sp() + 24);
                if (stacked !== null) return {address: stacked & ~1, kind: 'interrupt'};
            }
            const hw1 = halfword(prevPc);
            if (hw1 === null) return null;
            const length = thumbCallLength(hw1, halfword(prevPc + 2));
            if (!length || here === prevPc + length) return null;
            // A call leaves SP where it was; LR holds the return (Thumb bit set).
            if (sp() !== prevSp || ((now.lr >>> 0) & ~1) !== prevPc + length) return null;
            return {address: prevPc + length, kind: 'call'};
        },
        returned (prevPc) {
            const hw1 = halfword(prevPc);
            return hw1 !== null && thumbReturns(hw1, halfword(prevPc + 2));
        },
        /**
         * Run natively until `address` is reached with SP back at `frameSp`. A
         * recursive activation reaching the same address deeper in the stack
         * (smaller SP) is not the return being waited for.
         */
        runUntil (address, frameSp, budget) {
            const handle = target.setBreakpoint({kind: 'code', addr: address & ~1});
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
                    if (nowPc === (address & ~1) && nowSp === frameSp) { outcome = 'hit'; break; }
                    if (nowPc === (address & ~1) && nowSp < frameSp) {
                        target.run();
                        continue;
                    }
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
