// SPDX-License-Identifier: BSD-3-Clause
// C locals from SDCC's relocated listing: each function's code range and the
// home SDCC gave every local, plus the declared type from the authored text.
// The real compiler and emulator run in code-source-debug-8051.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {cFunctionLocalTypes, readSdccLocals, sdccDataSymbols, sdccLocalSymbols, walkSdccFrames, readSdccCallStack}
    from '../overlay/scratch-gui/src/lib/code-debug-info.js';

// Rows as SDCC 4.5.0 writes them in main.rst (measured 2026-12-06).
const LISTING = [
    '                                     10 \t.area DSEG    (DATA)',
    '      000008                         11 _total::',
    '      000008                         12 \t.ds 2',
    '      00000A                         13 _main_big_10000_4:',
    '      00000A                         14 \t.ds 4',
    '      00000E                         15 _counter:',
    '      00000E                         16 \t.ds 1',
    '                                     17 \t.area\tOSEG    (OVR,DATA)',
    '      00000F                         18 _add_PARM_2:',
    '      00000F                         19 \t.ds 1',
    '                                     20 \t.area CSEG    (CODE)',
    '                                     21 ;------------------------------------------------------------',
    "                                     22 ;Allocation info for local variables in function 'add'",
    '                                     23 ;------------------------------------------------------------',
    "                                     24 ;b             Allocated with name '_add_PARM_2'",
    '                                     25 ;a             Allocated to registers r6 r7 ',
    '                                     26 ;sum           Allocated to registers ',
    "                                     27 ;sloc0         Allocated with name '_add_sloc0_1_0'",
    '                                     28 ;------------------------------------------------------------',
    '                                     29 ;\t-----------------------------------------',
    '                                     30 ;\t function add',
    '                                     31 ;\t-----------------------------------------',
    '      0000A8                         32 _add:',
    '      0000A8 AE 82            [24]   33 \tmov\tr6,dpl',
    '      0000AA 22               [24]   34 \tret',
    '                                     35 ;------------------------------------------------------------',
    "                                     36 ;Allocation info for local variables in function 'main'",
    '                                     37 ;------------------------------------------------------------',
    '                                     38 ;i             Allocated to registers r1 ',
    "                                     39 ;big           Allocated with name '_main_big_10000_4'",
    '                                     40 ;n             Allocated to stack - _bp +1',
    '                                     41 ;------------------------------------------------------------',
    '                                     42 ;\t function main',
    '      0000AB                         43 _main:',
    '      0000AB 79 00            [12]   44 \tmov\tr1,#0x00',
    '      0000AD 80 FE            [24]   45 \tsjmp\t.'
].join('\n');

const SOURCE = `
int total; static unsigned char counter;
/* int decoy; */
int add(int a, unsigned char b) {
    int sum = a + b;
    return sum;
}
void main(void) {
    unsigned char i;
    long big = -70000, *p;
    for (signed char n = 0; n < 2; n++) {}
}`;

test('globals exclude the data labels SDCC gives locals and parameters', () => {
    assert.deepEqual(sdccDataSymbols(LISTING).map(symbol => symbol.name), ['total', 'counter']);
});

test('each function spans its code and lists its locals by home, without compiler temporaries', () => {
    const [add, main] = sdccLocalSymbols(LISTING, {source: SOURCE});
    assert.deepEqual([add.function, add.start, add.end], ['add', 0xa8, 0xab]);
    assert.deepEqual([main.function, main.start, main.end], ['main', 0xab, 0xaf], 'the last function ends at its last byte');
    assert.deepEqual(add.locals.map(local => [local.name, local.home]),
        [['b', 'memory'], ['a', 'registers'], ['sum', 'none']]);
    assert.deepEqual(add.locals[0], {name: 'b', home: 'memory', space: 'iram', addr: 0x0f, size: 1,
        type: {signed: false, float: false}});
    assert.deepEqual(add.locals[1].registers, [6, 7]);
    assert.deepEqual(main.locals.map(local => [local.name, local.home]),
        [['i', 'registers'], ['big', 'memory'], ['n', 'stack']]);
    assert.equal(main.locals[2].type.signed, true, 'signed char in a for initialiser');
});

test('declared types follow SDCC: plain char is unsigned, int and long are signed', () => {
    const types = cFunctionLocalTypes(SOURCE, 'main');
    assert.deepEqual(types.get('i'), {signed: false, float: false});
    assert.deepEqual(types.get('big'), {signed: true, float: false});
    assert.deepEqual(types.get('p'), {pointer: true, signed: false, float: false});
    const more = cFunctionLocalTypes('void f(char c, float x) { uint16_t w; int8_t s; unsigned long u; }', 'f');
    assert.deepEqual([...more].map(([name, type]) => [name, type.signed, type.float]),
        [['c', false, false], ['x', true, true], ['w', false, false], ['s', true, false], ['u', false, false]]);
    assert.equal(cFunctionLocalTypes(SOURCE, 'missing').size, 0);
});

test('the stopped function decodes registers of the active bank and memory, signed by type', () => {
    const table = sdccLocalSymbols(LISTING, {source: SOURCE});
    const iram = new Uint8Array(256);
    iram.set([0x90, 0xee, 0xfe, 0xff], 0x0a); // -70000 little-endian
    iram[0x0f] = 2;
    const readMem = (space, addr, size) => iram.slice(addr, addr + size);
    const r = [0, 3, 0, 0, 0, 0, 0xfb, 0xff];
    assert.deepEqual(readSdccLocals(table, {pc: 0xac, regs: {r}, readMem}), {function: 'main', variables: [
        {name: 'i', home: 'registers', value: 3, where: 'R1'},
        {name: 'big', home: 'memory', value: -70000, where: 'iram 0xA'},
        {name: 'n', home: 'stack', value: null, where: 'stack'}]});
    assert.deepEqual(readSdccLocals(table, {pc: 0xa8, regs: {r}, readMem}).variables.map(local => local.value),
        [2, -5, null]);
    assert.equal(readSdccLocals(table, {pc: 0x40, regs: {r}, readMem}), null, 'runtime code has no C locals');
});

test('the frame walk accepts only verified calls: LCALL, ACALL, tail calls marked elided', () => {
    const fn = (name, start, end) => ({function: name, start, end, locals: []});
    const table = [fn('f', 0x100, 0x120), fn('g', 0x120, 0x140), fn('main', 0x140, 0x180), fn('h', 0x180, 0x190)];
    const code = new Uint8Array(0x200);
    code.set([0x12, 0x01, 0x20], 0x150);   // main: LCALL g, returns to 0x153
    code.set([0x31, 0x00], 0x128);         // g: ACALL f (page bits 001), returns to 0x12A
    code.set([0x12, 0x01, 0x80], 0x160);   // main: LCALL h, returns to 0x163
    const iram = new Uint8Array(256);
    iram.set([0x53, 0x01], 0x09);          // return into main
    iram.set([0x45, 0x01], 0x0b);          // a pushed temporary that looks like an address in main
    iram.set([0x2a, 0x01], 0x0d);          // return into g
    iram[0x0f] = 0x00;                     // another pushed byte
    const readMem = (space, addr, size) => (space === 'code' ? code : iram).slice(addr, addr + size);
    assert.deepEqual(walkSdccFrames(table, {pc: 0x104, sp: 0x0f, readMem}), [
        {function: 'g', callAt: 0x128, returnTo: 0x12a, slot: 0x0e, elided: false, saved: {}},
        {function: 'main', callAt: 0x150, returnTo: 0x153, slot: 0x0a, elided: false, saved: {}}]);
    // f reached by a tail jump from h, which main called: one frame, marked.
    const tail = new Uint8Array(256);
    tail.set([0x63, 0x01], 0x09);
    const fromTail = (space, addr, size) => (space === 'code' ? code : tail).slice(addr, addr + size);
    assert.deepEqual(walkSdccFrames(table, {pc: 0x104, sp: 0x0a, readMem: fromTail}).map(frame =>
        [frame.function, frame.elided]), [['main', true]]);
    assert.deepEqual(walkSdccFrames(table, {pc: 0x40, sp: 0x0f, readMem}), [], 'runtime code has no C frames');
});

test('an outer activation of a recursive function does not claim the shared memory locals', () => {
    const count = {name: 'count', home: 'memory', space: 'iram', addr: 0x30, size: 1, type: {signed: false, float: false}};
    const table = [{function: 'r', start: 0x100, end: 0x120, locals: [count]},
        {function: 'main', start: 0x140, end: 0x180, locals: []}];
    const code = new Uint8Array(0x200);
    code.set([0x12, 0x01, 0x00], 0x108);   // r: LCALL r, returns to 0x10B
    code.set([0x12, 0x01, 0x00], 0x150);   // main: LCALL r, returns to 0x153
    const iram = new Uint8Array(256);
    iram.set([0x53, 0x01, 0x0b, 0x01], 0x09);
    iram[0x30] = 7;
    const readMem = (space, addr, size) => (space === 'code' ? code : iram).slice(addr, addr + size);
    const info = {locate: address => ({line: address === 0x108 ? 4 : 9, origin: 'authored'})};
    const stack = readSdccCallStack(table, {pc: 0x104, regs: {pc: 0x104, sp: 0x0c, r: []}, readMem, info});
    assert.deepEqual(stack.variables.map(local => local.value), [7], 'the innermost call owns the value');
    assert.deepEqual(stack.frames.map(frame => [frame.function, frame.line, frame.variables[0]?.home ?? null]),
        [['r', 4, 'shared'], ['main', 9, null]]);
    assert.equal(stack.frames[0].variables[0].value, null);
});

test('a caller register local is read only from the pushes directly before its call', () => {
    const acc = {name: 'acc', home: 'registers', registers: [6, 7], type: {signed: true, float: false}};
    const i = {name: 'i', home: 'registers', registers: [1], type: {signed: false, float: false}};
    const table = [{function: 'f', start: 0x100, end: 0x120, locals: []},
        {function: 'main', start: 0x140, end: 0x180, locals: [acc, i]}];
    const code = new Uint8Array(0x200);
    // main: push ar7; push ar6; lcall f  (r1 is not saved)
    code.set([0xc0, 0x07, 0xc0, 0x06, 0x12, 0x01, 0x00], 0x150);
    const iram = new Uint8Array(256);
    iram.set([0xff, 0xfe, 0x57, 0x01], 0x09); // ar7, ar6, return 0x157
    const readMem = (space, addr, size) => (space === 'code' ? code : iram).slice(addr, addr + size);
    const stack = readSdccCallStack(table, {pc: 0x104, regs: {pc: 0x104, sp: 0x0c, r: [0, 9, 0, 0, 0, 0, 1, 1]},
        readMem});
    assert.deepEqual(stack.frames[0].variables, [
        {name: 'acc', home: 'registers', value: -2, where: 'R6:R7', saved: true},
        {name: 'i', home: 'registers', value: null, where: 'R1'}], 'the live R1 belongs to the callee');
});
