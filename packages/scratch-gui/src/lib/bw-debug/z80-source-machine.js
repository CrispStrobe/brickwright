// SPDX-License-Identifier: BSD-3-Clause
// The Z80 facts a source stepper needs, read from bw-board's z80 debug target.
//
// The Z80 pushes the return address (2 bytes) for a call and the stack grows
// down: CALL nn (CD), the conditional CALL cc,nn (C4/CC/D4/DC/E4/EC/F4/FC) and
// RST n (C7..FF step 8) are calls; RET (C9), RET cc (C0..F8 step 8), RETI
// (ED 4D) and RETN (ED 45) return. A call is recognised by the instruction
// that ran: SP dropped by two and the word now on top of the stack is the
// instruction after it. A maskable or non-maskable interrupt also pushes the
// PC; it is recognised by the same push with the PC at 0x38 or 0x66 after an
// instruction that is not a call, and runs natively to its return like any
// unmapped code. SDCC calls through a function pointer with `jp (hl)` after
// pushing a return address itself, so stepping into such a call is not seen
// as an entry: the stepper runs it as part of the line.

import {settleStep} from './settle-step.js';

const RST = new Set([0xc7, 0xcf, 0xd7, 0xdf, 0xe7, 0xef, 0xf7, 0xff]);
const CALL_CC = new Set([0xc4, 0xcc, 0xd4, 0xdc, 0xe4, 0xec, 0xf4, 0xfc]);
const RET_CC = new Set([0xc0, 0xc8, 0xd0, 0xd8, 0xe0, 0xe8, 0xf0, 0xf8]);
const INTERRUPT_VECTORS = new Set([0x38, 0x66]);

/** Length of the call instruction starting with `op`, or 0. */
export const z80CallLength = op => (op === 0xcd || CALL_CC.has(op) ? 3 : RST.has(op) ? 1 : 0);

/** Does the instruction (`op`, `next` its second byte) return? */
export const z80Returns = (op, next) => op === 0xc9 || RET_CC.has(op) ||
    (op === 0xed && (next === 0x4d || next === 0x45));

export function createZ80SourceMachine (target, {sliceNs = 2_000_000} = {}) {
    const regs = () => target.regs();
    const read = (address, length) => {
        const bytes = target.readMem('mem', address & 0xffff, length);
        return bytes && bytes.length === length ? bytes : null;
    };
    const word = address => {
        const bytes = read(address, 2);
        return bytes ? bytes[0] | (bytes[1] << 8) : null;
    };
    const pc = () => regs().pc & 0xffff;
    const sp = () => regs().sp & 0xffff;
    // The stack grows down; compare SP across the 16-bit wrap.
    const below = (now, base) => ((now - base) & 0x8000) !== 0;

    return Object.freeze({
        pc,
        sp,
        deeper: (now, base) => below(now, base),
        shallower: (now, base) => now !== base && !below(now, base),
        /** Retire exactly one instruction. */
        stepInstruction () {
            const refusal = target.step('insn', 1);
            if (refusal) throw new Error(refusal.unsupported || 'the emulator refused an instruction step');
            settleStep(target);
            return undefined;
        },
        entered (prevPc, prevSp) {
            const nowSp = sp();
            if (nowSp !== ((prevSp - 2) & 0xffff)) return null;
            const bytes = read(prevPc, 1);
            if (!bytes) return null;
            const length = z80CallLength(bytes[0]);
            const pushed = word(nowSp);
            if (length && pushed === ((prevPc + length) & 0xffff)) return {address: pushed, kind: 'call'};
            if (!length && INTERRUPT_VECTORS.has(pc()) && pushed !== null) return {address: pushed, kind: 'interrupt'};
            return null;
        },
        returned (prevPc) {
            const bytes = read(prevPc, 2);
            return Boolean(bytes) && z80Returns(bytes[0], bytes[1]);
        },
        /**
         * Run natively until `address` is reached with SP back at `frameSp`. A
         * recursive activation reaching the same address deeper in the stack
         * is not the return being waited for.
         */
        runUntil (address, frameSp, budget) {
            const handle = target.setBreakpoint({kind: 'code', addr: address & 0xffff});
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
                    if (nowPc === (address & 0xffff) && nowSp === frameSp) { outcome = 'hit'; break; }
                    if (nowPc === (address & 0xffff) && below(nowSp, frameSp)) {
                        // Leave the deeper activation's hit before running on.
                        target.step('insn', 1);
                        settleStep(target);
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

/** The text a Z80 ROM's source map is checked against: origin and bytes. */
export function z80RomImageText (bytes, origin = 0) {
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return `z80-rom ${(origin & 0xffff).toString(16)}\n${hex}\n`;
}
