// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {assembleStatic6502 as assemble, linkStatic6502 as link, buildEater6502Rom as boot} from '../src/assembler/static-6502.mjs';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {disasm6502} from '../src/assembler/bw-board/w65c02-disasm.js';
import {NMOS6502, NMOS6502_OPCODES} from '../src/assembler/bw-board/nmos6502.js';
import {W65C02} from '../src/assembler/bw-board/w65c02.js';

const fixture = name => fileURLToPath(new URL('../examples/assembler/firmware/' + name + '.sbas', import.meta.url));
const [main, multiply] = await Promise.all(['main', 'multiply'].map(name => readFile(fixture(name), 'utf8')));
const modules = (assembler, x = 6, n = 7) => [
    assemble(main.replace('#6', '#' + x), {assembler, imports: ['multiply']}),
    assemble(multiply.replace('3*2+1', String(n)), {assembler})
];
const block = `.entry LDX #3:LDA table+1,X:JSR twice:BNE done
.table EQUB &AA:EQUS "AZ":EQUW entry+1
.twice ASL A
.done RTS`;

test('ACK text, RELO2 offsets and symbols retain BBC labels, byte order and independent addends', () => {
    const object = Buffer.from(assemble('[OPT 2\n' + block + '\n]'));
    assert.deepEqual([...object.subarray(0, 16)], [2, 2, 0, 0, 0, 0, 1, 0, 3, 0, 5, 0, 17, 0, 0, 0]);
    assert.deepEqual([...object.subarray(40, 57)], [
        0xa2, 3, 0xbd, 1, 0, 0x20, 0, 0, 0xd0, 6, 0xaa, 65, 90, 1, 0, 0x0a, 0x60
    ]);
    for (const [i, [position, symbol]] of [[3, 2], [6, 3], [13, 1]].entries()) {
        const p = 57 + 10 * i;
        assert.deepEqual([0, 2, 4].map(n => object.readUInt16LE(p + n)), [2, 2, symbol]);
        assert.equal(object.readUInt32LE(p + 6), position);
    }
    const before = Buffer.from(object);
    for (const origin of [0x2000, 0x8123, 0xfefb]) {
        const {bytes, symbols} = link([object], {origin});
        const machine = createAssemblyInterpreter(`DIM c% 255
FOR pass%=0 TO 2 STEP 2
P%=${origin}:O%=c%
[OPT pass%+4
${block}
]
NEXT
END`);
        for (const event of machine.events) assert.equal(event.kind, 'basic');
        const {memory, variables} = machine.snapshot();
        assert.deepEqual(bytes, memory.slice(0x2000, variables['O%']));
        for (const [name, address] of symbols) assert.equal(variables[name], address);
    }
    assert.deepEqual(object, before);
});

test('static text covers 151 NMOS and 212 W65C02 opcode forms', () => {
    for (const assembler of ['nmos6502', 'w65c02']) {
        const instructions = [], expected = [];
        for (let opcode = 0; opcode < 256; ++opcode) {
            if (assembler === 'nmos6502' && !NMOS6502_OPCODES.includes(opcode)) continue;
            // Offsets FE (relative) and FD (bit branch) both target the opcode itself.
            const pc = 0x8000 + expected.length, name = 'op' + opcode;
            const row = disasm6502(a => [opcode, 0xfe, 0xfd][a - pc], pc, {labels: new Map([[pc, name]])});
            if (opcode !== 0xea && row.text.startsWith('NOP')) continue;
            instructions.push('.' + name + ' ' + (opcode === 0 ? 'BRK' : row.text.replaceAll('$', '&')));
            expected.push(...(opcode === 0 ? [0] : row.bytes));
        }
        assert.equal(instructions.length, assembler === 'nmos6502' ? 151 : 212);
        const object = assemble(['[OPT 2', ...instructions, ']'].join('\n'), {assembler});
        assert.deepEqual([...link([object]).bytes], expected);
    }
});

test('relocations keep their width across zero page, little-endian data and CMOS bit branches', () => {
    const source = `addr%=&20
[OPT 2:.entry LDA addr%:LDA entry:BNE entry:EQUD &89ABCDEF]`;
    assert.deepEqual([...link([assemble(source)], {origin: 0x70}).bytes],
        [0xa5, 32, 0xad, 0x70, 0, 0xd0, 0xf9, 0xef, 0xcd, 0xab, 0x89]);
    const cmos = '[.entry STZ &71:BBR1 &71,entry:JMP (entry,X)]';
    assert.throws(() => assemble(cmos), {code: 'ASM_MNEMONIC'});
    assert.deepEqual([...link([assemble(cmos, {assembler: 'w65c02'})]).bytes],
        [0x64, 0x71, 0x1f, 0x71, 0xfb, 0x7c, 0x00, 0x80]);
    for (const gap of [126, 127]) {
        const source = '[.start EQUS "' + 'A'.repeat(gap) + '":BNE start]';
        if (gap === 126) assert.equal(link([assemble(source)]).bytes.at(-1), 128);
        else assert.throws(() => assemble(source), {code: 'ASM_BRANCH'});
    }
    for (const gap of [127, 128]) {
        const source = '[BNE next:EQUS "' + 'A'.repeat(gap) + '":.next RTS]';
        if (gap === 127) assert.equal(link([assemble(source)]).bytes[1], 127);
        else assert.throws(() => assemble(source), {code: 'ASM_BRANCH'});
    }
});

function exercise(rom, assembler, symbols, result) {
    const memory = new Uint8Array(65536).fill(0xa5), ram = new Set(), io = [];
    memory.set(rom, 0x8000);
    const CPU = assembler === 'nmos6502' ? NMOS6502 : W65C02;
    const cpu = new CPU({
        read: addr => memory[addr],
        write(addr, value) {
            if (addr < 0x4000) { memory[addr] = value; ram.add(addr); }
            else { assert.ok(addr >= 0x5000 && addr <= 0x5003); io.push([addr, value]); }
        }
    });
    cpu.reset();
    assert.equal(cpu.pc, 0x8000);
    for (let i = 0; i < 2000 && cpu.pc !== symbols.get('cb_exit'); i++) cpu.step();
    assert.equal(cpu.pc, symbols.get('cb_exit'));
    cpu.step();
    assert.equal(cpu.pc, symbols.get('cb_exit'));
    assert.equal(cpu.s, 255);
    assert.equal(cpu.a, result);
    assert.equal(memory[0x200], result);
    assert.deepEqual(ram, new Set([0x1ff, 0x1fe, 0x1fd, 0x1fc, 0x200]));
    assert.deepEqual(io, [[0x5001, 0], [0x5002, 11], [0x5003, 31], [0x5000, result]]);
}

test('two separate objects boot via reset, nested calls return, and the Eater RAM and ACIA see the result', () => {
    for (const assembler of ['nmos6502', 'w65c02']) {
        for (const [x, n, result] of [[6, 7, 42], [10, 7, 70], [0, 7, 0], [6, 9, 54], [10, 9, 90], [255, 255, 1]]) {
            const {rom, symbols, resources} = boot(modules(assembler, x, n));
            assert.deepEqual(resources, {routineBytes: 40, startupBytes: 12, vectorBytes: 6,
                usedRomBytes: 58, imageBytes: 32768});
            assert.deepEqual([...rom.subarray(-6)], [11, 128, 0, 128, 11, 128]);
            assert.ok(rom.subarray(52, -6).every(value => value === 255));
            exercise(rom, assembler, symbols, result);
        }
    }
});

test('dynamic source and invalid relocations fail closed with source positions', () => {
    assert.throws(() => assemble('10 REM fixed\n20 [LDA #n%]'), {
        code: 'asm-static-dynamic', line: 2, basicLine: 20, column: 8
    });
    for (const source of ['[LDA #GET]', '[LDA #?&40]', '[LDA #a%(1)]', '[OPT 0:RTS]', '[OPT 6:RTS]',
        'n%=GET\n[LDA #n%]', 'n%=2\nn%=3\n[LDA #n%]', '[RTS]\nn%=1', 'P%=&8000\n[RTS]',
        'FOR i%=0 TO 2\n[LDA #i%]\nNEXT', '[RTS]\nPRINT 1', '[RTS]\nDATA 3', '[EQUS s$]'])
        assert.throws(() => assemble(source), {code: 'asm-static-dynamic'}, source);
    for (const [source, code] of [['[.end LDA #end]', 'asm-static-width'], ['[EQUB 256]', 'asm-static-range'],
        ['[.l EQUW l+65536]', 'asm-static-range'], ['[.l LDA (l),Y]', 'asm-static-width'],
        ['[BNE &8000]', 'asm-static-branch'], ['[LDA #256]', 'ASM_RANGE'],
        ['[EQUD 2147483647+1]', 'asm-static-range'], ['[RTS:.b]', 'asm-static-label']])
        assert.throws(() => assemble(source), {code}, source);
    assert.throws(() => assemble('[BNE other]', {imports: ['other']}), {code: 'asm-static-branch'});
    assert.throws(() => assemble('[.x RTS]', {imports: ['x']}), /conflicting/);
    const [caller, callee] = modules('nmos6502');
    assert.throws(() => link([caller]), /Undefined.*multiply/);
    assert.throws(() => link([callee, callee]), /Duplicate.*multiply/);
    assert.throws(() => link([caller, modules('w65c02')[1]]), /mix/);
    assert.throws(() => link([callee], {origin: 65535}), /64 KiB/);
    assert.throws(() => link([assemble('[.a EQUW a+65535]')]), /relocation overflow/);
    assert.throws(() => boot([callee]), /Undefined.*entry/);
    assert.throws(() => boot([main], {entry: 'x:RTS'}), /entry name/);
    const large = assemble('[.entry RTS\n' + ('EQUS "' + 'a'.repeat(2047) + '"\n').repeat(16) + ']');
    assert.throws(() => boot([large]), /vectors/);
});

test('malformed or truncated ACK objects cannot patch outside text or overlap another relocation', () => {
    const bytes = assemble('[.entry JSR entry:EQUW entry]');
    for (let i = 0; i < bytes.length; i++) assert.throws(() => link([bytes.slice(0, i)]), /ACK object/);
    for (const index of [0, 2, 4, 6, 8, 10, 12, 16, 20, 24, 28, 32, 36, 45, 47, 49, 51, 55 + 6, 65, 69,
        71, 73, 81, 85, 89, bytes.length - 1]) {
        const corrupt = bytes.slice();
        corrupt[index] = index === 61 ? 1 : 255;
        assert.throws(() => link([corrupt]), /ACK object/, String(index));
    }
});

test('command line builds standalone files, preserves existing output and refuses runtime generation', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'static-6502-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const run = (...args) => execFileSync(process.execPath, [
        fileURLToPath(new URL('../scripts/assemble-static-6502.mjs', import.meta.url)), ...args
    ], {cwd: dir, stdio: 'pipe'});
    run('object', 'w65c02', fixture('main'), 'main.o', 'multiply');
    run('object', 'w65c02', fixture('multiply'), 'multiply.o');
    run('rom', 'entry', 'image.rom', 'main.o', 'multiply.o');
    run('link', '0x2081', 'text.bin', 'main.o', 'multiply.o');
    assert.throws(() => run('object', 'nmos6502', fixture('multiply'), 'image.rom'), /EEXIST/);
    assert.throws(() => run('object', 'w65c02', fixture('main'), 'dynamic.o'), /integer constant/);
    const [rom, text] = await Promise.all(['image.rom', 'text.bin'].map(name => readFile(join(dir, name))));
    const expected = modules('w65c02');
    assert.deepEqual(rom, Buffer.from(boot(expected).rom));
    assert.deepEqual(text, Buffer.from(link(expected, {origin: 0x2081}).bytes));
    await assert.rejects(readFile(join(dir, 'dynamic.o')), {code: 'ENOENT'});
});

test('external ACK em_led resolves the offline linker inputs byte for byte', {skip: !process.env.ACK_LED}, async t => {
    const dir = await mkdtemp(join(tmpdir(), 'static-6502-led-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    for (const assembler of ['nmos6502', 'w65c02']) {
        const program = modules(assembler);
        const {startup, symbols, rom} = boot(program);
        const objects = [startup, ...program, assemble('[\n' + block.replaceAll('entry', 'probe').replaceAll('done', 'exit') + '\n]', {assembler})];
        const paths = objects.map((_, i) => join(dir, i + '.o'));
        await Promise.all(objects.map((bytes, i) => writeFile(paths[i], bytes)));
        for (const origin of [0x2000, 0x8000, 0xfefb]) {
            const dest = join(dir, 'linked');
            execFileSync(process.env.ACK_LED, ['-b0:' + origin, '-o', dest, ...paths], {stdio: 'pipe'});
            const linked = await readFile(dest);
            assert.equal(linked.readUInt16LE(4), 0);
            assert.equal(linked.readUInt16LE(8), 0);
            assert.equal(linked.readUInt32LE(20), origin);
            const offset = linked.readUInt32LE(28), size = linked.readUInt32LE(32);
            const text = linked.subarray(offset, offset + size);
            assert.deepEqual(text, Buffer.from(link(objects, {origin}).bytes));
            if (origin === 0x8000) {
                rom.set(text);
                exercise(rom, assembler, symbols, 42);
            }
        }
    }
});

test('separate bw-board EATER6502 preset drives W65C51 TX', {skip: !process.env.ASM_BW_BOARD}, async () => {
    const url = pathToFileURL(resolve(process.env.ASM_BW_BOARD, 'src/m6502-machine.js'));
    const {M6502Machine, EATER6502} = await import(url);
    const {rom, symbols} = boot(modules('w65c02'));
    const output = [], machine = new M6502Machine(EATER6502, {onSerial: byte => output.push(byte)});
    machine.loadRom(rom, 0x8000);
    machine.reset();
    for (let i = 0; i < 5000; i++) machine.step();
    assert.equal(machine.cpu.pc, symbols.get('cb_exit'));
    assert.equal(machine.cpu.read(0x0200), 42);
    assert.deepEqual(output, [42]);
});
