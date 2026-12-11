// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Z80_FORMS} from '../src/assembler/bw-board/z80-asm.js';
import {disasmZ80} from '../src/assembler/bw-board/z80-disasm.js';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';
import {z80ArrayCall, z80ArrayOutput} from './support/z80-oracle.mjs';
import {compileSource, parseCompilerSource} from '../src/compiler/index.mjs';

const profile = {assembler: 'z80'};
const [multiply, table] = await Promise.all(['multiply', 'table'].map(name =>
    readFile(new URL('../examples/assembler/z80/' + name + '.bas', import.meta.url), 'utf8')));

function run(source, options) {
    const machine = createAssemblyInterpreter(source, {...profile, ...options});
    const steps = [];
    for (const {step} of machine.events) if (step) steps.push(step);
    return {...machine.snapshot(), steps};
}

async function open(t, source, options) {
    const session = await createAssemblySession(source, {...profile, ...options});
    t.after(() => session.stop());
    return session;
}

// Use the same SDASZ80 vectors checked against BBCZ80, CP/M and CPC in
// assembler-existing-z80.test.mjs. Relocate only the data address.
test('both original Z80 lessons retain their BBCZ80 output and code after editing n%', () => {
    for (const n of [6, 9]) {
        const product = run(multiply.replace('n%=6', 'n%=' + n));
        assert.equal(product.text.trim(), String(n * 7));
        assert.deepEqual([...product.memory.slice(0x2000, 0x2010)],
            [6, n, 0x21, 0, 0, 0x11, 7, 0, 0x19, 0x10, 0xfd, 0xd9, 0x21, 0, 0, 0xc9]);
        assert.equal(product.steps.at(-1).after.hl_, 7 * n);
        const buffer = run(table.replace('n%=6', 'n%=' + n));
        const expected = Array.from({length: 8}, (_, i) => (i + 1) * n);
        assert.deepEqual(buffer.text.trim().split(/\s+/).map(Number), expected);
        assert.deepEqual([...buffer.memory.slice(0x2020, 0x2028)], expected);
        assert.deepEqual([...buffer.memory.slice(0x2000, 0x200d)],
            [0x21, 0x20, 0x20, 6, 8, 0xaf, 0xc6, n, 0x77, 0x23, 0x10, 0xfa, 0xc9]);
    }
});

test('all 696 documented encodings round-trip through disassembly and BASIC expression parsing', () => {
    const instructions = [], expected = [];
    const field = {lo: 0x34, hi: 0x12, e: 0xf8, d: 0x80, n: 0xa5};
    for (const {bytes} of Object.values(Z80_FORMS).flatMap(Object.values)) {
        const variants = bytes.find(Array.isArray)?.length ?? 1;
        for (let i = 0; i < variants; ++i) {
            const image = bytes.map(b => Array.isArray(b) ? b[i] : typeof b === 'string' ? field[b] : b);
            const pc = 0x2000 + expected.length;
            const decoded = disasmZ80(address => image[address - pc], pc);
            assert.equal(decoded.length, image.length);
            instructions.push(decoded.text.replaceAll('$', '&'));
            expected.push(...image);
        }
    }
    assert.equal(instructions.length, 696);
    const source = ['DIM c% 2047', 'P%=c%', '[OPT 2', ...instructions, ']', 'END'].join('\n');
    const {variables, memory} = run(source);
    assert.equal(variables['P%'], 0x2000 + expected.length);
    assert.deepEqual([...memory.slice(0x2000, 0x2000 + expected.length)], expected);
});

test('step from numbered BASIC through EXX, inspect both HL pairs, and return to BASIC', async t => {
    const session = await open(t, multiply);
    const start = await session.resume('continue', {lines: [12]});
    assert.equal(start.reason, 'breakpoint');
    assert.equal(start.event.basicLine, 120);
    const first = await session.resume('step');
    assert.equal(first.lastStep.source.basicLine, 70);
    assert.equal(first.lastStep.after.b, 6);
    const exchange = await session.resume('continue', {addresses: [0x200b]});
    assert.equal(exchange.reason, 'address');
    assert.equal(exchange.lastStep.text, 'EXX');
    assert.equal(exchange.lastStep.before.hl, 42);
    assert.equal(exchange.lastStep.after.hl_, 42);
    assert.equal(exchange.lastStep.after.hl, 0);
    const back = await session.resume('basic');
    assert.equal(back.event.basicLine, 130);
    assert.equal(back.instructions, 18);
    assert.equal(back.cycles, 190);
    assert.equal(back.text.trim(), '42');
    assert.equal((await session.resume()).reason, 'end');
});

test('worker watches table writes without replay or sharing RAM with the next program', async t => {
    const session = await open(t, table);
    const first = await session.resume('continue', {watches: [0x2020]});
    assert.equal(first.reason, 'write');
    assert.equal(first.lastStep.source.line, 9);
    assert.equal(first.memory[0x2020], 6);
    first.memory[0x2020] = 55;
    const last = await session.resume('continue', {watches: [0x2027]});
    assert.deepEqual([...last.memory.slice(0x2020, 0x2028)], [6, 12, 18, 24, 30, 36, 42, 48]);
    assert.equal((await session.resume('basic')).event.basicLine, 140);
    assert.equal((await session.resume()).cycles, 290);
    const next = await open(t, 'PRINT ?&2020');
    assert.equal((await next.resume()).text.trim(), '0');
});

test('indexed fields, signed displacements, forward JR, nested CALL and labelled offset assembly', () => {
    const source = `DIM c% 63
DIM offsets%(0,1)
offsets%()=2,3
bit%=4
FOR pass%=0 TO 2 STEP 2
P%=&4000:O%=c%
[OPT pass%+4
LD IX,&1234:LD IY,&1230
LD (IX - offsets%(0,0)),offsets%(0,1)
SET bit%,(IY+offsets%(0,0))
BIT bit%,(IX-2)
JR Z,skip
CALL c%+(loadbyte-&4000)
.skip EXX:LD HL,&8000:RET
.loadbyte LD L,(IY+2):LD H,0:RET
]
NEXT
PRINT ~USR(c%)
END`;
    const rows = [];
    const {text, memory, steps} = run(source, {onAssembly: row => rows.push(row)});
    assert.equal(text.trim(), '80000013');
    assert.equal(memory[0x1232], 19);
    assert.deepEqual([...memory.slice(0x2008, 0x2016)], [
        0xdd, 0x36, 0xfe, 3, 0xfd, 0xcb, 2, 0xe6, 0xdd, 0xcb, 0xfe, 0x66, 0x28, 3
    ]);
    assert.deepEqual(rows.filter(row => row.pc === 0x4014).map(row => [row.opt, row.dest, ...row.bytes]),
        [[4, 0x2014, 0x28, 0], [6, 0x2014, 0x28, 3]]);
    assert.equal(steps.find(step => step.text.startsWith('CALL')).after.sp, 0xfffa);
    assert.ok(steps.at(-1).after.result < 0);
});

test('indexed operand positions survive implicit zero, whitespace and nested BASIC commas', () => {
    const record = '[OPT 2:LD (IX),20:LD (IY - offsets%(1,0)),values%(0,1):BIT idx%(1,0),(IX)]';
    const {main} = parseCompilerSource(record, profile);
    const locations = main.filter(item => item.operands).map(item => item.operands.map(e => e.t.column));
    assert.deepEqual(locations, [[12, 16], [26, 43], [60, 71]]);
});

test('self-modified instructions lose stale mappings and a stopped worker leaves no state', async t => {
    const source = `DIM c% 7
P%=c%
[OPT 2:LD B,7:RET]
c%?1=42
CALL c%`;
    const session = await open(t, source);
    const stop = await session.resume('continue', {addresses: [0x2000]});
    assert.equal(stop.lastStep.after.b, 42);
    assert.equal(stop.lastStep.source, null);
    assert.equal(stop.listing[0].changed, true);
    session.stop();
    await assert.rejects(session.resume(), {code: 'cancelled'});
    assert.equal(run('PRINT ?&2001').text.trim(), '0');
});

test('BBCZ80 entry loads the low byte of A%..F%, H%, L% and preserves BASIC variables', () => {
    const {steps, text} = run(`DIM code% 15
A%=&12A:F%=-1:B%=17:C%=34:D%=51:E%=68:H%=85:L%=102
P%=code%
[OPT 2:EX AF,AF':EXX:LD HL,&1234:RET]
CALL code%
PRINT ~USR(code%)
PRINT A%`);
    for (const {before: r} of [steps[0], steps[4]]) {
        assert.deepEqual([r.af, r.bc, r.de, r.hl, r.ix, r.iy], [0x2aff, 0x1122, 0x3344, 0x5566, 0x600, 0x2000]);
    }
    assert.equal(steps[0].after.af_, 0x2aff);
    assert.deepEqual(text.trim().split(/\s+/), ['12345566', '298']);
});

test('IX descriptors are type/lo/hi and string fields are length/capacity/lo/hi', async t => {
    const source = `DIM c% 63,buf% 15
DIM arr%(1)
n%=41:arr%(1)=5:octet&=255:s$="abc"
$buf%="test"
P%=c%
[OPT 2
LD L,(IX+2):LD H,(IX+3):INC (HL)
LD L,(IX+8):LD H,(IX+9):LD (HL),1
LD L,(IX+11):LD H,(IX+12):INC (HL)
LD L,(IX+14):LD H,(IX+15):INC (HL)
RET
]
CALL c%,n%,n%,s$,octet&,arr%(1),?buf%,!buf%,$buf%
PRINT n%
PRINT s$
PRINT octet&
PRINT arr%(1)
END`;
    const session = await open(t, source);
    const hit = await session.resume('continue', {watches: [0x700]});
    assert.equal(hit.variables['n%'], 41);
    assert.equal(hit.memory[0x700], 42);
    assert.deepEqual([...hit.memory.slice(0x600, 0x619)], [
        8, 4, 0, 7, 4, 0, 7, 129, 4, 7, 1, 7, 8, 4, 12, 8, 0, 64, 32, 4, 64, 32, 128, 64, 32
    ]);
    assert.deepEqual([...hit.memory.slice(0x704, 0x70b)], [3, 255, 8, 7, 97, 98, 99]);
    const end = await session.resume();
    assert.deepEqual(end.text.trim().split(/\s+/), ['42', 'a', '0', '6']);
    assert.equal(end.memory.slice(0x600, 0x2000).some(Boolean), false);
});

test('Z80 whole-array and cell aliases share a header and six packed real cells', async t => {
    const session = await open(t, z80ArrayCall);
    const hit = await session.resume('continue', {watches: [0x2000 + 128]});
    assert.equal(hit.reason, 'write');
    assert.deepEqual([...hit.memory.slice(0x600, 0x60d)], [4, 5, 32, 7, 69, 0, 7, 5, 37, 7, 69, 0, 7]);
    assert.deepEqual([...hit.memory.slice(0x700, 0x70c)], [2, 7, 2, 2, 0, 3, 0, 0, 0, 0, 0x68, 0x81]);
    assert.deepEqual([...hit.memory.slice(0x720, 0x72a)], [0, 0, 0, 0xa0, 0x80, 243, 255, 255, 255, 0]);
    const end = await session.resume();
    assert.deepEqual(end.text.trim().split(/\s+/).map(Number), z80ArrayOutput);
    assert.deepEqual(end.arrays.grid.values, [-3.625, 0, 0, 0, 0, 1.25]);
    assert.equal(end.variables.n, -12);
    assert.equal(end.memory.slice(0x600, 0x2000).some(Boolean), false);
});

test('Z80 rejects mismatched profiles, bad fields, missing symbols and unsafe CALL descriptors', () => {
    for (const assembler of ['nmos6502', 'w65c02'])
        assert.throws(() => createAssemblyInterpreter(multiply, {assembler}), {code: 'ASM_MNEMONIC'});
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {c, metadata} = compileSource(multiply, {target, ...profile});
        assert.equal(metadata.assemblerABI, 3);
        assert.match(c, /crispbasic_z80_v3/);
        assert.throws(() => compileSource(multiply, {target, ...profile, numericProfile: 'portable-integer'}), /binary64/);
    }
    assert.throws(() => compileSource(multiply, {target: 'native', ...profile}), /compiled WASM/);
    const asm = op => run('10 DIM c% 15\n20 P%=c%\n30 [OPT 2:' + op + ']\n40 END');
    for (const [op, code] of [
        ['LD (IX+128),9', 'ASM_RANGE'], ['BIT 8,(IY-1)', 'ASM_RANGE'], ['LD (IY-129),0', 'ASM_RANGE'],
        ['JR P%+130', 'ASM_BRANCH'], ['DJNZ P%-127', 'ASM_BRANCH'], ['.hl RET', 'asm-label'],
        ['LD A,(SP)', 'ASM_MODE'], ['LDA #1', 'ASM_MNEMONIC']
    ]) assert.throws(() => asm(op), {line: 3, basicLine: 30, code}, op);
    assert.throws(() => asm('JR missing'), /No such variable: missing/);
    const call = (op, args) => run('DIM c% 15\nDIM a%(2)\nn%=1:s$="a"\nP%=c%\n[OPT 2:' + op + ':RET]\nCALL c%,' + args);
    assert.throws(() => call('INC (IX+1)', 'n%'), /Damaged CALL descriptor/);
    assert.throws(() => call('LD HL,&701:INC (HL)', 's$'), /Damaged CALL string descriptor/);
    for (const address of ['&700', '&702', '&703', '&704'])
        assert.throws(() => call('LD HL,' + address + ':INC (HL)', 'a%()'), /Damaged CALL array descriptor/);
    assert.throws(() => call('NOP', '?&FFFC'), /boundary/);
});

test('unsupported hardware, invalid opcodes and runaway calls fault at the instruction in the worker', async t => {
    for (const [op, code] of [
        ['HALT', 'HALT'], ['RST 0', 'RST'], ['IN A,(&20)', 'IO'], ['RETI', 'INTERRUPT'], ['EQUB &ED:EQUB 0', 'OPCODE'],
        ['JR c%', 'LIMIT']
    ]) {
        const source = 'DIM c% 7\nP%=c%\n[OPT 2:' + op + ':RET]\nCALL c%';
        const session = await open(t, source, {maxInstructions: 4});
        await assert.rejects(session.resume(), {code, line: 4, pc: 0x2000});
    }
});
