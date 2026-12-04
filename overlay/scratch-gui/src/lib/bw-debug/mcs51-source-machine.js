// SPDX-License-Identifier: BSD-3-Clause
// The 8051 facts a source stepper needs, read from the emu8051 debug target
// that already owns the machine. Nothing here schedules on its own: each call
// is a bounded, synchronous request the session owner makes between frames.
//
// 8051 stack: SP pre-increments on push, so the stack grows UP and a deeper
// frame has a larger SP. LCALL/ACALL and interrupt entry push the return
// address low byte first, leaving it at iram[SP-1] (low) and iram[SP] (high).

const LCALL = 0x12;
const RET = 0x22;
const RETI = 0x32;
const isAcall = opcode => (opcode & 0x1f) === 0x11;
// Vectors at 0x0003 + 8n (INT0, T0, INT1, T1, UART, T2, and STC extensions).
const isInterruptVector = pc => pc >= 3 && pc < 0x100 && (pc - 3) % 8 === 0;

export function createMcs51SourceMachine (target, {sliceNs = 2_000_000} = {}) {
    const regs = () => target.regs();
    const byte = (space, address) => {
        const value = target.readMem(space, address & (space === 'code' ? 0xffff : 0xff), 1);
        return value && typeof value.length === 'number' ? value[0] : 0;
    };
    const code = address => byte('code', address);

    // The budget must outlast any single instruction. On a 12T part (STC89)
    // one instruction takes up to ~4.3 us at 11.0592 MHz; a budget that
    // expires first makes the target resume a free run and lose the step.
    // A step halts after one instruction, so a longer budget cannot overrun.
    const settle = () => {
        for (let n = 0; n < 64 && target.state() === 'running'; n++) target.runFor(100_000);
    };

    return Object.freeze({
        pc: () => regs().pc & 0xffff,
        sp: () => regs().sp & 0xff,
        deeper: (sp, base) => sp > base,
        shallower: (sp, base) => sp < base,
        /** Retire exactly one instruction. 'stopped' if a watchpoint ended it. */
        stepInstruction () {
            const refusal = target.step('insn', 1);
            if (refusal) throw new Error(refusal.unsupported || 'the emulator refused an instruction step');
            settle();
            return undefined;
        },
        entered (prevPc, prevSp) {
            const sp = regs().sp & 0xff;
            if (sp !== ((prevSp + 2) & 0xff)) return null;
            const pc = regs().pc & 0xffff;
            const opcode = code(prevPc);
            const kind = opcode === LCALL || isAcall(opcode) ? 'call' : isInterruptVector(pc) ? 'interrupt' : null;
            if (!kind) return null;
            const address = byte('iram', sp - 1) | (byte('iram', sp) << 8);
            return {address, kind};
        },
        returned (prevPc) {
            const opcode = code(prevPc);
            return opcode === RET || opcode === RETI;
        },
        /**
         * Run natively until `address` is reached in the frame whose SP is
         * `sp`. A recursive activation reaching the same return address
         * deeper in the stack is not the return being waited for.
         */
        runUntil (address, sp, budget) {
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
                    if (ran === 'budget') continue;
                    const now = regs();
                    if ((now.pc & 0xffff) === address && (now.sp & 0xff) === sp) { outcome = 'hit'; break; }
                    if ((now.pc & 0xffff) === address && (now.sp & 0xff) > sp) {
                        // A deeper activation of the same caller: keep going.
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
