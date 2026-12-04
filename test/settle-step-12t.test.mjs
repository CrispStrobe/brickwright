// SPDX-License-Identifier: BSD-3-Clause
// A single instruction step on a 12T 8051 must retire exactly one
// instruction. With a 1 us settle budget the target resumed a free run and
// the step was lost; settleStep gives it longer than any instruction.
import assert from 'node:assert/strict';
import test from 'node:test';
import {load8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {settleStep} from '../overlay/scratch-gui/src/lib/bw-debug/settle-step.js';
import emu from '../overlay/scratch-gui/src/lib/emu8051/emu8051.js';
import {importPackageSource} from './helpers/package-source.mjs';

const record = (address, bytes) => {
    const body = [bytes.length, address >> 8, address & 0xff, 0, ...bytes];
    const sum = (0x100 - (body.reduce((a, b) => a + b, 0) & 0xff)) & 0xff;
    return `:${[...body, sum].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
};
// 0000: mov 0x21,#4 (two machine cycles) ; 0003: inc a ; 0004: sjmp 0003
const HEX = `${record(0, [0x75, 0x21, 0x04, 0x04, 0x80, 0xfd])}\n:00000001FF\n`;

async function machine (part) {
    const {createEmu8051Adapter, createEmu8051DebugTarget, BoardImpl} = await importPackageSource('bw-board/index.js');
    const core = await emu();
    const adapter = createEmu8051Adapter(core, {fosc: 11059200, part});
    const board = new BoardImpl();
    board.setNetlist([], []);
    board.setPower(true);
    adapter.attachBoard(board);
    assert.equal(load8051Hex(core, HEX), 0);
    const target = createEmu8051DebugTarget(core, {clockHz: 11059200});
    target.reset();
    return {target, close: () => { target.detach(); adapter.destroy(); }};
}

for (const part of ['stc89c52rc', 'stc12c5a60s2']) {
    test(`one instruction step retires exactly one instruction on ${part}`, async () => {
        const {target, close} = await machine(part);
        try {
            const pcs = [];
            for (let n = 0; n < 3; n++) {
                assert.equal(target.step('insn', 1), undefined);
                assert.equal(settleStep(target), true, 'the step landed');
                pcs.push(target.regs().pc);
            }
            assert.deepEqual(pcs, [0x0003, 0x0004, 0x0003]);
        } finally { close(); }
    });
}

test('after a breakpoint, a 1 us budget never completes a 12T step (why settleStep exists)', async () => {
    for (const [budget, pc, state] of [[1000, 0x0003, 'running'], [undefined, 0x0004, 'halted']]) {
        const {target, close} = await machine('stc89c52rc');
        try {
            const handle = target.setBreakpoint({kind: 'code', addr: 0x0003});
            target.run();
            for (let n = 0; n < 100 && target.state() === 'running'; n++) target.runFor(1_000_000);
            assert.equal(target.regs().pc, 0x0003, 'stopped at the breakpoint');
            target.clearBreakpoint(handle);
            target.step('insn', 1);
            if (budget) for (let n = 0; n < 4096 && target.state() === 'running'; n++) target.runFor(budget);
            else settleStep(target);
            // With 1 us slices no instruction ever completes: the step stays
            // pending and the target "running", so the next run goes free.
            assert.deepEqual([target.regs().pc, target.state()], [pc, state]);
        } finally { close(); }
    }
});
