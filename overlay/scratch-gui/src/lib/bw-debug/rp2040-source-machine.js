// SPDX-License-Identifier: BSD-3-Clause
// The Pico's source-stepping machine on bw-board's rp2040js debug target: the
// shared Cortex-M machine (Thumb BL/BLX calls, BX LR/POP {pc} returns), with
// one difference in how an exception arrives.
//
// LabWired retires the interrupted instruction and stacks the NEXT pc, which
// the Cortex-M machine reads back from the frame right after the step.
// rp2040js takes a pending exception at the START of an instruction step: the
// instruction at prevPc does not execute, the frame (based at
// ((prevSp - 32) & ~4)) stacks prevPc itself, and the handler's first
// instruction runs in the same step. Reporting that as an interrupt entry
// returning to prevPc would end the stepper's step without progress. So an
// exception taken during an instruction step runs natively back to the
// interrupted instruction and the step is retried: stepInstruction() retires
// one instruction of the stepped frame, or returns 'stopped' when a user
// breakpoint inside the handler halts it. entered() reports calls only.

import {createCortexMSourceMachine} from './cortexm-source-machine.js';
import {settleStep} from './settle-step.js';

const isExcReturn = value => (value >>> 0) >= 0xfffffff0;
// Stepper cost units (1000 per runFor slice) a handler may take to return.
const HANDLER_BUDGET = 200_000;
const RETRIES = 8;

export function createRp2040SourceMachine (target, options = {}) {
    const base = createCortexMSourceMachine(target, options);
    const word = address => {
        const bytes = target.readMem('sram', address >>> 0, 4);
        return bytes && bytes.length === 4 ?
            (bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24)) >>> 0 : null;
    };
    /** Did the last step take an exception instead of retiring prevPc? */
    const tookException = (prevPc, prevSp, prevLr) => {
        const now = target.regs();
        if (!isExcReturn(now.lr)) return false;
        const frame = ((prevSp - 32) & ~4) >>> 0;
        if ((now.sp >>> 0) > frame) return false;
        return word(frame + 24) === prevPc && word(frame + 20) === (prevLr >>> 0);
    };
    const stepOnce = () => {
        const refusal = target.step('insn', 1);
        if (refusal) throw new Error(refusal.unsupported || 'the emulator refused an instruction step');
        settleStep(target);
    };
    return Object.freeze({
        ...base,
        stepInstruction () {
            for (let attempt = 0; attempt < RETRIES; attempt++) {
                const prev = target.regs();
                const prevPc = (prev.pc >>> 0) & ~1;
                const prevSp = prev.sp >>> 0;
                stepOnce();
                if (!tookException(prevPc, prevSp, prev.lr)) return undefined;
                // The handler runs natively back to the interrupted instruction.
                const run = base.runUntil(prevPc, prevSp, HANDLER_BUDGET);
                if (run.outcome !== 'hit') return 'stopped';
            }
            // An interrupt storm: leave the PC where the last retry put it.
            return undefined;
        },
        entered (prevPc, prevSp) {
            const entry = base.entered(prevPc, prevSp);
            return entry && entry.kind === 'call' ? entry : null;
        }
    });
}

/** The text an RP2040 SRAM image's source map is checked against. */
export function rp2040SramImageText (bytes, origin = 0x20000000) {
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return `rp2040-sram ${(origin >>> 0).toString(16)}\n${hex}\n`;
}
