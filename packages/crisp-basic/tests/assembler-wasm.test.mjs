// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {NMOS6502_OPCODES} from '../src/assembler/bw-board/nmos6502.js';
import {disasm6502} from '../src/assembler/bw-board/w65c02-disasm.js';
import {mixedDebugger} from '../examples/assembler/debugger.mjs';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';

const assembler = 'nmos6502';
const cmos = {assembler: 'w65c02'};
const targets = ['wasm32-wasi', 'wasm32-brickwright'];
const demo = await readFile(new URL('../examples/assembler/nmos6502/multiply.bas', import.meta.url), 'utf8');
async function build(t, source, target = 'wasm32-wasi', options = {}) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-6502-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const output = join(directory, 'guest.wasm'), sourcePath = join(directory, 'guest.c');
    const {c} = compileSource(source, {target, assembler, ...options});
    await writeFile(sourcePath, c);
    await buildCompiledC({sourcePath, output, target});
    return readFile(output);
}
function output(result) {
    assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
    assert.equal(result.stderr.length, 0);
    return result.text.trim().split(/\s+/).map(Number);
}

// Compare the two independent BASIC execution paths, including the order of
// emissions and retired instructions and all 64 KiB of RAM at each return.
async function runBoth(source, bytes, hooks = {}) {
    const compiled = [], interpreted = [];
    const result = await runCompiledWasm(bytes, {
        assembler, ...hooks,
        onAssembly(row) { compiled.push(row); hooks.onAssembly?.(row); },
        onGuestStep(step) { compiled.push(step); hooks.onGuestStep?.(step); },
        onGuestCall(call) { compiled.push(call.memory); hooks.onGuestCall?.(call); }
    });
    const machine = createAssemblyInterpreter(source, {
        assembler: hooks.assembler, input: hooks.input, onAssembly: row => interpreted.push(row)
    });
    for (const {step} of machine.events) {
        if (!step) continue;
        interpreted.push(step);
        if (step.after.done) interpreted.push(machine.snapshot().memory);
    }
    assert.equal(machine.snapshot().text, result.text);
    assert.equal(interpreted.length, compiled.length);
    for (let i = 0; i < compiled.length; ++i)
        assert.deepEqual(interpreted[i], compiled[i], 'trace entry ' + i + ' with input ' + JSON.stringify(hooks.input));
    return result;
}

test('WASI and source interpreter reassemble 253 pairs with identical traces and RAM', async t => {
    const source = demo.replace('base%=7', 'INPUT ""base%');
    const bytes = await build(t, source);
    const module = await WebAssembly.compile(bytes);
    await assert.rejects(runCompiledWasm(bytes), {code: 'missing-assembler'});
    for (let base = 1; base <= 253; ++base) {
        const expected = [base, base + 2].flatMap(n => [6 * n & 255, 10 * n & 255, 0]);
        const operands = [], writes = [];
        const result = await runBoth(source, module, {input: base + '\n',
            onAssembly: row => {
                if (row.pc === 0x2007 && row.opt === 2) operands.push(...row.bytes);
            },
            onGuestCall: row => writes.push(row.memory[0x201f])
        });
        assert.deepEqual(operands, [0x69, base, 0x69, base + 2]);
        assert.deepEqual(writes, expected);
        assert.deepEqual(output(result), expected);
    }
    assert.deepEqual(output(await runCompiledWasmInWorker(bytes, {assembler, input: '7\n'})),
        [42, 70, 0, 54, 90, 0]);
});

test('structured CALL shares descriptors, aliases and writeback across source and WASM', async t => {
    const lesson = await readFile(new URL('../examples/assembler/nmos6502/parameters.bas', import.meta.url), 'utf8');
    const result = await runBoth(lesson, await build(t, lesson));
    assert.equal(result.text, 'Sum:\r\n        42\r\n        42\r\n');

    // Force the index expression to execute a separate USR exactly once per
    // CALL. The byte counter and the CALL table must both survive its return.
    const aliases = `DIM code% 127,buf% 31
DIM a%(1,1),s$(1),b&(1)
a%()=1,2,40,4
s$()="ab"
b&()=-1,3
!buf%=0
$(buf%+8)="abc"
P%=code%
[OPT 2
.idx INC &71:LDA #1:RTS
.edit LDA &601:STA &72:LDA &602:STA &73
LDY #0:LDA (&72),Y:CLC:ADC #1:STA (&72),Y
LDA &607:STA &72:LDA &608:STA &73
LDY #3:LDA #1:STA (&72),Y
INC buf%:INC buf%+9:RTS
]
FOR j%=1 TO 2
CALL edit,a%(USR(idx) AND 255,0),a%(),s$(1),s$(),a%(1,0),b&(),b&(0),!buf%,buf%?1,$(buf%+8)
NEXT
PRINT a%(1,0)
PRINT s$(1)
PRINT !buf%
PRINT $(buf%+8)
PRINT ?&71
PRINT ?&600
END`;
    const edited = await runBoth(aliases, await build(t, aliases, 'wasm32-brickwright'));
    assert.deepEqual(edited.text.trim().split(/\s+/), ['42', 'a', '2', 'adc', '2', '0']);
});

test('second block, self-modification, signed return, BASIC memory and procedure macros', async t => {
    const source = `DIM code% 15,buf% 15
P%=code%
PROCmake(42)
PRINT USR(code%) AND 255
code%?1=128
PRINT USR(code%)<0
!buf%=&12345678
PRINT buf%?2
$buf%="Hi"
PRINT LEN($buf%)
PRINT buf%?2
P%=buf%
[OPT 2:EQUB 11:EQUW &1234:EQUD 1:EQUS "A:B"]
PRINT buf%?2
PRINT buf%?8
END
DEF PROCmake(n%)
[OPT 2:LDA #n%:RTS]
ENDPROC`;
    const bytes = await build(t, source);
    const trace = [];
    const result = await runBoth(source, bytes, {onGuestStep: row => trace.push(row)});
    assert.deepEqual(output(result), [42, -1, 52, 2, 13, 18, 58]);
    assert.equal(trace[0].source.line, 18);
    assert.equal(trace[2].source, null);
});

function opcodeListing(cmos) {
    let pc = 0x2000;
    const expected = [], instructions = [];
    for (let op = 0; op <= 255; op++) {
        if (!cmos && !NMOS6502_OPCODES.includes(op)) continue;
        const row = disasm6502(a => [op, 0xd4, 0x83][a - pc], pc);
        // WDC reserved encodings decode as NOP. BRK displays its padding byte.
        if (cmos && op !== 0xea && row.text.startsWith('NOP')) continue;
        const bytes = op === 0 ? [0] : row.bytes;
        instructions.push(op === 0 ? 'BRK' : row.text.replaceAll('$', '&'));
        expected.push(...bytes);
        pc += bytes.length;
    }
    assert.equal(instructions.length, cmos ? 212 : 151);
    const source = ['DIM c% 511', 'P%=c%', '[OPT 2', ...instructions, ']', 'PRINT P%-c%', 'END'].join('\n');
    return {source, expected};
}

test('compiled Brickwright profile emits the 151 documented NMOS forms in order', async t => {
    const {source, expected} = opcodeListing(false);
    const bytes = await build(t, source, 'wasm32-brickwright');
    const emitted = [];
    const result = await runBoth(source, bytes, {onAssembly: r => emitted.push(...r.bytes)});
    assert.deepEqual(output(result), [expected.length]);
    assert.deepEqual(emitted, expected);
});

test('both compiled targets emit the 212 documented W65C02 forms in order', async t => {
    const {source, expected} = opcodeListing(true);
    for (const target of targets) {
        const bytes = await build(t, source, target, cmos);
        const emitted = [];
        const result = await runBoth(source, bytes, {...cmos, onAssembly: r => emitted.push(...r.bytes)});
        assert.deepEqual(output(result), [expected.length]);
        assert.deepEqual(emitted, expected);
    }
});

test('W65C02 bit branches reassemble both expressions and use logical PCs on both passes', async t => {
    // The second run skips RMB7, so BBR7 falls through. Nested commas belong
    // to the array expressions. The first pass must keep the known zp byte
    // even if the forward branch destination is not yet defined.
    const source = `DIM c% 63
DIM zp%(0,1),delta%(0,1)
zp%()=&70,&71
delta%()=0,2
FOR i%=0 TO 1
FOR pass%=0 TO 2 STEP 2
P%=&4000:O%=c%
[OPT pass%+4
STZ zp%(0,i%):SMB7 zp%(0,i%)
BBS7 zp%(0,i%),thenpart+delta%(0,i%)
LDA #1:RTS
.thenpart RMB7 zp%(0,i%)
BBR7 zp%(0,i%),taken
LDA #0:RTS
.taken LDA #41:INC A:RTS
]
NEXT
CALL c%
PRINT USR(c%) AND 255
NEXT
END`;
    for (const target of targets) {
        const bytes = await build(t, source, target, cmos);
        const branches = [], returns = [];
        const result = await runBoth(source, bytes, {...cmos,
            onAssembly: row => {
                if (row.pc === 0x4004) {
                    assert.equal(row.dest, 0x2004);
                    branches.push([...row.bytes]);
                }
            },
            onGuestCall: ({a, memory}) => returns.push([a, memory[0x70], memory[0x71]])
        });
        assert.deepEqual(branches, [[255, 112, 0], [255, 112, 3], [255, 113, 0], [255, 113, 5]]);
        assert.deepEqual(returns, [[42, 0, 0], [42, 0, 0], [0, 0, 128], [0, 0, 128]]);
        assert.deepEqual(output(result), [42, 0]);
        assert.deepEqual(output(await runCompiledWasmInWorker(bytes, cmos)), [42, 0]);
    }
});

test('W65C02 evaluates both operands once in source order and defers a forward first operand', async t => {
    const source = `DIM c% 63
P%=c%
[OPT 2
.bump INC &70:LDA &70:RTS
]
FOR pass%=0 TO 2 STEP 2
P%=c%+16
[OPT pass%
BBR0 USR(bump) AND 255,skip+(USR(bump) AND 255)
.skip RTS
BBR1 table AND 255,skip
.table EQUS "abc"
]
NEXT
PRINT ?&70
END`;
    const bytes = await build(t, source, 'wasm32-wasi', cmos);
    const branches = [];
    const result = await runBoth(source, bytes, {...cmos, onAssembly: row => {
        if (row.bytes.length === 3) branches.push([...row.bytes]);
    }});
    assert.deepEqual(output(result), [4]);
    assert.deepEqual(branches, [[0x0f, 1, 0], [0x1f, 0, 0], [0x0f, 3, 4], [0x1f, 0x17, 0xfc]]);
});

test('W65C02 branches check the zero-page byte and signed offset separately from PC+3', async t => {
    const source = `10 DIM c% 15
20 INPUT ""zp%:INPUT ""n%
30 P%=c%
40 [OPT 2
50 BBR0 zp%,P%+3+127+n%
60 BBS7 &00,P%+3-128+n%
70 ]
80 PRINT P%-c%
90 END`;
    const bytes = await build(t, source, 'wasm32-wasi', cmos);
    const emitted = [];
    const result = await runBoth(source, bytes, {...cmos, input: '255\n0\n', onAssembly: row => emitted.push(...row.bytes)});
    assert.deepEqual(output(result), [6]);
    assert.deepEqual(emitted, [0x0f, 0xff, 0x7f, 0xff, 0x00, 0x80]);
    for (const [input, message] of [
        ['256\n0\n', /line 5:2 .*BASIC 50.*0\.\.255/],
        ['255\n1\n', /line 5:2 .*BASIC 50.*offset 128/],
        ['255\n-1\n', /line 6:2 .*BASIC 60.*offset -129/]
    ]) await assert.rejects(runCompiledWasm(bytes, {...cmos, input}), {code: 'host-error', message});
});

test('identical code requires the selected ABI and uses the matching decimal flags and cycles', async t => {
    const source = `DIM c% 31
P%=c%
[OPT 2:INC &70:SED:CLC:LDA #&50:ADC #&50:RTS]
PRINT ?&70
CALL c%
PRINT ?&70
END`;
    for (const [options, namespace, flags, cycles] of [
        [{assembler}, 'crispbasic_6502', 0xe9, 19],
        [cmos, 'crispbasic_w65c02_v2', 0x6b, 20]
    ]) {
        const bytes = await build(t, source, 'wasm32-wasi', options);
        const module = await WebAssembly.compile(bytes);
        const imports = WebAssembly.Module.imports(module).filter(item => item.module === namespace);
        assert.deepEqual(imports.map(item => item.name).sort(), ['alloc', 'call', 'emit', 'load', 'store']);
        const wrong = options.assembler === assembler ? cmos : {assembler};
        await assert.rejects(runCompiledWasm(bytes), {code: 'missing-assembler'});
        await assert.rejects(runCompiledWasm(module, wrong), {code: 'assembler-mismatch'});
        await assert.rejects(runCompiledWasmInWorker(bytes, wrong), {code: 'assembler-mismatch'});
        for (const input of [bytes, module]) {
            const calls = [];
            const result = await runBoth(source, input, {...options, onGuestCall: call => calls.push(call)});
            assert.deepEqual(output(result), [0, 1]);
            assert.equal(calls.length, 1);
            assert.equal(calls[0].p, flags);
            assert.equal(calls[0].cycles, cycles);
        }
    }
});

test('DIM and raw writes retain the CPU profile even when no emit import survives', async t => {
    // STZ &70 / RTS as little-endian guest bytes. No assembly block.
    const source = 'DIM c% 3\n?&70=42\n!c%=&607064\nCALL c%\nPRINT ?&70\nEND';
    for (const [options, wrong] of [[cmos, {assembler}], [{assembler}, cmos]]) {
        const bytes = await build(t, source, 'wasm32-brickwright', options);
        const module = await WebAssembly.compile(bytes);
        assert.ok(!WebAssembly.Module.imports(module).some(item => item.name === 'emit'));
        await assert.rejects(runCompiledWasm(bytes, wrong), {code: 'assembler-mismatch'});
        if (options === cmos) assert.deepEqual(output(await runBoth(source, bytes, options)), [0]);
        else await assert.rejects(runCompiledWasm(module, options), /Unsupported NMOS 6502 opcode \$64/);
    }
});

test('compiled W65C02 refuses interrupt, reset and undefined instructions and bounds a BRA loop', async t => {
    const source = 'DIM c% 7\nINPUT ""op%\nP%=c%\n[OPT 2:EQUB op%:EQUB &FE:RTS]\nCALL c%\nEND';
    const bytes = await build(t, source, 'wasm32-brickwright', cmos);
    for (const [opcode, message] of [
        [0, /BRK requires/], [0xcb, /WAI requires/], [0xdb, /STP requires/],
        [3, /Unsupported W65C02 opcode/], [0x80, /limit reached .*after 4 instructions/]
    ]) {
        const opts = {...cmos, input: opcode + '\n', maxGuestInstructions: 4};
        await assert.rejects(runCompiledWasm(bytes, opts), {code: 'host-error', message});
    }
});

test('offset assembly uses logical branch addresses and reports unstable passes', async t => {
    const source = `DIM code% 31
INPUT ""shift%
FOR pass%=0 TO 2 STEP 2
P%=&4000+shift%*pass%:O%=code%
[OPT pass%+4
.entry LDX #2
.loop DEX:BNE loop:RTS
]
NEXT
PRINT P%
PRINT O%-code%
PRINT USR(code%) AND &FF00
END`;
    const bytes = await build(t, source);
    const rows = [];
    const result = await runBoth(source, bytes, {input: '0\n', onAssembly: row => rows.push(row)});
    assert.deepEqual(output(result), [0x4006, 6, 0]);
    const branch = rows.find(r => r.opt === 6 && r.pc === 0x4003);
    assert.equal(branch.dest, 0x2003);
    assert.deepEqual([...branch.bytes], [0xd0, 0xfd]);
    const failure = await runCompiledWasm(bytes, {assembler, input: '1\n'});
    assert.notEqual(failure.exitCode, 0);
    assert.match(Buffer.from(failure.stderr).toString(), /label moved between passes/);
});

test('one debug instance stops in BASIC, enters USR, watches a store and returns', async t => {
    const bytes = await build(t, demo, 'wasm32-wasi', {debug: true});
    const commands = ['b 22', 'w 201f', 'c', 's', 'c', 'o', 'v', 'b 22', 'w 201f', 'c'];
    const transcript = [];
    const hooks = mixedDebugger({read: () => commands.shift(), write: line => transcript.push(line)});
    const result = await runBoth(demo, bytes, hooks);
    assert.deepEqual(output(result), [42, 70, 0, 54, 90, 0]);
    assert.equal(commands.length, 0);
    const log = transcript.join('\n');
    assert.match(log, /BASIC 22 [^\n]*\n6502 &2000 LDA .*line 8/);
    assert.match(log, /6502 &200C STA .*line 17.*&201F=2A\nBASIC 23 /);
    assert.match(log, /X%/);
});

test('W65C02 debugger steps through a bit branch, watches its result and returns to BASIC', async t => {
    const flag = await readFile(new URL('../examples/assembler/w65c02/flag.bas', import.meta.url), 'utf8');
    const bytes = await build(t, flag, 'wasm32-wasi', {...cmos, debug: true});
    const commands = ['b 17', 'w 203f', 'c', 's', 's', 's', 'c', 'o', 'c'];
    const transcript = [];
    const hooks = mixedDebugger({...cmos, read: () => commands.shift(), write: line => transcript.push(line)});
    assert.deepEqual(output(await runBoth(flag, bytes, hooks)), [42, 42]);
    assert.equal(commands.length, 0);
    const log = transcript.join('\n');
    assert.match(log, /BASIC 17 [^\n]*\nW65C02 &2000 STZ .*line 6/);
    assert.match(log, /W65C02 &2004 BBS3 \$70,\$200B .*line 8.*cycles=14/);
    assert.match(log, /W65C02 &200E STA .*line 13.*cycles=22 &203F=2A\nBASIC 18 /);
});

test('all eight OPT modes agree on listings, zero page, absolute width and offset destinations', async t => {
    const source = [
        'DIM c% 15', 'INPUT ""mode%', 'P%=c%', 'O%=c%',
        'IF mode%>=4 THEN P%=&4000',
        '[OPT mode%:LDA &FF:LDA &100:RTS]', 'PRINT ;P%;"/";O%', 'END'
    ].join('\n');
    const bytes = await build(t, source);
    for (let opt = 0; opt < 8; ++opt) {
        const pc = opt & 4 ? 0x4000 : 0x2000;
        const rows = [];
        const result = await runBoth(source, bytes, {input: opt + '\n', onAssembly: row => rows.push(row)});
        const listing = opt & 1 ? [pc.toString(16) + ' A5 FF', (pc + 2).toString(16) + ' AD 00 01',
            (pc + 5).toString(16) + ' 60'] : [];
        assert.equal(result.text, ['', ...listing, (pc + 6) + '/' + (opt & 4 ? 8198 : 8192), ''].join('\r\n'));
        assert.deepEqual(rows.map(row => row.dest), [0x2000, 0x2002, 0x2005]);
        assert.deepEqual(rows.map(row => row.opt), [opt, opt, opt]);
    }
});

test('a forward direct reference that shrinks between passes must report label drift', async t => {
    const source = [
        'DIM c% 15', 'FOR pass%=0 TO 2 STEP 2', 'P%=&40:O%=c%',
        '[OPT pass%+4', 'LDA target', '.target RTS', ']', 'NEXT', 'END'
    ].join('\n');
    const emitted = [];
    const result = await runCompiledWasm(await build(t, source),
        {assembler, onAssembly: row => emitted.push([...row.bytes])});
    assert.notEqual(result.exitCode, 0);
    assert.match(Buffer.from(result.stderr).toString(), /label moved between passes/);
    assert.deepEqual(emitted, [[0xad, 0, 0], [0x60], [0xa5, 0x43]]);
    const machine = createAssemblyInterpreter(source);
    assert.throws(() => [...machine.events], /label moved between passes/);
});
