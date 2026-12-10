// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {assemblyContext, instructionHelp, scanAssembly} from '../src/assembler/editor.mjs';
import {NMOS6502_FORMS} from '../src/assembler/bw-board/m6502-asm.js';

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
