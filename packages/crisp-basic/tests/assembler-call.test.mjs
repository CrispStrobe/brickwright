// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';

const assembler = 'nmos6502';
async function build(t, source, target = 'wasm32-wasi') {
    const dir = await mkdtemp(join(tmpdir(), 'crispbasic-call-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const sourcePath = join(dir, 'call.c'), output = join(dir, 'call.wasm');
    await writeFile(sourcePath, compileSource(source, {assembler, target}).c);
    await buildCompiledC({sourcePath, output, target});
    return readFile(output);
}
function lines(result) {
    assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
    return result.text.trim().split(/\s+/);
}

test('compiled CALL lesson edits a scalar, a whole integer array and a string on both targets', async t => {
    const source = await readFile(new URL('../examples/assembler/nmos6502/parameters.bas', import.meta.url), 'utf8');
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const bytes = await build(t, source, target);
        const calls = [];
        const result = await runCompiledWasm(bytes, {assembler, onGuestCall: row => calls.push(row.memory)});
        assert.deepEqual(lines(result), ['Sum:', '42', '42']);
        assert.equal(calls.length, 1);
        const ram = calls[0];
        assert.deepEqual([...ram.slice(0x600, 0x60a)], [3, 0, 7, 4, 4, 7, 4, 16, 7, 129]);
        assert.deepEqual([...ram.slice(0x710, 0x718)], [20, 7, 255, 4, 83, 117, 109, 58]);
        assert.deepEqual(lines(await runCompiledWasmInWorker(bytes, {assembler})), ['Sum:', '42', '42']);
    }
});

test('the five Acorn types use 6502 field order and direct addresses, including infix offsets', async t => {
    const bytes = await build(t, `DIM code% 127,buf% 63
!buf%=&12345678
$(buf%+8)="abc"
amount%=-2
value=3.625
s$="ok"
P%=code%
[OPT 2
LDA &610:STA &70:LDA &611:STA &71
LDY #3:LDA #&80:STA (&70),Y
LDA &60A:STA &70:LDA &60B:STA &71
LDY #1:LDA #90:STA (&70),Y
LDA &607:STA &70:LDA &608:STA &71
LDY #1:LDA (&70),Y:EOR #&80:STA (&70),Y
RTS
]
CALL code%,buf%?1,amount%,value,$(buf%+8),s$,!buf%,?buf%,buf%!0
PRINT buf%?3
PRINT $(buf%+8)
PRINT value
PRINT amount%
PRINT s$
PRINT ?&600
PRINT ?&700
END`);
    let ram;
    const result = await runCompiledWasm(bytes, {assembler, onGuestCall: row => { ram = row.memory; }});
    assert.deepEqual(lines(result), ['128', 'aZc', '-3.625', '-2', 'ok', '0', '0']);
    // BBC Micro User Guide pp. 186–187. Each entry has address low, high, then type.
    assert.deepEqual([...ram.slice(0x600, 0x619)], [8, 129, 32, 0, 0, 7, 4, 4, 7, 5,
        136, 32, 128, 9, 7, 129, 128, 32, 4, 128, 32, 0, 128, 32, 4]);
    assert.deepEqual([...ram.slice(0x700, 0x709)], [254, 255, 255, 255, 0x82, 0xe8, 0, 0, 0]);
});

test('an element before its array, duplicate variables and repeated CALLs share the correct storage', async t => {
    const bytes = await build(t, `DIM code% 127
DIM a%(1,1),s$(1)
a%(1,0)=40
s$(1)="ab"
n%=8
P%=code%
[OPT 2
LDA &601:STA &70:LDA &602:STA &71
LDY #0:LDA (&70),Y:CLC:ADC #1:STA (&70),Y
LDA &607:STA &70:LDA &608:STA &71
LDY #3:LDA #1:STA (&70),Y
RTS
.empty RTS
]
FOR i%=1 TO 2
CALL code%,a%(1,0),a%(),s$(1),s$(),n%,n%,a%(1,0)
NEXT
PRINT a%(1,0)
PRINT a%(0,1)
PRINT s$(1)
?&600=99
CALL empty
END`);
    const calls = [];
    const result = await runCompiledWasm(bytes, {assembler, onGuestCall: row => calls.push(row.memory)});
    assert.deepEqual(lines(result), ['42', '0', 'a']);
    assert.equal(calls.length, 3);
    for (let i = 0; i < 2; i++) {
        const ram = calls[i];
        const pointer = slot => new DataView(ram.buffer).getUint16(0x601 + 3 * slot, true);
        assert.equal(pointer(0), pointer(1) + 8);
        assert.equal(pointer(0), pointer(6));
        assert.equal(pointer(2), pointer(3) + 4);
        assert.equal(pointer(4), pointer(5));
        assert.equal(ram[pointer(1) + 8], 41 + i);
    }
    assert.equal(calls[2].slice(0x600, 0x91a).some(Boolean), false);
});

test('fixed vectors for BBC reals, 255-byte movable string, empty string growth and byte cells', async t => {
    const bytes = await build(t, `DIM code% 127
DIM r(4),octet&(1)
r(0)=0
r(1)=1
r(2)=-0.5
r(3)=3.625
r(4)=1/3
s$=STRING$(255,"z")
v$=""
P%=code%
[OPT 2
LDA &607:STA &70:LDA &608:STA &71
LDY #0:LDA (&70),Y:STA &72:INY:LDA (&70),Y:STA &73
LDY #3:LDA #1:STA (&70),Y
LDY #0:LDA #65:STA (&72),Y
LDA &610:STA &70:LDA &611:STA &71
LDA #254:STA (&70),Y
RTS
]
CALL code%,r(),s$,v$,octet&(),r(1),octet&(1)
PRINT r(4)=1/3
PRINT LEN(s$)
PRINT v$
PRINT octet&(1)
END`);
    let ram;
    const result = await runCompiledWasm(bytes, {assembler, onGuestCall: row => { ram = row.memory; }});
    assert.deepEqual(lines(result), ['-1', '255', 'A', '254']);
    assert.deepEqual([...ram.slice(0x700, 0x719)], [0, 0, 0, 0, 0, 0x81, 0, 0, 0, 0,
        0x80, 0x80, 0, 0, 0, 0x82, 0x68, 0, 0, 0, 0x7f, 0x2a, 0xaa, 0xaa, 0xab]);
});

test('invalid descriptors fail before copyback and invalid inputs never start the guest', async t => {
    const bytes = await build(t, `DIM code% 127
DIM big%(1600)
s$="hi"
v%=7
INPUT ""mode%
P%=code%
[OPT 2
.badcount INC &600:RTS
.badptr INC &601:RTS
.badtype INC &603:RTS
.badtext INC &700:RTS
.badsize DEC &702:RTS
.ok RTS
]
IF mode%=1 THEN CALL badcount,v%
IF mode%=2 THEN CALL badptr,v%
IF mode%=3 THEN CALL badtype,v%
IF mode%=4 THEN CALL badtext,s$
IF mode%=5 THEN CALL badsize,s$
IF mode%=6 THEN CALL ok,missing%
IF mode%=7 THEN CALL ok,big%()
IF mode%=8 THEN CALL ok,!&FFFE
IF mode%=9 THEN CALL ok,?&600
IF mode%=10 THEN CALL ok,$&9000
IF mode%=11 THEN s$=STRING$(256,"x"):CALL ok,s$
IF mode%=12 THEN x=1E50:CALL ok,x
IF mode%=13 THEN CALL ok,?(-1)
IF mode%=14 THEN CALL ok,big%(1601)
IF mode%=15 THEN CALL ok,!&5FF
IF mode%=16 THEN CALL ok,?&1FE
IF mode%=17 THEN CALL ok,!&FE
IF mode%=18 THEN CALL ok,?(&10000)
IF mode%=19 THEN CALL ok,?&700
IF mode%=20 THEN CALL ok,?&1FFF
PRINT "unexpected"
END`);
    const module = await WebAssembly.compile(bytes);
    const diagnostics = [/damaged .*count/, /damaged .*descriptor/, /damaged .*descriptor/,
        /damaged .*string descriptor/, /damaged .*string descriptor/, /undefined .*parameter/,
        /workspace exhausted/, /boundary/, /boundary/, /unterminated/, /255 bytes/,
        /real out of range/, /outside memory/, /subscript/, /boundary/, /boundary/, /boundary/,
        /outside memory/, /boundary/, /boundary/];
    for (const [i, diagnostic] of diagnostics.entries()) {
        let calls = 0;
        const result = await runCompiledWasm(module, {assembler, input: (i + 1) + '\n', onGuestCall: () => calls++});
        assert.notEqual(result.exitCode, 0, 'mode ' + (i + 1));
        assert.match(Buffer.from(result.stderr).toString(), diagnostic);
        assert.doesNotMatch(result.text, /unexpected/);
        assert.equal(calls, i < 5 ? 1 : 0);
    }
});

test('one full descriptor page and the last workspace byte fit without touching code', async t => {
    const bytes = await build(t, `DIM code% 31
DIM grid%(1599)
x=1
P%=code%
[OPT 2
.table RTS
.last LDA #&80:STA &1FFF:RTS
]
CALL table,${Array(85).fill('x').join(',')}
CALL last,grid%(),grid%(1599)
PRINT grid%(1599)=-2147483648
PRINT ?code%
END`);
    const calls = [];
    const result = await runCompiledWasm(bytes, {assembler, onGuestCall: row => calls.push(row.memory)});
    assert.deepEqual(lines(result), ['-1', '96']);
    assert.equal(calls[0][0x600], 85);
    assert.deepEqual([...calls[0].slice(0x6fd, 0x700)], [0, 7, 5]);
    assert.deepEqual([...calls[1].slice(0x600, 0x607)], [2, 0, 7, 4, 252, 31, 4]);
});

test('procedure array aliases and RETURN bindings retain their BASIC scope across CALL', async t => {
    const bytes = await build(t, `DIM code% 63
DIM scores%(1)
scores%(1)=10
n%=2
local%=99
P%=code%
[OPT 2
LDA &601:STA &70:LDA &602:STA &71
LDA &60A:STA &72:LDA &60B:STA &73
LDY #0:LDA (&72),Y:CLC:ADC (&70),Y:STA (&70),Y
LDY #0:LDA &607:STA &72:LDA &608:STA &73
LDA #42:STA (&72),Y
RTS
]
PROCadd(scores%(),scores%(),n%)
PRINT scores%(1)
PRINT n%
PRINT local%
END
DEF PROCadd(x%(),y%(),RETURN result%)
LOCAL local%
local%=12
CALL code%,x%(1),y%(),result%,local%
ENDPROC`);
    let ram;
    const result = await runCompiledWasm(bytes, {assembler, onGuestCall: row => { ram = row.memory; }});
    assert.deepEqual(lines(result), ['22', '42', '99']);
    assert.deepEqual([...ram.slice(0x601, 0x607)], [4, 7, 4, 0, 7, 4]);
});

test('6502 sign reversal round-trips both signs at every nonzero BBC exponent', async t => {
    const bytes = await build(t, `DIM code% 31
P%=code%
[OPT 2
LDA &601:STA &70:LDA &602:STA &71
LDY #1:LDA (&70),Y:EOR #&80:STA (&70),Y:RTS
]
FOR exponent%=-128 TO 126
FOR sign%=-1 TO 1 STEP 2
x=sign%*1.625*2^exponent%
y=x
CALL code%,x
IF x<>-y THEN PRINT exponent%
NEXT
NEXT
PRINT 1
END`);
    let calls = 0;
    const result = await runCompiledWasm(bytes, {assembler, onGuestCall({memory}) {
        // 1.625 has normalized fraction 0.1101 (binary). The high bit is the sign.
        assert.deepEqual([...memory.slice(0x700, 0x705)], [1 + (calls >> 1), calls % 2 ? 0xd0 : 0x50, 0, 0, 0]);
        ++calls;
    }});
    assert.equal(calls, 510);
    assert.deepEqual(lines(result), ['1']);
});
