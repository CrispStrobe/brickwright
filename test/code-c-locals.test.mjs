// SPDX-License-Identifier: BSD-3-Clause
// C locals from SDCC's relocated listing: each function's code range and the
// home SDCC gave every local, plus the declared type from the authored text.
// The real compiler and emulator run in code-source-debug-8051.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {cFunctionLocalTypes, readSdccLocals, sdccDataSymbols, sdccLocalSymbols}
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
