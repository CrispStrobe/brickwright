// SPDX-License-Identifier: BSD-3-Clause
// Source-level stepping for an execution owner that can retire one machine
// instruction at a time and run natively to an address.
//
// Granularity and call policy are separate questions:
//
//   unit 'statement'  stop at every statement entry, even on the same line
//   unit 'line'       stop when a different line starts, or the same line is
//                     re-entered by a backward jump (a one-line loop) or in a
//                     different frame (recursion)
//   call 'into'       authored callees stop at their first statement
//   call 'over'       calls made from this frame complete natively
//   call 'out'        run until this frame returns; the stop may be mid-line
//
// Unmapped callees (runtime library, delay loops) and interrupts are never
// single-stepped: the stepper plants the return address and lets the machine
// run at full speed, so a step over `delay_ms(500)` costs one native run, not
// half a million round trips. A user breakpoint reached on the way ends the
// step with reason 'breakpoint', and an interrupt that hits one is reported as
// such, never as an ordinary step.
//
// The engine never blocks: advance(budget) does a bounded amount of work and
// returns {done:false} until the step lands, so a host can keep its UI live
// and Pause can cancel a step that is still searching.

export const SOURCE_STEP_COMMANDS = Object.freeze({
    statement: Object.freeze({unit: 'statement', call: 'into'}),
    line: Object.freeze({unit: 'line', call: 'into'}),
    'line-over': Object.freeze({unit: 'line', call: 'over'}),
    'line-out': Object.freeze({unit: 'line', call: 'out'})
});

export const SOURCE_STEP_KINDS = Object.freeze(Object.keys(SOURCE_STEP_COMMANDS));

/**
 * @param {object} options
 * @param {object} options.info debug information (code-debug-info.js)
 * @param {object} options.machine
 *   pc(), sp(), stepInstruction(),
 *   entered(prevPc, prevSp) -> {address, kind:'call'|'interrupt'} | null,
 *   returned(prevPc, prevSp) -> boolean (the last instruction left a frame),
 *   shallower(sp, base) / deeper(sp, base) -> boolean,
 *   linkRegisterCalls (optional, true for Cortex-M and RISC-V): a call keeps
 *     its return address in a register, so a leaf that saves nothing returns
 *     with SP unchanged,
 *   runUntil(address, sp, budget) -> {outcome:'hit'|'budget'|'stopped', cost}
 */
export function createSourceStep ({info, machine, unit = 'line', call = 'into', maxInstructions = 1_000_000}) {
    if (!info || !machine) throw new TypeError('a source step needs debug information and a machine');
    if (!['statement', 'line'].includes(unit)) throw new TypeError(`unknown source step unit: ${unit}`);
    if (!['into', 'over', 'out'].includes(call)) throw new TypeError(`unknown call policy: ${call}`);
    const startPc = machine.pc();
    const startSp = machine.sp();
    const startLocation = info.locate(startPc);
    let line = startLocation?.line ?? null;
    let lineSp = startSp;
    let executed = 0;
    let pendingReturn = null;
    let result = null;
    // Calls this step descended into and has not yet returned from.
    let descended = 0;
    const linkCalls = machine.linkRegisterCalls === true;

    const finish = (reason, extra = {}) => {
        const pc = machine.pc();
        result = Object.freeze({done: true, reason, pc, executed, location: info.locate(pc), ...extra});
        return result;
    };

    // Is arriving at `pc` (from `prevPc`, at stack `sp`) the end of the step?
    const arrival = (prevPc, pc, sp) => {
        if (call === 'out') return null;
        const location = info.locate(pc);
        if (!location || !location.exact || location.origin !== 'authored') return null;
        if (call === 'over' && machine.deeper(sp, startSp)) return null;
        if (unit === 'statement' || location.line !== line || pc <= prevPc || sp !== lineSp) return finish('step');
        return null;
    };

    return Object.freeze({
        start: Object.freeze({pc: startPc, sp: startSp, location: startLocation, unit, call}),
        get result () { return result; },
        advance (budget = 20000) {
            if (result) return result;
            let used = 0;
            while (used < budget) {
                if (pendingReturn) {
                    const run = machine.runUntil(pendingReturn.address, pendingReturn.sp, budget - used);
                    used += Math.max(1, Number(run?.cost) || 1);
                    if (run?.outcome === 'budget') continue;
                    if (run?.outcome !== 'hit') {
                        return finish('breakpoint', {during: pendingReturn.kind});
                    }
                    const landed = pendingReturn;
                    pendingReturn = null;
                    // Back in the frame that made the call. The return address
                    // may itself begin the next statement (a call that ends its
                    // line), so it is judged like any other arrival.
                    const stop = arrival(landed.callPc, machine.pc(), machine.sp());
                    if (stop) return stop;
                    continue;
                }
                if (executed >= maxInstructions) return finish('step-limit');
                const prevPc = machine.pc();
                const prevSp = machine.sp();
                const halted = machine.stepInstruction();
                executed++;
                used++;
                if (halted === 'stopped') return finish('breakpoint');
                const pc = machine.pc();
                const sp = machine.sp();
                const entry = machine.entered(prevPc, prevSp);
                if (entry) {
                    const target = info.locate(pc);
                    const descend = call === 'into' && entry.kind === 'call' &&
                        target && target.origin === 'authored';
                    if (!descend) {
                        pendingReturn = {address: entry.address, sp: prevSp, kind: entry.kind, callPc: prevPc};
                        continue;
                    }
                    descended++;
                }
                if (machine.returned(prevPc, prevSp)) {
                    // A return leaves the starting frame when SP rises above
                    // it, or, where calls link through a register, when it is
                    // not the return of a call this step descended into and SP
                    // is back where the step began (a leaf that saved nothing).
                    const leaves = machine.shallower(sp, startSp) ||
                        (linkCalls && descended === 0 && sp === startSp);
                    if (descended > 0 && !machine.shallower(sp, startSp)) descended--;
                    // Leaving the starting frame ends Step out, and ends any
                    // step at the caller's line: the caller is mid-statement,
                    // exactly where a native debugger's `finish` reports it.
                    if (leaves && (call === 'out' || info.locate(pc)?.origin === 'authored')) return finish('return');
                }
                const stop = arrival(prevPc, pc, sp);
                if (stop) return stop;
            }
            return Object.freeze({done: false, executed});
        },
        /** Pause while a step is still searching: report where it actually is. */
        cancel () {
            return result || finish('pause');
        }
    });
}
