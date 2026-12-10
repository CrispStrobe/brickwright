// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdir, readFile} from 'node:fs/promises';
import {NMOS6502_OPCODES} from '../src/assembler/bw-board/nmos6502.js';
import {disasm6502} from '../src/assembler/bw-board/w65c02-disasm.js';
import {compileSource, parseCompilerSource} from '../src/compiler/index.mjs';
import {mixedDebugger} from '../examples/assembler/debugger.mjs';
import {createGuest6502} from '../src/assembler/guest.mjs';
import {instructionId, data} from '../src/assembler/format.mjs';
import {parse6502Instruction} from '../src/assembler/bw-board/m6502-asm.js';

const options = {assembler: 'nmos6502', target: 'wasm32-wasi'};
const read = path => readFile(new URL('../' + path, import.meta.url));
const id = text => instructionId(parse6502Instruction(text));

test('the shipped CPU and encoder match the independent supplier pin and license', async () => {
    const pin = JSON.parse(await read('src/assembler/bw-board.lock.json'));
    assert.match(pin.commit, /^[a-f0-9]{40}$/);
    assert.ok(pin.blobs.LICENSE);
    const files = await readdir(new URL('../src/assembler/bw-board/', import.meta.url));
    assert.deepEqual(files.sort(), Object.keys(pin.blobs).sort());
    for (const [name, expected] of Object.entries(pin.blobs)) {
        const file = await read('src/assembler/bw-board/' + name);
        const hash = createHash('sha1').update('blob ' + file.length + '\0').update(file);
        assert.equal(hash.digest('hex'), expected, name);
    }
});

test('guest selection preserves the ordinary compiler and keeps BASIC evaluation in the loop', async () => {
    const source = (await read('examples/assembler/nmos6502/multiply.bas')).toString();
    assert.throws(() => compileSource(source, {target: options.target}), {code: 'unsupported-memory-profile'});
    assert.throws(() => compileSource(source, {assembler: 'nmos6502'}), /compiled WASM/);
    assert.throws(() => compileSource(source, {...options, assembler: 'unknown'}), /nmos6502/);
    assert.doesNotMatch(compileSource('PRINT 42', {target: options.target}).c, /cb_guest_/);
    for (const target of [options.target, 'wasm32-brickwright']) {
        const {c, metadata} = compileSource(source, {...options, target});
        assert.equal(metadata.assemblerABI, 1);
        assert.match(c, /cb_guest_symbol\(&cb_v_/);
        assert.match(c, /cb_guest_bytecode\(.*13, 13, 1\);/);
        assert.match(c, /cb_guest_call\(cb_guest_int/);
        assert.doesNotMatch(c, /@6502|cb_raw_write/);
    }
});

test('source mapping, strings, comments and refusals use physical and BASIC line numbers', () => {
    const program = '10 PRINT "[x]":REM [\n20 DIM c% 15\n30 P%=c%\n40 [OPT 2:.entry LDA #3:RTS]\n50 PRINT USR(entry)';
    const {c} = compileSource(program, options);
    assert.match(c, /cb_guest_bytecode\(.*4, 40, 16\);/);
    assert.throws(() => compileSource('10 [OPT 2\n\n30 STZ &20\n40 ]', options),
        {code: 'ASM_MNEMONIC', line: 3, basicLine: 30, column: 2});
    for (const [source, code] of [
        ['[OPT 2', 'asm-block'], ['[.foo:.foo:RTS]', 'asm-label'], ['[OPT 2:LDA #]', 'ASM_OPERAND'],
        ['CALL ptr%,n%+1', 'asm-parameters'], ['DIM c% LOCAL 10', 'asm-dim'], ['[OPT 2:RTS #1]', 'ASM_MODE']
    ]) assert.throws(() => compileSource(source, options), {code});
});

test('P% and O% are independent and byte, integer and code changes share a single guest', () => {
    const trace = [], rows = [];
    const g = createGuest6502({onAssembly: r => rows.push(r), onGuestStep: s => trace.push(s)});
    const p = g.alloc(7), buf = g.alloc(15);
    assert.equal(buf, p + 8);
    assert.throws(() => g.emit(data.EQUW, p + 7, p + 7, 2, 42, 0, 1, 10, 1), /outside DIM/);
    const emit = (op, pc, dest, value, line) => g.emit(id(op), pc, dest, 6, value, 0, line, line * 10, 3);
    assert.equal(emit('LDA #n%', 0x4000, p, 42, 1), 2);
    emit('STA buf%', 0x4002, p + 2, buf, 2);
    emit('RTS', 0x4005, p + 5, 0, 3);
    assert.equal(rows[0].pc, 0x4000);
    assert.equal(rows[0].dest, 0x2000);
    assert.equal(g.call(p, 0, 0, 0, 0, 4) & 255, 42);
    assert.equal(g.load(buf, 0, 1), 42);
    assert.equal(trace[0].source.basicLine, 10);
    g.store(p, 1, 1, 128);
    assert.ok(g.call(p, 0, 0, 0, 0, 5) < 0);
    assert.equal(trace[3].source, null);
    assert.equal(g.load(buf, 0, 1), 128);
    g.store(buf, 0, 4, -1234567);
    assert.equal(g.load(buf, 0, 4), -1234567);
    assert.equal(createGuest6502().load(buf, 0, 4), 0);
    g.emit(data.EQUW, buf, buf, 2, 0x3456, 0, 7, 70, 3);
    assert.equal(g.load(buf, 1, 1), 0x34);
});

test('bad address, branch, allocation, operand and runaway paths are bounded', () => {
    const g = createGuest6502({maxInstructions: 8});
    const p = g.alloc(7);
    const emit = (op, value, dest = p, opt = 2) => g.emit(id(op), p, dest, opt, value, 0, 3, 30, 5);
    assert.throws(() => g.alloc(0x6000), /DIM/);
    assert.throws(() => g.store(65533, 0, 4, 1), /outside/);
    assert.throws(() => g.load(0, -1, 1), /outside/);
    assert.throws(() => emit('LDA #n%', 256), /line 3:5/);
    assert.throws(() => emit('LDA #n%', 42, p + 7), /DIM/);
    assert.throws(() => emit('BNE next', p + 130), /branch offset/);
    assert.equal(emit('BNE next', 0, p, 0), 2);
    emit('JMP entry', p);
    assert.throws(() => g.call(p, 0, 0, 0, 0, 9), {code: 'LIMIT'});
    assert.throws(() => g.call(p + 8, 0, 0, 0, 0, 9), /entry/);
});

test('all 151 forms survive the mixed-source parser and runtime ABI', () => {
    let pc = 0x2000;
    const expected = [], lines = [];
    for (const op of NMOS6502_OPCODES) {
        const row = disasm6502(a => [op, 0xd4, 0x83][a - pc], pc);
        // The disassembler also displays the byte following BRK.
        const bytes = op === 0 ? [0] : row.bytes;
        lines.push(op === 0 ? 'BRK' : row.text.replaceAll('$', '&'));
        expected.push(...bytes);
        pc += bytes.length;
    }
    const source = ['DIM c% 511', 'P%=c%', '[OPT 2', ...lines, ']', 'END'].join('\n');
    const {main} = parseCompilerSource(source, options);
    const g = createGuest6502();
    pc = g.alloc(511);
    const forms = main.filter(row => row.t.action === 'emit');
    assert.equal(forms.length, 151);
    for (const {t, value} of forms)
        pc += g.emit(t.id, pc, pc, 2, Number(value?.value ?? 0), 0, t.line, t.basicLine, t.column);
    assert.equal(pc - 0x2000, expected.length);
    assert.deepEqual(expected.map((_, i) => g.load(0x2000, i, 1)), expected);
    assert.equal(compileSource(source, options).c.match(/^ +cb_guest_bytecode\(/gm).length, 151);
});

test('mixed console steps, watches a write, returns to BASIC and inspects variables', () => {
    const commands = ['b 22', 'w 201f', 'c', 's', 'c', 'o', 'v', 'c'];
    const transcript = [];
    const hooks = mixedDebugger({read: () => commands.shift(), write: line => transcript.push(line)});
    const stop = line => hooks.onDebug({event: 'stopped', line, basicLine: line, depth: 0});
    assert.equal(stop(1), 'step');
    assert.equal(stop(2), 'step');
    assert.equal(stop(22), 'step');
    const g = createGuest6502(hooks);
    const p = g.alloc(31);
    g.emit(id('LDA #n%'), p, p, 2, 42, 0, 8, 8, 1);
    g.emit(id('STA code%+31'), p + 2, p + 2, 2, p + 31, 0, 17, 17, 1);
    g.emit(id('RTS'), p + 5, p + 5, 2, 0, 0, 18, 18, 1);
    assert.equal(g.call(p, 0, 0, 0, 0, 22) & 255, 42);
    assert.equal(stop(23), 'inspect');
    assert.equal(hooks.onDebug({event: 'variables', variables: []}), 'step');
    const log = transcript.join('\n');
    assert.match(log, /6502 &2000 LDA .*line 8.*A=2A/);
    assert.match(log, /6502 &2002 STA .*line 17.*&201F=2A/);
    assert.match(log, /BASIC 23 /);
    assert.doesNotMatch(log, /BASIC 2 |RTS/);
    assert.equal(commands.length, 0);
});

test('6502 CALL accepts writable arguments only and limits the table to one page', () => {
    const table = n => 'CALL entry,' + Array(n).fill('x').join(',');
    assert.equal(parseCompilerSource(table(85), options).main[0].parameters.length, 85);
    for (const source of [table(86), ...['', '1', '"a"', 'v%%', 'v#', 'v%*2', 'FNfoo', 'a%()?0']
        .map(p => 'CALL entry,' + p)])
        assert.throws(() => compileSource(source, options), {code: 'asm-parameters'});
});
