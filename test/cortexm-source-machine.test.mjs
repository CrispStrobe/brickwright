// SPDX-License-Identifier: BSD-3-Clause
// Thumb call and return recognition for source stepping on LabWired Cortex-M
// boards, against a scripted target. The real engine runs in
// calliope-basic-source-debug.test.mjs when its WEB build is configured.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createCortexMSourceMachine, thumbCallLength, thumbReturns}
    from '../overlay/scratch-gui/src/lib/bw-debug/cortexm-source-machine.js';

test('Thumb call and return encodings', () => {
    assert.equal(thumbCallLength(0xf000, 0xf8a4), 4, 'BL imm');
    assert.equal(thumbCallLength(0x4798, null), 2, 'BLX r3');
    assert.equal(thumbCallLength(0x4718, null), 0, 'BX r3 is a jump, not a call');
    assert.equal(thumbCallLength(0xf000, 0xb800), 0, 'B.W is not BL');
    for (const [hw1, hw2] of [[0x4770, null], [0xbd10, null], [0xe8bd, 0x8010], [0xf85d, 0xfb04]]) {
        assert.ok(thumbReturns(hw1, hw2), hw1.toString(16));
    }
    assert.ok(!thumbReturns(0xbc10, null), 'POP without PC');
    assert.ok(!thumbReturns(0xe8bd, 0x4010), 'POP.W without PC');
});

function scripted ({code, sram = new Uint8Array(0x100), sramBase = 0x20003f00}) {
    const state = {pc: 0, sp: 0, lr: 0};
    const target = {
        regs: () => ({...state}),
        readMem (space, addr, len) {
            if (space === 'code') return code.slice(addr, addr + len);
            return sram.slice(addr - sramBase, addr - sramBase + len);
        }
    };
    return {state, target, machine: createCortexMSourceMachine(target)};
}

test('a BL is a call with SP unchanged and LR at the return; a branch is not', () => {
    const code = new Uint8Array(0x200);
    code.set([0x00, 0xf0, 0xa4, 0xf8], 0x100); // BL
    code.set([0x98, 0x47], 0x120);             // BLX r3
    code.set([0x02, 0xe0], 0x130);             // B .+8
    const {state, machine} = scripted({code});
    Object.assign(state, {pc: 0x24d, sp: 0x20003ff0, lr: 0x105});
    assert.deepEqual(machine.entered(0x100, 0x20003ff0), {address: 0x104, kind: 'call'});
    Object.assign(state, {pc: 0x181, lr: 0x123});
    assert.deepEqual(machine.entered(0x120, 0x20003ff0), {address: 0x122, kind: 'call'});
    Object.assign(state, {pc: 0x138, lr: 0x123});
    assert.equal(machine.entered(0x130, 0x20003ff0), null);
    Object.assign(state, {pc: 0x104, lr: 0x105});
    assert.equal(machine.entered(0x100, 0x20003ff0), null, 'a BL that fell through did not enter');
    assert.equal(machine.pc(), 0x104);
    assert.ok(machine.deeper(0x20003fe0, 0x20003ff0) && machine.shallower(0x20003ff8, 0x20003ff0),
        'the stack grows down');
});

test('exception entry is an interrupt returning to the stacked PC', () => {
    const code = new Uint8Array(0x200);
    const sramBase = 0x20003f00;
    const sram = new Uint8Array(0x100);
    const frame = 0x20003fd0;
    new DataView(sram.buffer).setUint32(frame - sramBase + 24, 0x1a6, true);
    const {state, machine} = scripted({code, sram, sramBase});
    Object.assign(state, {pc: 0x40, sp: frame, lr: 0xfffffff9});
    assert.deepEqual(machine.entered(0x1a4, frame + 32), {address: 0x1a6, kind: 'interrupt'});
});

test('run until a return skips a deeper recursive activation at the same address', () => {
    const stops = [{pc: 0x104, sp: 0x20003fd0}, {pc: 0x104, sp: 0x20003ff0}];
    const set = [];
    const cleared = [];
    let state = {pc: 0x200, sp: 0x20003fd0};
    let runs = 0;
    const target = {
        regs: () => state,
        readMem: () => new Uint8Array(2),
        setBreakpoint: bp => { set.push(bp); return 7; },
        clearBreakpoint: handle => cleared.push(handle),
        run: () => { runs++; },
        runFor: () => { state = stops.shift(); return 'halted'; },
        state: () => 'halted',
        halt () {}
    };
    const machine = createCortexMSourceMachine(target);
    assert.deepEqual(machine.runUntil(0x104, 0x20003ff0, 5000), {outcome: 'hit', cost: 2000});
    assert.deepEqual(set, [{kind: 'code', addr: 0x104}]);
    assert.deepEqual(cleared, [7]);
    assert.equal(runs, 2);
});
