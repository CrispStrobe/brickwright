// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {assemblyContext, instructionHelp, scanAssembly} from '../src/assembler/editor.mjs';
import {NMOS6502_FORMS, W65C02_FORMS} from '../src/assembler/bw-board/m6502-asm.js';

test('mixed source switches modes, ignores comments and string contents and completes forward targets', () => {
    const source = '10 REM [STZ]\n20 PRINT "[LDA]"\n30 [OPT 2:.start ld\n40 BNE en ; ]\n50 EQUS "a:b]"\n60 .end RTS]:PRINT 7';
    const scan = scanAssembly(source);
    assert.deepEqual([...scan.labels], [['start', 3], ['end', 6]]);
    assert.deepEqual(assemblyContext(scan, source.indexOf('ld') + 2).items, ['LDA', 'LDX', 'LDY']);
    assert.deepEqual(assemblyContext(scan, source.indexOf('en') + 2).items, ['end']);
    for (const index of [8, source.indexOf('LDA') + 1, source.indexOf(';') + 2, source.indexOf('a:b'), source.length])
        assert.equal(assemblyContext(scan, index), null);
    assert.equal(scan.rows.at(-1).tokens.at(-2).kind, 'keyword');
    assert.equal(scan.rows[2].tokens[3].kind, 'number');
});
test('form help measures conditional and page-crossing costs on the guest CPU', () => {
    const all = Object.keys(NMOS6502_FORMS).flatMap(instructionHelp);
    assert.equal(all.length, 151);
    const cost = opcode => all.find(row => row.opcode === opcode).cycles;
    assert.deepEqual([0x69, 0xd0, 0xbd, 0xb1, 0x9d, 0x60].map(cost), ['2', '2–4', '4–5', '5–6', '5', '6']);
    assert.deepEqual(instructionHelp('STZ'), []);
});

const cmos = {assembler: 'w65c02'};

test('W65C02 completion is local to each scan and resolves a bit branch’s second operand', () => {
    const source = 'PRINT "STZ"\n[OPT 2:.start stz &70:bbR3 &70,do ; BRA\n.done BRA start]:PRINT 1';
    const wdc = scanAssembly(source, cmos);
    const nmos = scanAssembly(source);
    const cursor = source.indexOf('stz') + 2;
    assert.deepEqual(assemblyContext(wdc, cursor).items, ['STA', 'STX', 'STY', 'STZ']);
    assert.deepEqual(assemblyContext(nmos, cursor).items, ['STA', 'STX', 'STY']);
    assert.equal(assemblyContext(wdc, cursor + 1).opcode, 'STZ');
    assert.equal(assemblyContext(nmos, cursor + 1).opcode, undefined);
    assert.deepEqual(wdc.rows[1].tokens.filter(t => t.kind === 'opcode').map(t => t.text), ['OPT', 'stz', 'bbR3']);
    const start = source.indexOf(',do') + 1;
    assert.deepEqual(assemblyContext(wdc, start + 2), {start, end: start + 2, opcode: 'BBR3', items: ['done']});
    assert.equal(assemblyContext(wdc, source.indexOf('BRA') + 1), null);
    assert.equal(assemblyContext(wdc, source.length), null);
});

test('W65C02 help covers 212 encodings, with WAI and STP documented but unavailable in a bounded guest', () => {
    const all = Object.keys(W65C02_FORMS).flatMap(name => instructionHelp(name, cmos));
    assert.equal(all.length, 212);
    assert.equal(new Set(all.map(form => form.opcode)).size, 212);
    assert.ok(all.every(form => form.syntax && form.cycles));
    assert.deepEqual(all.filter(form => form.guest === false).map(form => form.opcode), [0xcb, 0xdb]);
    const scan = scanAssembly('[WAI:STP]', cmos);
    const choices = assemblyContext(scan, 1).items;
    for (const [name, position] of [['WAI', 4], ['STP', 8]]) {
        assert.equal(choices.includes(name), false);
        assert.equal(assemblyContext(scan, position).opcode, name);
        assert.equal(instructionHelp(name, cmos)[0].cycles, '3');
        assert.deepEqual(instructionHelp(name), []);
    }
    assert.deepEqual(instructionHelp('LDA', cmos).find(form => form.opcode === 0xb2),
        {syntax: '(&nn)', opcode: 0xb2, cycles: '5'});
    assert.deepEqual(instructionHelp('JMP', cmos).find(form => form.opcode === 0x7c),
        {syntax: '(&nnnn,X)', opcode: 0x7c, cycles: '6'});
});

test('W65C02 timing includes taken branches, page crossings and decimal arithmetic without changing NMOS help', () => {
    const cost = (name, opcode) => instructionHelp(name, cmos).find(form => form.opcode === opcode).cycles;
    assert.equal(cost('BEQ', 0xf0), '2–4');
    assert.equal(cost('BRA', 0x80), '3–4');
    for (const prefix of ['BBR', 'BBS']) for (let bit = 0; bit < 8; bit++) {
        const [form] = instructionHelp(prefix + bit, cmos);
        assert.equal(form.syntax, '&nn,label');
        assert.equal(form.cycles, '5–7');
    }
    assert.equal(cost('ADC', 0x69), '2–3');
    assert.equal(cost('ADC', 0x7d), '4–6');
    assert.equal(cost('SBC', 0xf1), '5–7');
    assert.equal(cost('SBC', 0xf2), '5–6');
    assert.equal(cost('JMP', 0x6c), '6');
    const nmos = Object.keys(NMOS6502_FORMS).flatMap(instructionHelp);
    assert.equal(nmos.length, 151);
    assert.equal(nmos.find(form => form.opcode === 0x69).cycles, '2');
    assert.equal(nmos.find(form => form.opcode === 0x6c).cycles, '5');
});

const z80 = {assembler: 'z80'};
test('Z80 distinguishes register operands, BASIC CALL and forward branch labels', () => {
    const code = '10 CALL code%\n20 [OPT 2:LD B,n%:DJNZ ag\n30 .again EXX:RET]\n40 END';
    const scan = scanAssembly(code, z80);
    assert.equal(scan.rows[0].tokens[1].kind, 'keyword');
    assert.equal(scan.rows[1].tokens.find(t => t.text === 'B').kind, 'register');
    assert.deepEqual(assemblyContext(scan, code.indexOf('ag') + 2).items, ['again']);
    const completions = assemblyContext(scan, code.indexOf('LD B')).items;
    for (const name of ['DJNZ', 'EXX', 'LDIR', 'CALL']) assert.ok(completions.includes(name));
    for (const name of ['LDA', 'SMB0', 'HALT', 'RST', 'IN', 'OTIR']) assert.ok(!completions.includes(name));
    assert.deepEqual(instructionHelp('EXX'), []);
});

test('Z80 help shows the selected operand form and measures instruction timing for all seven pages', async () => {
    const {Z80_FORMS} = await import('../src/assembler/bw-board/z80-asm.js');
    const rows = Object.keys(Z80_FORMS).flatMap(name => instructionHelp(name, z80));
    assert.equal(rows.length, 696);
    assert.equal(new Set(rows.map(row => row.encoding)).size, 696);
    assert.equal(rows.filter(row => row.guest !== false).length, 661);
    const help = instruction => instructionHelp(instruction.split(' ')[0], {...z80, instruction});
    assert.deepEqual(help('SET 3,(IX-1)'), [{syntax: '3,(IX+d)', encoding: 'DD CB d DE', cycles: '23'}]);
    assert.equal(help('BIT n%,(IY+offset%)').length, 8);
    assert.equal(help('LD (IY+4),value%')[0].encoding, 'FD 36 d n');
    assert.equal(help('LD A,(HL)')[0].cycles, '7');
    assert.equal(help('DJNZ again')[0].cycles, '8–13');
    assert.equal(help('LDIR')[0].cycles, '16–21');
    assert.equal(help('RET Z')[0].cycles, '5–11');
    assert.equal(help('RST &38')[0].guest, false);
});
