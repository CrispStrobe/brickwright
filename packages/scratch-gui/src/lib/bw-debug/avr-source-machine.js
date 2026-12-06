// SPDX-License-Identifier: BSD-3-Clause
// The AVR facts a source stepper needs, read from the avr8js debug target
// that already owns the machine. Addresses are BYTES, as the target reports
// them and as avr-gcc's DWARF names them.
//
// AVR stack: post-decrement push, so it grows DOWN and a deeper frame has a
// smaller SP. CALL/RCALL/ICALL/EICALL and interrupt entry push the return
// address (a WORD address) low byte first, leaving it big-endian above SP:
// two bytes, or three on parts with a 22-bit PC (ATmega2560).

import {settleStep} from './settle-step.js';

/** Length in bytes of the call instruction with first word `w`, or 0. */
export function avrCallLength (w) {
    if ((w & 0xfe0e) === 0x940e) return 4; // CALL k
    if ((w & 0xf000) === 0xd000) return 2; // RCALL k
    if (w === 0x9509 || w === 0x9519) return 2; // ICALL, EICALL
    return 0;
}

export const avrReturns = w => w === 0x9508 || w === 0x9518; // RET, RETI

export function createAvrSourceMachine (target, {pcBytes = 2, vectorBytes = 0x100, sliceNs = 2_000_000} = {}) {
    const regs = () => target.regs();
    const word = address => {
        const bytes = target.readMem('code', address, 2);
        return bytes && bytes.length === 2 ? bytes[0] | (bytes[1] << 8) : null;
    };
    const stackedReturn = sp => {
        const bytes = target.readMem('sram', sp + 1, pcBytes);
        if (!bytes || bytes.length !== pcBytes) return null;
        let value = 0;
        for (const byte of bytes) value = value * 256 + byte;
        return value * 2;
    };
    const pc = () => regs().pc;
    const sp = () => regs().sp;

    return Object.freeze({
        pc,
        sp,
        deeper: (now, base) => now < base,
        shallower: (now, base) => now > base,
        stepInstruction () {
            const refusal = target.step('insn', 1);
            if (refusal) throw new Error(refusal.unsupported || 'the emulator refused an instruction step');
            settleStep(target);
            return undefined;
        },
        entered (prevPc, prevSp) {
            const now = sp();
            if (now !== prevSp - pcBytes) return null;
            const length = avrCallLength(word(prevPc) ?? 0);
            if (length) return {address: prevPc + length, kind: 'call'};
            // Not a call, yet the PC was pushed: an interrupt entered its vector.
            const here = pc();
            if (here < vectorBytes && here % 4 === 0) {
                const address = stackedReturn(now);
                if (address !== null) return {address, kind: 'interrupt'};
            }
            return null;
        },
        returned (prevPc) {
            const w = word(prevPc);
            return w !== null && avrReturns(w);
        },
        /** Run natively until `address` is reached with SP back at `frameSp`. */
        runUntil (address, frameSp, budget) {
            const handle = target.setBreakpoint({kind: 'code', addr: address});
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
                    if (ran === 'budget' || ran === 'running') continue;
                    const nowPc = pc();
                    const nowSp = sp();
                    if (nowPc === address && nowSp === frameSp) { outcome = 'hit'; break; }
                    if (nowPc === address && nowSp < frameSp) { target.run(); continue; }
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
