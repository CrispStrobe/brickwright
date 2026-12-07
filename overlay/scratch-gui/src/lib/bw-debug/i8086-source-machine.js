// SPDX-License-Identifier: BSD-3-Clause
// The 8086 facts a source stepper needs, read from bw-board's 8086 debug
// target (the DOS bench). `regs().pc` is the linear address (CS << 4) + IP and
// code breakpoints take linear addresses, so source maps here are linear too:
// a .COM's map is built at its segment offsets and relocated by the segment
// the program was loaded in (relocateSourceDebugInfo).
//
// SP is compared as the 16-bit offset in SS: a small-model program (every
// .COM) keeps one stack segment. A near CALL (E8, or FF /2) pushes the
// offset of the next instruction; a far CALL (9A, or FF /3) pushes CS and
// IP. An INT, or a hardware interrupt, pushes FLAGS, CS and IP (six bytes):
// the DOS bench answers INT 21h behind a trap that IRETs, so a service call
// is stepped over as an interrupt. RET, RETF (with or without an immediate)
// and IRET return.

import {settleStep} from './settle-step.js';

const CALL_NEAR = 0xe8;
const CALL_FAR = 0x9a;
const GROUP_FF = 0xff;
const INT3 = 0xcc;
const INT = 0xcd;
const INTO = 0xce;
const RETURNS = new Set([0xc3, 0xc2, 0xcb, 0xca, 0xcf]);
const PREFIXES = new Set([0x26, 0x2e, 0x36, 0x3e, 0xf0, 0xf2, 0xf3]);

export function createI8086SourceMachine (target, {sliceNs = 2_000_000} = {}) {
    const regs = () => target.regs();
    const read = (address, length) => {
        const bytes = target.readMem('mem', address & 0xfffff, length);
        return bytes && bytes.length === length ? bytes : null;
    };
    const stackWord = (offset, delta = 0) => {
        const bytes = read((regs().ss << 4) + ((offset + delta) & 0xffff), 2);
        return bytes ? bytes[0] | (bytes[1] << 8) : null;
    };
    const opcode = address => {
        // Skip segment overrides, LOCK and REP to the instruction itself.
        for (let k = 0; k < 4; k++) {
            const op = read(address + k, 1)?.[0];
            if (op === undefined || !PREFIXES.has(op)) return op === undefined ? null : {op, at: address + k};
        }
        return null;
    };
    const pc = () => regs().pc & 0xfffff;
    const sp = () => regs().sp & 0xffff;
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
            const decoded = opcode(prevPc);
            if (!decoded) return null;
            const {op} = decoded;
            const dropped = (prevSp - nowSp) & 0xffff;
            if (dropped === 2 && (op === CALL_NEAR || op === GROUP_FF)) {
                // The pushed offset is the next instruction's, in the caller's CS.
                const pushed = stackWord(nowSp);
                const prevIp = (prevPc - (regs().cs << 4)) & 0xffff;
                const length = (pushed - prevIp) & 0xffff;
                if (pushed !== null && length >= 2 && length <= 10) {
                    return {address: ((regs().cs << 4) + pushed) & 0xfffff, kind: 'call'};
                }
                return null;
            }
            if (dropped === 4 && (op === CALL_FAR || op === GROUP_FF)) {
                const ip = stackWord(nowSp);
                const cs = stackWord(nowSp, 2);
                if (ip !== null && cs !== null) return {address: ((cs << 4) + ip) & 0xfffff, kind: 'call'};
                return null;
            }
            if (dropped === 6) {
                const ip = stackWord(nowSp);
                const cs = stackWord(nowSp, 2);
                if (ip === null || cs === null) return null;
                // INT n, INT3 and INTO are the program's own calls into a
                // service; anything else is a hardware interrupt. Either runs
                // natively to its IRET.
                const software = op === INT || op === INT3 || op === INTO;
                return {address: ((cs << 4) + ip) & 0xfffff, kind: software ? 'call' : 'interrupt'};
            }
            return null;
        },
        returned (prevPc) {
            const decoded = opcode(prevPc);
            return Boolean(decoded) && RETURNS.has(decoded.op);
        },
        /**
         * Run natively until `address` is reached with SP back at `frameSp`. A
         * recursive activation reaching the same address deeper in the stack
         * is not the return being waited for.
         */
        runUntil (address, frameSp, budget) {
            const linear = address & 0xfffff;
            const handle = target.setBreakpoint({kind: 'code', addr: linear});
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
                    if (nowPc === linear && nowSp === frameSp) { outcome = 'hit'; break; }
                    if (nowPc === linear && below(nowSp, frameSp)) {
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
