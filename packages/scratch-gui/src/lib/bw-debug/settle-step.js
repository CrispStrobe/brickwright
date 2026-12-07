// SPDX-License-Identifier: BSD-3-Clause
// Let one requested single step land.
//
// Each runFor(budget) slice must be long enough to complete an instruction.
// On a 12T 8051 (STC89, ~1-4.3 us per instruction at 11.0592 MHz), after a
// breakpoint stop, 1 us slices never complete one: the step stays pending,
// the target keeps reporting `running`, and the next run executes freely.
// A step halts after one instruction, so a longer budget cannot overrun.
export const STEP_SETTLE_NS = 100_000;

export function settleStep (target, {budgetNs = STEP_SETTLE_NS, attempts = 64} = {}) {
    for (let n = 0; n < attempts && target.state() === 'running'; n++) target.runFor(budgetNs);
    return target.state() !== 'running';
}
