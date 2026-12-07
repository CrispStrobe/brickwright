// SPDX-License-Identifier: BSD-3-Clause
// The 6502 facts a source stepper needs, read from bw-board's 6502 debug
// target (the Eater breadboard computer).
//
// JSR (20) pushes the address of its own last byte (two bytes) and the 8-bit
// stack pointer S counts down in page 1: a call is recognised by S dropping
// by two after a JSR with that word on the stack. RTS (60) and RTI (40)
// return. An IRQ, NMI or BRK pushes three bytes; it is recognised by S
// dropping by three after an instruction that is not a JSR, and runs natively
// to its return like any unmapped code. cc65's C keeps its locals on a
// separate software stack, but calls and returns are JSR and RTS, so S alone
// orders the frames.

import {settleStep} from './settle-step.js';

const JSR = 0x20;
const RTS = 0x60;
const RTI = 0x40;

export function createM6502SourceMachine (target, {sliceNs = 2_000_000} = {}) {
    const regs = () => target.regs();
    const read = (address, length) => {
        const bytes = target.readMem('mem', address & 0xffff, length);
        return bytes && bytes.length === length ? bytes : null;
    };
    const pc = () => regs().pc & 0xffff;
    const sp = () => regs().sp & 0xff;
    // S wraps within page 1; compare across the wrap.
    const below = (now, base) => ((now - base) & 0x80) !== 0;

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
            const op = read(prevPc, 1)?.[0];
            if (op === JSR && nowSp === ((prevSp - 2) & 0xff)) {
                const stacked = read(0x100 + ((nowSp + 1) & 0xff), 2);
                const pushed = stacked ? stacked[0] | (stacked[1] << 8) : null;
                if (pushed === ((prevPc + 2) & 0xffff)) return {address: (prevPc + 3) & 0xffff, kind: 'call'};
                return null;
            }
            if (op !== JSR && nowSp === ((prevSp - 3) & 0xff)) {
                const stacked = read(0x100 + ((nowSp + 2) & 0xff), 2);
                if (stacked) return {address: stacked[0] | (stacked[1] << 8), kind: 'interrupt'};
            }
            return null;
        },
        returned (prevPc) {
            const op = read(prevPc, 1)?.[0];
            return op === RTS || op === RTI;
        },
        /**
         * Run natively until `address` is reached with S back at `frameSp`. A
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

/** The text a 6502 ROM's source map is checked against: origin and bytes. */
export function m6502RomImageText (bytes, origin = 0x8000) {
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return `m6502-rom ${(origin & 0xffff).toString(16)}\n${hex}\n`;
}
