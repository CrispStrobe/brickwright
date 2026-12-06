// SPDX-License-Identifier: BSD-3-Clause
// The stepping rules against a scripted machine: cases one compiler's output
// does not reach (two sites on one line, interrupts, recursion, limits).
import assert from 'node:assert/strict';
import test from 'node:test';

import {createSourceDebugInfo} from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {createSourceStep, SOURCE_STEP_COMMANDS, SOURCE_STEP_KINDS} from '../overlay/scratch-gui/src/lib/code-source-stepper.js';

const info = sites => createSourceDebugInfo({source: {id: 'doc', digest: 'd'}, image: {digest: 'i'},
    sites: sites.map(([start, end, line]) => ({start, end, line}))});

/**
 * program: address -> {op, to}. ops: nop, jmp, call, ret, recurse (call `to`
 * while depth < limit). `irq` = {after, vector}: an interrupt is taken after
 * that many retired instructions. `breaks`: user breakpoints for runUntil.
 */
function machine (program, {pc = 0, irq = null, breaks = new Set(), recurseLimit = 1} = {}) {
    const state = {pc, sp: 0x20, stack: [], retired: 0, singleSteps: 0, depth: 0};
    const exec = () => {
        const insn = program[state.pc] || {op: 'nop'};
        const call = to => { state.stack.push(state.pc + 1); state.sp += 2; state.pc = to; };
        if (insn.op === 'jmp') state.pc = insn.to;
        else if (insn.op === 'call') call(insn.to);
        else if (insn.op === 'recurse' && state.depth < recurseLimit) { state.depth++; call(insn.to); }
        else if (insn.op === 'ret') { state.pc = state.stack.pop(); state.sp -= 2; }
        else state.pc++;
        state.retired++;
        if (irq && state.retired === irq.after) {
            state.stack.push(state.pc); state.sp += 2; state.pc = irq.vector; state.irqTaken = true;
        }
    };
    return {
        state,
        pc: () => state.pc,
        sp: () => state.sp,
        deeper: (sp, base) => sp > base,
        shallower: (sp, base) => sp < base,
        stepInstruction () { state.singleSteps++; exec(); },
        entered (prevPc, prevSp) {
            if (state.sp !== prevSp + 2) return null;
            const op = program[prevPc]?.op;
            const kind = state.irqTaken ? 'interrupt' : op === 'call' || op === 'recurse' ? 'call' : null;
            state.irqTaken = false;
            return kind ? {address: state.stack[state.stack.length - 1], kind} : null;
        },
        returned: prevPc => program[prevPc]?.op === 'ret',
        runUntil (address, sp, budget) {
            for (let n = 0; n < budget; n++) {
                exec();
                if (state.pc === address && state.sp === sp) return {outcome: 'hit', cost: n + 1};
                if (breaks.has(state.pc)) return {outcome: 'stopped', cost: n + 1};
            }
            return {outcome: 'budget', cost: budget};
        }
    };
}

const run = (map, cpu, unit, call = 'into', options = {}) => {
    const engine = createSourceStep({info: map, machine: cpu, unit, call, ...options});
    let result = engine.advance(options.budget || 1000);
    for (let n = 0; n < 1000 && !result.done; n++) result = engine.advance(options.budget || 1000);
    return result;
};

test('the published commands separate granularity from call policy', () => {
    assert.deepEqual(SOURCE_STEP_KINDS, ['statement', 'line', 'line-over', 'line-out']);
    assert.deepEqual(SOURCE_STEP_COMMANDS['line-over'], {unit: 'line', call: 'over'});
    assert.throws(() => createSourceStep({info: info([]), machine: machine({}), unit: 'block'}), /unit/);
    assert.throws(() => createSourceStep({info: info([]), machine: machine({}), call: 'sideways'}), /call policy/);
});

test('two statements on one line stop twice by statement and once by line', () => {
    const map = info([[0, 1, 1], [1, 2, 1], [2, 3, 2]]);
    assert.equal(run(map, machine({}), 'statement').pc, 1);
    const result = run(map, machine({}), 'line');
    assert.deepEqual([result.pc, result.location.line, result.reason], [2, 2, 'step']);
});

test('a one-line loop can be stepped: the backward jump is a new line event', () => {
    const map = info([[3, 5, 7], [5, 6, 8]]);
    const result = run(map, machine({3: {op: 'nop'}, 4: {op: 'jmp', to: 3}}, {pc: 3}), 'line');
    assert.deepEqual([result.pc, result.location.line, result.executed], [3, 7, 2]);
});

test('a recursive activation of the same line is a new stop', () => {
    const map = info([[0x30, 0x32, 20], [0x32, 0x33, 21]]);
    const program = {0x30: {op: 'nop'}, 0x31: {op: 'recurse', to: 0x30}, 0x32: {op: 'ret'}};
    const into = run(map, machine(program, {pc: 0x30}), 'line');
    assert.deepEqual([into.pc, into.location.line], [0x30, 20]);
    const over = run(map, machine(program, {pc: 0x30}), 'line', 'over');
    assert.deepEqual([over.pc, over.location.line], [0x32, 21], 'over completes the recursive call');
});

test('unmapped callees and interrupts run natively; a breakpoint inside them is named', () => {
    const map = info([[0, 2, 1], [2, 3, 2], [0x20, 0x22, 9]]);
    const program = {0: {op: 'nop'}, 1: {op: 'call', to: 0x80}, 0x21: {op: 'ret'}};
    for (let a = 0x80; a < 0xc0; a++) program[a] = {op: 'nop'};
    program[0xc0] = {op: 'ret'};
    const cpu = machine(program, {irq: {after: 1, vector: 0x20}});
    const result = run(map, cpu, 'line');
    assert.deepEqual([result.pc, result.location.line, result.reason], [2, 2, 'step']);
    assert.equal(cpu.state.singleSteps, 2, 'only the two mapped instructions were single-stepped');
    const caught = run(map, machine(program, {irq: {after: 1, vector: 0x20}, breaks: new Set([0x21])}), 'line');
    assert.deepEqual([caught.reason, caught.during, caught.location.line], ['breakpoint', 'interrupt', 9]);
});

test('runaway steps end with a named limit and Pause reports the real location', () => {
    const map = info([[5, 7, 5], [7, 8, 6]]);
    const program = {5: {op: 'nop'}, 6: {op: 'jmp', to: 6}};
    const limited = run(map, machine(program, {pc: 5}), 'line', 'into', {maxInstructions: 50});
    assert.deepEqual([limited.reason, limited.pc, limited.executed], ['step-limit', 6, 50]);
    const engine = createSourceStep({info: map, machine: machine(program, {pc: 5}), unit: 'line'});
    assert.equal(engine.advance(10).done, false);
    const paused = engine.cancel();
    assert.deepEqual([paused.reason, paused.location.line, paused.location.exact], ['pause', 5, false]);
    assert.equal(engine.advance(10), paused, 'a finished step stays finished');
});

/** A link-register machine (BL/JAL): calls keep SP, only a frame push moves it. */
function linkMachine (program, {pc = 0, lr = 0x7f} = {}) {
    const state = {pc, sp: 0x20, lr};
    const exec = () => {
        const insn = program[state.pc] || {op: 'nop'};
        if (insn.op === 'bl') { state.lr = state.pc + 1; state.pc = insn.to; }
        else if (insn.op === 'push') { state.saved = state.lr; state.sp -= 8; state.pc++; }
        else if (insn.op === 'pop-pc') { state.sp += 8; state.pc = state.saved; }
        else if (insn.op === 'bx-lr') state.pc = state.lr;
        else if (insn.op === 'jmp') state.pc = insn.to;
        else state.pc++;
    };
    return {
        state,
        linkRegisterCalls: true,
        pc: () => state.pc,
        sp: () => state.sp,
        deeper: (now, base) => now < base,
        shallower: (now, base) => now > base,
        stepInstruction () { exec(); },
        entered: (prevPc, prevSp) => program[prevPc]?.op === 'bl' && state.sp === prevSp
            ? {address: prevPc + 1, kind: 'call'} : null,
        returned: prevPc => ['bx-lr', 'pop-pc'].includes(program[prevPc]?.op),
        runUntil (address, sp, budget) {
            for (let n = 0; n < budget; n++) {
                exec();
                if (state.pc === address && state.sp === sp) return {outcome: 'hit', cost: n + 1};
            }
            return {outcome: 'budget', cost: budget};
        }
    };
}

test('link-register calls: Step out of a frameless leaf ends at its BX LR', () => {
    // main 0..3 calls leaf 0x10..0x12 at 1; main spins at 3.
    const program = {1: {op: 'bl', to: 0x10}, 3: {op: 'jmp', to: 3}, 0x12: {op: 'bx-lr'}};
    const map = info([[0, 2, 1], [2, 4, 2], [0x10, 0x11, 10], [0x11, 0x13, 11]]);
    const cpu = linkMachine(program, {pc: 0x10, lr: 2});
    const result = run(map, cpu, 'line', 'out');
    assert.equal(result.reason, 'return');
    assert.equal(result.pc, 2);
    assert.equal(result.location.line, 2);
});

test('link-register calls: a step into a leaf and back does not count as leaving main', () => {
    // From line 1 (the call), step into the leaf, then step out of it: the
    // leaf's return belongs to the descended call, not to main.
    const program = {1: {op: 'bl', to: 0x10}, 3: {op: 'jmp', to: 3}, 0x12: {op: 'bx-lr'}};
    const map = info([[0, 2, 1], [2, 4, 2], [0x10, 0x11, 10], [0x11, 0x13, 11]]);
    const into = run(map, linkMachine(program, {pc: 1}), 'line', 'into');
    assert.equal(into.location.line, 10);
    const cpu = linkMachine(program, {pc: 0x11, lr: 2});
    const overLeaf = run(map, cpu, 'statement', 'into');
    assert.equal(overLeaf.pc, 2, 'statement steps from the leaf return into main');
    // A frameful function that pushed LR returns with SP back where a step
    // begun at its entry stood: that also leaves it.
    const framed = {1: {op: 'bl', to: 0x10}, 3: {op: 'jmp', to: 3}, 0x10: {op: 'push'}, 0x12: {op: 'pop-pc'}};
    const out = run(map, linkMachine(framed, {pc: 0x10, lr: 2}), 'line', 'out');
    assert.equal(out.reason, 'return');
    assert.equal(out.pc, 2);
});
