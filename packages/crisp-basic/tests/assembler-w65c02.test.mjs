// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {disasm6502} from '../src/assembler/bw-board/w65c02-disasm.js';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';

const cmos = {assembler: 'w65c02'};
function run(source, options = cmos) {
    const machine = createAssemblyInterpreter(source, options);
    for (const event of machine.events) assert.ok(event.kind === 'basic' || event.kind === 'cpu');
    return machine.snapshot();
}

test('all 212 documented W65C02 forms round-trip through BBC BASIC source', () => {
    let pc = 0x2000;
    const instructions = [], expected = [];
    for (let opcode = 0; opcode < 256; opcode++) {
        const row = disasm6502(a => [opcode, 0xd4, 0x83][a - pc], pc);
        // Reserved encodings disassemble as NOP. BRK consumes a separate padding byte.
        if (opcode !== 0xea && row.text.startsWith('NOP')) continue;
        instructions.push(opcode === 0 ? 'BRK' : row.text.replaceAll('$', '&'));
        const bytes = opcode === 0 ? [0] : row.bytes;
        expected.push(...bytes);
        pc += bytes.length;
    }
    assert.equal(instructions.length, 212);
    const source = ['DIM c% 511', 'P%=c%', '[OPT 2', ...instructions, ']', 'END'].join('\n');
    const {memory, variables} = run(source);
    assert.equal(variables['P%'], pc);
    assert.deepEqual([...memory.slice(0x2000, pc)], expected);
});

test('forward bit branches preserve zero-page operands and logical labels on both offset passes', () => {
    const rows = [];
    const {variables, memory} = run(`DIM code% 31
FOR pass%=0 TO 2 STEP 2
P%=&4000:O%=code%
[OPT pass%+4
STZ &FF:STZ &100
BBS7 &FF,save
BBR0 &00,done
.save LDA (&FF)
.done RTS
]
NEXT
END`, {...cmos, onAssembly: row => rows.push(row)});
    assert.equal(variables.save, 0x400b);
    assert.equal(variables.done, 0x400d);
    assert.equal(variables['P%'], 0x400e);
    assert.equal(variables['O%'], 0x200e);
    for (const opt of [4, 6]) {
        const pass = rows.filter(row => row.opt === opt);
        assert.deepEqual(pass.map(row => row.pc), [0x4000, 0x4002, 0x4005, 0x4008, 0x400b, 0x400d]);
        assert.equal(pass[2].bytes[1], 0xff);
    }
    assert.deepEqual([...memory.slice(0x2000, 0x200e)], [
        0x64, 0xff, 0x9c, 0x00, 0x01, 0xff, 0xff, 0x03, 0x0f, 0x00, 0x02, 0xb2, 0xff, 0x60
    ]);
});

test('bit branches count from PC+3 and check the zero-page byte independently of the target', () => {
    const assemble = (body, opt = 2) => run(`DIM c% 15\nP%=c%\n[OPT ${opt}\n${body}\n]\nEND`);
    const {memory} = assemble('BBR0 &FF,&2082:BBS7 &00,&1F86');
    assert.deepEqual([...memory.slice(0x2000, 0x2006)], [0x0f, 0xff, 0x7f, 0xff, 0x00, 0x80]);
    for (const body of ['BBR0 &FF,&2083', 'BBS7 &00,&1F82']) {
        assert.throws(() => assemble(body), {code: 'ASM_BRANCH', line: 4});
    }
    assert.throws(() => assemble('BBS7 &100,&2000'), {code: 'ASM_RANGE', line: 4});
    assert.throws(() => assemble('BBR1 &100,later\n.later RTS', 0), {code: 'ASM_RANGE', line: 4});
    assert.throws(() => assemble('BBS1 &40,missing'), /No such variable: missing/);
});

const program = `DIM code% 31
FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
.entry STZ &40
SMB5 &40:SMB3 &40:SMB0 &40
BBS5 &40,check
LDA #0:RTS
.check BBR1 &40,sum
LDA #0:RTS
.sum LDA &40:INC A:STA &42:RTS
]
NEXT
CALL entry
PRINT USR(entry) AND 255
END`;

async function open(t, source, options) {
    const session = await createAssemblySession(source, options);
    t.after(() => session.stop());
    return session;
}

test('CALL takes both bit branches, stops on the guest write, then USR returns the accumulator', async t => {
    const session = await open(t, program, cmos);
    const write = await session.resume('continue', {watches: [0x42]});
    assert.equal(write.reason, 'write');
    assert.equal(write.lastStep.source.line, 11);
    assert.equal(write.lastStep.line, 14);
    assert.equal(write.memory[0x40], 41);
    assert.equal(write.memory[0x42], 42);
    assert.equal(write.text, '');
    const back = await session.resume('basic');
    assert.equal(back.event.line, 15);
    assert.equal(back.lastStep.after.done, true);
    const end = await session.resume();
    assert.equal(end.reason, 'end');
    assert.equal(end.instructions, 20);
    assert.equal(end.text.trim(), '42');
});

test('default NMOS refuses both CMOS syntax and raw instructions, then starts cleanly', async t => {
    const rejected = await open(t, program);
    await assert.rejects(rejected.resume(), {code: 'ASM_MNEMONIC', line: 5});
    const raw = 'DIM c% 7\nP%=c%\n[OPT 2:EQUB &64:EQUB &40:RTS]\nCALL c%\nEND';
    assert.throws(() => run(raw, {assembler: 'nmos6502'}), {code: 'OPCODE', line: 4});
    const fresh = await open(t, 'DIM c% 7\nP%=c%\n[OPT 2:LDA #7:RTS]\nPRINT USR(c%) AND 255\nEND');
    const end = await fresh.resume();
    assert.equal(end.memory[0x42], 0);
    assert.equal(end.text.trim(), '7');
});

test('W65C02 selects ABI 2 on binary64 WASM only and rejects unknown CPU names before starting', async () => {
    const {compileSource} = await import('../src/compiler/index.mjs');
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {c, metadata} = compileSource(program, {target, ...cmos});
        assert.equal(metadata.assembler, 'w65c02');
        assert.equal(metadata.assemblerABI, 2);
        assert.match(c, /import_module\("crispbasic_w65c02_v2"\)/);
        assert.doesNotMatch(c, /crispbasic_6502/);
        assert.throws(() => compileSource(program, {target, ...cmos, numericProfile: 'portable-integer'}), /binary64/);
        assert.throws(() => compileSource(program, {target, assembler: 'nmos6502'}), {code: 'ASM_MNEMONIC'});
    }
    assert.throws(() => compileSource(program, cmos), /compiled WASM/);
    for (const assembler of [null, '6502', 'W65C02', {}]) {
        assert.throws(() => createAssemblyInterpreter(program, {assembler}), /Unknown assembler profile/);
        await assert.rejects(createAssemblySession(program, {assembler}), /Unknown assembler profile/);
    }
});

test('flat CMOS sessions refuse interrupt-dependent instructions and bound a BRA loop', async t => {
    for (const [op, code] of [['WAI', 'WAI'], ['STP', 'STP'], ['BRK', 'BRK'], ['EQUB &03', 'OPCODE'],
        ['BRA c%', 'LIMIT']]) {
        const source = 'DIM c% 7\nP%=c%\n[OPT 2:' + op + ':RTS]\nCALL c%\nEND';
        const session = await open(t, source, {...cmos, maxInstructions: 4});
        await assert.rejects(session.resume(), {code, pc: 0x2000, line: 4});
    }
});
