// SPDX-License-Identifier: BSD-3-Clause
// An ACK CP/M (8080) program on bw-board's Z80 target. The Z80 machine's
// call and return rules hold for a call to an ACK-compiled function, which
// returns through the runtime's epilogue (SP back to the caller's, then RET).
// They do not hold for the runtime's helpers: each function's entry CALLs a
// prologue helper that pops its own return address, saves the frame pointer
// (POP H; PUSH B ...) and jumps back by PCHL with SP lowered, and the RST and
// arithmetic helpers pop their operands. Running one of those natively to its
// "return" at the caller's SP would never finish.
//
// So a call counts only when its target is an ACK function: one that begins
// with a CALL to a prologue helper (POP H; PUSH B). Every other call is
// stepped through as part of the line.

import {createZ80SourceMachine} from './z80-source-machine.js';

const CALL = 0xcd;
const POP_H = 0xe1;
const PUSH_B = 0xc5;

export function createAckCpmSourceMachine (target) {
    const base = createZ80SourceMachine(target);
    const read = (address, length) => {
        const bytes = target.readMem('mem', address & 0xffff, length);
        return bytes && bytes.length === length ? bytes : null;
    };
    /** Does the code at `address` begin an ACK-compiled function? */
    const ackFunction = address => {
        const entry = read(address, 3);
        if (!entry || entry[0] !== CALL) return false;
        const helper = read(entry[1] | (entry[2] << 8), 2);
        return Boolean(helper) && helper[0] === POP_H && helper[1] === PUSH_B;
    };
    return Object.freeze({
        ...base,
        entered (prevPc, prevSp) {
            const entry = base.entered(prevPc, prevSp);
            if (!entry || entry.kind !== 'call') return entry;
            return ackFunction(base.pc()) ? entry : null;
        }
    });
}
